import { NextResponse } from 'next/server';
import { getAssistantQuotaHealth } from '@/services/geminiAssistant';

export async function GET(): Promise<NextResponse> {
  const health = getAssistantQuotaHealth();

  return NextResponse.json({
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
  });
}
