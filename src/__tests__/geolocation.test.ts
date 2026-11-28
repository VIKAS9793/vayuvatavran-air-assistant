import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  COARSE_ACCURACY_GEO_OPTIONS,
  GeolocationClientError,
  HIGH_ACCURACY_GEO_OPTIONS,
  classifyGeolocationFailure,
  isValidCoordinatePair,
  queryGeolocationPermission,
  requestPositionWithFallback,
  shouldPreferHighAccuracy,
} from '@/utils/geolocation';
import {
  PERSISTED_CITY_STORAGE_KEY,
  areSameApproxLocation,
  clearPersistedCityRecord,
  loadPersistedCityRecord,
  resolveFallbackCity,
  savePersistedCityRecord,
} from '@/utils/cityPersistence';
import { DEFAULT_CITY, INDIAN_CITY_PRESETS } from '@/data/indianCities';
import type { CityLocation } from '@/types/airQuality';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function stubBrowserEnv(params: {
  readonly coarsePointer?: boolean;
  readonly maxTouchPoints?: number;
  readonly geolocation?: Partial<Geolocation>;
  readonly permissionsQuery?: (desc: PermissionDescriptor) => Promise<PermissionStatus>;
  readonly localStorage?: Storage;
}): void {
  const storage = params.localStorage ?? createMemoryStorage();
  vi.stubGlobal('window', {
    localStorage: storage,
    matchMedia: (query: string) => ({
      matches: query === '(pointer: coarse)' ? Boolean(params.coarsePointer) : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    }),
  });
  vi.stubGlobal('navigator', {
    maxTouchPoints: params.maxTouchPoints ?? 0,
    geolocation: params.geolocation,
    permissions: params.permissionsQuery ? { query: params.permissionsQuery } : undefined,
  });
}

function makeCoords(latitude: number, longitude: number): GeolocationCoordinates {
  return {
    latitude,
    longitude,
    accuracy: 35,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
    toJSON: () => ({ latitude, longitude, accuracy: 35 }),
  };
}

function makePosition(latitude: number, longitude: number): GeolocationPosition {
  return {
    coords: makeCoords(latitude, longitude),
    timestamp: Date.now(),
    toJSON: () => ({ coords: { latitude, longitude } }),
  };
}

describe('Option A Geolocation Engine & Permissions API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('queries coarse network location directly on non-touch desktop browsers', async () => {
    const getCurrentPosition = vi.fn(
      (
        onSuccess: PositionCallback,
        _onErr?: PositionErrorCallback | null,
        _options?: PositionOptions
      ) => {
        onSuccess(makePosition(18.5204, 73.8567));
      }
    );
    stubBrowserEnv({
      coarsePointer: false,
      maxTouchPoints: 0,
      geolocation: { getCurrentPosition },
    });

    expect(shouldPreferHighAccuracy()).toBe(false);
    const coords = await requestPositionWithFallback();
    expect(coords.latitude).toBeCloseTo(18.5204, 4);
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(getCurrentPosition.mock.calls[0]?.[2]).toEqual(COARSE_ACCURACY_GEO_OPTIONS);
  });

  it('falls back from high accuracy to coarse triangulation on mobile error codes 2 or 3', async () => {
    let attempts = 0;
    const getCurrentPosition = vi.fn(
      (
        onSuccess: PositionCallback,
        onErr?: PositionErrorCallback | null,
        _options?: PositionOptions
      ) => {
        attempts += 1;
        if (attempts === 1) {
          onErr?.({
            code: 3,
            message: 'Timeout expired',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          });
          return;
        }
        onSuccess(makePosition(12.9716, 77.5946));
      }
    );
    stubBrowserEnv({
      coarsePointer: true,
      maxTouchPoints: 5,
      geolocation: { getCurrentPosition },
    });

    expect(shouldPreferHighAccuracy()).toBe(true);
    const coords = await requestPositionWithFallback();
    expect(coords.latitude).toBeCloseTo(12.9716, 4);
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(getCurrentPosition.mock.calls[0]?.[2]).toEqual(HIGH_ACCURACY_GEO_OPTIONS);
    expect(getCurrentPosition.mock.calls[1]?.[2]).toEqual(COARSE_ACCURACY_GEO_OPTIONS);
  });

  it('stops immediately without retrying when user denies geolocation (code 1)', async () => {
    const getCurrentPosition = vi.fn(
      (_onSuccess: PositionCallback, onErr?: PositionErrorCallback | null) => {
        onErr?.({
          code: 1,
          message: 'User denied Geolocation',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        });
      }
    );
    stubBrowserEnv({
      coarsePointer: true,
      maxTouchPoints: 5,
      geolocation: { getCurrentPosition },
    });

    await expect(requestPositionWithFallback()).rejects.toBeInstanceOf(GeolocationClientError);
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(classifyGeolocationFailure({ code: 1, message: 'Denied' })).toBe('denied');
    expect(classifyGeolocationFailure({ code: 2, message: 'Unavailable' })).toBe('unavailable');
  });

  it('validates coordinate finiteness and handles Permissions API quirks safely', async () => {
    expect(isValidCoordinatePair(28.6139, 77.209)).toBe(true);
    expect(isValidCoordinatePair(Number.NaN, 77.209)).toBe(false);
    expect(isValidCoordinatePair(95, 77.209)).toBe(false);
    expect(isValidCoordinatePair(28.6, 185)).toBe(false);

    const getCurrentPosition = vi.fn((onSuccess: PositionCallback) => {
      onSuccess(makePosition(Number.NaN, 77.2));
    });
    stubBrowserEnv({
      geolocation: { getCurrentPosition },
      permissionsQuery: async () => {
        throw new Error('Permissions API disabled');
      },
    });

    expect(await queryGeolocationPermission()).toBe('unsupported');
    await expect(requestPositionWithFallback()).rejects.toMatchObject({ kind: 'unavailable' });

    stubBrowserEnv({
      permissionsQuery: async () => ({ state: 'granted' }) as PermissionStatus,
    });
    expect(await queryGeolocationPermission()).toBe('granted');
  });
});

