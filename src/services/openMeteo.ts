import type {
  AirQualityAssessment,
  CityLocation,
  CleanAirWindow,
  HourlyAirSlot,
  PollutantDetail,
  PollutantReadings,
  WeatherSnapshot,
} from '@/types/airQuality';
import {
  calculateCpcbAqi,
  computeOfficialCpcbWindowAqi,
} from '@/utils/cpcbAqi';
import type { AqiCalculationBasis } from '@/types/dataProvenance';
import { TtlBoundedCache } from '@/utils/boundedCache';
import { SERVER_CONFIG } from '@/config/server';
import {
  fetchOptionalWaqiGroundStation,
  type WaqiStationReading,
} from '@/services/indiaGeocoding';
import {
  POLLUTANT_SPECS,
  isMicrogramPerM3Unit,
  isMilligramPerM3Unit,
  normalizeProviderUnit,
} from '@/utils/pollutantMetadata';

export { reverseGeocodeIndiaLocality, searchIndianCities } from '@/services/indiaGeocoding';

const CACHE_TTL_MS = SERVER_CONFIG.telemetryCacheTtlMs;
const MAX_CACHE_ENTRIES = 100;

const telemetryCache = new TtlBoundedCache<string, AirQualityAssessment>(
  MAX_CACHE_ENTRIES,
  CACHE_TTL_MS
);

type OpenMeteoHourlyUnits = Partial<
  Record<
    'pm10' | 'pm2_5' | 'carbon_monoxide' | 'nitrogen_dioxide' | 'sulphur_dioxide' | 'ozone',
    string
  >
>;

interface OpenMeteoAirResponse {
  readonly timezone?: string;
  readonly utc_offset_seconds?: number;
  readonly hourly_units?: OpenMeteoHourlyUnits;
  readonly hourly?: {
    readonly time?: readonly string[];
    readonly pm10?: readonly (number | null)[];
    readonly pm2_5?: readonly (number | null)[];
    readonly carbon_monoxide?: readonly (number | null)[];
    readonly nitrogen_dioxide?: readonly (number | null)[];
    readonly sulphur_dioxide?: readonly (number | null)[];
    readonly ozone?: readonly (number | null)[];
  };
}

interface OpenMeteoWeatherResponse {
  readonly hourly?: {
    readonly time?: readonly string[];
    readonly temperature_2m?: readonly (number | null)[];
    readonly relative_humidity_2m?: readonly (number | null)[];
    readonly wind_speed_10m?: readonly (number | null)[];
  };
}

function formatHourIst(isoTime: string): string {
  const hourPart = isoTime.split('T')[1]?.slice(0, 2);
  const hourNum = Number(hourPart);
  if (!Number.isFinite(hourNum)) return isoTime;
  if (hourNum === 0) return '12 AM';
  if (hourNum < 12) return `${hourNum} AM`;
  if (hourNum === 12) return '12 PM';
  return `${hourNum - 12} PM`;
}

function getCurrentIstIndex(times: readonly string[]): number {
  const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
  const istIsoPrefix = new Date(istMs).toISOString().slice(0, 13);
  const exactIdx = times.findIndex((t) => t.startsWith(istIsoPrefix));
  if (exactIdx >= 0) return exactIdx;
  return Math.min(24, Math.max(0, times.length - 25));
}

function readHourlyNumber(
  arr: readonly (number | null)[] | undefined,
  idx: number
): number | null {
  if (!arr || idx < 0 || idx >= arr.length) return null;
  const direct = arr[idx];
  return typeof direct === 'number' && Number.isFinite(direct) ? direct : null;
}

function pickParticulate(
  overrideVal: number | undefined,
  series: readonly (number | null)[] | undefined,
  idx: number
): number | null {
  if (typeof overrideVal === 'number' && Number.isFinite(overrideVal)) {
    return overrideVal;
  }
  return readHourlyNumber(series, idx);
}

function convertCoToMgM3(rawCo: number | null, coUnit: string | undefined): number | null {
  if (rawCo === null) return null;
  if (isMicrogramPerM3Unit(coUnit)) return rawCo / 1000;
  if (isMilligramPerM3Unit(coUnit)) return rawCo;
  return null;
}

