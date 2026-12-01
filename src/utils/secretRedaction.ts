/**
 * Scrubs Google AI Studio (`AIzaSy`), Vertex Express (`AQ.`), WAQI/query tokens,
 * and Bearer credentials before diagnostics or error messages leave the server.
 */
export function redactSecrets(input: string): string {
  let scrubbed = input
    .replace(/AIzaSy[0-9A-Za-z_-]{20,}/g, '[REDACTED_GOOGLE_KEY]')
    .replace(/AQ\.[0-9A-Za-z_-]{20,}/g, '[REDACTED_AUTH_KEY]')
    .replace(/([?&](?:token|key|api_key|access_token)=)[^&\s]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/\bBearer\s+[A-Za-z0-9._-]{10,}\b/gi, 'Bearer [REDACTED_TOKEN]');

  const waqiToken = process.env.WAQI_TOKEN?.trim();
  if (waqiToken && waqiToken.length >= 8) {
    scrubbed = scrubbed.split(waqiToken).join('[REDACTED_WAQI_TOKEN]');
  }
  return scrubbed;
}
