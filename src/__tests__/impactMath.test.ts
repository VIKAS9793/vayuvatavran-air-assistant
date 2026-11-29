import { describe, expect, it } from 'vitest';
import { DEFAULT_CITY } from '@/data/indianCities';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { buildPersonalizedTriage, calculateHouseholdImpact } from '@/utils/impactMath';
import type { AirQualityAssessment } from '@/types/airQuality';

function createSampleAssessment(pm25 = 108): AirQualityAssessment {
  const pollutants = {
    pm25,
    pm10: 150,
    no2: 45,
    so2: 14,
    coMgM3: 1.1,
    o3: 36,
  };
  return {
    city: DEFAULT_CITY,
    updatedAtIso: '2026-11-27T08:30:00.000Z',
    updatedAtLabel: '2:00 PM IST',
    dataSourceLabel: 'Live Open-Meteo CAMS Feed · Indian CPCB NAQI Scale',
    isCachedFallback: false,
    provenance: {
      kind: 'model_estimate',
      freshness: 'fresh',
      provider: 'Open-Meteo CAMS',
      locationResolution: 'coordinate_model',
      limitations: [],
    },
    cpcb: calculateCpcbAqi(pollutants),
    pollutants,
    weather: {
      temperatureC: 24,
      humidityPct: 60,
      windSpeedKmh: 8,
      inversionRisk: 'moderate',
    },
    hourly24h: [],
    bestWindow: {
      startHourLabel: '1 PM',
      endHourLabel: '4 PM',
      avgAqi: 140,
      avgPm25: 72,
      peakPm25: 120,
      exposureReductionPct: 40,
      summary: 'Best clean-air & ventilation window is 1 PM–4 PM.',
      hindiSummary: 'दोपहर 1 PM–4 PM सबसे साफ हवा का समय है।',
    },
  };
}

describe('Household Impact & Personalization Engine', () => {
  it('computes non-negative deterministic PM2.5 inhalation savings and CO2 savings', () => {
    const assessment = createSampleAssessment(108);
    const impact = calculateHouseholdImpact(assessment, 'kids', 3, 2);

    expect(impact.inhaledPm25SavedUg).toBeGreaterThan(0);
    expect(impact.exposureReductionPct).toBeGreaterThan(0);
    expect(impact.exposureReductionPct).toBeLessThanOrEqual(65);
    expect(impact.commuteCo2SavedKg).toBe(3.4);
    expect(impact.assumptions.length).toBeGreaterThanOrEqual(3);
  });

  it('adapts action triage headlines specifically to household vulnerability profile', () => {
    const assessment = createSampleAssessment(108); // Poor AQI ~260
    const kidsTriage = buildPersonalizedTriage(assessment, 'kids');
    const elderlyTriage = buildPersonalizedTriage(assessment, 'elderly');

    expect(kidsTriage).toHaveLength(3);
    expect(kidsTriage[0]?.title.toLowerCase()).toContain('children');
    expect(kidsTriage[0]?.hindiSummary.length).toBeGreaterThan(10);
    expect(kidsTriage[0]?.hindiImpactBadge.length).toBeGreaterThan(4);
    expect(elderlyTriage[0]?.title.toLowerCase()).toContain('walk');
  });
});
