import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  DEFAULT_CITY,
  INDIAN_CITY_PRESETS,
  inferLandmarkKey,
  isWithinIndiaBounds,
} from '@/data/indianCities';
import type { CityLocation } from '@/types/airQuality';
import { fetchAirQualityAssessment } from '@/services/openMeteo';
import { reverseGeocodeIndiaLocality, searchIndianCities } from '@/services/indiaGeocoding';

export const dynamic = 'force-dynamic';

const NO_CDN_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Netlify-CDN-Cache-Control': 'no-store',
} as const;

const coordsSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  name: z.string().trim().min(1).max(80).optional(),
  state: z.string().trim().min(1).max(80).optional(),
  geolocated: z.enum(['true', 'false']).optional(),
});

const searchSchema = z.object({
  q: z.string().trim().min(2).max(60),
});

async function handleCitySearch(q: string): Promise<NextResponse> {
  const parsedSearch = searchSchema.safeParse({ q });
  if (!parsedSearch.success) {
    return NextResponse.json(
      { error: 'Please type 2 to 60 letters to search an Indian city.' },
      { status: 400 }
    );
  }

  try {
    const results = await searchIndianCities(parsedSearch.data.q);
    return NextResponse.json({ results }, { headers: NO_CDN_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: 'Unable to search cities right now. Please try again.' },
      { status: 502, headers: NO_CDN_STORE_HEADERS }
    );
  }
}

function buildCityLocation(params: {
  readonly id?: string;
  readonly lat: number;
  readonly lon: number;
  readonly cityName: string;
  readonly stateName: string;
  readonly isGeo: boolean;
}): CityLocation {
  const { id, lat, lon, cityName, stateName, isGeo } = params;
  const matchedPreset = !isGeo && id ? INDIAN_CITY_PRESETS.find((c) => c.id === id) : undefined;
  let hindiName = matchedPreset?.hindiName ?? cityName;
  if (isGeo && cityName === 'Current Location') {
    hindiName = 'आपका स्थान';
  }
  return {
    id: id ?? `loc-${lat.toFixed(2)}-${lon.toFixed(2)}`,
    name: cityName,
    hindiName,
    state: stateName,
    latitude: lat,
    longitude: lon,
    landmarkKey: matchedPreset?.landmarkKey ?? inferLandmarkKey(cityName, stateName),
    isGeolocated: isGeo,
  };
}

async function resolveTargetCity(
  searchParams: URLSearchParams
): Promise<
  | { ok: true; city: CityLocation }
  | { ok: false; status: 400 | 422; error: string }
> {
  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');
  if (latParam === null || lonParam === null) {
    return { ok: true, city: DEFAULT_CITY };
  }

  const parsedCoords = coordsSchema.safeParse({
    id: searchParams.get('id') ?? undefined,
    lat: latParam,
    lon: lonParam,
    name: searchParams.get('name') ?? undefined,
    state: searchParams.get('state') ?? undefined,
    geolocated: searchParams.get('geolocated') ?? undefined,
  });
  if (!parsedCoords.success) {
    return { ok: false, status: 400, error: 'Invalid location coordinates provided.' };
  }

  const { lat, lon, id, name, state, geolocated } = parsedCoords.data;
  if (!isWithinIndiaBounds(lat, lon)) {
    return {
      ok: false,
      status: 422,
      error:
        'Your GPS coordinates appear outside India. VayuVatavran currently covers Indian cities and towns only.',
    };
  }

  const isGeo = geolocated === 'true';
  if (!isGeo && name) {
    return {
      ok: true,
      city: buildCityLocation({ id, lat, lon, cityName: name, stateName: state ?? 'India', isGeo }),
    };
  }

  const resolved = await reverseGeocodeIndiaLocality(lat, lon);
  if (!resolved) {
    return {
      ok: false,
      status: 422,
      error: 'Your detected location appears outside India. Please pick any Indian city instead.',
    };
  }

  return {
    ok: true,
    city: buildCityLocation({
      id,
      lat,
      lon,
      cityName: resolved.name,
      stateName: resolved.state,
      isGeo,
    }),
  };
}

/**
 * Server-side India air-quality & search handler:
 * - `?q=` performs India-confined city autocomplete search.
 * - `?lat=&lon=` enforces India bounds, reverse-geocodes GPS localities, and returns CPCB telemetry.
 * - No params returns live Mumbai default telemetry.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  if (q !== null) {
    return handleCitySearch(q);
  }

  const resolved = await resolveTargetCity(searchParams);
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: resolved.status, headers: NO_CDN_STORE_HEADERS }
    );
  }

  try {
    const assessment = await fetchAirQualityAssessment(resolved.city);
    return NextResponse.json(assessment, { headers: NO_CDN_STORE_HEADERS });
  } catch {
    return NextResponse.json(
      { error: 'Unable to fetch live air quality updates right now.' },
      { status: 502, headers: NO_CDN_STORE_HEADERS }
    );
  }
}
