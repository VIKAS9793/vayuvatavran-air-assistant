'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { getMessages } from '@/i18n/messages';
import {
  INITIAL_VOICE_STATE,
  voiceReducer,
  type VoiceMachineState,
} from '@/machines/voiceStateMachine';
import {
  isVoiceRecordingSupported,
  startVoiceRecordingSession,
  type ActiveVoiceSession,
} from '@/utils/audioRecorder';
import type { LanguageCode, VoiceAudioPayload } from '@/types/airQuality';

interface UseVoiceCaptureOptions {
  readonly language: LanguageCode;
  readonly canRecord: boolean;
  readonly onBeforeRecord?: () => void;
  readonly onAudioReady: (audio: VoiceAudioPayload) => Promise<void>;
}

export interface VoiceCaptureController {
  readonly voiceState: VoiceMachineState;
  readonly startRecording: () => Promise<void>;
  readonly stopAndSend: () => Promise<void>;
  readonly cancelRecording: () => void;
  readonly resetVoice: () => void;
  readonly markAnalyzing: () => void;
  readonly markDone: () => void;
  readonly setVoiceError: (message: string) => void;
}

/**
 * Shared finite-state voice capture hook encapsulating MediaRecorder lifecycle,
 * silence/byte guardrails, auto-timeout submission, and localized error mapping.
 */
export function useVoiceCapture({
  language,
  canRecord,
  onBeforeRecord,
  onAudioReady,
}: UseVoiceCaptureOptions): VoiceCaptureController {
  const msgs = getMessages(language);
  const [voiceState, dispatchVoice] = useReducer(voiceReducer, INITIAL_VOICE_STATE);
  const sessionRef = useRef<ActiveVoiceSession | null>(null);
  const onAudioReadyRef = useRef(onAudioReady);
  useEffect(() => {
    onAudioReadyRef.current = onAudioReady;
  }, [onAudioReady]);

  const stopAndSend = useCallback(async () => {
    const activeSession = sessionRef.current;
    if (!activeSession) return;
    sessionRef.current = null;

    const exported = await activeSession.stopAndExport();
    if (!exported.ok) {
      if (exported.reason === 'silence') {
        dispatchVoice({ type: 'SILENCE_DETECTED' });
      } else {
        dispatchVoice({ type: 'VOICE_ERROR', message: exported.message });
      }
      return;
    }

    dispatchVoice({ type: 'START_ANALYZE' });
    await onAudioReadyRef.current(exported.audio);
  }, []);

  const cancelRecording = useCallback(() => {
    sessionRef.current?.cancel();
    sessionRef.current = null;
    dispatchVoice({ type: 'RESET' });
  }, []);

  const resetVoice = useCallback(() => {
    dispatchVoice({ type: 'RESET' });
  }, []);

  const markAnalyzing = useCallback(() => {
    dispatchVoice({ type: 'START_ANALYZE' });
  }, []);

  const markDone = useCallback(() => {
    dispatchVoice({ type: 'ANALYZE_DONE' });
  }, []);

  const setVoiceError = useCallback((message: string) => {
    dispatchVoice({ type: 'VOICE_ERROR', message });
  }, []);

  const startRecording = useCallback(async () => {
    if (!canRecord) return;
    if (!isVoiceRecordingSupported()) {
      dispatchVoice({ type: 'VOICE_ERROR', message: msgs.voice.noMicSupportError });
      return;
    }

    onBeforeRecord?.();
    dispatchVoice({ type: 'START_REQUEST' });

    try {
      const session = await startVoiceRecordingSession({
        onTick: (elapsedMs, rms) => {
          dispatchVoice({ type: 'LEVEL_TICK', elapsedMs, rms });
        },
        onAutoTimeout: () => {
          void stopAndSend();
        },
      });
      sessionRef.current = session;
      dispatchVoice({ type: 'MIC_READY' });
    } catch (err) {
      const raw = err instanceof Error ? err.message.toLowerCase() : '';
      const denied = raw.includes('denied') || raw.includes('permission');
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: denied ? msgs.voice.micDeniedError : msgs.voice.micStartError,
      });
    }
  }, [canRecord, msgs.voice, onBeforeRecord, stopAndSend]);

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, []);

  return {
    voiceState,
    startRecording,
    stopAndSend,
    cancelRecording,
    resetVoice,
    markAnalyzing,
    markDone,
    setVoiceError,
  };
}
