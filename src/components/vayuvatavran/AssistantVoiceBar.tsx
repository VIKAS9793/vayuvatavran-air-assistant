'use client';

import React from 'react';
import type { LanguageCode } from '@/types/airQuality';
import type { AssistantStatus } from '@/machines/appStateMachine';
import type { VoiceMachineState } from '@/machines/voiceStateMachine';
import { getMessages } from '@/i18n/messages';
import { MAX_VOICE_RECORDING_MS } from '@/utils/audioRecorder';
import { M3Icon } from '@/components/m3e/M3Icon';
import { VoiceStatusBanner } from '@/components/vayuvatavran/VoiceStatusBanner';

interface AssistantVoiceBarProps {
  readonly language: LanguageCode;
  readonly input: string;
  readonly onInputChange: (next: string) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly hasAssessment: boolean;
  readonly assistantStatus: AssistantStatus;
  readonly voiceState: VoiceMachineState;
  readonly onStartRecording: () => void;
  readonly onStopAndSend: () => void;
  readonly onCancelRecording: () => void;
}

/**
 * Combines inline microphone recording bar, localized silence/permission alerts,
 * and typed question submission input for CompanionView.
 */
export function AssistantVoiceBar({
  language,
  input,
  onInputChange,
  onSubmit,
  hasAssessment,
  assistantStatus,
  voiceState,
  onStartRecording,
  onStopAndSend,
  onCancelRecording,
}: AssistantVoiceBarProps): React.ReactElement {
  const msgs = getMessages(language);
  const isRecording = voiceState.status === 'recording';
  const maxSecs = Math.floor(MAX_VOICE_RECORDING_MS / 1000);
  const elapsedSecs = Math.min(12, Math.floor(voiceState.elapsedMs / 1000));

  return (
    <div className="space-y-2">
      {isRecording ? (
        <div className="rounded-2xl bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--md-sys-color-error)] animate-pulse" />
            {msgs.companion.voiceListening} {elapsedSecs}s / {maxSecs}s
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onStopAndSend}
              className="px-3 py-1 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] cursor-pointer"
            >
              {msgs.companion.sendVoice}
            </button>
            <button
              type="button"
              onClick={onCancelRecording}
              className="px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] cursor-pointer"
            >
              {msgs.companion.cancelVoice}
            </button>
          </div>
        </div>
      ) : null}

      {voiceState.status === 'silence_retry' ? (
        <VoiceStatusBanner tone="warning" message={msgs.companion.inlineSilenceNotice} />
      ) : null}

      {voiceState.status === 'error' && voiceState.errorMessage ? (
        <VoiceStatusBanner tone="error" message={voiceState.errorMessage} />
      ) : null}

      <form onSubmit={onSubmit} className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={isRecording ? onStopAndSend : onStartRecording}
          disabled={
            !hasAssessment ||
            assistantStatus === 'synthesizing' ||
            voiceState.status === 'requesting_mic'
          }
          aria-label={
            isRecording ? msgs.companion.stopRecordingAria : msgs.companion.speakQuestionAria
          }
          title={msgs.companion.micTitle}
          className={`m3e-pressable w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 ${
            isRecording
              ? 'bg-[var(--md-sys-color-error)] text-[var(--md-sys-color-on-error)] animate-pulse'
              : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-primary-container)]'
          }`}
        >
          <M3Icon name={isRecording ? 'stop' : 'mic'} filled size={20} />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          maxLength={400}
          placeholder={msgs.companion.inputPlaceholder}
          aria-label={msgs.companion.inputAria}
          className="flex-1 min-w-0 min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
        />
        <button
          type="submit"
          disabled={!input.trim() || assistantStatus === 'synthesizing' || !hasAssessment}
          aria-label={msgs.companion.sendAria}
          className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45"
        >
          <M3Icon name="send" filled size={20} />
        </button>
      </form>
    </div>
  );
}
