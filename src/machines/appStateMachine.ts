import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  CpcbBand,
  HouseholdProfileId,
} from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';

export type NavTab = 'today' | 'indoor' | 'companion' | 'impact';

export type ActiveSheet = 'none' | 'city' | 'why' | 'video' | 'voice';

export interface UiNavigationState {
  readonly activeTab: NavTab;
  readonly activeSheet: ActiveSheet;
}

export type UiNavigationEvent =
  | { type: 'SELECT_TAB'; tab: NavTab }
  | { type: 'OPEN_SHEET'; sheet: Exclude<ActiveSheet, 'none'> }
  | { type: 'CLOSE_SHEET' };

export const INITIAL_UI_STATE: UiNavigationState = {
  activeTab: 'today',
  activeSheet: 'none',
};

/**
 * Deterministic UI Navigation & Overlay FSM:
 * Ensures mutually exclusive bottom sheets and closes active sheets upon tab transitions.
 */
export function uiNavigationReducer(
  state: UiNavigationState,
  event: UiNavigationEvent
): UiNavigationState {
  switch (event.type) {
    case 'SELECT_TAB':
      return {
        activeTab: event.tab,
        activeSheet: 'none',
      };
    case 'OPEN_SHEET':
      return {
        ...state,
        activeSheet: event.sheet,
      };
    case 'CLOSE_SHEET':
      return {
        ...state,
        activeSheet: 'none',
      };
  }
}

export type WorkspaceStatus =
  | 'booting'
  | 'locating_city'
  | 'fetching_telemetry'
  | 'assessed'
  | 'cached_degraded'
  | 'error';

export interface WorkspaceMachineState {
  readonly status: WorkspaceStatus;
  readonly assessment: AirQualityAssessment | null;
  readonly activeShape: M3ShapeName;
  readonly previousShape: M3ShapeName;
  readonly profile: HouseholdProfileId;
  readonly errorMessage: string | null;
  readonly announcement: string;
}

export type WorkspaceEvent =
  | { type: 'START_GEOLOCATION' }
  | { type: 'START_FETCH'; cityName: string }
  | { type: 'TELEMETRY_SUCCESS'; assessment: AirQualityAssessment }
  | { type: 'TELEMETRY_ERROR'; message: string }
  | { type: 'SET_PROFILE'; profile: HouseholdProfileId };

function getShapeForState(status: WorkspaceStatus, band?: CpcbBand): M3ShapeName {
  if (status === 'booting' || status === 'locating_city' || status === 'fetching_telemetry') {
    return 'Cookie9Sided';
  }
  if (status === 'error') {
    return 'Slanted';
  }
  switch (band) {
    case 'good':
      return 'Flower';
    case 'satisfactory':
      return 'Clover4Leaf';
    case 'moderate':
      return 'Cookie9Sided';
    case 'poor':
      return 'Cookie6Sided';
    case 'very_poor':
      return 'Cookie4Sided';
    case 'severe':
      return 'Burst8';
    default:
      return 'Circle';
  }
}

export const INITIAL_WORKSPACE_STATE: WorkspaceMachineState = {
  status: 'booting',
  assessment: null,
  activeShape: 'Circle',
  previousShape: 'Circle',
  profile: 'general',
  errorMessage: null,
  announcement: 'Initializing VayuVatavran air quality workspace.',
};

