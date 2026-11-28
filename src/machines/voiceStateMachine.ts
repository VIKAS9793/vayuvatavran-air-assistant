export type VoiceStatus =
  | 'idle'
  | 'requesting_mic'
  | 'recording'
  | 'silence_retry'
  | 'analyzing'
  | 'ready'
  | 'error';

export interface VoiceMachineState {
  readonly status: VoiceStatus;
  readonly elapsedMs: number;
  readonly peakRms: number;
  readonly liveLevel: number;
  readonly errorMessage: string | null;
}

export type VoiceEvent =
  | { type: 'START_REQUEST' }
  | { type: 'MIC_READY' }
  | { type: 'LEVEL_TICK'; elapsedMs: number; rms: number }
  | { type: 'SILENCE_DETECTED' }
  | { type: 'START_ANALYZE' }
  | { type: 'ANALYZE_DONE' }
  | { type: 'VOICE_ERROR'; message: string }
  | { type: 'RESET' };

export const INITIAL_VOICE_STATE: VoiceMachineState = {
  status: 'idle',
  elapsedMs: 0,
  peakRms: 0,
  liveLevel: 0,
  errorMessage: null,
};

/**
 * Deterministic Voice Query FSM for less tech-savvy users:
 * Enforces explicit recording, silent-tap interception, analysis, and recovery states.
 */
export function voiceReducer(
  state: VoiceMachineState,
  event: VoiceEvent
): VoiceMachineState {
  switch (event.type) {
    case 'START_REQUEST':
      return {
        status: 'requesting_mic',
        elapsedMs: 0,
        peakRms: 0,
        liveLevel: 0,
        errorMessage: null,
      };
    case 'MIC_READY':
      return {
        ...state,
        status: 'recording',
        elapsedMs: 0,
        peakRms: 0,
        liveLevel: 0,
        errorMessage: null,
      };
    case 'LEVEL_TICK': {
      if (state.status !== 'recording') return state;
      const nextPeak = Math.max(state.peakRms, event.rms);
      const normalized = Math.min(1, event.rms * 6.5);
      return {
        ...state,
        elapsedMs: event.elapsedMs,
        peakRms: nextPeak,
        liveLevel: normalized,
      };
    }
    case 'SILENCE_DETECTED':
      return {
        status: 'silence_retry',
        elapsedMs: 0,
        peakRms: state.peakRms,
        liveLevel: 0,
        errorMessage: null,
      };
    case 'START_ANALYZE':
      return {
        ...state,
        status: 'analyzing',
        liveLevel: 0,
        errorMessage: null,
      };
    case 'ANALYZE_DONE':
      return {
        ...state,
        status: 'ready',
        liveLevel: 0,
        errorMessage: null,
      };
    case 'VOICE_ERROR':
      return {
        status: 'error',
        elapsedMs: 0,
        peakRms: 0,
        liveLevel: 0,
        errorMessage: event.message,
      };
    case 'RESET':
      return INITIAL_VOICE_STATE;
  }
}