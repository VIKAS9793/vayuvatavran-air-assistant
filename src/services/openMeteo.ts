import type {
  AirQualityAssessment,
  CityLocation,
  CleanAirWindow,
  HourlyAirSlot,
  PollutantReadings,
  WeatherSnapshot,
} from '@/types/airQuality';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { TtlBoundedCache } from '@/utils/boundedCache';
import {
  fetchOptionalWaqiGroundStation,
  type WaqiStationReading,
} from '@/services/indiaGeocoding';

export { reverseGeocodeIndiaLocality, searchIndianCities } from '@/services/indiaGeocoding';

const CACHE_TTL_MS = 15 * 60 * 1000;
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
): number {
  if (!arr || arr.length === 0) return 0;
  const direct = arr[idx];
  if (typeof direct === 'number' && Number.isFinite(direct)) return direct;

  for (let offset = 1; offset <= 8; offset++) {
    const prev = arr[idx - offset];
    if (typeof prev === 'number' && Number.isFinite(prev)) return prev;
    const next = arr[idx + offset];
    if (typeof next === 'number' && Number.isFinite(next)) return next;
  }
  return 0;
}

function extractPollutantsAt(
  hourly: OpenMeteoAirResponse['hourly'],
  idx: number,
  waqiOverride?: WaqiStationReading | null
): PollutantReadings {
  const pm25 =
    typeof waqiOverride?.pm25 === 'number' && Number.isFinite(waqiOverride.pm25)
      ? waqiOverride.pm25
      : readNearestValidVal(hourly?.pm2_5, idx);
  const pm10 =
    typeof waqiOverride?.pm10 === 'number' && Number.isFinite(waqiOverride.pm10)
      ? waqiOverride.pm10
      : readNearestValidVal(hourly?.pm10, idx);

  return {
    pm25,
    pm10,
    no2: readNearestValidVal(hourly?.nitrogen_dioxide, idx),
    so2: readNearestValidVal(hourly?.sulphur_dioxide, idx),
    coMgM3: readNearestValidVal(hourly?.carbon_monoxide, idx) / 1000,
    o3: readNearestValidVal(hourly?.ozone, idx),
  };
}

function buildWeatherSnapshot(
  hourly: OpenMeteoWeatherResponse['hourly'],
  idx: number
): WeatherSnapshot {
  const windSpeedKmh = Number(readNearestValidVal(hourly?.wind_speed_10m, idx).toFixed(1));
  const humidityPct = Math.round(readNearestValidVal(hourly?.relative_humidity_2m, idx));
  const temperatureC = Number(readNearestValidVal(hourly?.temperature_2m, idx).toFixed(1));
  const inversionRisk: WeatherSnapshot['inversionRisk'] =
    windSpeedKmh < 7 && (temperatureC < 22 || humidityPct > 65)
      ? 'high'
      : windSpeedKmh < 12
      ? 'moderate'
      : 'low';

  return { temperatureC, humidityPct, windSpeedKmh, inversionRisk };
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
    const isoTime = times[i]!;
    const pollutants = extractPollutantsAt(aqHourly, i);
    const cpcb = calculateCpcbAqi(pollutants);
    slots.push({
      isoTime,
      hourLabel: formatHourIst(isoTime),
      aqi: cpcb.aqi,
      pm25: Number(pollutants.pm25.toFixed(1)),
      band: cpcb.band,
      windSpeedKmh: Number(readNearestValidVal(weatherHourly?.wind_speed_10m, i).toFixed(1)),
      temperatureC: Number(readNearestValidVal(weatherHourly?.temperature_2m, i).toFixed(1)),
    });
  }
  return slots;
}

/**
 * Identifies today's cleanest 3-hour daytime window (preferring waking hours 7 AM-9 PM)
 * and calculates peak-vs-window exposure reduction percentage deterministically.
 */
