function readPositiveInteger(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const DEFAULT_MODEL_CASCADE = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
] as const;

function readModelCascade(): readonly string[] {
  const configured = [
    process.env.GEMINI_MODEL ?? '',
    ...(process.env.GEMINI_MODEL_CASCADE ?? '').split(','),
    ...DEFAULT_MODEL_CASCADE,
  ]
    .map((model) => model.trim())
    .filter(Boolean);
  return Array.from(new Set(configured));
}

export const SERVER_CONFIG = {
  telemetryCacheTtlMs: readPositiveInteger('TELEMETRY_CACHE_TTL_MS', 15 * 60 * 1000),
  telemetryMaxStaleAgeMs: readPositiveInteger('TELEMETRY_MAX_STALE_AGE_MS', 180 * 60 * 1000),
  telemetryTimeoutMs: readPositiveInteger('TELEMETRY_TIMEOUT_MS', 8000),
  geocodeCacheTtlMs: readPositiveInteger('GEOCODE_CACHE_TTL_MS', 15 * 60 * 1000),
  airQualityRateWindowMs: readPositiveInteger('AIR_QUALITY_RATE_WINDOW_MS', 60 * 1000),
  airQualityRateMaxRequests: readPositiveInteger('AIR_QUALITY_RATE_MAX_REQUESTS', 40),
  healthRateMaxRequests: readPositiveInteger('HEALTH_RATE_MAX_REQUESTS', 60),
  assistantCacheTtlMs: readPositiveInteger('ASSISTANT_CACHE_TTL_MS', 30 * 60 * 1000),
  assistantMaxResponseCache: readPositiveInteger('ASSISTANT_MAX_RESPONSE_CACHE', 250),
  assistantRateWindowMs: readPositiveInteger('ASSISTANT_RATE_WINDOW_MS', 60 * 1000),
  assistantRateMaxRequests: readPositiveInteger('ASSISTANT_RATE_MAX_REQUESTS', 15),
  assistantMaxRateTrackedClients: readPositiveInteger('ASSISTANT_MAX_RATE_TRACKED_CLIENTS', 1000),
  assistantMaxRequestBytes: readPositiveInteger('ASSISTANT_MAX_REQUEST_BYTES', 700_000),
  assistantMaxDecodedAudioBytes: readPositiveInteger('ASSISTANT_MAX_DECODED_AUDIO_BYTES', 350 * 1024),
  assistantTimeoutMs: readPositiveInteger('ASSISTANT_TIMEOUT_MS', 12_000),
  assistantRetryCount: Math.min(readPositiveInteger('ASSISTANT_RETRY_COUNT', 1), 2),
  assistantRetryCooldownMs: readPositiveInteger('ASSISTANT_RETRY_COOLDOWN_MS', 45 * 1000),
  assistantAuthCooldownMs: readPositiveInteger('ASSISTANT_AUTH_COOLDOWN_MS', 10 * 60 * 1000),
  rateLimitRedisUrl: process.env.RATE_LIMIT_REDIS_URL?.trim() ?? '',
  rateLimitRedisToken: process.env.RATE_LIMIT_REDIS_TOKEN?.trim() ?? '',
  modelCascade: readModelCascade(),
} as const;
