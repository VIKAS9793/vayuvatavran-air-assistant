/**
 * Structured server diagnostic logger that records only an error class.
 * Request bodies and provider messages stay out of server logs by design.
 */
export function logServerError(scope: string, err: unknown): void {
  const errorType = err instanceof Error ? err.name : 'UnknownError';
  console.error(`[${scope}]`, errorType);
}
