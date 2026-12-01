/**
 * Structured server diagnostic logger that records only an error class or metadata metrics.
 * Request bodies, queries, IPs, and provider messages stay out of server logs by design.
 */
export function logServerError(scope: string, err: unknown): void {
  const errorType = err instanceof Error ? err.name : 'UnknownError';
  console.error(`[${scope}]`, errorType);
}

export function logServerMetric(event: {
  readonly route: string;
  readonly status: number;
  readonly durationMs: number;
  readonly outcome: string;
}): void {
  if (process.env.NODE_ENV === 'test') return;
  console.info(
    JSON.stringify({
      ts: new Date().toISOString(),
      ...event,
    })
  );
}
