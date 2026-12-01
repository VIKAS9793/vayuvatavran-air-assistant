import { SERVER_CONFIG } from '@/config/server';

export interface RateLimitOptions {
  readonly namespace: string;
  readonly clientKey: string;
  readonly windowMs: number;
  readonly maxRequests: number;
}

export interface RateLimitDecision {
  readonly limited: boolean;
  readonly remaining: number;
  readonly resetAtMs: number;
  readonly headers: Record<string, string>;
}

const slidingWindowLog = new Map<string, number[]>();

function isValidIpToken(value: string): boolean {
  return /^[A-Za-z0-9:._-]{2,64}$/.test(value);
}

const CLIENT_IP_HEADERS = [
  'x-nf-client-connection-ip',
  'cf-connecting-ip',
  'x-real-ip',
  'x-forwarded-for',
] as const;

/**
 * Extracts a trusted client IP address prioritizing CDN-injected headers over
 * client-spoofable forwarding headers.
 */
export function extractTrustedClientKey(request?: Request): string {
  if (!request) return 'local';
  for (const header of CLIENT_IP_HEADERS) {
    const raw = request.headers.get(header);
    const candidate = header === 'x-forwarded-for' ? raw?.split(',')[0]?.trim() : raw?.trim();
    if (candidate && isValidIpToken(candidate)) {
      return candidate;
    }
  }
  return 'local';
}

function buildRateHeaders(
  maxRequests: number,
  remaining: number,
  resetAtMs: number
): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(maxRequests),
    'X-RateLimit-Remaining': String(Math.max(0, remaining)),
    'X-RateLimit-Reset': String(Math.ceil(resetAtMs / 1000)),
  };
}

function checkLocalSlidingWindow(options: RateLimitOptions, nowMs = Date.now()): RateLimitDecision {
  const storeKey = `${options.namespace}:${options.clientKey}`;
  if (!slidingWindowLog.has(storeKey) && slidingWindowLog.size >= SERVER_CONFIG.assistantMaxRateTrackedClients) {
    const oldest = slidingWindowLog.keys().next().value;
    if (oldest !== undefined) slidingWindowLog.delete(oldest);
  }

  const recent = (slidingWindowLog.get(storeKey) ?? []).filter(
    (timestamp) => nowMs - timestamp < options.windowMs
  );

  if (recent.length >= options.maxRequests) {
    slidingWindowLog.set(storeKey, recent);
    const oldestActive = recent[0] ?? nowMs;
    const resetAtMs = oldestActive + options.windowMs;
    return {
      limited: true,
      remaining: 0,
      resetAtMs,
      headers: buildRateHeaders(options.maxRequests, 0, resetAtMs),
    };
  }

  recent.push(nowMs);
  slidingWindowLog.set(storeKey, recent);
  const resetAtMs = (recent[0] ?? nowMs) + options.windowMs;
  const remaining = options.maxRequests - recent.length;
  return {
    limited: false,
    remaining,
    resetAtMs,
    headers: buildRateHeaders(options.maxRequests, remaining, resetAtMs),
  };
}

interface RedisPipelineItem {
  readonly result?: unknown;
}

async function checkRedisFixedWindow(options: RateLimitOptions): Promise<RateLimitDecision | null> {
  if (!SERVER_CONFIG.rateLimitRedisUrl || !SERVER_CONFIG.rateLimitRedisToken) {
    return null;
  }

  const windowBucket = Math.floor(Date.now() / options.windowMs);
  const key = `vayu:rl:${options.namespace}:${options.clientKey}:${windowBucket}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);

  try {
    const res = await fetch(`${SERVER_CONFIG.rateLimitRedisUrl.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SERVER_CONFIG.rateLimitRedisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', key],
        ['PEXPIRE', key, String(options.windowMs), 'NX'],
      ]),
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const results = (await res.json()) as RedisPipelineItem[];
    const count = Number(results[0]?.result);
    if (!Number.isFinite(count) || count <= 0) return null;

    const resetAtMs = (windowBucket + 1) * options.windowMs;
    const limited = count > options.maxRequests;
    const remaining = Math.max(0, options.maxRequests - count);
    return {
      limited,
      remaining,
      resetAtMs,
      headers: buildRateHeaders(options.maxRequests, remaining, resetAtMs),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Enforces bounded per-client rate limits using optional REST Redis coordination across
 * serverless isolates, gracefully falling back to bounded in-memory sliding windows.
 */
export async function checkRateLimit(options: RateLimitOptions): Promise<RateLimitDecision> {
  const remoteDecision = await checkRedisFixedWindow(options);
  if (remoteDecision) return remoteDecision;
  return checkLocalSlidingWindow(options);
}

/**
 * Clears in-memory rate-limit counters cleanly between deterministic test runs.
 */
export function resetRateLimiterForTest(): void {
  slidingWindowLog.clear();
}
