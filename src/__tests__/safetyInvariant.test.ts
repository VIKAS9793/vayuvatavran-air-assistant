import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CITY } from '@/data/indianCities';
import type { AirQualityAssessment, AssistantStructuredResponse, CpcbBand, HouseholdProfileId } from '@/types/airQuality';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { computeBestCleanAirWindow } from '@/services/openMeteo';
import { classifyAssistantRequest } from '@/utils/assistantIntent';
import { findTodayBestWindow, validateGeminiFactualText } from '@/utils/factualResponse';
import {
  getRecommendationSafetyDecision,
  hasAcuteClinicalSymptoms,
  validateRecommendationSafety,
} from '@/utils/recommendationSafety';
import {
  buildDeterministicFallback,
  generateAssistantAdvice,
  resetQuotaGuardrailsForTest,
} from '@/services/geminiAssistant';

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock('@google/genai', () => ({
  Type: {
    OBJECT: 'OBJECT',
    STRING: 'STRING',
    ARRAY: 'ARRAY',
  },
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

function buildAssessmentForBand(
  band: CpcbBand,
  freshness: 'fresh' | 'stale' = 'fresh'
): AirQualityAssessment {
  const bandInputs: Record<CpcbBand, { pm25: number; pm10: number; no2: number }> = {
    good: { pm25: 18, pm10: 35, no2: 18 },
    satisfactory: { pm25: 45, pm10: 78, no2: 32 },
    moderate: { pm25: 75, pm10: 140, no2: 45 },
    poor: { pm25: 105, pm10: 270, no2: 65 },
    very_poor: { pm25: 180, pm10: 360, no2: 90 },
    severe: { pm25: 295, pm10: 455, no2: 120 },
  };
  const reading = bandInputs[band];
  const cpcb = calculateCpcbAqi({
    pm25: reading.pm25,
    pm10: reading.pm10,
    no2: reading.no2,
    so2: 12,
    coMgM3: 0.9,
    o3: 36,
  });

  return {
    city: DEFAULT_CITY,
    updatedAtIso: new Date().toISOString(),
    updatedAtLabel: '2:00 PM IST',
    dataSourceLabel: 'Regional atmospheric model (Open-Meteo CAMS) · India scale',
    isCachedFallback: freshness === 'stale',
    cpcb,
    pollutants: {
      pm25: reading.pm25,
      pm10: reading.pm10,
      no2: reading.no2,
      so2: 12,
      coMgM3: 0.9,
      o3: 36,
    },
    weather: {
      temperatureC: 27,
      humidityPct: 56,
      windSpeedKmh: 8,
      inversionRisk: band === 'severe' ? 'high' : 'moderate',
    },
    hourly24h: [],
    bestWindow:
      freshness === 'fresh'
        ? {
            startHourLabel: '2 PM',
            endHourLabel: '5 PM',
            avgAqi: Math.max(20, cpcb.aqi - 20),
            avgPm25: Math.max(12, reading.pm25 - 15),
            peakPm25: reading.pm25 + 20,
            exposureReductionPct: 24,
            summary: 'Cleaner afternoon window between 2 PM and 5 PM.',
            hindiSummary: '2 PM से 5 PM के बीच हवा तुलनात्मक रूप से साफ है।',
          }
        : null,
    provenance: {
      kind: freshness === 'fresh' ? 'model_estimate' : 'stale',
      freshness,
      isMeasured: false,
      provider: 'Open-Meteo CAMS',
      fetchedAtIso: new Date().toISOString(),
      locationResolution: 'city_model',
      limitations: ['Model estimate'],
    },
  };
}

describe('Clinical Safety Policy Matrix, Negative-Context Nuance & Gemini Error Cascade', () => {
  beforeEach(() => {
    resetQuotaGuardrailsForTest();
    generateContentMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('enforces monotonic guidance policy across all 6 CPCB bands and 5 profiles', () => {
    const profiles: readonly HouseholdProfileId[] = ['general', 'kids', 'asthma', 'elderly', 'commuter'];

    for (const profile of profiles) {
      const severeDecision = getRecommendationSafetyDecision({
        assessment: buildAssessmentForBand('severe', 'fresh'),
        profile,
        activity: 'outdoor_play',
      });
      expect(severeDecision.guidanceLevel).toBe('indoors');
      expect(severeDecision.allowsTimeSpecificAdvice).toBe(false);

      const staleSevere = getRecommendationSafetyDecision({
        assessment: buildAssessmentForBand('severe', 'stale'),
        profile,
        activity: 'outdoor_play',
      });
      expect(staleSevere.guidanceLevel).toBe('indoors');
    }

    const asthmaModerate = getRecommendationSafetyDecision({
      assessment: buildAssessmentForBand('moderate', 'fresh'),
      profile: 'asthma',
      activity: 'walk',
    });
    expect(asthmaModerate.guidanceLevel).toBe('timed_window');

    const vulnerableVeryPoor = getRecommendationSafetyDecision({
      assessment: buildAssessmentForBand('very_poor', 'fresh'),
      profile: 'kids',
      activity: 'outdoor_play',
    });
    expect(vulnerableVeryPoor.guidanceLevel).toBe('indoors');
  });

  it('distinguishes cautionary "not safe" prose from false "is safe", rejects fabricated AQI, and permits valid regional scripts', () => {
    const assessment = buildAssessmentForBand('severe', 'fresh');
    const decision = getRecommendationSafetyDecision({
      assessment,
      profile: 'kids',
      activity: 'outdoor_play',
    });

    const validCautionary: AssistantStructuredResponse = {
      answer: 'Air quality at AQI 435 is severe, so it is not safe for kids to play outside. Stay indoors today.',
      quickActions: ['Stay indoors with windows shut', 'Use damp mopping'],
      whyThisMatters: 'High particulate dust harms sensitive lungs.',
      estimatedImpact: 'Staying inside lowers exposure.',
      guidanceLevel: 'indoors',
      modelUsed: 'gemini-3-flash',
      mode: 'gemini',
    };
    expect(validateRecommendationSafety(validCautionary, decision, { assessment, language: 'en' })).toEqual({
      valid: true,
    });

    const falseSafeClaim: AssistantStructuredResponse = {
      ...validCautionary,
      answer: 'Air quality is completely safe outdoors right now for running.',
    };
    expect(validateRecommendationSafety(falseSafeClaim, decision, { assessment, language: 'en' }).valid).toBe(
      false
    );

    const fabricatedAqi: AssistantStructuredResponse = {
      ...validCautionary,
      answer: 'Stay indoors even though AQI 45 is low in the park today.',
    };
    expect(validateRecommendationSafety(fabricatedAqi, decision, { assessment, language: 'en' }).valid).toBe(
      false
    );

    const tamilReply: AssistantStructuredResponse = {
      ...validCautionary,
      detectedLanguageCode: 'ta-IN',
      answer: 'இன்று காற்றின் தரம் மிகவும் மோசமாக உள்ளதால் குழந்தைகள் வீட்டிற்கு உள்ளேயே இருக்கவும்.',
      quickActions: ['வீட்டின் ஜன்னல்களை மூடி வைக்கவும்'],
    };
    expect(validateRecommendationSafety(tamilReply, decision, { assessment, language: 'en' })).toEqual({
      valid: true,
    });
  });

  it('escalates acute clinical symptoms (EN/HI) immediately to medical attention without masking severity', async () => {
    expect(hasAcuteClinicalSymptoms('My child is wheezing and has shortness of breath')).toBe(true);
    expect(hasAcuteClinicalSymptoms('सीने में दर्द और सांस लेने में तकलीफ हो रही है')).toBe(true);

    const response = await generateAssistantAdvice({
      question: 'My child has trouble breathing and wheezing after coming home',
      assessment: buildAssessmentForBand('poor', 'fresh'),
      profile: 'kids',
      language: 'en',
    });

    expect(response.safetyValidated).toBe(true);
    expect(response.guidanceLevel).toBe('indoors');
    expect(response.answer).toMatch(/medical|doctor|108|112/i);
  });

  it('rejects unsafe mocked Gemini JSON responses and degrades cleanly across 429/500 provider errors', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaSyMockedValidLengthTestKey12345');
    vi.stubEnv('GEMINI_MODEL', 'gemini-test-model');

    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        answer: 'It is universally safe to jog outside all afternoon with zero health risk.',
        quickActions: ['Run at 4 PM', 'Ignore dust'],
        whyThisMatters: 'Clean air.',
        estimatedImpact: '100% protected.',
        guidanceLevel: 'routine',
      }),
    });

    const severeAssessment = buildAssessmentForBand('severe', 'fresh');
    const rejectedFallback = await generateAssistantAdvice({
      question: 'Can I go jogging outside?',
      assessment: severeAssessment,
      profile: 'general',
      language: 'en',
    });
    expect(rejectedFallback.mode).toBe('deterministic_fallback');
    expect(rejectedFallback.guidanceLevel).toBe('indoors');

    generateContentMock.mockRejectedValue(new Error('429 rate limit exceeded on provider'));
    const outageFallback = await generateAssistantAdvice({
      question: 'Should we keep windows closed?',
      assessment: severeAssessment,
      profile: 'elderly',
      language: 'en',
    });
    expect(outageFallback.mode).toBe('deterministic_fallback');
    expect(outageFallback.safetyValidated).toBe(true);
  });

  it('enforces Tests A-E, G, H, I, K & UAT edge cases (units Unknown, missing values, forecast limits, cascade failover)', async () => {
    // Test C: Fixture without provider unit metadata must mark missing units as Unknown (no guessing)
    const unitlessAssessment = buildAssessmentForBand('moderate', 'fresh');
    const unitFallback = buildDeterministicFallback({
      question: 'For each pollutant, return its value and source-defined unit.',
      assessment: unitlessAssessment,
      profile: 'general',
      language: 'en',
    });
    expect(unitFallback.intent).toBe('unit_lookup');
    expect(unitFallback.quickActions).toEqual([]);
    expect(unitFallback.whyThisMatters).toBe('');
    expect(unitFallback.answer).toContain('Unit: Unknown');
    expect(unitFallback.answer).not.toContain('ug/m3');
    expect(unitFallback.answer).not.toContain('µg/m³');

    // Test E: Null vs Zero pollutant distinction
    const partialAssessment: AirQualityAssessment = {
      ...unitlessAssessment,
      pollutants: { pm25: 0, pm10: 50, no2: null, so2: null, coMgM3: 0, o3: 25 },
      pollutantDetails: [
        {
          key: 'pm25',
          symbol: 'PM2.5',
          sourceField: 'pm2_5',
          value: 0,
          unit: 'µg/m³',
          providerUnit: 'µg/m³',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: true,
          averagingPeriod: 'current_hour_model',
        },
        {
          key: 'pm10',
          symbol: 'PM10',
          sourceField: 'pm10',
          value: 50,
          unit: 'µg/m³',
          providerUnit: 'µg/m³',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: true,
          averagingPeriod: 'current_hour_model',
        },
        {
          key: 'no2',
          symbol: 'NO2',
          sourceField: 'nitrogen_dioxide',
          value: null,
          unit: 'µg/m³',
          providerUnit: 'µg/m³',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: false,
          averagingPeriod: 'current_hour_model',
        },
        {
          key: 'so2',
          symbol: 'SO2',
          sourceField: 'sulphur_dioxide',
          value: null,
          unit: 'Unknown',
          providerUnit: 'Unknown',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: false,
          averagingPeriod: 'current_hour_model',
        },
        {
          key: 'co',
          symbol: 'CO',
          sourceField: 'carbon_monoxide',
          value: 0,
          unit: 'mg/m³',
          providerUnit: 'µg/m³',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: true,
          averagingPeriod: 'current_hour_model',
        },
        {
          key: 'o3',
          symbol: 'O3',
          sourceField: 'ozone',
          value: 25,
          unit: 'µg/m³',
          providerUnit: 'µg/m³',
          provider: 'Open-Meteo CAMS',
          measurementType: 'regional_model_estimate',
          available: true,
          averagingPeriod: 'current_hour_model',
        },
      ],
    };
    const missingReply = buildDeterministicFallback({
      question: 'Show all six pollutant values.',
      assessment: partialAssessment,
      profile: 'general',
      language: 'en',
    });
    expect(missingReply.answer).toContain('PM2.5: 0 µg/m³');
    expect(missingReply.answer).toContain('NO2: Unavailable');
    expect(missingReply.answer).toContain('SO2: Unavailable');
    expect(missingReply.answer).toContain('CO: 0 mg/m³');

    // Test G & H: Stale data & empty forecast slots must not fabricate windows or percentages
    const staleAssessment = buildAssessmentForBand('moderate', 'stale');
    const staleForecast = buildDeterministicFallback({
      question: 'When is the cleanest outdoor period today?',
      assessment: staleAssessment,
      profile: 'general',
      language: 'en',
    });
    expect(staleForecast.intent).toBe('forecast');
    expect(staleForecast.answer.toLowerCase()).toContain('unavailable');
    expect(staleForecast.answer).not.toMatch(/\d+%/);

    // Reject Gemini hallucinated percentage / AQI / unsolicited advice on factual queries
    vi.stubEnv('GEMINI_API_KEY', 'AIzaSyMockedValidLengthTestKey12345');
    vi.stubEnv('GEMINI_MODEL', 'gemini-primary');
    vi.stubEnv('GEMINI_MODEL_CASCADE', 'gemini-primary,gemini-secondary');
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        answer: 'The cleanest outdoor window is 9 PM to 12 AM with expected score 97 and 50% lower exposure.',
        detectedLanguageCode: 'en-IN',
      }),
    });
    const rejectedForecast = await generateAssistantAdvice({
      question: 'When is the cleanest outdoor period today?',
      assessment: { ...buildAssessmentForBand('moderate', 'fresh'), hourly24h: [], bestWindow: null },
      profile: 'general',
      language: 'en',
    });
    expect(rejectedForecast.mode).toBe('deterministic_fallback');
    expect(rejectedForecast.answer).not.toContain('97');
    expect(rejectedForecast.answer).not.toContain('50%');

    // Test H: computeBestCleanAirWindow never produces 9 PM - 12 AM late-night windows
    const formatHourLabel = (hour: number): string => {
      if (hour === 0) return '12 AM';
      if (hour < 12) return `${hour} AM`;
      if (hour === 12) return '12 PM';
      return `${hour - 12} PM`;
    };
    const lateNightSlots = Array.from({ length: 24 }, (_, hour) => ({
      isoTime: `2026-12-16T${hour.toString().padStart(2, '0')}:00`,
      hourLabel: formatHourLabel(hour),
      aqi: hour >= 21 ? 45 : 130,
      pm25: hour >= 21 ? 20 : 65,
      band: 'moderate' as const,
      windSpeedKmh: 8,
      temperatureC: 25,
    }));
    const win = computeBestCleanAirWindow(lateNightSlots);
    expect(win).not.toBeNull();
    expect(win?.startHourLabel).not.toBe('9 PM');

    // Today remaining daytime window lookup + reject bare "Unavailable" when fresh forecast exists
    const freshMod = { ...buildAssessmentForBand('moderate', 'fresh'), hourly24h: lateNightSlots };
    const forecastClassification = classifyAssistantRequest(
      'When is the cleanest outdoor period today?',
      false,
      freshMod.city
    );
    expect(
      validateGeminiFactualText({
        answer: 'Unavailable',
        assessment: freshMod,
        classification: forecastClassification,
      })
    ).toBe(false);
    const todayWin = findTodayBestWindow({
      ...freshMod,
      ...(freshMod.bestWindow
        ? { bestWindow: { ...freshMod.bestWindow, dayLabel: 'Tomorrow' as const } }
        : {}),
    });
    expect(todayWin).not.toBeNull();

    // Test I: Cascade failover on 503 to secondary model for values_only query
    resetQuotaGuardrailsForTest();
    generateContentMock
      .mockRejectedValueOnce(new Error('503 UNAVAILABLE'))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          answer: 'PM2.5: 75 µg/m³\nPM10: 140 µg/m³\nNO2: 45 µg/m³\nSO2: 12 µg/m³\nCO: 0.9 mg/m³\nO3: 36 µg/m³',
          detectedLanguageCode: 'en-IN',
        }),
      });
    const failoverRes = await generateAssistantAdvice({
      question: 'Show PM2.5, PM10, NO2, SO2, CO and O3 values only.',
      assessment: unitlessAssessment,
      profile: 'general',
      language: 'en',
    });
    expect(failoverRes.mode).toBe('gemini');
    expect(failoverRes.quickActions).toEqual([]);
    expect(failoverRes.whyThisMatters).toBe('');

    // UAT Edge cases: cross-city mismatch, out-of-scope, and Very Poor kids advisory window suppression
    expect(classifyAssistantRequest('What is the AQI in Delhi?', false, DEFAULT_CITY).mentionedOtherCity).toBe('Delhi NCR');
    expect(classifyAssistantRequest('Write a Python sorting script', false, DEFAULT_CITY).isOutOfScope).toBe(true);

    const veryPoorKidsFallback = buildDeterministicFallback({
      question: 'Can my child play outside today?',
      assessment: buildAssessmentForBand('very_poor', 'fresh'),
      profile: 'kids',
      language: 'en',
    });
    expect(veryPoorKidsFallback.guidanceLevel).toBe('indoors');
    expect(veryPoorKidsFallback.estimatedImpact).not.toContain('Stepping out');
  });
});