function extractPollutantsAt(
  hourly: OpenMeteoAirResponse['hourly'],
  hourlyUnits: OpenMeteoHourlyUnits | undefined,
  idx: number,
  waqiOverride?: WaqiStationReading | null
): PollutantReadings {
  const rawCo = readHourlyNumber(hourly?.carbon_monoxide, idx);
  return {
    pm25: pickParticulate(waqiOverride?.pm25, hourly?.pm2_5, idx),
    pm10: pickParticulate(waqiOverride?.pm10, hourly?.pm10, idx),
    no2: readHourlyNumber(hourly?.nitrogen_dioxide, idx),
    so2: readHourlyNumber(hourly?.sulphur_dioxide, idx),
    coMgM3: convertCoToMgM3(rawCo, hourlyUnits?.carbon_monoxide),
    o3: readHourlyNumber(hourly?.ozone, idx),
  };
}

function roundMetricValue(value: number | null, digits: number): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function readWaqiOverrideValue(
  waqiStation: WaqiStationReading | null,
  waqiField: 'pm25' | 'pm10' | undefined
): number | undefined {
  if (!waqiStation || !waqiField) return undefined;
  return waqiField === 'pm25' ? waqiStation.pm25 : waqiStation.pm10;
}

function buildCoPollutantDetail(params: {
  readonly spec: (typeof POLLUTANT_SPECS)[number];
  readonly hourly: OpenMeteoAirResponse['hourly'];
  readonly rawProviderUnit: string | undefined;
  readonly providerUnit: string;
  readonly idx: number;
  readonly normalizedPollutants: PollutantReadings;
}): PollutantDetail {
  const { spec, hourly, rawProviderUnit, providerUnit, idx, normalizedPollutants } = params;
  const rawCo = readHourlyNumber(hourly?.carbon_monoxide, idx);
  const hasConvertedMg = normalizedPollutants.coMgM3 !== null;
  const coValue = hasConvertedMg
    ? roundMetricValue(normalizedPollutants.coMgM3, 2)
    : roundMetricValue(rawCo, 2);
  return {
    key: spec.key,
    symbol: spec.symbol,
    sourceField: spec.openMeteoField,
    value: coValue,
    unit: hasConvertedMg ? 'mg/m³' : providerUnit,
    providerUnit,
    provider: 'Open-Meteo CAMS',
    measurementType: 'regional_model_estimate',
    available: coValue !== null,
    averagingPeriod: isMicrogramPerM3Unit(rawProviderUnit)
      ? 'current_hour_model (converted from µg/m³)'
      : 'current_hour_model',
  };
}

function buildSinglePollutantDetail(params: {
  readonly spec: (typeof POLLUTANT_SPECS)[number];
  readonly hourly: OpenMeteoAirResponse['hourly'];
  readonly hourlyUnits: OpenMeteoHourlyUnits | undefined;
  readonly idx: number;
  readonly waqiStation: WaqiStationReading | null;
  readonly normalizedPollutants: PollutantReadings;
}): PollutantDetail {
  const { spec, hourly, hourlyUnits, idx, waqiStation, normalizedPollutants } = params;
  const waqiVal = readWaqiOverrideValue(waqiStation, spec.waqiField);
  if (typeof waqiVal === 'number' && Number.isFinite(waqiVal)) {
    const stationLabel = waqiStation?.stationName
      ? `WAQI Ground Station (${waqiStation.stationName})`
      : 'WAQI Ground Station';
    return {
      key: spec.key,
      symbol: spec.symbol,
      sourceField: `iaqi.${spec.waqiField}`,
      value: roundMetricValue(waqiVal, 1),
      unit: 'µg/m³',
      providerUnit: 'US-EPA IAQI (inverted to µg/m³)',
      provider: stationLabel,
      measurementType: 'station_measurement',
      available: true,
      averagingPeriod: 'station_observation',
    };
  }

  const rawProviderUnit = hourlyUnits?.[spec.openMeteoField];
  const providerUnit = normalizeProviderUnit(rawProviderUnit);
  if (spec.key === 'co') {
    return buildCoPollutantDetail({
      spec,
      hourly,
      rawProviderUnit,
      providerUnit,
      idx,
      normalizedPollutants,
    });
  }

  const rounded = roundMetricValue(readHourlyNumber(hourly?.[spec.openMeteoField], idx), 1);
  return {
    key: spec.key,
    symbol: spec.symbol,
    sourceField: spec.openMeteoField,
    value: rounded,
    unit: providerUnit,
    providerUnit,
    provider: 'Open-Meteo CAMS',
    measurementType: 'regional_model_estimate',
    available: rounded !== null,
    averagingPeriod: 'current_hour_model',
  };
}

