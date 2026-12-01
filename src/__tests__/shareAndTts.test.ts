import { describe, expect, it } from 'vitest';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { DEFAULT_CITY, INDIAN_CITY_PRESETS, getLandmarkCaption, inferLandmarkKey } from '@/data/indianCities';
import {
  buildAiReplyShareText,
  buildFamilyAdvisoryText,
  buildImpactShareText,
  buildWhatsAppShareUrl,
} from '@/utils/shareAndTts';
import type { AirQualityAssessment } from '@/types/airQuality';

function makeSampleAssessment(): AirQualityAssessment {
  const cpcb = calculateCpcbAqi({
    pm25: 95,
    pm10: 145,
    no2: 32,
    so2: 12,
    coMgM3: 0.9,
    o3: 38,
  });

  return {
    city: DEFAULT_CITY,
    updatedAtIso: new Date().toISOString(),
    updatedAtLabel: '8:30 PM IST',
    dataSourceLabel: 'Live local air check · Official India scale',
    isCachedFallback: false,
    cpcb,
    pollutants: { pm25: 95, pm10: 145, no2: 32, so2: 12, coMgM3: 0.9, o3: 38 },
    weather: { temperatureC: 26, humidityPct: 60, windSpeedKmh: 9.5, inversionRisk: 'moderate' },
    hourly24h: [],
    bestWindow: {
      startHourLabel: '1 PM',
      endHourLabel: '4 PM',
      avgAqi: 120,
      avgPm25: 55,
      peakPm25: 130,
      exposureReductionPct: 45,
      summary: 'Cleaner breeze window: 1 PM-4 PM.',
      hindiSummary: 'साफ समय: 1 PM-4 PM।',
    },
  };
}

describe('WhatsApp Share, Bilingual Advisory & Indian City/State Silhouettes', () => {
  it('generates clean EN and HI WhatsApp share messages and valid wa.me URLs without em dashes', () => {
    const sample = makeSampleAssessment();
    const enMsg = buildFamilyAdvisoryText(sample, 'kids', 'en');
    const hiMsg = buildFamilyAdvisoryText(sample, 'elderly', 'hi');

    expect(enMsg).toContain('Mumbai');
    expect(enMsg).toContain('1.');
    expect(enMsg).toContain('not a substitute for a doctor');
    expect(enMsg).not.toContain('\u2014');
    expect(enMsg).not.toContain('\u2013');
    expect(hiMsg).toContain('मुंबई');
    expect(hiMsg).toContain('1.');
    expect(hiMsg).toContain('डॉक्टर का विकल्प नहीं');
    expect(hiMsg).not.toContain('\u2014');
    expect(hiMsg).not.toContain('\u2013');

    const staleSample: AirQualityAssessment = {
      ...sample,
      isCachedFallback: true,
      provenance: {
        kind: 'stale',
        freshness: 'stale',
        isMeasured: false,
        provider: 'Open-Meteo CAMS',
        fetchedAtIso: new Date().toISOString(),
        locationResolution: 'city_model',
        limitations: ['Stale reading'],
      },
    };
    const staleShare = buildFamilyAdvisoryText(staleSample, 'general', 'en');
    expect(staleShare).toContain('Older cached reading');
    expect(staleShare).toContain('Reliable hours unavailable');

    const waUrl = buildWhatsAppShareUrl(enMsg);
    expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(waUrl.replace('https://wa.me/?text=', ''))).toContain('Mumbai');
  });

  it('builds AI reply and impact habit share text cleanly without false protection claims', () => {
    const replyText = buildAiReplyShareText(
      'Can kids play outside?',
      {
        answer: 'Step out during 1 PM to 4 PM when air is clearer\u2014keep masks handy.',
        quickActions: ['Play between 1 PM and 4 PM', 'Keep windows shut tonight', 'Damp mop floors'],
        whyThisMatters: 'Afternoon sun lifts dust.',
        estimatedImpact: 'About 45% cleaner air.',
        modelUsed: 'gemini-3.5-flash-lite',
        mode: 'gemini',
      },
      'Jaipur',
      'en'
    );
    expect(replyText).toContain('Jaipur');
    expect(replyText).toContain('1. Play between 1 PM and 4 PM');
    expect(replyText).toContain('Why it helps:');
    expect(replyText).not.toContain('\u2014');
    expect(replyText).not.toContain('\u2013');

    const impactText = buildImpactShareText({
      cityName: 'Kolkata',
      protectionPct: 28,
      dustSavedUg: 140,
      co2SavedKg: 3.4,
      completedCount: 3,
      sharedRides: 2,
      period: 'today',
      language: 'en',
    });
    expect(impactText).toContain('Kolkata');
    expect(impactText).toContain('28%');
    expect(impactText).toContain('Modelled dust exposure change');
    expect(impactText).not.toContain('protection');
    expect(impactText).not.toContain('\u2014');
    expect(impactText).not.toContain('\u2013');

    const impactHi = buildImpactShareText({
      cityName: 'कोलकाता',
      protectionPct: 0,
      dustSavedUg: 0,
      co2SavedKg: 0,
      completedCount: 0,
      sharedRides: 0,
      period: 'today',
      language: 'hi',
    });
    expect(impactHi).not.toContain('सुरक्षा');
    expect(impactHi).not.toContain('\u2014');
  });

  it('resolves authentic landmarks for major Indian cities and state fallback queries', () => {
    expect(inferLandmarkKey('Mumbai', 'Maharashtra')).toBe('mumbai');
    expect(inferLandmarkKey('Nagpur', 'Maharashtra')).toBe('pune');
    expect(inferLandmarkKey('Udaipur', 'Rajasthan')).toBe('jaipur');
    expect(inferLandmarkKey('Warangal', 'Telangana')).toBe('hyderabad');
    expect(inferLandmarkKey('Coimbatore', 'Tamil Nadu')).toBe('chennai');
    expect(inferLandmarkKey('Surat', 'Gujarat')).toBe('ahmedabad');
    expect(inferLandmarkKey('Thiruvananthapuram', 'Kerala')).toBe('kochi');
    expect(inferLandmarkKey('Amritsar', 'Punjab')).toBe('punjab');
    expect(inferLandmarkKey('Chandigarh', 'Chandigarh')).toBe('chandigarh');
    expect(inferLandmarkKey('Shillong', 'Meghalaya')).toBe('northeast');
    expect(inferLandmarkKey('Leh', 'Ladakh')).toBe('himalayas');
    expect(inferLandmarkKey('Puri', 'Odisha')).toBe('odisha');
    expect(inferLandmarkKey('Agra', 'Uttar Pradesh')).toBe('agra');

    for (const preset of INDIAN_CITY_PRESETS) {
      expect(getLandmarkCaption(preset.landmarkKey, 'en').length).toBeGreaterThan(4);
      expect(getLandmarkCaption(preset.landmarkKey, 'hi').length).toBeGreaterThan(2);
    }
  });
});
