import { NextResponse } from 'next/server';
import { getAssistantQuotaHealth } from '@/services/geminiAssistant';

export const dynamic = 'force-dynamic';

/**
 * Operational readiness probe reporting server AI credential configuration and quota cache metrics
 * without leaking secret values or environment credentials.
 */
export async function GET(): Promise<NextResponse> {
  const health = getAssistantQuotaHealth();

  return NextResponse.json(
    {
      status: 'ok',
      service: 'VayuVatavran',
      aiConfigured: health.keyMode !== 'unconfigured',
      keyMode: health.keyMode,
      quotaGuardrails: {
        cacheHits: health.cacheHits,
        liveGeminiCalls: health.liveGeminiCalls,
        quotaFallbacks: health.quotaFallbacks,
        coolingModelsCount: health.coolingModels.length,
      },
      timestamp: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0', 'Netlify-CDN-Cache-Control': 'no-store' } }
  );
}
