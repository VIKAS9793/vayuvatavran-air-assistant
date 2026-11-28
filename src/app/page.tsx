import React from 'react';
import { DEFAULT_CITY } from '@/data/indianCities';
import { fetchAirQualityAssessment } from '@/services/openMeteo';
import { VayuVatavranApp } from '@/components/vayuvatavran/VayuVatavranApp';
import type { AirQualityAssessment } from '@/types/airQuality';

export const dynamic = 'force-dynamic';

export default async function HomePage(): Promise<React.ReactElement> {
  let initialAssessment: AirQualityAssessment | null = null;
  try {
    initialAssessment = await fetchAirQualityAssessment(DEFAULT_CITY);
  } catch {
    initialAssessment = null;
  }

  return <VayuVatavranApp initialAssessment={initialAssessment} />;
}