export function workspaceReducer(
  state: WorkspaceMachineState,
  event: WorkspaceEvent
): WorkspaceMachineState {
  switch (event.type) {
    case 'START_GEOLOCATION': {
      const nextShape = getShapeForState('locating_city');
      return {
        ...state,
        status: 'locating_city',
        previousShape: state.activeShape,
        activeShape: nextShape,
        errorMessage: null,
        announcement: 'Finding your location in India to check local air quality.',
      };
    }

    case 'START_FETCH': {
      const nextShape = getShapeForState('fetching_telemetry');
      return {
        ...state,
        status: 'fetching_telemetry',
        previousShape: state.activeShape,
        activeShape: nextShape,
        errorMessage: null,
        announcement: `Checking live air quality and hourly breeze forecast for ${event.cityName}.`,
      };
    }

    case 'TELEMETRY_SUCCESS': {
      const nextStatus: WorkspaceStatus = event.assessment.isCachedFallback
        ? 'cached_degraded'
        : 'assessed';
      const nextShape = getShapeForState(nextStatus, event.assessment.cpcb.band);
      return {
        ...state,
        status: nextStatus,
        assessment: event.assessment,
        previousShape: state.activeShape,
        activeShape: nextShape,
        errorMessage: null,
        announcement: `${event.assessment.city.name} air quality is ${event.assessment.cpcb.aqi}, ${event.assessment.cpcb.label}. Dominant pollutant ${event.assessment.cpcb.dominantLabel}.`,
      };
    }

    case 'TELEMETRY_ERROR': {
      const nextShape = getShapeForState('error');
      return {
        ...state,
        status: 'error',
        previousShape: state.activeShape,
        activeShape: nextShape,
        errorMessage: event.message,
        announcement: `Unable to load air quality data: ${event.message}`,
      };
    }

    case 'SET_PROFILE': {
      return {
        ...state,
        profile: event.profile,
        announcement: `Household profile switched to ${event.profile}. Recommendations updated.`,
      };
    }
  }
}

export type AssistantStatus =
  | 'idle'
  | 'synthesizing'
  | 'ready'
  | 'fallback_deterministic'
  | 'rate_limited'
  | 'network_error'
  | 'provider_error'
  | 'error';

export type AssistantFailureCategory = 'rate_limited' | 'network_error' | 'provider_error' | 'error';

export interface AssistantTurn {
  readonly id: string;
  readonly question: string;
  readonly cityId?: string;
  readonly cityName?: string;
  readonly observedAtLabel?: string;
  readonly sourceLabel?: string;
  readonly response: AssistantStructuredResponse;
  readonly timestampLabel: string;
}

export interface AssistantMachineState {
  readonly status: AssistantStatus;
  readonly turns: readonly AssistantTurn[];
  readonly activeShape: M3ShapeName;
  readonly synthesizingVoice: boolean;
  readonly errorMessage: string | null;
  readonly retryAfterSeconds?: number;
}

export type AssistantEvent =
  | { type: 'SUBMIT_QUESTION'; isVoice?: boolean }
  | { type: 'RESPONSE_SUCCESS'; turn: AssistantTurn }
  | {
      type: 'RESPONSE_ERROR';
      message: string;
      category?: AssistantFailureCategory;
      retryAfterSeconds?: number;
    }
  | { type: 'CLEAR_HISTORY' };

export const INITIAL_ASSISTANT_STATE: AssistantMachineState = {
  status: 'idle',
  turns: [],
  activeShape: 'Pill',
  synthesizingVoice: false,
  errorMessage: null,
};

export function assistantReducer(
  state: AssistantMachineState,
  event: AssistantEvent
): AssistantMachineState {
  switch (event.type) {
    case 'SUBMIT_QUESTION':
      return {
        ...state,
        status: 'synthesizing',
        activeShape: 'Cookie9Sided',
        synthesizingVoice: Boolean(event.isVoice),
        errorMessage: null,
      };
    case 'RESPONSE_SUCCESS':
      return {
        ...state,
        status:
          event.turn.response.mode === 'gemini'
            ? 'ready'
            : 'fallback_deterministic',
        turns: [...state.turns, event.turn],
        activeShape: event.turn.response.mode === 'gemini' ? 'Flower' : 'Clover4Leaf',
        synthesizingVoice: false,
        errorMessage: null,
      };
    case 'RESPONSE_ERROR':
      return {
        ...state,
        status: event.category ?? 'error',
        activeShape: 'Slanted',
        synthesizingVoice: false,
        errorMessage: event.message,
        retryAfterSeconds: event.retryAfterSeconds,
      };
    case 'CLEAR_HISTORY':
      return INITIAL_ASSISTANT_STATE;
  }
}
