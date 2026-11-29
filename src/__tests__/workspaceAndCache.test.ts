import { describe, expect, it } from 'vitest';
import { TtlBoundedCache } from '@/utils/boundedCache';
import { computeBestCleanAirWindow } from '@/services/openMeteo';
import {
  DEFAULT_CITY,
  getLandmarkCaption,
  inferLandmarkKey,
} from '@/data/indianCities';
import {
  HOUSEHOLD_PROFILES,
  getIndoorDefenseTips,
  getQuickFamilyPrompts,
  getRoutineChecklistItems,
} from '@/data/familyGuidanceContent';
import {
  INITIAL_ASSISTANT_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  workspaceReducer,
} from '@/machines/appStateMachine';
import { getMessages, loadMessages } from '@/i18n/messages';
import { computeHourlyChartGeometry } from '@/utils/chartGeometry';
import { getSegmentShapeClass } from '@/components/m3e/ButtonGroup';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import type { AirQualityAssessment, HourlyAirSlot } from '@/types/airQuality';

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

function buildHourlySlots(): HourlyAirSlot[] {
  const slots: HourlyAirSlot[] = [];
  for (let hour = 0; hour < 24; hour++) {
    const padHour = hour.toString().padStart(2, '0');
    const isAfternoonClean = hour >= 13 && hour <= 16;
    const isMorningPeak = hour <= 8;
    let pm25 = 95;
    let aqi = 215;
    if (isAfternoonClean) {
      pm25 = 42;
      aqi = 70;
    } else if (isMorningPeak) {
      pm25 = 145;
      aqi = 319;
    }
    slots.push({
      isoTime: `2026-11-28T${padHour}:00`,
      hourLabel: formatHourLabel(hour),
      aqi,
      pm25,
      band: isAfternoonClean ? 'satisfactory' : 'poor',
      windSpeedKmh: isAfternoonClean ? 14 : 4,
      temperatureC: isAfternoonClean ? 28 : 19,
    });
  }
  return slots;
}

function buildMockAssessment(): AirQualityAssessment {
  const pollutants = { pm25: 108, pm10: 155, no2: 40, so2: 12, coMgM3: 1.0, o3: 30 };
  const hourly24h = buildHourlySlots();
  return {
    city: DEFAULT_CITY,
    updatedAtIso: '2026-11-28T06:00:00.000Z',
    updatedAtLabel: '11:30 AM IST',
    dataSourceLabel: 'Live local air check',
    isCachedFallback: false,
    cpcb: calculateCpcbAqi(pollutants),
    pollutants,
    weather: { temperatureC: 27, humidityPct: 50, windSpeedKmh: 9, inversionRisk: 'moderate' },
    hourly24h,
    bestWindow: computeBestCleanAirWindow(hourly24h),
  };
}

