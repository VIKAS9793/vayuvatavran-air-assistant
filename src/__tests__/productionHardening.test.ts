import { describe, expect, it } from 'vitest';
import { DEFAULT_CITY } from '@/data/indianCities';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { calculateHouseholdImpact } from '@/utils/impactMath';
import {
  getRecommendationSafetyDecision,
  validateRecommendationSafety,
} from '@/utils/recommendationSafety';
import type { AirQualityAssessment, CpcbBand, HouseholdProfileId } from '@/types/airQuality';
import type { DataFreshness } from '@/types/dataProvenance';

function buildAssessment(
  band: CpcbBand,
  freshness: DataFreshness = 'fresh',
  withWindow = true
): AirQualityAssessment {
  const pollutants = { pm25: 80, pm10: 120, no2: 30, so2: 10, coMgM3: 0.8, o3: 32 };
  const cpcb = { ...calculateCpcbAqi(pollutants), band };
  return {
    city: DEFAULT_CITY,
    updatedAtIso: new Date().toISOString(),
    updatedAtLabel: '11:00 AM IST',
    dataSourceLabel: freshness === 'stale' ? 'Stale cached air estimate' : 'Open-Meteo model estimate',
    isCachedFallback: freshness === 'stale',
    provenance: {
      kind: freshness === 'stale' ? 'stale' : 'model_estimate',
      freshness,
      provider: 'Open-Meteo CAMS',
      locationResolution: 'coordinate_model',
      ageMinutes: freshness === 'stale' ? 90 : 2,
      limitations: [],
    },
    cpcb,
    pollutants,
    weather: { temperatureC: 27, humidityPct: 55, windSpeedKmh: 9, inversionRisk: 'moderate' },
    hourly24h: [],
    bestWindow: withWindow
      ? {
          startHourLabel: '2 PM',
          endHourLabel: '5 PM',
          avgAqi: 110,
          avgPm25: 52,
          peakPm25: 90,
          exposureReductionPct: 42,
          summary: 'Cleaner comparative hours: 2 PM-5 PM.',
          hindiSummary: '2 PM-5 PM तुलनात्मक रूप से साफ समय है।',
        }
      : null,
  };
}

describe('production hardening contracts', () => {
  it('does not invent an exposure estimate when forecast inputs are incomplete', () => {
    const assessment = buildAssessment('moderate', 'fresh', false);
    const impact = calculateHouseholdImpact(assessment, 'general', 0, 0);

    expect(impact.hasReliableInputs).toBe(false);
    expect(impact.inhaledPm25SavedUg).toBe(0);
    expect(impact.assumptions.join(' ')).toContain('unavailable');
  });

  it('applies a distinct deterministic safety policy to every CPCB band', () => {
    const cases: Array<[CpcbBand, HouseholdProfileId, string]> = [
      ['good', 'general', 'routine'],
      ['satisfactory', 'general', 'routine'],
      ['moderate', 'general', 'timed_window'],
      ['poor', 'general', 'limit_exertion'],
      ['very_poor', 'kids', 'indoors'],
      ['severe', 'general', 'indoors'],
    ];

    for (const [band, profile, expected] of cases) {
      expect(
        getRecommendationSafetyDecision({
          assessment: buildAssessment(band),
          profile,
          activity: 'outdoor_play',
        }).guidanceLevel
      ).toBe(expected);
    }
  });

  it('blocks time-specific or falsely safe AI copy for stale and severe conditions', () => {
    const staleDecision = getRecommendationSafetyDecision({
      assessment: buildAssessment('moderate', 'stale'),
      profile: 'general',
      activity: 'walk',
    });
    expect(staleDecision.allowsTimeSpecificAdvice).toBe(false);

    const staleResponse = {
      answer: 'The air is safe. Go out at 2 PM.',
      quickActions: ['Walk at 2 PM'],
      whyThisMatters: 'This is safe for everyone.',
      estimatedImpact: 'Lower exposure',
      guidanceLevel: 'timed_window' as const,
      modelUsed: 'test',
      mode: 'gemini' as const,
    };
    expect(validateRecommendationSafety(staleResponse, staleDecision).valid).toBe(false);

    const severeDecision = getRecommendationSafetyDecision({
      assessment: buildAssessment('severe'),
      profile: 'general',
      activity: 'general_question',
    });
    expect(severeDecision.guidanceLevel).toBe('indoors');
    expect(severeDecision.requiredTerms).toContain('indoors');
  });

  it('preserves unavailable pollutant semantics in CPCB calculation', () => {
    expect(() => calculateCpcbAqi({ pm25: null, pm10: null, no2: null, so2: null, coMgM3: null, o3: null })).toThrow();
    expect(calculateCpcbAqi({ pm25: 40, pm10: null, no2: null, so2: null, coMgM3: null, o3: null }).aqi).toBeGreaterThan(0);
  });
});
