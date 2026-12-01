import { logServerMetric } from '@/utils/logger';

export type RouteMetricName = 'assistant' | 'air_quality' | 'health';

interface RouteCounterBucket {
  requests: number;
  rateLimited: number;
  fallbacks: number;
  clientErrors: number;
  serverErrors: number;
  lastDurationMs: number;
}

function emptyBucket(): RouteCounterBucket {
  return {
    requests: 0,
    rateLimited: 0,
    fallbacks: 0,
    clientErrors: 0,
    serverErrors: 0,
    lastDurationMs: 0,
  };
}

const routeCounters: Record<RouteMetricName, RouteCounterBucket> = {
  assistant: emptyBucket(),
  air_quality: emptyBucket(),
  health: emptyBucket(),
};

/**
 * Records privacy-safe route telemetry counters and emits structured timing logs without
 * logging user prompts, coordinates, IPs, or secret credentials.
 */
export function recordRouteTelemetry(params: {
  readonly route: RouteMetricName;
  readonly status: number;
  readonly durationMs: number;
  readonly outcome: string;
  readonly isFallback?: boolean;
}): void {
  const bucket = routeCounters[params.route];
  bucket.requests += 1;
  bucket.lastDurationMs = Math.max(0, Math.round(params.durationMs));

  if (params.status === 429) bucket.rateLimited += 1;
  else if (params.status >= 500) bucket.serverErrors += 1;
  else if (params.status >= 400) bucket.clientErrors += 1;

  if (params.isFallback) bucket.fallbacks += 1;

  logServerMetric({
    route: params.route,
    status: params.status,
    durationMs: bucket.lastDurationMs,
    outcome: params.outcome,
  });
}

/**
 * Returns non-identifying operational counters for monitoring probes.
 */
export function getOperationalMetricsSnapshot(): Readonly<Record<RouteMetricName, RouteCounterBucket>> {
  return {
    assistant: { ...routeCounters.assistant },
    air_quality: { ...routeCounters.air_quality },
    health: { ...routeCounters.health },
  };
}

/**
 * Resets operational metrics between isolated unit tests.
 */
export function resetOperationalMetricsForTest(): void {
  routeCounters.assistant = emptyBucket();
  routeCounters.air_quality = emptyBucket();
  routeCounters.health = emptyBucket();
}
