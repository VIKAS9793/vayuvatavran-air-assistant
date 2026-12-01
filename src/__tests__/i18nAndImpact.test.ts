import { describe, expect, it } from 'vitest';
import { DEFAULT_CITY } from '@/data/indianCities';
import { EN_MESSAGES } from '@/i18n/messages.en';
import { loadMessages } from '@/i18n/messages';
import type { AirQualityAssessment } from '@/types/airQuality';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { calculateHouseholdImpact } from '@/utils/impactMath';

function collectKeyPaths(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') {
    return [prefix];
  }
  const paths: string[] = [];
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      paths.push(...collectKeyPaths(value, nextPath));
    } else {
      paths.push(nextPath);
    }
  }
  return paths.sort();
}

function collectResolvedStrings(obj: unknown): string[] {
  const strings: string[] = [];
  if (typeof obj === 'string') {
    strings.push(obj);
    return strings;
  }
  if (typeof obj === 'function') {
    try {
      const sample = (obj as (...args: unknown[]) => unknown)('Sample', 120, 4, 10, false, {
        dominantLabel: 'PM2.5',
        aqi: 150,
        exposurePct: 20,
        co2Kg: 3.4,
      });
      if (typeof sample === 'string') strings.push(sample);
    } catch {
      // Skip functions requiring complex objects
    }
    return strings;
  }
  if (typeof obj === 'object' && obj !== null) {
    for (const value of Object.values(obj as Record<string, unknown>)) {
      strings.push(...collectResolvedStrings(value));
    }
  }
  return strings;
}

function sampleFreshAssessment(): AirQualityAssessment {
  const cpcb = calculateCpcbAqi({
    pm25: 100,
    pm10: 160,
    no2: 35,
    so2: 12,
    coMgM3: 0.9,
    o3: 40,
  });

  return {
    city: DEFAULT_CITY,
    updatedAtIso: new Date().toISOString(),
    updatedAtLabel: '2:30 PM IST',
    dataSourceLabel: 'Regional atmospheric model',
    isCachedFallback: false,
    cpcb,
    pollutants: { pm25: 100, pm10: 160, no2: 35, so2: 12, coMgM3: 0.9, o3: 40 },
    weather: { temperatureC: 28, humidityPct: 55, windSpeedKmh: 8, inversionRisk: 'moderate' },
    hourly24h: [],
    bestWindow: {
      startHourLabel: '2 PM',
      endHourLabel: '5 PM',
      avgAqi: 135,
      avgPm25: 70,
      peakPm25: 140,
      exposureReductionPct: 50,
      summary: 'Cleaner afternoon breeze window.',
      hindiSummary: 'दोपहर में हवा अपेक्षाकृत साफ रहेगी।',
    },
    provenance: {
      kind: 'model_estimate',
      freshness: 'fresh',
      isMeasured: false,
      provider: 'Open-Meteo CAMS',
      fetchedAtIso: new Date().toISOString(),
      locationResolution: 'city_model',
      limitations: ['Model estimate'],
    },
  };
}

describe('Bilingual i18n Key Parity & Impact Credibility Invariants', () => {
  it('verifies complete structural key parity between English and Hindi dictionaries without em dashes', async () => {
    const hiMessages = await loadMessages('hi');
    const enPaths = collectKeyPaths(EN_MESSAGES);
    const hiPaths = collectKeyPaths(hiMessages);

    expect(hiPaths).toEqual(enPaths);

    for (const text of [...collectResolvedStrings(EN_MESSAGES), ...collectResolvedStrings(hiMessages)]) {
      expect(text).not.toContain('\u2014');
    }
  });

  it('starts My Habits baseline strictly at zero with proportional 4-step scaling and bilingual assumptions', () => {
    const assessment = sampleFreshAssessment();
    const zeroHabits = calculateHouseholdImpact(assessment, 'general', 0, 0);
    expect(zeroHabits.hasReliableInputs).toBe(true);
    expect(zeroHabits.inhaledPm25SavedUg).toBe(0);
    expect(zeroHabits.exposureReductionPct).toBe(0);
    expect(zeroHabits.commuteCo2SavedKg).toBe(0);

    const twoHabits = calculateHouseholdImpact(assessment, 'general', 2, 1);
    const fourHabits = calculateHouseholdImpact(assessment, 'general', 4, 2);

    expect(twoHabits.inhaledPm25SavedUg).toBeGreaterThan(0);
    expect(fourHabits.inhaledPm25SavedUg).toBeGreaterThan(twoHabits.inhaledPm25SavedUg);
    expect(twoHabits.commuteCo2SavedKg).toBeCloseTo(1.7, 1);
    expect(twoHabits.hindiAssumptions?.length).toBe(twoHabits.assumptions.length);

    const staleAssessment: AirQualityAssessment = {
      ...assessment,
      isCachedFallback: true,
      bestWindow: null,
      provenance: {
        kind: 'stale',
        freshness: 'stale',
        isMeasured: false,
        provider: 'Open-Meteo CAMS',
        fetchedAtIso: new Date().toISOString(),
        locationResolution: 'city_model',
        limitations: ['Stale data'],
      },
    };
    const unavailable = calculateHouseholdImpact(staleAssessment, 'general', 4, 1);
    expect(unavailable.hasReliableInputs).toBe(false);
    expect(unavailable.inhaledPm25SavedUg).toBe(0);
  });
});
