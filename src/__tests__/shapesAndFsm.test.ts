import { describe, expect, it } from 'vitest';
import {
  LOADING_MORPH_SEQUENCE,
  MATERIAL_SHAPES,
  getMorphSvgPath,
  interpolateShapePoints,
} from '@/design/shapes';
import { MOTION_SCHEME, stepSpring } from '@/design/motion';
import {
  INITIAL_ASSISTANT_STATE,
  INITIAL_UI_STATE,
  INITIAL_WORKSPACE_STATE,
  assistantReducer,
  uiNavigationReducer,
  workspaceReducer,
} from '@/machines/appStateMachine';
import { DEFAULT_CITY } from '@/data/indianCities';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';

describe('M3 Expressive Shape Morphing, Spring Physics & FSMs', () => {
  it('maintains an invariant 48-point contour across all MaterialShapes', () => {
    for (const key of Object.keys(MATERIAL_SHAPES) as Array<keyof typeof MATERIAL_SHAPES>) {
      expect(MATERIAL_SHAPES[key]).toHaveLength(48);
    }
    expect(LOADING_MORPH_SEQUENCE.length).toBeGreaterThanOrEqual(4);
  });

  it('produces valid closed SVG Bezier morph paths across progress states', () => {
    const midPoints = interpolateShapePoints('Flower', 'Burst8', 0.5);
    expect(midPoints).toHaveLength(48);

    const pathD = getMorphSvgPath('Flower', 'Burst8', 0.5);
    expect(pathD.startsWith('M ')).toBe(true);
    expect(pathD.endsWith(' Z')).toBe(true);
    expect(pathD).not.toContain('NaN');
  });

  it('converges damped spring physics cleanly toward target', () => {
    let state = { value: 0, velocity: 0 };
    let settled = false;
    for (let i = 0; i < 180; i++) {
      const res = stepSpring(state, 1, MOTION_SCHEME.expressiveDefaultSpatial, 1 / 60);
      state = res.next;
      if (res.settled) {
        settled = true;
        break;
      }
    }
    expect(settled).toBe(true);
    expect(state.value).toBe(1);
  });

  it('transitions Workspace FSM and updates active morph shape deterministically', () => {
    const fetching = workspaceReducer(INITIAL_WORKSPACE_STATE, {
      type: 'START_FETCH',
      cityName: 'Mumbai',
    });
    expect(fetching.status).toBe('fetching_telemetry');
    expect(fetching.activeShape).toBe('Cookie9Sided');

    const cpcb = calculateCpcbAqi({
      pm25: 320,
      pm10: 410,
      no2: 65,
      so2: 18,
      coMgM3: 1.5,
      o3: 45,
    });

    const assessed = workspaceReducer(fetching, {
      type: 'TELEMETRY_SUCCESS',
      assessment: {
        city: DEFAULT_CITY,
        updatedAtIso: new Date().toISOString(),
        updatedAtLabel: '7:00 PM IST',
        dataSourceLabel: 'Live Open-Meteo',
        isCachedFallback: false,
        cpcb,
        pollutants: { pm25: 320, pm10: 410, no2: 65, so2: 18, coMgM3: 1.5, o3: 45 },
        weather: { temperatureC: 20, humidityPct: 75, windSpeedKmh: 5, inversionRisk: 'high' },
        hourly24h: [],
        bestWindow: {
          startHourLabel: '2 PM',
          endHourLabel: '5 PM',
          avgAqi: 210,
          avgPm25: 95,
          peakPm25: 320,
          exposureReductionPct: 55,
          summary: 'Summary',
          hindiSummary: 'सारांश',
        },
      },
    });

    expect(assessed.status).toBe('assessed');
    expect(assessed.activeShape).toBe('Burst8');
    expect(assessed.previousShape).toBe('Cookie9Sided');
  });

  it('transitions Assistant FSM safely through synthesis and clear', () => {
    const pending = assistantReducer(INITIAL_ASSISTANT_STATE, { type: 'SUBMIT_QUESTION' });
    expect(pending.status).toBe('synthesizing');

    const cleared = assistantReducer(pending, { type: 'CLEAR_HISTORY' });
    expect(cleared).toEqual(INITIAL_ASSISTANT_STATE);
  });

  it('transitions UI Navigation FSM with mutually exclusive sheets', () => {
    const opened = uiNavigationReducer(INITIAL_UI_STATE, { type: 'OPEN_SHEET', sheet: 'video' });
    expect(opened.activeSheet).toBe('video');

    const switchedSheet = uiNavigationReducer(opened, { type: 'OPEN_SHEET', sheet: 'city' });
    expect(switchedSheet.activeSheet).toBe('city');

    const switchedTab = uiNavigationReducer(switchedSheet, { type: 'SELECT_TAB', tab: 'indoor' });
    expect(switchedTab.activeTab).toBe('indoor');
    expect(switchedTab.activeSheet).toBe('none');
  });
});
