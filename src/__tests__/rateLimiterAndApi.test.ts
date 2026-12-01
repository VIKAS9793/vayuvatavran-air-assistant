import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getAirQuality } from '@/app/api/air-quality/route';
import { GET as getHealth } from '@/app/api/health/route';
import { POST as postAssistant } from '@/app/api/assistant/route';
import { SERVER_CONFIG } from '@/config/server';
import { DEFAULT_CITY } from '@/data/indianCities';
import { clearGeocodeCacheForTest } from '@/services/indiaGeocoding';
import { clearTelemetryCacheForTest } from '@/services/openMeteo';
import { resetQuotaGuardrailsForTest } from '@/services/geminiAssistant';
import { isTrustedOrigin } from '@/utils/security';
import {
  checkRateLimit,
  extractTrustedClientKey,
  resetRateLimiterForTest,
} from '@/utils/rateLimiter';
import { resetOperationalMetricsForTest } from '@/utils/metrics';

function stubOpenMeteoSuccess(): void {
  const times = Array.from(
    { length: 30 },
    (_, i) => `2026-12-01T${(i % 24).toString().padStart(2, '0')}:00`
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      new Response(
        JSON.stringify({
          hourly: {
            time: times,
            pm2_5: times.map(() => 64),
            pm10: times.map(() => 108),
            nitrogen_dioxide: times.map(() => 25),
            sulphur_dioxide: times.map(() => 9),
            carbon_monoxide: times.map(() => 550),
            ozone: times.map(() => 32),
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )
  );
}

describe('Rate Limiter, Trusted IP Extraction, Production Origin Guards & Air-Quality Route Limits', () => {
  beforeEach(() => {
    clearGeocodeCacheForTest();
    clearTelemetryCacheForTest();
    resetQuotaGuardrailsForTest();
    resetRateLimiterForTest();
    resetOperationalMetricsForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('prefers trusted Netlify IP headers over spoofable x-forwarded-for and resets after window expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));

    const req = new Request('https://vayuvatavran.netlify.app/api/air-quality', {
      headers: {
        'x-forwarded-for': '203.0.113.99',
        'x-nf-client-connection-ip': '198.51.100.42',
      },
    });
    expect(extractTrustedClientKey(req)).toBe('198.51.100.42');

    const first = await checkRateLimit({
      namespace: 'test_ns',
      clientKey: '198.51.100.42',
      windowMs: 60_000,
      maxRequests: 2,
    });
    const second = await checkRateLimit({
      namespace: 'test_ns',
      clientKey: '198.51.100.42',
      windowMs: 60_000,
      maxRequests: 2,
    });
    const third = await checkRateLimit({
      namespace: 'test_ns',
      clientKey: '198.51.100.42',
      windowMs: 60_000,
      maxRequests: 2,
    });

    expect(first.limited).toBe(false);
    expect(second.limited).toBe(false);
    expect(third.limited).toBe(true);
    expect(third.remaining).toBe(0);

    vi.advanceTimersByTime(61_000);
    const afterWindow = await checkRateLimit({
      namespace: 'test_ns',
      clientKey: '198.51.100.42',
      windowMs: 60_000,
      maxRequests: 2,
    });
    expect(afterWindow.limited).toBe(false);
    expect(afterWindow.remaining).toBe(1);
  });

  it('rejects partial lat/lon parameters with 400 and enforces rate limits on GET /api/air-quality', async () => {
    const partialCoordRes = await getAirQuality(
      new Request('https://vayuvatavran.netlify.app/api/air-quality?lat=19.076', {
        headers: { 'x-nf-client-connection-ip': '198.51.100.51' },
      })
    );
    expect(partialCoordRes.status).toBe(400);

    stubOpenMeteoSuccess();
    let finalStatus = 200;
    for (let i = 0; i <= SERVER_CONFIG.airQualityRateMaxRequests; i++) {
      const res = await getAirQuality(
        new Request('https://vayuvatavran.netlify.app/api/air-quality?q=Mu', {
          headers: { 'x-nf-client-connection-ip': '198.51.100.52' },
        })
      );
      finalStatus = res.status;
    }
    expect(finalStatus).toBe(429);
  });

  it('fails closed in production when mutating POST omits both Origin and Referer headers', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const headlessPost = new Request('https://vayuvatavran.netlify.app/api/assistant', {
      method: 'POST',
      headers: {
        host: 'vayuvatavran.netlify.app',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        question: 'Can my child play outside?',
        profile: 'kids',
        language: 'en',
        city: DEFAULT_CITY,
      }),
    });

    expect(isTrustedOrigin(headlessPost)).toBe(false);
    const res = await postAssistant(headlessPost);
    expect(res.status).toBe(403);
  });

  it('reports degraded operational health cleanly when Gemini credentials are absent without leaking env values', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const res = await getHealth(
      new Request('https://vayuvatavran.netlify.app/api/health', {
        headers: { 'x-nf-client-connection-ip': '198.51.100.61' },
      })
    );
    expect(res.status).toBe(200);
    const payload = (await res.json()) as {
      status: string;
      aiConfigured: boolean;
      operationalMetrics: { health: { requests: number } };
    };
    expect(payload.status).toBe('degraded');
    expect(payload.aiConfigured).toBe(false);
    expect(payload.operationalMetrics.health.requests).toBeGreaterThanOrEqual(1);
  });
});