function buildPollutantDetails(params: {
  readonly hourly: OpenMeteoAirResponse['hourly'];
  readonly hourlyUnits: OpenMeteoHourlyUnits | undefined;
  readonly idx: number;
  readonly waqiStation: WaqiStationReading | null;
  readonly normalizedPollutants: PollutantReadings;
}): readonly PollutantDetail[] {
  return POLLUTANT_SPECS.map((spec) => buildSinglePollutantDetail({ ...params, spec }));
}

function deriveInversionRisk(
  windSpeedKmh: number,
  temperatureC: number,
  humidityPct: number
): WeatherSnapshot['inversionRisk'] {
  if (windSpeedKmh < 7 && (temperatureC < 22 || humidityPct > 65)) return 'high';
  if (windSpeedKmh < 12) return 'moderate';
  return 'low';
}

function buildWeatherSnapshot(
  hourly: OpenMeteoWeatherResponse['hourly'],
  idx: number
): WeatherSnapshot {
  const windValue = readHourlyNumber(hourly?.wind_speed_10m, idx);
  const humidityValue = readHourlyNumber(hourly?.relative_humidity_2m, idx);
  const temperatureValue = readHourlyNumber(hourly?.temperature_2m, idx);
  const windSpeedKmh = windValue === null ? null : Number(windValue.toFixed(1));
  const humidityPct = humidityValue === null ? null : Math.round(humidityValue);
  const temperatureC = temperatureValue === null ? null : Number(temperatureValue.toFixed(1));

  return {
    temperatureC,
    humidityPct,
    windSpeedKmh,
    inversionRisk:
      windSpeedKmh === null || temperatureC === null || humidityPct === null
        ? 'unknown'
        : deriveInversionRisk(windSpeedKmh, temperatureC, humidityPct),
  };
}

function buildHourlyForecastSlots(
  aqHourly: OpenMeteoAirResponse['hourly'],
  aqHourlyUnits: OpenMeteoHourlyUnits | undefined,
  weatherHourly: OpenMeteoWeatherResponse['hourly'],
  times: readonly string[],
  startIdx: number
): HourlyAirSlot[] {
  const slots: HourlyAirSlot[] = [];
  const endIdx = Math.min(times.length, startIdx + 24);
  for (let i = startIdx; i < endIdx; i++) {
    const isoTime = times[i];
    if (!isoTime) continue;
    const pollutants = extractPollutantsAt(aqHourly, aqHourlyUnits, i);
    let cpcb: ReturnType<typeof calculateCpcbAqi> | null = null;
    try {
      cpcb = calculateCpcbAqi(pollutants);
    } catch {
      cpcb = null;
    }
    const pm25 = pollutants.pm25;
    const windValue = readHourlyNumber(weatherHourly?.wind_speed_10m, i);
    const temperatureValue = readHourlyNumber(weatherHourly?.temperature_2m, i);
    slots.push({
      isoTime,
      hourLabel: formatHourIst(isoTime),
      aqi: cpcb?.aqi ?? null,
      pm25: pm25 === null ? null : Number(pm25.toFixed(1)),
      band: cpcb?.band ?? null,
      windSpeedKmh: windValue === null ? null : Number(windValue.toFixed(1)),
      temperatureC: temperatureValue === null ? null : Number(temperatureValue.toFixed(1)),
    });
  }
  return slots;
}

type ValidHourlyAirSlot = HourlyAirSlot & { readonly aqi: number; readonly pm25: number };

