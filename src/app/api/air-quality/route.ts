import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DEFAULT_CITY, inferLandmarkKey, isWithinIndiaBounds } from '@/data/indianCities';
import { fetchAirQualityAssessment } from '@/services/openMeteo';
import {
  reverseGeocodeIndiaLocality,
  searchIndianCities,
} from '@/services/indiaGeocoding';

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
    const parsedSearch = searchSchema.safeParse({ q });
    if (!parsedSearch.success) {
      return NextResponse.json(
        { error: 'Please type 2 to 60 letters to search an Indian city.' },
        { status: 400 }
      );
    }

    try {
      const results = await searchIndianCities(parsedSearch.data.q);
      return NextResponse.json({ results });
    } catch {
      return NextResponse.json(
        { error: 'Unable to search cities right now. Please try again.' },
        { status: 502 }
      );
    }
  }

  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');

  let targetCity = DEFAULT_CITY;

  if (latParam !== null && lonParam !== null) {
    const parsedCoords = coordsSchema.safeParse({
      id: searchParams.get('id') ?? undefined,
      lat: latParam,
      lon: lonParam,
      name: searchParams.get('name') ?? undefined,
      state: searchParams.get('state') ?? undefined,
      geolocated: searchParams.get('geolocated') ?? undefined,
    });

    if (!parsedCoords.success) {
      return NextResponse.json(
        { error: 'Invalid location coordinates provided.' },
        { status: 400 }
      );
    }

    if (!isWithinIndiaBounds(parsedCoords.data.lat, parsedCoords.data.lon)) {
      return NextResponse.json(
        {
          error:
            'Your GPS coordinates appear outside India. VayuVatavran currently covers Indian cities and towns only.',
        },
        { status: 422 }
      );
    }

    const isGeo = parsedCoords.data.geolocated === 'true';
    let cityName = parsedCoords.data.name;
    let stateName = parsedCoords.data.state;

    if (isGeo || !cityName) {
      const resolved = await reverseGeocodeIndiaLocality(
        parsedCoords.data.lat,
        parsedCoords.data.lon
      );
      if (!resolved) {
        return NextResponse.json(
          {
            error:
              'Your detected location appears outside India. Please pick any Indian city instead.',
          },
          { status: 422 }
        );
      }
      cityName = resolved.name;
      stateName = resolved.state;
    }

    targetCity = {
      id:
        parsedCoords.data.id ??
        `loc-${parsedCoords.data.lat.toFixed(2)}-${parsedCoords.data.lon.toFixed(2)}`,
      name: cityName,
      hindiName: cityName,
      state: stateName ?? 'India',
      latitude: parsedCoords.data.lat,
      longitude: parsedCoords.data.lon,
      landmarkKey: inferLandmarkKey(cityName, stateName ?? ''),
      isGeolocated: isGeo,
    };
  }

  try {
    const assessment = await fetchAirQualityAssessment(targetCity);
    return NextResponse.json(assessment, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to fetch live air quality updates right now.' },
      { status: 502 }
    );
  }
}
