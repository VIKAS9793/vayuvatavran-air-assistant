import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CITY } from '@/data/indianCities';
import {
  calculateCpcbAqi,
  computeOfficialCpcbWindowAqi,
  computeSubIndex,
  invertWaqiUsEpaSubIndexToUgM3,
  tryCalculateCpcbAqi,
} from '@/utils/cpcbAqi';
import {
  calculateHaversineKm,
  fetchOptionalWaqiGroundStation,
} from '@/services/indiaGeocoding';
import { clearTelemetryCacheForTest, fetchAirQualityAssessment } from '@/services/openMeteo';

describe('CPCB Breakpoints, US-EPA Inverse Conversion, Haversine & Freshness Cutoffs', () => {
  beforeEach(() => {
    clearTelemetryCacheForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('matches official CPCB sub-index worked examples across breakpoints and returns null for all-null readings', () => {
    expect(computeSubIndex('pm25', 30)).toBe(50);
    expect(computeSubIndex('pm25', 60)).toBe(100);
    expect(computeSubIndex('pm25', 90)).toBe(200);
    expect(computeSubIndex('pm25', 120)).toBe(300);
    expect(computeSubIndex('pm10', 250)).toBe(200);
    expect(computeSubIndex('co', 2.0)).toBe(100);

    const sample = calculateCpcbAqi({
      pm25: 90,
      pm10: 100,
      no2: 40,
      so2: 40,
      coMgM3: 1.0,
      o3: 50,
    });
    expect(sample.aqi).toBe(200);
    expect(sample.band).toBe('moderate');
    expect(sample.dominantPollutant).toBe('pm25');

    expect(
      tryCalculateCpcbAqi({
        pm25: null,
        pm10: null,
        no2: null,
        so2: null,
        coMgM3: null,
        o3: null,
      })
    ).toBeNull();
  });

  it('inverts WAQI US-EPA IAQI 150 and 200 sub-indices into physical ug/m3 rather than conflating units', () => {
    const pm25At150 = invertWaqiUsEpaSubIndexToUgM3('pm25', 150);
    const pm25At200 = invertWaqiUsEpaSubIndexToUgM3('pm25', 200);
    expect(pm25At150).toBeCloseTo(55.4, 1);
    expect(pm25At200).toBeCloseTo(125.4, 1);
    expect(pm25At150).toBeLessThan(100);

    const pm10At150 = invertWaqiUsEpaSubIndexToUgM3('pm10', 150);
    expect(pm10At150).toBeCloseTo(254, 0);
  });

  it('distinguishes official 24h/8h CPCB windows (>=16h and >=3 pollutants with PM) from insufficient capture', () => {
    const twentyFour = (value: number) => Array.from({ length: 24 }, () => value);

    const official = computeOfficialCpcbWindowAqi(
      {
        pm25: twentyFour(75),
        no2: twentyFour(40),
        o3: twentyFour(50),
      },
      23
    );
    expect(official).not.toBeNull();
    expect(official?.basis).toBe('cpcb_24h_official');
    expect(official?.cpcb.aqi).toBe(151);

    const missingParticulate = computeOfficialCpcbWindowAqi(
      {
        no2: twentyFour(80),
        so2: twentyFour(80),
        o3: twentyFour(100),
      },
      23
    );
    expect(missingParticulate).toBeNull();

    const sparseHours = Array.from({ length: 24 }, (_, idx) => (idx < 10 ? 90 : null));
    const insufficientCapture = computeOfficialCpcbWindowAqi(
      {
        pm25: sparseHours,
        pm10: twentyFour(120),
        no2: twentyFour(40),
      },
      23
    );
    expect(insufficientCapture).toBeNull();
  });

  it('rejects WAQI ground stations further than 35 km or older than 3 hours', async () => {
    vi.stubEnv('WAQI_TOKEN', 'test-waqi-token-valid-123');
    expect(calculateHaversineKm(19.076, 72.8777, 18.5204, 73.8567)).toBeGreaterThan(100);

    const nowIso = new Date().toISOString();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: 'ok',
            data: {
              city: { name: 'Pune Station', geo: [18.5204, 73.8567] },
              time: { iso: nowIso },
              iaqi: { pm25: { v: 160 }, pm10: { v: 110 } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const distantStation = await fetchOptionalWaqiGroundStation(19.076, 72.8777);
    expect(distantStation).toBeNull();

    const staleIso = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: 'ok',
            data: {
              city: { name: 'Worli Station', geo: [19.0176, 72.8162] },
              time: { iso: staleIso },
              iaqi: { pm25: { v: 150 } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const staleStation = await fetchOptionalWaqiGroundStation(19.076, 72.8777);
    expect(staleStation).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: 'ok',
            data: {
              city: { name: 'BKC Mumbai', geo: [19.065, 72.868] },
              time: { iso: nowIso },
              iaqi: { pm25: { v: 150 }, pm10: { v: 80 } },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const nearbyFresh = await fetchOptionalWaqiGroundStation(19.076, 72.8777);
    expect(nearbyFresh).not.toBeNull();
    expect(nearbyFresh?.distanceKm).toBeLessThan(35);
    expect(nearbyFresh?.pm25).toBeCloseTo(55.4, 1);
  });

  it('expires cached fallback past telemetryMaxStaleAgeMs instead of serving dangerously outdated air scores', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));

    const times = Array.from(
      { length: 30 },
      (_, idx) => `2026-12-01T${(idx % 24).toString().padStart(2, '0')}:00`
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            hourly: {
              time: times,
              pm2_5: times.map(() => 65),
              pm10: times.map(() => 110),
              nitrogen_dioxide: times.map(() => 28),
              sulphur_dioxide: times.map(() => 12),
              carbon_monoxide: times.map(() => 600),
              ozone: times.map(() => 34),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            hourly: {
              time: times,
              temperature_2m: times.map(() => 27),
              relative_humidity_2m: times.map(() => 58),
              wind_speed_10m: times.map(() => 9),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    const fresh = await fetchAirQualityAssessment(DEFAULT_CITY);
    expect(fresh.provenance?.freshness).toBe('fresh');

    vi.advanceTimersByTime(25 * 60 * 1000);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream error', { status: 503 }))
    );

    const boundedStale = await fetchAirQualityAssessment(DEFAULT_CITY);
    expect(boundedStale.isCachedFallback).toBe(true);
    expect(boundedStale.provenance?.freshness).toBe('stale');

    vi.advanceTimersByTime(190 * 60 * 1000);
    await expect(fetchAirQualityAssessment(DEFAULT_CITY)).rejects.toThrow();
  });
});