function findLowestWindowStart(hourly: readonly ValidHourlyAirSlot[]): number {
  const span = hourly.length >= 4 ? 3 : 2;
  const allCandidates = hourly.map((_, idx) => idx).filter((i) => i + span < hourly.length);
  const wakingCandidates = allCandidates.filter((idx) => {
    const hour = Number(hourly[idx]?.isoTime.split('T')[1]?.slice(0, 2) ?? '12');
    return hour >= 7 && hour <= 18;
  });
  const candidateStarts = wakingCandidates.length >= 1 ? wakingCandidates : allCandidates;

  let bestStartIdx = 0;
  let lowestAvgAqi = Number.POSITIVE_INFINITY;
  let lowestAvgPm25 = Number.POSITIVE_INFINITY;
  for (const idx of candidateStarts) {
    const s0 = hourly[idx];
    const s1 = hourly[idx + 1];
    const s2 = hourly[idx + 2];
    if (!s0 || !s1 || !s2) continue;
    const avgAqi = (s0.aqi + s1.aqi + s2.aqi) / 3;
    const avgPm = (s0.pm25 + s1.pm25 + s2.pm25) / 3;
    const betterAqi = avgAqi < lowestAvgAqi - 0.5;
    const tiedAqiLowerPm = Math.abs(avgAqi - lowestAvgAqi) <= 0.5 && avgPm < lowestAvgPm25;
    if (betterAqi || tiedAqiLowerPm) {
      lowestAvgAqi = avgAqi;
      lowestAvgPm25 = avgPm;
      bestStartIdx = idx;
    }
  }
  return bestStartIdx;
}

function buildWindowSummaries(params: {
  readonly startLabel: string;
  readonly endLabel: string;
  readonly dayLabel: string | undefined;
  readonly avgAqi: number;
  readonly reduction: number;
}): { readonly summary: string; readonly hindiSummary: string } {
  const { startLabel, endLabel, dayLabel, avgAqi, reduction } = params;
  const dayPrefixEn = dayLabel === 'Tomorrow' ? 'tomorrow ' : '';
  const dayPrefixHi = dayLabel === 'Tomorrow' ? 'कल ' : 'आज ';
  const pctPartEn =
    reduction > 0 ? `, about ${reduction}% lower forecast PM2.5 than 24h peak` : '';
  const pctPartHi = reduction > 0 ? ` (24 घंटे के पीक PM2.5 से ~${reduction}% कम)` : '';
  return {
    summary: `Lowest forecast window: ${dayPrefixEn}${startLabel}-${endLabel} (hourly screening score ${avgAqi}${pctPartEn}).`,
    hindiSummary: `${dayPrefixHi}साफ हवा और खिड़की खोलने का तुलनात्मक समय ${startLabel}-${endLabel} है (पूर्वानुमान स्तर ${avgAqi}${pctPartHi})।`,
  };
}

/**
 * Identifies the cleanest 3-hour daytime window (7 AM-9 PM IST) from verified hourly
 * forecast slots, ranking by lowest screening AQI and breaking ties on PM2.5.
 */
