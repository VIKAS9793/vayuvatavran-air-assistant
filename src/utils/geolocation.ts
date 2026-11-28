export const HIGH_ACCURACY_GEO_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 4500,
  maximumAge: 300_000,
} as const satisfies PositionOptions;

export const COARSE_ACCURACY_GEO_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 600_000,
} as const satisfies PositionOptions;

export type GeolocationPermissionState = PermissionState | 'unsupported';

export type GeolocationFailureKind = 'unsupported' | 'denied' | 'unavailable';

/**
 * Typed browser geolocation client error preserving normalized failure classification.
 */
export class GeolocationClientError extends Error {
  public readonly kind: GeolocationFailureKind;
  public readonly code?: number;

  public constructor(kind: GeolocationFailureKind, message: string, code?: number) {
    super(message);
    this.name = 'GeolocationClientError';
    this.kind = kind;
    this.code = code;
  }
}

/**
 * Verifies finite WGS-84 coordinate bounds to reject NaN or corrupted sensor readings.
 */
export function isValidCoordinatePair(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Detects touch or coarse-pointer devices (phones/tablets) that benefit from an initial
 * high-accuracy GNSS attempt before falling back to Wi-Fi/cell triangulation.
 */
export function shouldPreferHighAccuracy(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const hasCoarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasTouchPoints =
    typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0;
  return hasCoarsePointer || hasTouchPoints;
}

/**
 * Queries the browser Permissions API for geolocation status safely across all engines.
 */
export async function queryGeolocationPermissionStatus(): Promise<PermissionStatus | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== 'function'
  ) {
    return null;
  }
  try {
    return await navigator.permissions.query({ name: 'geolocation' });
  } catch {
    return null;
  }
}

/**
 * Returns the simplified geolocation permission state without throwing in unsupported browsers.
 */
export async function queryGeolocationPermission(): Promise<GeolocationPermissionState> {
  const status = await queryGeolocationPermissionStatus();
  return status ? status.state : 'unsupported';
}

function getSinglePosition(
  geo: Geolocation,
  options: PositionOptions
): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    geo.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => reject(err),
      options
    );
  });
}

async function fetchValidatedPosition(
  geo: Geolocation,
  options: PositionOptions
): Promise<GeolocationCoordinates> {
  const coords = await getSinglePosition(geo, options);
  if (!isValidCoordinatePair(coords.latitude, coords.longitude)) {
    throw new GeolocationClientError('unavailable', 'Received invalid coordinate pair.');
  }
  return coords;
}

function isRetryableGeoError(err: unknown): boolean {
  if (!err || typeof err !== 'object' || !('code' in err)) return false;
  const code = (err as { readonly code: unknown }).code;
  return code === 2 || code === 3;
}

function mapGeolocationError(err: unknown): GeolocationClientError {
  if (err instanceof GeolocationClientError) return err;
  if (!err || typeof err !== 'object' || !('code' in err)) {
    return new GeolocationClientError('unavailable', 'Geolocation lookup failed.');
  }
  const rawCode = (err as { readonly code: unknown }).code;
  const numericCode = typeof rawCode === 'number' ? rawCode : undefined;
  const msg =
    'message' in err && typeof (err as { readonly message: unknown }).message === 'string'
      ? (err as { readonly message: string }).message
      : 'Geolocation lookup failed.';
  if (numericCode === 1) {
    return new GeolocationClientError('denied', msg, 1);
  }
  return new GeolocationClientError('unavailable', msg, numericCode);
}

/**
 * Requests device coordinates using device-aware Option A resolution:
 * non-touch desktops query fast Wi-Fi/network triangulation directly (`enableHighAccuracy: false`),
 * while touch/mobile devices try GNSS high-accuracy first and fall back to coarse accuracy on error codes 2/3.
 */
export async function requestPositionWithFallback(params?: {
  readonly highAccuracy?: boolean;
}): Promise<GeolocationCoordinates> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new GeolocationClientError('unsupported', 'Geolocation API is not supported.');
  }
  const geo = navigator.geolocation;
  const useHighFirst = params?.highAccuracy ?? shouldPreferHighAccuracy();

  if (!useHighFirst) {
    try {
      return await fetchValidatedPosition(geo, COARSE_ACCURACY_GEO_OPTIONS);
    } catch (err) {
      throw mapGeolocationError(err);
    }
  }

  try {
    return await fetchValidatedPosition(geo, HIGH_ACCURACY_GEO_OPTIONS);
  } catch (err) {
    if (!isRetryableGeoError(err)) {
      throw mapGeolocationError(err);
    }
    try {
      return await fetchValidatedPosition(geo, COARSE_ACCURACY_GEO_OPTIONS);
    } catch (fallbackErr) {
      throw mapGeolocationError(fallbackErr);
    }
  }
}

/**
 * Maps any geolocation exception or DOM PositionError into a normalized UI failure kind.
 */
export function classifyGeolocationFailure(err: unknown): GeolocationFailureKind {
  return mapGeolocationError(err).kind;
}
