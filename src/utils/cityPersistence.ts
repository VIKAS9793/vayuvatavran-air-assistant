import { z } from 'zod';
import { DEFAULT_CITY, isWithinIndiaBounds } from '@/data/indianCities';
import { CITY_LANDMARK_KEYS, type CityLocation } from '@/types/airQuality';

export const PERSISTED_CITY_STORAGE_KEY = 'vayuvatavran_last_city_v1';

export type CitySelectionSource = 'manual' | 'gps';

export interface PersistedCityRecord {
  readonly city: CityLocation;
  readonly source: CitySelectionSource;
  readonly savedAtIso: string;
}

const persistedCitySchema = z.object({
  city: z.object({
    id: z.string().min(1).max(80),
    name: z.string().min(1).max(120),
    hindiName: z.string().min(1).max(120),
    state: z.string().min(1).max(120),
    latitude: z.number().finite().min(6.0).max(37.6),
    longitude: z.number().finite().min(68.0).max(97.5),
    landmarkKey: z.enum(CITY_LANDMARK_KEYS),
    isGeolocated: z.boolean().optional(),
  }),
  source: z.enum(['manual', 'gps']),
  savedAtIso: z.string().min(1),
});

/**
 * Loads the user's last persisted city choice or GPS fix from localStorage with strict schema validation.
 */
export function loadPersistedCityRecord(): PersistedCityRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PERSISTED_CITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = persistedCitySchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

/**
 * Persists the user's manually chosen city or last resolved Indian GPS city cleanly to localStorage.
 */
export function savePersistedCityRecord(
  city: CityLocation,
  source: CitySelectionSource
): void {
  if (typeof window === 'undefined') return;
  if (!isWithinIndiaBounds(city.latitude, city.longitude)) return;

  const payload: PersistedCityRecord = {
    city,
    source,
    savedAtIso: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(PERSISTED_CITY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

/**
 * Clears any persisted city entry from browser storage.
 */
export function clearPersistedCityRecord(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PERSISTED_CITY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors gracefully.
  }
}

/**
 * Resolves the safest fallback city (persisted choice/last GPS first, otherwise Mumbai default).
 */
export function resolveFallbackCity(): CityLocation {
  return loadPersistedCityRecord()?.city ?? DEFAULT_CITY;
}

/**
 * Returns true when two locations represent the same preset ID or lie within ~2 km of each other.
 */
export function areSameApproxLocation(a: CityLocation, b: CityLocation): boolean {
  if (a.id === b.id) return true;
  return Math.abs(a.latitude - b.latitude) < 0.02 && Math.abs(a.longitude - b.longitude) < 0.02;
}