describe('Bounded Cache, Clean-Air Window, Guidance Content & FSM Transitions', () => {
  it('enforces TTL expiration, FIFO bounded capacity, and stale fallback retrieval', () => {
    const cache = new TtlBoundedCache<string, string>(2, 1000);

    cache.set('k1', 'v1', 1000, 100);
    cache.set('k2', 'v2', 1000, 100);
    expect(cache.size).toBe(2);
    expect(cache.getFresh('k1', 500)).toBe('v1');
    expect(cache.getFresh('k1', 1500)).toBeNull();
    expect(cache.getStaleFallback('k1')).toBe('v1');

    // Adding a third key evicts the oldest entry (k1)
    cache.set('k3', 'v3', 1000, 500);
    expect(cache.size).toBe(2);
    expect(cache.getFresh('k1', 600)).toBeNull();
    expect(cache.getFresh('k2', 600)).toBe('v2');
    expect(cache.getFresh('k3', 600)).toBe('v3');

    cache.clear();
    expect(cache.size).toBe(0);
  });

  it('prefers cleanest daytime waking hours in computeBestCleanAirWindow and rejects empty feeds', () => {
    const slots = buildHourlySlots();
    const win = computeBestCleanAirWindow(slots);
    if (!win) throw new Error('Expected a valid clean-air window for complete test data.');

    expect(win.startHourLabel).toBe('1 PM');
    expect(win.endHourLabel).toBe('4 PM');
    expect(win.exposureReductionPct).toBeGreaterThanOrEqual(40);
    expect(win.exposureReductionPct).toBeLessThanOrEqual(68);
    expect(computeBestCleanAirWindow([])).toBeNull();
  });

  it('maps regional Indian cities and states accurately with precedence rules', () => {
    expect(inferLandmarkKey('Mumbai', 'Maharashtra')).toBe('mumbai');
    expect(inferLandmarkKey('Pune', 'Maharashtra')).toBe('pune');
    expect(inferLandmarkKey('Agra', 'Uttar Pradesh')).toBe('agra');
    expect(inferLandmarkKey('Lucknow', 'Uttar Pradesh')).toBe('lucknow');
    expect(inferLandmarkKey('Chandigarh', 'Chandigarh')).toBe('chandigarh');
    expect(inferLandmarkKey('Amritsar', 'Punjab')).toBe('punjab');
    expect(inferLandmarkKey('Patna', 'Bihar')).toBe('odisha');
    expect(inferLandmarkKey('Guwahati', 'Assam')).toBe('northeast');
    expect(inferLandmarkKey('Srinagar', 'Jammu and Kashmir')).toBe('himalayas');
    expect(inferLandmarkKey('Bhopal', 'Madhya Pradesh')).toBe('generic');

    expect(getLandmarkCaption('chandigarh', 'en')).toContain('Open Hand');
    expect(getLandmarkCaption('punjab', 'hi')).toContain('स्वर्ण मंदिर');
  });

  it('provides consistent bilingual household profiles, starter prompts, tips, and routine checklist items', () => {
    const assessment = buildMockAssessment();
    expect(HOUSEHOLD_PROFILES).toHaveLength(5);
    expect(getQuickFamilyPrompts('en', 'home')).toHaveLength(4);
    expect(getQuickFamilyPrompts('hi', 'voice')).toHaveLength(3);

    const enTips = getIndoorDefenseTips(assessment, 'en');
    const hiTips = getIndoorDefenseTips(assessment, 'hi');
    expect(enTips.length).toBeGreaterThanOrEqual(5);
    expect(hiTips).toHaveLength(enTips.length);

    const enChecklist = getRoutineChecklistItems(assessment, 'en');
    const hiChecklist = getRoutineChecklistItems(assessment, 'hi');
    expect(enChecklist).toHaveLength(4);
    expect(hiChecklist.map((i) => i.id)).toEqual(enChecklist.map((i) => i.id));
  });

  it('transitions workspace and assistant FSM states deterministically across loading, fallback, error, and reset', () => {
    const assessment = buildMockAssessment();
    const locating = workspaceReducer(INITIAL_WORKSPACE_STATE, { type: 'START_GEOLOCATION' });
    expect(locating.status).toBe('locating_city');
    expect(locating.activeShape).toBe('Cookie9Sided');

    const cachedState = workspaceReducer(locating, {
      type: 'TELEMETRY_SUCCESS',
      assessment: { ...assessment, isCachedFallback: true },
    });
    expect(cachedState.status).toBe('cached_degraded');

    const failed = workspaceReducer(cachedState, {
      type: 'TELEMETRY_ERROR',
      message: 'Network timeout',
    });
    expect(failed.status).toBe('error');
    expect(failed.activeShape).toBe('Slanted');
    expect(failed.errorMessage).toBe('Network timeout');

    const pendingVoice = assistantReducer(INITIAL_ASSISTANT_STATE, {
      type: 'SUBMIT_QUESTION',
      isVoice: true,
    });
    expect(pendingVoice.status).toBe('synthesizing');
    expect(pendingVoice.synthesizingVoice).toBe(true);

    const errTurn = assistantReducer(pendingVoice, {
      type: 'RESPONSE_ERROR',
      message: 'Rate limited',
    });
    expect(errTurn.status).toBe('error');
    expect(errTurn.activeShape).toBe('Slanted');

    const cleared = assistantReducer(errTurn, { type: 'CLEAR_HISTORY' });
    expect(cleared).toEqual(INITIAL_ASSISTANT_STATE);
  });

  it('provides complete en/hi message dictionaries without em dashes', async () => {
    const en = getMessages('en');
    await loadMessages('hi');
    const hi = getMessages('hi');
    expect(Object.keys(en)).toEqual(Object.keys(hi));
    expect(en.nav.skipToContent).toBeTruthy();
    expect(hi.nav.skipToContent).toBeTruthy();
    expect(en.hero.displayTitle).not.toContain('\u2014');
    expect(hi.hero.displayTitle).not.toContain('\u2014');
  });

  it('computes 24h SVG chart geometry safely and resolves segment corner classes', () => {
    const slots = buildHourlySlots();
    const geometry = computeHourlyChartGeometry(slots, '1 PM');
    expect(geometry).not.toBeNull();
    expect(geometry?.coords).toHaveLength(24);
    expect(geometry?.curvePath.startsWith('M ')).toBe(true);
    expect(computeHourlyChartGeometry([], '1 PM')).toBeNull();

    expect(getSegmentShapeClass(true, false, false)).toBe('rounded-full');
    expect(getSegmentShapeClass(false, true, false)).toBe('rounded-l-full rounded-r-[12px]');
    expect(getSegmentShapeClass(false, false, true)).toBe('rounded-r-full rounded-l-[12px]');
    expect(getSegmentShapeClass(false, false, false)).toBe('rounded-[12px]');
  });
});