export function computeBestCleanAirWindow(hourly: readonly HourlyAirSlot[]): CleanAirWindow | null {
  const validSlots = hourly.filter(
    (slot): slot is ValidHourlyAirSlot => slot.aqi !== null && slot.pm25 !== null
  );
  const firstSlot = validSlots[0];
  if (!firstSlot || validSlots.length < 3) return null;

  const peakPm25 = validSlots.reduce((peak, slot) => Math.max(peak, slot.pm25), firstSlot.pm25);
  const peakAqi = validSlots.reduce((peak, slot) => Math.max(peak, slot.aqi), firstSlot.aqi);

  const bestStartIdx = findLowestWindowStart(validSlots);
  const w0 = validSlots[bestStartIdx] ?? firstSlot;
  const w1 = validSlots[bestStartIdx + 1] ?? w0;
  const w2 = validSlots[bestStartIdx + 2] ?? w1;
  const wEnd = validSlots[bestStartIdx + 3] ?? w2;
  const avgAqi = Math.round((w0.aqi + w1.aqi + w2.aqi) / 3);
  const avgPm25 = Math.round((w0.pm25 + w1.pm25 + w2.pm25) / 3);
  const reduction =
    avgAqi < peakAqi && peakPm25 > avgPm25 && peakPm25 > 0
      ? Math.min(68, Math.max(0, Math.round(((peakPm25 - avgPm25) / peakPm25) * 100)))
      : 0;

  const firstDate = firstSlot.isoTime.slice(0, 10);
  const winDate = w0.isoTime.slice(0, 10);
  const dayLabel = firstDate && winDate && firstDate !== winDate ? 'Tomorrow' : 'Today';
  const { summary, hindiSummary } = buildWindowSummaries({
    startLabel: w0.hourLabel,
    endLabel: wEnd.hourLabel,
    dayLabel,
    avgAqi,
    reduction,
  });

  return {
    startHourLabel: w0.hourLabel,
    endHourLabel: wEnd.hourLabel,
    startIsoTime: w0.isoTime,
    endIsoTime: wEnd.isoTime,
    dayLabel,
    avgAqi,
    avgPm25,
    peakPm25: Math.round(peakPm25),
    exposureReductionPct: reduction,
    summary,
    hindiSummary,
  };
}

