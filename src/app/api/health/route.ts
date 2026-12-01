import { NextResponse } from 'next/server';
import { SERVER_CONFIG } from '@/config/server';
import { getAssistantQuotaHealth } from '@/services/geminiAssistant';
import { getOperationalMetricsSnapshot, recordRouteTelemetry } from '@/utils/metrics';
import { checkRateLimit, extractTrustedClientKey } from '@/utils/rateLimiter';

export const dynamic = 'force-dynamic';

/**
 * Operational readiness probe reporting server AI credential configuration, quota cache metrics,
 * and non-identifying operational counters without leaking secret values or credentials.
 */
export async function GET(request?: Request): Promise<NextResponse> {
  const startedAt = Date.now();
  const rate = await checkRateLimit({
    namespace: 'health',
    clientKey: extractTrustedClientKey(request),
    windowMs: SERVER_CONFIG.airQualityRateWindowMs,
    maxRequests: SERVER_CONFIG.healthRateMaxRequests,
  });

  if (rate.limited) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rate.resetAtMs - Date.now()) / 1000));
    recordRouteTelemetry({
      route: 'health',
      status: 429,
      durationMs: Date.now() - startedAt,
      outcome: 'rate_limited',
    });
    return NextResponse.json(
      { error: 'Health check rate limit reached.' },
      {
        status: 429,
        headers: {
          ...rate.headers,
          'Retry-After': String(retryAfterSeconds),
          'Cache-Control': 'no-store, max-age=0',
          'Netlify-CDN-Cache-Control': 'no-store',
        },
      }
    );
  }

  const health = getAssistantQuotaHealth();
  const aiConfigured = health.keyMode !== 'unconfigured';
  recordRouteTelemetry({
    route: 'health',
    status: 200,
    durationMs: Date.now() - startedAt,
    outcome: aiConfigured ? 'ok' : 'degraded',
  });

  return NextResponse.json(
    {
      status: aiConfigured ? 'ok' : 'degraded',
      service: 'VayuVatavran',
      aiConfigured,
      keyMode: health.keyMode,
      quotaGuardrails: {
        cacheHits: health.cacheHits,
        liveGeminiCalls: health.liveGeminiCalls,
        quotaFallbacks: health.quotaFallbacks,
        safetyRejections: health.safetyRejections,
        coolingModelsCount: health.coolingModels.length,
      },
      operationalMetrics: getOperationalMetricsSnapshot(),
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        ...rate.headers,
        'Cache-Control': 'no-store, max-age=0',
        'Netlify-CDN-Cache-Control': 'no-store',
      },
    }
  );
}
