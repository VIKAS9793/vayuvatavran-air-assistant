'use client';

import React from 'react';
import type { M3ShapeName } from '@/design/shapes';
import type { VoiceMachineState } from '@/machines/voiceStateMachine';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { MAX_VOICE_RECORDING_MS } from '@/utils/audioRecorder';
import { MorphingShape, LoadingIndicator } from '@/components/m3e/MorphingShape';
import { M3Icon } from '@/components/m3e/M3Icon';
import { VoiceStatusBanner } from '@/components/vayuvatavran/VoiceStatusBanner';

interface VoiceRecordingStageProps {
  readonly language: LanguageCode;
  readonly assessment: AirQualityAssessment | null;
  readonly voiceState: VoiceMachineState;
  readonly autoSpeak: boolean;
  readonly onToggleAutoSpeak: () => void;
  readonly onStartRecording: () => void;
  readonly onStopAndSend: () => void;
  readonly onCancelRecording: () => void;
}

function formatTimer(ms: number): string {
  const secs = Math.min(12, Math.floor(ms / 1000));
  return `0:${secs.toString().padStart(2, '0')}`;
}

function getVoiceMorphShape(status: VoiceMachineState['status']): M3ShapeName {
  if (status === 'recording') return 'Burst8';
  if (status === 'analyzing') return 'Cookie9Sided';
  if (status === 'ready') return 'Flower';
  return 'Circle';
}

function ActiveRecordingMeter({
  language,
  elapsedMs,
  liveLevel,
  onStopAndSend,
  onCancelRecording,
}: {
  readonly language: LanguageCode;
  readonly elapsedMs: number;
  readonly liveLevel: number;
  readonly onStopAndSend: () => void;
  readonly onCancelRecording: () => void;
}): React.ReactElement {
  const msgs = getMessages(language);
  return (
    <div className="w-full max-w-sm space-y-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 text-[var(--md-sys-color-error)]">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--md-sys-color-error)] animate-pulse" />
          {msgs.voice.listeningStatus}
        </span>
        <span>
          {formatTimer(elapsedMs)} / {formatTimer(MAX_VOICE_RECORDING_MS)}
        </span>
      </div>

      <div className="w-full h-2.5 rounded-full bg-[var(--md-sys-color-surface-container-highest)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--md-sys-color-primary)] transition-[width] duration-100"
          style={{ width: `${Math.max(12, Math.round(liveLevel * 100))}%` }}
        />
      </div>

      <div className="flex items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onStopAndSend}
          className="m3e-pressable min-h-[48px] px-6 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] inline-flex items-center gap-2 text-sm font-bold cursor-pointer shadow-sm"
        >
          <M3Icon name="check_circle" filled size={18} />
          <span>{msgs.voice.doneGetAnswer}</span>
        </button>
        <button
          type="button"
          onClick={onCancelRecording}
          className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] text-sm font-semibold cursor-pointer"
        >
          {msgs.voice.cancel}
        </button>
      </div>
    </div>
  );
}

function VoiceStageFeedback({
  language,
  assessment,
  voiceState,
}: {
  readonly language: LanguageCode;
  readonly assessment: AirQualityAssessment | null;
  readonly voiceState: VoiceMachineState;
}): React.ReactElement | null {
  const msgs = getMessages(language);
  const { status } = voiceState;

  if (status === 'idle' || status === 'requesting_mic') {
    const promptHeading =
      status === 'requesting_mic' ? msgs.voice.openingMic : msgs.voice.tapMicPrompt;
    return (
      <div className="space-y-1">
        <div className="m3e-card-heading">{promptHeading}</div>
        <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
          {msgs.voice.examplePrompt}
        </p>
      </div>
    );
  }

  if (status === 'analyzing') {
    return (
      <div className="space-y-1">
        <div className="m3e-card-heading">{msgs.voice.analyzingTitle}</div>
        <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
          {assessment ? `${assessment.city.name} (${assessment.cpcb.aqi})` : 'VayuVatavran'}
        </p>
      </div>
    );
  }

  if (status === 'silence_retry') {
    return (
      <VoiceStatusBanner
        tone="warning"
        message={msgs.voice.silenceRetry}
        className="px-4 py-3 text-sm font-semibold text-left"
      />
    );
  }

  if (status === 'error' && voiceState.errorMessage) {
    return (
      <VoiceStatusBanner
        tone="error"
        message={voiceState.errorMessage}
        className="px-4 py-3 text-sm font-medium text-left"
      />
    );
  }

  return null;
}

/**
 * Interactive microphone capture stage inside VoiceQuerySheet featuring morphing pulse
 * state indicator, audio level meter, silence retry notices, and auto-readout toggle.
 */
export function VoiceRecordingStage({
  language,
  assessment,
  voiceState,
  autoSpeak,
  onToggleAutoSpeak,
  onStartRecording,
  onStopAndSend,
  onCancelRecording,
}: VoiceRecordingStageProps): React.ReactElement {
  const msgs = getMessages(language);
  const isRecording = voiceState.status === 'recording';
  const isAnalyzing = voiceState.status === 'analyzing';

  return (
    <div className="rounded-[26px] bg-[var(--md-sys-color-surface-container)] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
      {!isAnalyzing ? (
        <button
          type="button"
          disabled={!assessment || voiceState.status === 'requesting_mic'}
          onClick={isRecording ? onStopAndSend : onStartRecording}
          aria-label={isRecording ? msgs.voice.stopRecordingAria : msgs.voice.startSpeakingAria}
          className="m3e-pressable cursor-pointer rounded-full focus-visible:ring-4 focus-visible:ring-[var(--md-sys-color-primary)] disabled:opacity-50"
        >
          <MorphingShape
            shape={getVoiceMorphShape(voiceState.status)}
            size={112}
            fill={isRecording ? 'var(--md-sys-color-error)' : 'var(--md-sys-color-primary)'}
          >
            <M3Icon
              name={isRecording ? 'stop' : 'mic'}
              filled
              size={40}
              className={
                isRecording ? 'text-[var(--md-sys-color-on-error)]' : 'text-[var(--md-sys-color-on-primary)]'
              }
            />
          </MorphingShape>
        </button>
      ) : (
        <div className="h-[112px] flex items-center justify-center">
          <LoadingIndicator size={64} label="Listening to your spoken question" />
        </div>
      )}

      <VoiceStageFeedback language={language} assessment={assessment} voiceState={voiceState} />

      {isRecording ? (
        <ActiveRecordingMeter
          language={language}
          elapsedMs={voiceState.elapsedMs}
          liveLevel={voiceState.liveLevel}
          onStopAndSend={onStopAndSend}
          onCancelRecording={onCancelRecording}
        />
      ) : null}

      <button
        type="button"
        role="switch"
        aria-checked={autoSpeak}
        onClick={onToggleAutoSpeak}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-xs font-semibold cursor-pointer"
      >
        <M3Icon
          name={autoSpeak ? 'volume_up' : 'volume_off'}
          filled
          size={16}
          className="text-[var(--md-sys-color-primary)]"
        />
        <span>{msgs.voice.autoSpeakStatus(autoSpeak)}</span>
      </button>
    </div>
  );
}
