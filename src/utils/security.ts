function matchesExpectedHost(rawUrl: string, primaryHost: string): boolean {
  try {
    return new URL(rawUrl).host.toLowerCase() === primaryHost;
  } catch {
    return false;
  }
}

/**
 * Verifies same-origin browser requests to prevent cross-site quota abuse of server credentials.
 * Fails closed in production when mutating requests omit both Origin and Referer headers.
 */
export function isTrustedOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite.toLowerCase() === 'cross-site') {
    return false;
  }

  const expectedHost =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const primaryHost = expectedHost?.split(',')[0]?.trim().toLowerCase() ?? '';

  const origin = request.headers.get('origin');
  if (origin) {
    return primaryHost ? matchesExpectedHost(origin, primaryHost) : true;
  }

  const referer = request.headers.get('referer');
  if (referer) {
    return primaryHost ? matchesExpectedHost(referer, primaryHost) : true;
  }

  return process.env.NODE_ENV !== 'production';
}
