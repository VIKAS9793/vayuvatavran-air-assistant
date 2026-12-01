import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getAirQuality } from '@/app/api/air-quality/route';
import { POST as postAssistant } from '@/app/api/assistant/route';
import { clearGeocodeCacheForTest } from '@/services/indiaGeocoding';
import { clearTelemetryCacheForTest } from '@/services/openMeteo';
import { resetQuotaGuardrailsForTest } from '@/services/geminiAssistant';
import { resetOperationalMetricsForTest } from '@/utils/metrics';
import { resetRateLimiterForTest } from '@/utils/rateLimiter';
import { DEFAULT_CITY } from '@/data/indianCities';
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
});