export function computeBestCleanAirWindow(hourly: readonly HourlyAirSlot[]): CleanAirWindow {
  if (hourly.length === 0) {
    throw new Error('Hourly forecast data is missing for clean-air window calculation.');
  }

  let peakPm25 = hourly[0]!.pm25;
  for (const slot of hourly) {
    if (slot.pm25 > peakPm25) peakPm25 = slot.pm25;
  }

  const wakingIndices = hourly
    .map((slot, idx) => ({ hour: Number(slot.isoTime.split('T')[1]?.slice(0, 2) ?? '12'), idx }))
    .filter(({ hour }) => hour >= 7 && hour <= 21)
    .map(({ idx }) => idx);

  const candidateStarts =
    wakingIndices.length >= 3
      ? wakingIndices.filter((i) => i + 2 < hourly.length)
      : hourly.map((_, i) => i).filter((i) => i + 2 < hourly.length);

  let bestStartIdx = 0;
  let lowestAvgPm25 = Number.POSITIVE_INFINITY;
  for (const idx of candidateStarts) {
    const avgPm = (hourly[idx]!.pm25 + hourly[idx + 1]!.pm25 + hourly[idx + 2]!.pm25) / 3;
    if (avgPm < lowestAvgPm25) {
      lowestAvgPm25 = avgPm;
      bestStartIdx = idx;
    }
  }

  const w0 = hourly[bestStartIdx]!;
  const w1 = hourly[bestStartIdx + 1] ?? w0;
  const w2 = hourly[bestStartIdx + 2] ?? w1;
  const wEnd = hourly[bestStartIdx + 3] ?? w2;
  const avgAqi = Math.round((w0.aqi + w1.aqi + w2.aqi) / 3);
  const avgPm25 = Math.round((w0.pm25 + w1.pm25 + w2.pm25) / 3);
  const reduction =
    peakPm25 > 0 ? Math.min(68, Math.max(8, Math.round(((peakPm25 - avgPm25) / peakPm25) * 100))) : 15;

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

/**
 * Fetches live regional pollutant readings, weather metrics, optional WAQI station
 * observations, CPCB NAQI scores, and a deterministic 24-hour clean-air window.
 */
export async function fetchAirQualityAssessment(
  city: CityLocation
): Promise<AirQualityAssessment> {
  const cacheKey = `${city.id}:${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
  const cached = telemetryCache.getFresh(cacheKey);
  if (cached) {
    return cached;
  }

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', city.latitude.toString());
  aqUrl.searchParams.set('longitude', city.longitude.toString());
  aqUrl.searchParams.set('hourly', 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone');
  aqUrl.searchParams.set('past_hours', '24');
  aqUrl.searchParams.set('forecast_days', '2');
  aqUrl.searchParams.set('timezone', 'Asia/Kolkata');

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', city.latitude.toString());
  weatherUrl.searchParams.set('longitude', city.longitude.toString());
  weatherUrl.searchParams.set('hourly', 'temperature_2m,relative_humidity_2m,wind_speed_10m');
  weatherUrl.searchParams.set('past_hours', '24');
  weatherUrl.searchParams.set('forecast_days', '2');
  weatherUrl.searchParams.set('timezone', 'Asia/Kolkata');

  try {
    const [aqRes, weatherRes, waqiStation] = await Promise.all([
      fetch(aqUrl.toString(), { signal: AbortSignal.timeout(8000) }),
      fetch(weatherUrl.toString(), { signal: AbortSignal.timeout(8000) }),
      fetchOptionalWaqiGroundStation(city.latitude, city.longitude),
    ]);

    if (!aqRes.ok) {
      throw new Error(`Air quality feed returned HTTP ${aqRes.status}`);
    }

    const aqJson = (await aqRes.json()) as OpenMeteoAirResponse;
    const weatherJson = weatherRes.ok
      ? ((await weatherRes.json()) as OpenMeteoWeatherResponse)
      : { hourly: undefined };

    const times = aqJson.hourly?.time ?? [];
    if (times.length === 0) {
      throw new Error('Air quality feed returned empty hourly data.');
    }

    const currentIdx = getCurrentIstIndex(times);
    const currentPollutants = extractPollutantsAt(aqJson.hourly, currentIdx, waqiStation);
    const cpcb = calculateCpcbAqi(currentPollutants);
    const weather = buildWeatherSnapshot(weatherJson.hourly, currentIdx);
    const hourly24h = buildHourlyForecastSlots(aqJson.hourly, weatherJson.hourly, times, currentIdx);
    const bestWindow = computeBestCleanAirWindow(hourly24h);
    const now = new Date();
    const updatedAtLabel = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(now);

    const assessment: AirQualityAssessment = {
      city,
      updatedAtIso: now.toISOString(),
      updatedAtLabel: `${updatedAtLabel} IST`,
      dataSourceLabel: waqiStation
        ? `Live local station & forecast (${waqiStation.stationName ?? city.name})`
        : 'Live local air check · Official India scale',
      isCachedFallback: false,
      cpcb,
      pollutants: {
        pm25: Number(currentPollutants.pm25.toFixed(1)),
        pm10: Number(currentPollutants.pm10.toFixed(1)),
        no2: Number(currentPollutants.no2.toFixed(1)),
        so2: Number(currentPollutants.so2.toFixed(1)),
        coMgM3: Number(currentPollutants.coMgM3.toFixed(2)),
        o3: Number(currentPollutants.o3.toFixed(1)),
      },
      weather,
      hourly24h,
      bestWindow,
    };

    telemetryCache.set(cacheKey, assessment);
    return assessment;
  } catch (err) {
    const staleFallback = telemetryCache.getStaleFallback(cacheKey);
    if (staleFallback) {
      return {
        ...staleFallback,
        isCachedFallback: true,
        dataSourceLabel: 'Recent local air check (saved briefly while reconnecting)',
      };
    }
    throw err;
  }
}

/** Clears cached telemetry entries (used in unit tests). */
export function clearTelemetryCacheForTest(): void {
  telemetryCache.clear();
}