function buildFeedUrls(lat: number, lon: number): { aqUrl: string; weatherUrl: string } {
  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', lat.toString());
  aqUrl.searchParams.set('longitude', lon.toString());
  aqUrl.searchParams.set('hourly', 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone');
  aqUrl.searchParams.set('past_hours', '24');
  aqUrl.searchParams.set('forecast_days', '2');
  aqUrl.searchParams.set('timezone', 'Asia/Kolkata');

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', lat.toString());
  weatherUrl.searchParams.set('longitude', lon.toString());
  weatherUrl.searchParams.set('hourly', 'temperature_2m,relative_humidity_2m,wind_speed_10m');
  weatherUrl.searchParams.set('past_hours', '24');
  weatherUrl.searchParams.set('forecast_days', '2');
  weatherUrl.searchParams.set('timezone', 'Asia/Kolkata');

  return { aqUrl: aqUrl.toString(), weatherUrl: weatherUrl.toString() };
}

function toIstOffsetIso(rawSlotTime: string | undefined): string | undefined {
  if (!rawSlotTime) return undefined;
  if (/[Z+]\d{2}:\d{2}$/.test(rawSlotTime) || rawSlotTime.endsWith('Z')) return rawSlotTime;
  const trimmed = rawSlotTime.slice(0, 16);
  return trimmed.length === 16 ? `${trimmed}:00+05:30` : rawSlotTime;
}

function resolveCpcbWithBasis(
  aqHourly: OpenMeteoAirResponse['hourly'],
  hourlyUnits: OpenMeteoHourlyUnits | undefined,
  currentIdx: number,
  currentPollutants: PollutantReadings,
  waqiStation: WaqiStationReading | null
): { readonly cpcb: ReturnType<typeof calculateCpcbAqi>; readonly basis: AqiCalculationBasis } {
  if (waqiStation) {
    return {
      cpcb: calculateCpcbAqi(currentPollutants),
      basis: 'station_pm_blended',
    };
  }
  const coUnit = hourlyUnits?.carbon_monoxide;
  const coSeriesMg = aqHourly?.carbon_monoxide?.map((v) =>
    convertCoToMgM3(typeof v === 'number' && Number.isFinite(v) ? v : null, coUnit)
  );
  const official = computeOfficialCpcbWindowAqi(
    {
      pm25: aqHourly?.pm2_5,
      pm10: aqHourly?.pm10,
      no2: aqHourly?.nitrogen_dioxide,
      so2: aqHourly?.sulphur_dioxide,
      coMgM3: coSeriesMg,
      o3: aqHourly?.ozone,
    },
    currentIdx
  );
  if (official) {
    return official;
  }
  return {
    cpcb: calculateCpcbAqi(currentPollutants),
    basis: 'hourly_screening',
  };
}

function buildLiveProvenance(params: {
  readonly city: CityLocation;
  readonly now: Date;
  readonly slotIso: string | undefined;
  readonly hasForecastSlots: boolean;
  readonly weatherResOk: boolean;
  readonly waqiStation: WaqiStationReading | null;
  readonly calculationBasis: AqiCalculationBasis;
}): AirQualityAssessment['provenance'] {
  const {
    city,
    now,
    slotIso,
    hasForecastSlots,
    weatherResOk,
    waqiStation,
    calculationBasis,
  } = params;
  const forecastRunAtIso = hasForecastSlots ? toIstOffsetIso(slotIso) : undefined;
  const extraNotes: string[] = [];
  if (calculationBasis === 'hourly_screening') {
    extraNotes.push(
      'Fewer than 16 past hourly samples or 3 pollutants were available; score is an hourly screening value rather than a 24-hour CPCB bulletin.'
    );
  } else if (calculationBasis === 'cpcb_24h_official') {
    extraNotes.push(
      'AQI follows CPCB 24h (PM/NO2/SO2) and 8h (CO/O3) rolling windows over regional atmospheric model output.'
    );
  }
  if (!weatherResOk) {
    extraNotes.push(
      'Weather forecast feed was unavailable; temperature, humidity, and wind are marked unavailable.'
    );
  }

  if (waqiStation) {
    return {
      kind: 'measured',
      freshness: 'fresh',
      isMeasured: true,
      calculationBasis,
      provider: 'WAQI Ground Station + Open-Meteo CAMS',
      stationName: waqiStation.stationName,
      stationDistanceKm: waqiStation.distanceKm,
      observedAtIso: waqiStation.observedAtIso ?? toIstOffsetIso(slotIso),
      forecastRunAtIso,
      fetchedAtIso: now.toISOString(),
      locationResolution: 'station',
      limitations: [
        'WAQI US-EPA PM sub-indices are inverted to estimated ug/m3 for CPCB comparability; gases and 24-hour curves remain Open-Meteo CAMS atmospheric estimates.',
        ...extraNotes,
      ],
    };
  }
  return {
    kind: 'model_estimate',
    freshness: 'fresh',
    isMeasured: false,
    calculationBasis,
    provider: 'Open-Meteo CAMS',
    observedAtIso: toIstOffsetIso(slotIso),
    forecastRunAtIso,
    fetchedAtIso: now.toISOString(),
    locationResolution: city.isGeolocated ? 'coordinate_model' : 'city_model',
    limitations: [
      'Air-quality values are regional atmospheric model estimates, not physical monitoring station sensors.',
      ...extraNotes,
    ],
  };
}

function assembleAssessment(
  city: CityLocation,
  aqJson: OpenMeteoAirResponse,
  weatherJson: OpenMeteoWeatherResponse,
  weatherResOk: boolean,
  waqiStation: WaqiStationReading | null
): AirQualityAssessment {
  const times = aqJson.hourly?.time ?? [];
  if (times.length === 0) {
    throw new Error('Air quality feed returned empty hourly data.');
  }

  const currentIdx = getCurrentIstIndex(times);
  const currentPollutants = extractPollutantsAt(
    aqJson.hourly,
    aqJson.hourly_units,
    currentIdx,
    waqiStation
  );
  const { cpcb, basis } = resolveCpcbWithBasis(
    aqJson.hourly,
    aqJson.hourly_units,
    currentIdx,
    currentPollutants,
    waqiStation
  );
  const normalizedPollutants: PollutantReadings = {
    pm25: roundMetricValue(currentPollutants.pm25, 1),
    pm10: roundMetricValue(currentPollutants.pm10, 1),
    no2: roundMetricValue(currentPollutants.no2, 1),
    so2: roundMetricValue(currentPollutants.so2, 1),
    coMgM3: roundMetricValue(currentPollutants.coMgM3, 2),
    o3: roundMetricValue(currentPollutants.o3, 1),
  };
  const pollutantDetails = buildPollutantDetails({
    hourly: aqJson.hourly,
    hourlyUnits: aqJson.hourly_units,
    idx: currentIdx,
    waqiStation,
    normalizedPollutants,
  });
  const hourly24h = buildHourlyForecastSlots(
    aqJson.hourly,
    aqJson.hourly_units,
    weatherJson.hourly,
    times,
    currentIdx
  );
  const now = new Date();
  const updatedAtLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  return {
    city,
    timezone: aqJson.timezone ?? 'Asia/Kolkata',
    updatedAtIso: now.toISOString(),
    updatedAtLabel: `${updatedAtLabel} IST`,
    dataSourceLabel: waqiStation
      ? `Station PM & regional model (${waqiStation.stationName ?? city.name})`
      : 'Regional atmospheric model (Open-Meteo CAMS) · India scale',
    isCachedFallback: false,
    cpcb,
    pollutants: normalizedPollutants,
    pollutantDetails,
    weather: buildWeatherSnapshot(weatherJson.hourly, currentIdx),
    hourly24h,
    bestWindow: computeBestCleanAirWindow(hourly24h),
    provenance: buildLiveProvenance({
      city,
      now,
      slotIso: times[currentIdx],
      hasForecastSlots: hourly24h.some((slot) => slot.aqi !== null),
      weatherResOk,
      waqiStation,
      calculationBasis: basis,
    }),
  };
}

/**
 * Fetches live regional pollutant readings, weather metrics, optional WAQI station
 * observations, CPCB NAQI scores, and a deterministic 24-hour clean-air window.
 */
export async function fetchAirQualityAssessment(
  city: CityLocation
): Promise<AirQualityAssessment> {
  const cacheKey = `${city.id}:${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
  const cached = telemetryCache.getFresh(cacheKey);
  if (cached) return cached;

  const { aqUrl, weatherUrl } = buildFeedUrls(city.latitude, city.longitude);

  try {
    const [aqRes, weatherRes, waqiStation] = await Promise.all([
      fetch(aqUrl, { signal: AbortSignal.timeout(SERVER_CONFIG.telemetryTimeoutMs) }),
      fetch(weatherUrl, { signal: AbortSignal.timeout(SERVER_CONFIG.telemetryTimeoutMs) }),
      fetchOptionalWaqiGroundStation(city.latitude, city.longitude),
    ]);

    if (!aqRes.ok) {
      throw new Error(`Air quality feed returned HTTP ${aqRes.status}`);
    }

    const aqJson = (await aqRes.json()) as OpenMeteoAirResponse;
    const weatherJson = weatherRes.ok
      ? ((await weatherRes.json()) as OpenMeteoWeatherResponse)
      : { hourly: undefined };

    const assessment = assembleAssessment(city, aqJson, weatherJson, weatherRes.ok, waqiStation);
    telemetryCache.set(cacheKey, assessment);
    return assessment;
  } catch (err) {
    const staleFallback = telemetryCache.getStaleFallback(cacheKey);
    if (staleFallback) {
      const ageMs = Math.max(0, Date.now() - Date.parse(staleFallback.updatedAtIso));
      if (!Number.isFinite(ageMs) || ageMs > SERVER_CONFIG.telemetryMaxStaleAgeMs) {
        throw err;
      }
      return {
        ...staleFallback,
        isCachedFallback: true,
        dataSourceLabel: 'Outdated cached air estimate (reconnect required)',
        provenance: {
          ...(staleFallback.provenance ?? {
            kind: 'model_estimate' as const,
            freshness: 'fresh' as const,
            provider: 'Open-Meteo CAMS',
            locationResolution: 'coordinate_model' as const,
            limitations: [],
          }),
          kind: 'stale',
          freshness: 'stale',
          isMeasured: false,
          fetchedAtIso: staleFallback.updatedAtIso,
          ageMinutes: Math.max(1, Math.round(ageMs / 60_000)),
          limitations: [
            ...(staleFallback.provenance?.limitations ?? []),
            'Upstream refresh failed; displaying time-bounded cached estimate only. Do not treat as current.',
          ],
        },
      };
    }
    throw err;
  }
}

/** Clears cached telemetry entries (used in unit tests). */
export function clearTelemetryCacheForTest(): void {
  telemetryCache.clear();
}
