import type {
  AirQualityAssessment,
  CityLocation,
  CleanAirWindow,
  HourlyAirSlot,
  PollutantReadings,
  WeatherSnapshot,
} from '@/types/airQuality';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { inferLandmarkKey, isWithinIndiaBounds } from '@/data/indianCities';

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry<T> {
  readonly data: T;
  readonly expiresAt: number;
}

const telemetryCache = new Map<string, CacheEntry<AirQualityAssessment>>();
const geocodeCache = new Map<string, CacheEntry<readonly CityLocation[]>>();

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

interface OpenMeteoGeocodeResponse {
  readonly results?: readonly {
    readonly id: number;
    readonly name: string;
    readonly admin1?: string;
    readonly country_code?: string;
    readonly latitude: number;
    readonly longitude: number;
  }[];
}

interface BigDataCloudReverseResponse {
  readonly city?: string;
  readonly locality?: string;
  readonly principalSubdivision?: string;
  readonly countryCode?: string;
}

interface WaqiGeoResponse {
  readonly status?: string;
  readonly data?: {
    readonly city?: { readonly name?: string };
    readonly iaqi?: {
      readonly pm25?: { readonly v?: number };
      readonly pm10?: { readonly v?: number };
      readonly no2?: { readonly v?: number };
      readonly so2?: { readonly v?: number };
      readonly o3?: { readonly v?: number };
    };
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
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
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

export function computeBestCleanAirWindow(hourly: readonly HourlyAirSlot[]): CleanAirWindow {
  if (hourly.length === 0) {
    throw new Error('Hourly forecast data is missing for clean-air window calculation.');
  }

  let peakPm25 = hourly[0]!.pm25;
  for (const slot of hourly) {
    if (slot.pm25 > peakPm25) peakPm25 = slot.pm25;
  }

  const wakingIndices: number[] = [];
  hourly.forEach((slot, idx) => {
    const hourNum = Number(slot.isoTime.split('T')[1]?.slice(0, 2) ?? '12');
    if (hourNum >= 7 && hourNum <= 21) {
      wakingIndices.push(idx);
    }
  });

  let bestStartIdx = 0;
  let lowestAvgPm25 = Number.POSITIVE_INFINITY;

  const candidateStarts =
    wakingIndices.length >= 3
      ? wakingIndices.filter((i) => i + 2 < hourly.length)
      : hourly.map((_, i) => i).filter((i) => i + 2 < hourly.length);

  for (const idx of candidateStarts) {
    const s0 = hourly[idx]!;
    const s1 = hourly[idx + 1]!;
    const s2 = hourly[idx + 2]!;
    const avgPm = (s0.pm25 + s1.pm25 + s2.pm25) / 3;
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

function setBoundedCache<K, V>(map: Map<K, CacheEntry<V>>, key: K, data: V): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

/**
 * Resolves GPS coordinates strictly inside India to real Indian city & state names.
 * Returns null if coordinates are outside India.
 */
export async function reverseGeocodeIndiaLocality(
  lat: number,
  lon: number
): Promise<{ name: string; state: string } | null> {
  if (!isWithinIndiaBounds(lat, lon)) {
    return null;
  }

  try {
    const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    url.searchParams.set('latitude', lat.toString());
    url.searchParams.set('longitude', lon.toString());
    url.searchParams.set('localityLanguage', 'en');

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return { name: 'Current Location', state: 'India' };

    const data = (await res.json()) as BigDataCloudReverseResponse;
    if (data.countryCode && data.countryCode !== 'IN') {
      return null;
    }

    const city = data.city?.trim() || data.locality?.trim() || 'Current Location';
    const locality = data.locality?.trim();
    const displayName =
      locality && locality !== city && !city.includes(locality)
        ? `${locality}, ${city}`
        : city;

    return {
      name: displayName,
      state: data.principalSubdivision?.trim() || 'India',
    };
  } catch {
    return { name: 'Current Location', state: 'India' };
  }
}

async function fetchOptionalWaqiGroundStation(
  lat: number,
  lon: number
): Promise<{ pm25?: number; pm10?: number; stationName?: string } | null> {
  const token = process.env.WAQI_TOKEN?.trim();
  if (!token || token.length < 8) return null;

  try {
    const res = await fetch(
      `https://api.waqi.info/feed/geo:${lat.toFixed(4)};${lon.toFixed(4)}/?token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as WaqiGeoResponse;
    if (json.status !== 'ok' || !json.data?.iaqi) return null;

    return {
      pm25: json.data.iaqi.pm25?.v,
      pm10: json.data.iaqi.pm10?.v,
      stationName: json.data.city?.name,
    };
  } catch {
    return null;
  }
}

export async function searchIndianCities(query: string): Promise<readonly CityLocation[]> {
  const normalized = query.trim().toLowerCase();
  if (normalized.length < 2) return [];

  const cached = geocodeCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', query.trim());
  url.searchParams.set('count', '15');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
  });

  if (!response.ok) {
    throw new Error(`City search service responded with status ${response.status}`);
  }

  const json = (await response.json()) as OpenMeteoGeocodeResponse;
  const seen = new Set<string>();
  const indianOnly = (json.results ?? [])
    .filter((item) => item.country_code === 'IN' && isWithinIndiaBounds(item.latitude, item.longitude))
    .filter((item) => {
      const key = `${item.name.toLowerCase()}|${(item.admin1 ?? '').toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6)
    .map((item): CityLocation => ({
      id: `geo-${item.id}`,
      name: item.name,
      hindiName: item.name,
      state: item.admin1 ?? 'India',
      latitude: Number(item.latitude.toFixed(4)),
      longitude: Number(item.longitude.toFixed(4)),
      landmarkKey: inferLandmarkKey(item.name, item.admin1 ?? ''),
    }));

  setBoundedCache(geocodeCache, normalized, indianOnly);
  return indianOnly;
}

export async function fetchAirQualityAssessment(
  city: CityLocation
): Promise<AirQualityAssessment> {
  const cacheKey = `${city.id}:${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
  const cached = telemetryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', city.latitude.toString());
  aqUrl.searchParams.set('longitude', city.longitude.toString());
  aqUrl.searchParams.set(
    'hourly',
    'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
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

    const pm25Live =
      typeof waqiStation?.pm25 === 'number' && Number.isFinite(waqiStation.pm25)
        ? waqiStation.pm25
        : readNearestValidVal(aqJson.hourly?.pm2_5, currentIdx);
    const pm10Live =
      typeof waqiStation?.pm10 === 'number' && Number.isFinite(waqiStation.pm10)
        ? waqiStation.pm10
        : readNearestValidVal(aqJson.hourly?.pm10, currentIdx);

    const currentPollutants: PollutantReadings = {
      pm25: pm25Live,
      pm10: pm10Live,
      no2: readNearestValidVal(aqJson.hourly?.nitrogen_dioxide, currentIdx),
      so2: readNearestValidVal(aqJson.hourly?.sulphur_dioxide, currentIdx),
      coMgM3: readNearestValidVal(aqJson.hourly?.carbon_monoxide, currentIdx) / 1000,
      o3: readNearestValidVal(aqJson.hourly?.ozone, currentIdx),
    };

    const cpcb = calculateCpcbAqi(currentPollutants);
    const windSpeedKmh = Number(
      readNearestValidVal(weatherJson.hourly?.wind_speed_10m, currentIdx).toFixed(1)
    );
    const humidityPct = Math.round(
      readNearestValidVal(weatherJson.hourly?.relative_humidity_2m, currentIdx)
    );
    const temperatureC = Number(
      readNearestValidVal(weatherJson.hourly?.temperature_2m, currentIdx).toFixed(1)
    );

    const inversionRisk: WeatherSnapshot['inversionRisk'] =
      windSpeedKmh < 7 && (temperatureC < 22 || humidityPct > 65)
        ? 'high'
        : windSpeedKmh < 12
        ? 'moderate'
        : 'low';

    const hourly24h: HourlyAirSlot[] = [];
    const endIdx = Math.min(times.length, currentIdx + 24);
    for (let i = currentIdx; i < endIdx; i++) {
      const isoTime = times[i]!;
      const slotPollutants: PollutantReadings = {
        pm25: readNearestValidVal(aqJson.hourly?.pm2_5, i),
        pm10: readNearestValidVal(aqJson.hourly?.pm10, i),
        no2: readNearestValidVal(aqJson.hourly?.nitrogen_dioxide, i),
        so2: readNearestValidVal(aqJson.hourly?.sulphur_dioxide, i),
        coMgM3: readNearestValidVal(aqJson.hourly?.carbon_monoxide, i) / 1000,
        o3: readNearestValidVal(aqJson.hourly?.ozone, i),
      };
      const slotCpcb = calculateCpcbAqi(slotPollutants);
      hourly24h.push({
        isoTime,
        hourLabel: formatHourIst(isoTime),
        aqi: slotCpcb.aqi,
        pm25: Number(slotPollutants.pm25.toFixed(1)),
        band: slotCpcb.band,
        windSpeedKmh: Number(
          readNearestValidVal(weatherJson.hourly?.wind_speed_10m, i).toFixed(1)
        ),
        temperatureC: Number(
          readNearestValidVal(weatherJson.hourly?.temperature_2m, i).toFixed(1)
        ),
      });
    }

    const bestWindow = computeBestCleanAirWindow(hourly24h);
    const now = new Date();
    const updatedAtLabel = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(now);

    const dataSourceLabel = waqiStation
      ? `Live local station & forecast (${waqiStation.stationName ?? city.name})`
      : 'Live local air check · Official India scale';

    const assessment: AirQualityAssessment = {
      city,
      updatedAtIso: now.toISOString(),
      updatedAtLabel: `${updatedAtLabel} IST`,
      dataSourceLabel,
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
      weather: {
        temperatureC,
        humidityPct,
        windSpeedKmh,
        inversionRisk,
      },
      hourly24h,
      bestWindow,
    };

    setBoundedCache(telemetryCache, cacheKey, assessment);
    return assessment;
  } catch (err) {
    if (cached) {
      return {
        ...cached.data,
        isCachedFallback: true,
        dataSourceLabel: 'Recent local air check (saved briefly while reconnecting)',
      };
    }
    throw err;
  }
}
