import { redactSecrets } from '@/utils/secretRedaction';

/**
 * Structured server diagnostic logger that scrubs credential patterns before output.
 * Keeps route handlers cleanly decoupled from raw console usage.
 */
export function logServerError(scope: string, err: unknown): void {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const safeMessage = redactSecrets(rawMessage);
  console.error(`[${scope}]`, safeMessage);
}
