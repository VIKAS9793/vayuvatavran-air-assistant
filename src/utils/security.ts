/**
 * Verifies same-origin browser requests to prevent cross-site quota abuse of server credentials.
 */
export function isTrustedOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite.toLowerCase() === 'cross-site') {
    return false;
  }

  const origin = request.headers.get('origin');
  if (!origin) return true;

  const expectedHost =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!expectedHost) return true;

  const primaryHost = expectedHost.split(',')[0]?.trim().toLowerCase();
  if (!primaryHost) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === primaryHost;
  } catch {
    return false;
  }
}
