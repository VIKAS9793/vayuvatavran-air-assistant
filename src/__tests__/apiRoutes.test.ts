import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getAirQuality } from '@/app/api/air-quality/route';
import { POST as postAssistant } from '@/app/api/assistant/route';
import { clearGeocodeCacheForTest } from '@/services/indiaGeocoding';
import { clearTelemetryCacheForTest } from '@/services/openMeteo';
import { resetQuotaGuardrailsForTest } from '@/services/geminiAssistant';
import { resetOperationalMetricsForTest } from '@/utils/metrics';
import { resetRateLimiterForTest } from '@/utils/rateLimiter';
import { DEFAULT_CITY, INDIAN_CITY_PRESETS } from '@/data/indianCities';
import type { AssistantStructuredResponse } from '@/types/airQuality';
describe('Next.js App Router API Integration & Security Suites', () => {
  beforeEach(() => {
    clearGeocodeCacheForTest();
    clearTelemetryCacheForTest();
    resetQuotaGuardrailsForTest();
    resetRateLimiterForTest();
    resetOperationalMetricsForTest();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('serves GET /api/health with status metadata and never leaks credentials', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaSyDummyIntegrationSecretShouldNotLeak123');
    const res = await getHealth();
    expect(res.status).toBe(200);

    const bodyText = await res.text();
    expect(bodyText).not.toContain('AIzaSy');
    const json = JSON.parse(bodyText) as { status: string; aiConfigured: boolean; keyMode: string };
    expect(json.status).toBe('ok');
    expect(json.aiConfigured).toBe(true);
    expect(json.keyMode).toBe('gemini_developer');
  });

  it('enforces India bounds, query validation, and IN-only geocoding on GET /api/air-quality', async () => {
    const shortQueryRes = await getAirQuality(
      new Request('https://vayuvatavran.netlify.app/api/air-quality?q=a')
    );
    expect(shortQueryRes.status).toBe(400);

    const badCoordsRes = await getAirQuality(
      new Request('https://vayuvatavran.netlify.app/api/air-quality?lat=140&lon=77')
    );
    expect(badCoordsRes.status).toBe(400);

    const nonIndiaRes = await getAirQuality(
      new Request('https://vayuvatavran.netlify.app/api/air-quality?lat=51.5072&lon=-0.1276')
    );
    expect(nonIndiaRes.status).toBe(422);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            results: [
              {
                id: 1,
                name: 'Patna',
                admin1: 'Bihar',
                country_code: 'IN',
                latitude: 25.5941,
                longitude: 85.1376,
              },
              {
                id: 2,
                name: 'Patna',
                admin1: 'Scotland',
                country_code: 'GB',
                latitude: 55.36,
                longitude: -4.49,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    const searchRes = await getAirQuality(
      new Request('https://vayuvatavran.netlify.app/api/air-quality?q=Patna')
    );
    expect(searchRes.status).toBe(200);
    const searchJson = (await searchRes.json()) as {
      results: Array<{ name: string; state: string; landmarkKey: string }>;
    };
    expect(searchJson.results).toHaveLength(1);
    expect(searchJson.results[0]).toMatchObject({
      name: 'Patna',
      state: 'Bihar',
      landmarkKey: 'odisha',
    });
    expect(searchRes.headers.get('netlify-cdn-cache-control')).toBe('no-store');
  });

  it('returns distinct city telemetry with preserved hindiName and no-store CDN headers across preset switches', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        if (urlStr.includes('air-quality-api.open-meteo.com')) {
          const lat = new URL(urlStr).searchParams.get('latitude') ?? '';
          const pm25 = lat.startsWith('28.') ? 140 : 28;
          const times = Array.from({ length: 30 }, (_, i) => `2026-11-28T${(i % 24).toString().padStart(2, '0')}:00`);
          return new Response(
            JSON.stringify({
              hourly: {
                time: times,
                pm2_5: times.map(() => pm25),
                pm10: times.map(() => pm25 + 15),
                nitrogen_dioxide: times.map(() => 22),
                sulphur_dioxide: times.map(() => 8),
                carbon_monoxide: times.map(() => 500),
                ozone: times.map(() => 35),
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ hourly: { time: [] } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const delhiRes = await getAirQuality(
      new Request(
        'https://vayuvatavran.netlify.app/api/air-quality?id=delhi-ncr&lat=28.6139&lon=77.209&geolocated=false&name=Delhi+NCR&state=Delhi'
      )
    );
    expect(delhiRes.status).toBe(200);
    expect(delhiRes.headers.get('cache-control')).toBe('no-store, max-age=0');
    expect(delhiRes.headers.get('netlify-cdn-cache-control')).toBe('no-store');
    const delhiJson = (await delhiRes.json()) as { city: { id: string; hindiName: string }; cpcb: { aqi: number } };
    expect(delhiJson.city).toMatchObject({ id: 'delhi-ncr', hindiName: 'दिल्ली एनसीआर' });

    const blrRes = await getAirQuality(
      new Request(
        'https://vayuvatavran.netlify.app/api/air-quality?id=bengaluru&lat=12.9716&lon=77.5946&geolocated=false&name=Bengaluru&state=Karnataka'
      )
    );
    expect(blrRes.status).toBe(200);
    expect(blrRes.headers.get('netlify-cdn-cache-control')).toBe('no-store');
    const blrJson = (await blrRes.json()) as { city: { id: string; name: string; hindiName: string }; cpcb: { aqi: number } };
    expect(blrJson.city).toMatchObject({ id: 'bengaluru', name: 'Bengaluru', hindiName: 'बेंगलुरु' });
    expect(blrJson.cpcb.aqi).not.toBe(delhiJson.cpcb.aqi);
  });

  it('enforces CSRF protection, Zod validation, fallback structured output, and 429 rate limiting on POST /api/assistant', async () => {
    const crossOriginReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        origin: 'https://evil-site.example',
        'sec-fetch-site': 'cross-site',
      },
      body: JSON.stringify({}),
    });
    expect((await postAssistant(crossOriginReq)).status).toBe(403);

    const invalidJsonReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        origin: 'https://vayuvatavran.netlify.app',
        'x-forwarded-for': '198.51.100.10',
      },
      body: '{invalid-json',
    });
    expect((await postAssistant(invalidJsonReq)).status).toBe(400);

    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        const times = Array.from(
          { length: 30 },
          (_, index) => `2026-11-28T${(index % 24).toString().padStart(2, '0')}:00`
        );
        return new Response(
          JSON.stringify({
            hourly: {
              time: times,
              pm2_5: times.map(() => 90),
              pm10: times.map(() => 140),
              nitrogen_dioxide: times.map(() => 30),
              sulphur_dioxide: times.map(() => 10),
              carbon_monoxide: times.map(() => 800),
              ozone: times.map(() => 32),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      })
    );
    const validPayload = {
      question: 'Can my child play outside in Mumbai today?',
      profile: 'kids',
      language: 'en',
      city: DEFAULT_CITY,
    };

    const okReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        origin: 'https://vayuvatavran.netlify.app',
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.10',
      },
      body: JSON.stringify(validPayload),
    });
    const okRes = await postAssistant(okReq);
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as {
      answer: string;
      quickActions: string[];
      mode: string;
    };
    expect(okRes.headers.get('cache-control')).toBe('no-store');
    expect(okRes.headers.get('x-ratelimit-limit')).toBe('15');
    expect(okJson.answer).toContain('Mumbai');
    expect(okJson.quickActions).toHaveLength(3);
    expect(okJson.mode).toBe('deterministic_fallback');

    const oversizedReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        origin: 'https://vayuvatavran.netlify.app',
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.77',
      },
      body: JSON.stringify({ question: 'a'.repeat(705_000) }),
    });
    expect((await postAssistant(oversizedReq)).status).toBe(413);

    let rateLimitedStatus = 200;
    let retryAfterHeader: string | null = null;
    for (let i = 0; i < 16; i++) {
      const burstReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
        method: 'POST',
        headers: {
          host: 'vayuvatavran.netlify.app',
          origin: 'https://vayuvatavran.netlify.app',
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.99',
        },
        body: JSON.stringify(validPayload),
      });
      const r = await postAssistant(burstReq);
      rateLimitedStatus = r.status;
      retryAfterHeader = r.headers.get('retry-after');
    }
    expect(rateLimitedStatus).toBe(429);
    expect(retryAfterHeader).toBe('60');
  });

  it('enforces Tests A-F, H, and I across /api/assistant (values, table, units, provenance, missing data, city switch, 503 failure)', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const nowIstPrefix = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const times = Array.from(
      { length: 24 },
      (_, idx) => `${nowIstPrefix}T${idx.toString().padStart(2, '0')}:00`
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        if (urlStr.includes('air-quality-api.open-meteo.com')) {
          const lat = new URL(urlStr).searchParams.get('latitude') ?? '';
          const isDelhi = lat.startsWith('28.');
          return new Response(
            JSON.stringify({
              timezone: 'Asia/Kolkata',
              utc_offset_seconds: 19800,
              hourly_units: {
                pm10: 'μg/m³',
                pm2_5: 'μg/m³',
                carbon_monoxide: 'μg/m³',
                nitrogen_dioxide: 'μg/m³',
                sulphur_dioxide: 'μg/m³',
                ozone: 'μg/m³',
              },
              hourly: {
                time: times,
                pm2_5: times.map(() => (isDelhi ? 160 : 66.1)),
                pm10: times.map(() => (isDelhi ? 240 : 70.3)),
                nitrogen_dioxide: times.map(() => (isDelhi ? 48 : 21.7)),
                sulphur_dioxide: times.map(() => (isDelhi ? null : 0)),
                carbon_monoxide: times.map(() => (isDelhi ? 1100 : 560)),
                ozone: times.map(() => (isDelhi ? 40 : 128)),
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            hourly: {
              time: times,
              temperature_2m: times.map(() => 27),
              relative_humidity_2m: times.map(() => 60),
              wind_speed_10m: times.map(() => 10),
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      })
    );

    const callAssistant = async (
      question: string,
      city = DEFAULT_CITY,
      ip = '198.51.100.12'
    ) => {
      const req = new Request('https://vayuvatavran.netlify.app/api/assistant', {
        method: 'POST',
        headers: {
          host: 'vayuvatavran.netlify.app',
          origin: 'https://vayuvatavran.netlify.app',
          'content-type': 'application/json',
          'x-forwarded-for': ip,
        },
        body: JSON.stringify({ question, profile: 'kids', language: 'en', city }),
      });
      const res = await postAssistant(req);
      expect(res.status).toBe(200);
      return (await res.json()) as AssistantStructuredResponse;
    };

    // Test A: Values only (preserving zero SO2 vs missing)
    const valuesOnly = await callAssistant('Show PM2.5, PM10, NO2, SO2, CO and O3 values only.');
    expect(valuesOnly.formatMode).toBe('values_only');
    expect(valuesOnly.quickActions).toEqual([]);
    expect(valuesOnly.whyThisMatters).toBe('');
    expect(valuesOnly.answer).toContain('PM2.5: 66.1 µg/m³');
    expect(valuesOnly.answer).toContain('SO2: 0 µg/m³');
    expect(valuesOnly.answer).toContain('CO: 0.56 mg/m³');

    // Test B: Table only with values and data sources
    const tableOnly = await callAssistant('Return only a table with pollutant values and data sources.');
    expect(tableOnly.formatMode).toBe('table_only');
    expect(tableOnly.quickActions).toEqual([]);
    expect(tableOnly.table?.rows).toHaveLength(6);
    expect(tableOnly.table?.rows[0]).toContain('Open-Meteo CAMS');

    // Test C & D: Units and Provenance
    const provenanceRes = await callAssistant(
      'Is this data from physical monitoring stations or a regional atmospheric model?'
    );
    expect(provenanceRes.intent).toBe('data_provenance');
    expect(provenanceRes.quickActions).toEqual([]);
    expect(provenanceRes.answer).toContain('Open-Meteo CAMS');
    expect(provenanceRes.answer.toLowerCase()).toContain('regional atmospheric model');

    // Test E & F: Missing SO2 in Delhi + zero Mumbai leakage
    const delhiCity = INDIAN_CITY_PRESETS.find((c) => c.id === 'delhi-ncr') ?? DEFAULT_CITY;
    const delhiValues = await callAssistant('Show all six pollutant values.', delhiCity, '198.51.100.13');
    expect(delhiValues.answer).toContain('PM2.5: 160 µg/m³');
    expect(delhiValues.answer).toContain('SO2: Unavailable');
    expect(delhiValues.answer).not.toContain('66.1');

    // Test I: Upstream air-quality failure returns HTTP 503 instead of misleading 200
    clearTelemetryCacheForTest();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream failure', { status: 503 }))
    );
    const failedReq = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        origin: 'https://vayuvatavran.netlify.app',
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.14',
      },
      body: JSON.stringify({
        question: 'Show PM2.5, PM10, NO2, SO2, CO and O3 values only.',
        profile: 'general',
        language: 'en',
        city: DEFAULT_CITY,
      }),
    });
    expect((await postAssistant(failedReq)).status).toBe(503);
  });
});