describe('City Persistence & Approximate Location Matching', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('persists manual and GPS city selections and rejects invalid or foreign entries', () => {
    const storage = createMemoryStorage();
    stubBrowserEnv({ localStorage: storage });

    expect(resolveFallbackCity().id).toBe(DEFAULT_CITY.id);

    const bengaluru = INDIAN_CITY_PRESETS.find((c) => c.id === 'bengaluru') ?? DEFAULT_CITY;
    savePersistedCityRecord(bengaluru, 'manual');

    const loaded = loadPersistedCityRecord();
    expect(loaded?.source).toBe('manual');
    expect(loaded?.city.id).toBe('bengaluru');
    expect(resolveFallbackCity().id).toBe('bengaluru');

    const foreignCity: CityLocation = {
      id: 'london',
      name: 'London',
      hindiName: 'London',
      state: 'UK',
      latitude: 51.5072,
      longitude: -0.1276,
      landmarkKey: 'generic',
    };
    savePersistedCityRecord(foreignCity, 'gps');
    expect(loadPersistedCityRecord()?.city.id).toBe('bengaluru');

    storage.setItem(PERSISTED_CITY_STORAGE_KEY, '{corrupt-json');
    expect(loadPersistedCityRecord()).toBeNull();
    expect(resolveFallbackCity().id).toBe(DEFAULT_CITY.id);

    clearPersistedCityRecord();
    expect(loadPersistedCityRecord()).toBeNull();
  });

  it('matches same IDs or nearby GPS fixes cleanly while distinguishing distant cities', () => {
    const gpsPuneA: CityLocation = {
      id: 'gps-18.52-73.86',
      name: 'Pune',
      hindiName: 'Pune',
      state: 'Maharashtra',
      latitude: 18.5204,
      longitude: 73.8567,
      landmarkKey: 'pune',
      isGeolocated: true,
    };
    const gpsPuneB: CityLocation = {
      ...gpsPuneA,
      id: 'gps-18.52-73.85',
      latitude: 18.523,
      longitude: 73.851,
    };
    const mumbai = DEFAULT_CITY;

    expect(areSameApproxLocation(gpsPuneA, gpsPuneB)).toBe(true);
    expect(areSameApproxLocation(gpsPuneA, mumbai)).toBe(false);
  });
});
