import type { CityLocation } from '@/types/airQuality';
import { inferLandmarkKey, isWithinIndiaBounds } from '@/data/indianCities';
import { TtlBoundedCache } from '@/utils/boundedCache';
import { invertWaqiUsEpaSubIndexToUgM3 } from '@/utils/cpcbAqi';

const GEOCODE_CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_GEOCODE_CACHE_ENTRIES = 100;

const geocodeCache = new TtlBoundedCache<string, readonly CityLocation[]>(
  MAX_GEOCODE_CACHE_ENTRIES,
  GEOCODE_CACHE_TTL_MS
);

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
    readonly city?: {
      readonly name?: string;
      readonly geo?: readonly [number, number];
    };
    readonly time?: { readonly iso?: string };
    readonly iaqi?: {
      readonly pm25?: { readonly v?: number };
      readonly pm10?: { readonly v?: number };
    };
  };
}

export interface WaqiStationReading {
  readonly pm25?: number;
  readonly pm10?: number;
  readonly stationName?: string;
  readonly observedAtIso?: string;
  readonly distanceKm?: number;
}

const MAX_WAQI_OBSERVATION_AGE_MS = 3 * 60 * 60 * 1000;
const MAX_WAQI_DISTANCE_KM = 35;

/**
 * Computes geodesic distance (km) via the Haversine formula so distant monitors
 * outside a local urban airshed are never misrepresented as nearby readings.
 */
export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function parseReverseGeocodeResult(
  data: BigDataCloudReverseResponse
): { name: string; state: string } | null {
  if (data.countryCode && data.countryCode !== 'IN') {
    return null;
  }
  const city = data.city?.trim() || data.locality?.trim() || 'Current Location';
  const locality = data.locality?.trim();
  const shouldPrefix = Boolean(locality && locality !== city && !city.includes(locality));
  return {
    name: shouldPrefix ? `${locality}, ${city}` : city,
    state: data.principalSubdivision?.trim() || 'India',
  };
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
    return parseReverseGeocodeResult(data);
  } catch {
    return { name: 'Current Location', state: 'India' };
  }
}

/**
 * Searches Open-Meteo geocoding strictly confined to Indian towns and cities (`country_code === 'IN'`).
 */
export async function searchIndianCities(query: string): Promise<readonly CityLocation[]> {
  const normalized = query.trim().toLowerCase();
  if (normalized.length < 2) return [];

  const cached = geocodeCache.getFresh(normalized);
  if (cached) {
    return cached;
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

  geocodeCache.set(normalized, indianOnly);
  return indianOnly;
}

function isWaqiObservationFresh(observedAtIso: string | undefined): boolean {
  if (!observedAtIso) return true;
  const parsedMs = Date.parse(observedAtIso);
  return !Number.isFinite(parsedMs) || Date.now() - parsedMs <= MAX_WAQI_OBSERVATION_AGE_MS;
}

function resolveValidWaqiDistanceKm(
  lat: number,
  lon: number,
  stationGeo: readonly [number, number] | undefined
): { readonly valid: boolean; readonly distanceKm?: number } {
  if (!stationGeo) return { valid: true };
  if (!Number.isFinite(stationGeo[0]) || !Number.isFinite(stationGeo[1])) return { valid: true };
  const distanceKm = calculateHaversineKm(lat, lon, stationGeo[0], stationGeo[1]);
  return distanceKm > MAX_WAQI_DISTANCE_KM ? { valid: false } : { valid: true, distanceKm };
}

function convertOptionalWaqiUgM3(pollutant: 'pm25' | 'pm10', rawValue: number | undefined): number | undefined {
  if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) return undefined;
  return invertWaqiUsEpaSubIndexToUgM3(pollutant, rawValue);
}

function parseWaqiStationReading(
  json: WaqiGeoResponse,
  lat: number,
  lon: number
): WaqiStationReading | null {
  if (json.status !== 'ok' || !json.data?.iaqi) return null;

  const observedAtIso = json.data.time?.iso;
  if (!isWaqiObservationFresh(observedAtIso)) return null;

  const distanceResult = resolveValidWaqiDistanceKm(lat, lon, json.data.city?.geo);
  if (!distanceResult.valid) return null;

  return {
    pm25: convertOptionalWaqiUgM3('pm25', json.data.iaqi.pm25?.v),
    pm10: convertOptionalWaqiUgM3('pm10', json.data.iaqi.pm10?.v),
    stationName: json.data.city?.name,
    observedAtIso,
    distanceKm: distanceResult.distanceKm,
  };
}

/**
 * Fetches nearest WAQI ground-station particulate readings when an optional `WAQI_TOKEN`
 * is configured on the server. Returns null gracefully when unconfigured or unavailable.
 */
export async function fetchOptionalWaqiGroundStation(
  lat: number,
  lon: number
): Promise<WaqiStationReading | null> {
  const token = process.env.WAQI_TOKEN?.trim();
  if (!token || token.length < 8) return null;

  try {
    const res = await fetch(
      `https://api.waqi.info/feed/geo:${lat.toFixed(4)};${lon.toFixed(4)}/?token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as WaqiGeoResponse;
    return parseWaqiStationReading(json, lat, lon);
  } catch {
    return null;
  }
}

/** Clears cached Indian city search results (used in tests). */
export function clearGeocodeCacheForTest(): void {
  geocodeCache.clear();
}
