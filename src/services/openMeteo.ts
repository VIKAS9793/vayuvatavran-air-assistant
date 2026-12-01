import type {
  AirQualityAssessment,
  CityLocation,
  CleanAirWindow,
  HourlyAirSlot,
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

export { reverseGeocodeIndiaLocality, searchIndianCities } from '@/services/indiaGeocoding';

const CACHE_TTL_MS = SERVER_CONFIG.telemetryCacheTtlMs;
const MAX_CACHE_ENTRIES = 100;

const telemetryCache = new TtlBoundedCache<string, AirQualityAssessment>(
  MAX_CACHE_ENTRIES,
  CACHE_TTL_MS
);

interface OpenMeteoAirResponse {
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

function readNearestValidVal(
  arr: readonly (number | null)[] | undefined,
  idx: number
): number | null {
  if (!arr || arr.length === 0) return null;
  const direct = arr[idx];
  if (typeof direct === 'number' && Number.isFinite(direct)) return direct;

  for (let offset = 1; offset <= 8; offset++) {
    const prev = arr[idx - offset];
    if (typeof prev === 'number' && Number.isFinite(prev)) return prev;
    const next = arr[idx + offset];
    if (typeof next === 'number' && Number.isFinite(next)) return next;
  }
  return null;
}

function pickParticulate(
  overrideVal: number | undefined,
  series: readonly (number | null)[] | undefined,
  idx: number
): number | null {
  if (typeof overrideVal === 'number' && Number.isFinite(overrideVal)) {
    return overrideVal;
  }
  return readNearestValidVal(series, idx);
}

function extractPollutantsAt(
  hourly: OpenMeteoAirResponse['hourly'],
  idx: number,
  waqiOverride?: WaqiStationReading | null
): PollutantReadings {
  return {
    pm25: pickParticulate(waqiOverride?.pm25, hourly?.pm2_5, idx),
    pm10: pickParticulate(waqiOverride?.pm10, hourly?.pm10, idx),
    no2: readNearestValidVal(hourly?.nitrogen_dioxide, idx),
    so2: readNearestValidVal(hourly?.sulphur_dioxide, idx),
    coMgM3: (() => {
      const carbonMonoxide = readNearestValidVal(hourly?.carbon_monoxide, idx);
      return carbonMonoxide === null ? null : carbonMonoxide / 1000;
    })(),
    o3: readNearestValidVal(hourly?.ozone, idx),
  };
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
  const windValue = readNearestValidVal(hourly?.wind_speed_10m, idx);
  const humidityValue = readNearestValidVal(hourly?.relative_humidity_2m, idx);
  const temperatureValue = readNearestValidVal(hourly?.temperature_2m, idx);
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
  weatherHourly: OpenMeteoWeatherResponse['hourly'],
  times: readonly string[],
  startIdx: number
): HourlyAirSlot[] {
  const slots: HourlyAirSlot[] = [];
  const endIdx = Math.min(times.length, startIdx + 24);
  for (let i = startIdx; i < endIdx; i++) {
    const isoTime = times[i];
    if (!isoTime) continue;
    const pollutants = extractPollutantsAt(aqHourly, i);
    let cpcb: ReturnType<typeof calculateCpcbAqi> | null = null;
    try {
      cpcb = calculateCpcbAqi(pollutants);
    } catch {
      cpcb = null;
    }
    const pm25 = pollutants.pm25;
    const windValue = readNearestValidVal(weatherHourly?.wind_speed_10m, i);
    const temperatureValue = readNearestValidVal(weatherHourly?.temperature_2m, i);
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

function findLowestPmWindowStart(hourly: readonly ValidHourlyAirSlot[]): number {
  const validIndices = hourly.map((_, idx) => idx);
  const wakingIndices = validIndices
    .map((idx) => ({
      hour: Number(hourly[idx]?.isoTime.split('T')[1]?.slice(0, 2) ?? '12'),
      idx,
    }))
    .filter(({ hour }) => hour >= 7 && hour <= 21)
    .map(({ idx }) => idx);

  const rawCandidates =
    wakingIndices.length >= 3 ? wakingIndices : validIndices;
  const candidateStarts = rawCandidates.filter((i) => i + 2 < hourly.length);

  let bestStartIdx = 0;
  let lowestAvgPm25 = Number.POSITIVE_INFINITY;
  for (const idx of candidateStarts) {
    const s0 = hourly[idx];
    const s1 = hourly[idx + 1];
    const s2 = hourly[idx + 2];
    if (!s0 || !s1 || !s2) continue;
    const avgPm = (s0.pm25 + s1.pm25 + s2.pm25) / 3;
    if (avgPm < lowestAvgPm25) {
      lowestAvgPm25 = avgPm;
      bestStartIdx = idx;
    }
  }
  return bestStartIdx;
}

/**
 * Identifies today's cleanest 3-hour daytime window (preferring waking hours 7 AM-9 PM)
 * and calculates peak-vs-window exposure reduction percentage deterministically.
 */
export function computeBestCleanAirWindow(hourly: readonly HourlyAirSlot[]): CleanAirWindow | null {
  const validSlots = hourly.filter(
    (slot): slot is ValidHourlyAirSlot =>
      slot.aqi !== null && slot.pm25 !== null
  );
  const firstSlot = validSlots[0];
  if (!firstSlot || validSlots.length < 3) return null;

  const peakPm25 = validSlots.reduce(
    (peak, slot) => Math.max(peak, slot.pm25),
    firstSlot.pm25
  );

  const bestStartIdx = findLowestPmWindowStart(validSlots);
  const w0 = validSlots[bestStartIdx] ?? firstSlot;
  const w1 = validSlots[bestStartIdx + 1] ?? w0;
  const w2 = validSlots[bestStartIdx + 2] ?? w1;
  const wEnd = validSlots[bestStartIdx + 3] ?? w2;
  const avgAqi = Math.round((w0.aqi + w1.aqi + w2.aqi) / 3);
  const avgPm25 = Math.round((w0.pm25 + w1.pm25 + w2.pm25) / 3);
  const reduction = peakPm25 > 0
    ? Math.min(68, Math.max(0, Math.round(((peakPm25 - avgPm25) / peakPm25) * 100)))
    : 0;

  return {
    startHourLabel: w0.hourLabel,
    endHourLabel: wEnd.hourLabel,
    avgAqi,
    avgPm25,
    peakPm25: Math.round(peakPm25),
    exposureReductionPct: reduction,
    summary: `Cleaner breeze window: ${w0.hourLabel}-${wEnd.hourLabel} (expected score ${avgAqi}, about ${reduction}% fresher than peak haze hours).`,
    hindiSummary: `आज साफ हवा और खिड़की खोलने का सबसे अच्छा समय ${w0.hourLabel}-${wEnd.hourLabel} है (पीक धुंध से ~${reduction}% बेहतर)।`,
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
  const coSeriesMg = aqHourly?.carbon_monoxide?.map((v) =>
    typeof v === 'number' && Number.isFinite(v) ? v / 1000 : null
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
  const currentPollutants = extractPollutantsAt(aqJson.hourly, currentIdx, waqiStation);
  const { cpcb, basis } = resolveCpcbWithBasis(
    aqJson.hourly,
    currentIdx,
    currentPollutants,
    waqiStation
  );
  const hourly24h = buildHourlyForecastSlots(aqJson.hourly, weatherJson.hourly, times, currentIdx);
  const now = new Date();
  const updatedAtLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  return {
    city,
    updatedAtIso: now.toISOString(),
    updatedAtLabel: `${updatedAtLabel} IST`,
    dataSourceLabel: waqiStation
      ? `Station PM & regional model (${waqiStation.stationName ?? city.name})`
      : 'Regional atmospheric model (Open-Meteo CAMS) · India scale',
    isCachedFallback: false,
    cpcb,
    pollutants: {
      pm25: currentPollutants.pm25 === null ? null : Number(currentPollutants.pm25.toFixed(1)),
      pm10: currentPollutants.pm10 === null ? null : Number(currentPollutants.pm10.toFixed(1)),
      no2: currentPollutants.no2 === null ? null : Number(currentPollutants.no2.toFixed(1)),
      so2: currentPollutants.so2 === null ? null : Number(currentPollutants.so2.toFixed(1)),
      coMgM3:
        currentPollutants.coMgM3 === null ? null : Number(currentPollutants.coMgM3.toFixed(2)),
      o3: currentPollutants.o3 === null ? null : Number(currentPollutants.o3.toFixed(1)),
    },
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
