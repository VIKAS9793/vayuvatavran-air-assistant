/**
 * Scrubs Google AI Studio (`AIzaSy`) and Vertex Express (`AQ.`) credentials
 * before errors leave server boundaries or populate diagnostics.
 */
export function redactSecrets(input: string): string {
  return input
    .replace(/AIzaSy[0-9A-Za-z_-]{20,}/g, '[REDACTED_GOOGLE_KEY]')
    .replace(/AQ\.[0-9A-Za-z_-]{20,}/g, '[REDACTED_AUTH_KEY]');
}
