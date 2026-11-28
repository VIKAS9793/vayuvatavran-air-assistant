'use client';

import React, { useState } from 'react';
import type { AssistantMachineState } from '@/machines/appStateMachine';
import type {
  AirQualityAssessment,
  LanguageCode,
  VoiceAudioPayload,
} from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { getQuickFamilyPrompts } from '@/data/familyGuidanceContent';
import { useVoiceCapture } from '@/hooks/useVoiceCapture';
import { LoadingIndicator, MorphingShape } from '@/components/m3e/MorphingShape';
import { TonalCard } from '@/components/m3e/TonalCard';
import { PromptChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { AssistantTurnCard } from '@/components/vayuvatavran/AssistantTurnCard';
import { AssistantVoiceBar } from '@/components/vayuvatavran/AssistantVoiceBar';
import { VoiceStatusBanner } from '@/components/vayuvatavran/VoiceStatusBanner';
import { useSpeechReader } from '@/utils/shareAndTts';

interface CompanionViewProps {
  readonly state: AssistantMachineState;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly onSubmitQuestion: (question: string) => void;
  readonly onSubmitVoice?: (audio: VoiceAudioPayload) => Promise<unknown>;
  readonly onClearChat: () => void;
  readonly onCopyText: (text: string) => void;
  readonly compact?: boolean;
}

function resolveCompanionSubtitle(
  assessment: AirQualityAssessment | null,
  language: LanguageCode
): string {
  const msgs = getMessages(language);
  if (!assessment) return msgs.companion.initializingLine;
  const localizedCity = language === 'hi' ? assessment.city.hindiName : assessment.city.name;
  return msgs.companion.scoreLine(localizedCity, assessment.cpcb.aqi);
}

interface CompanionFeedProps {
  readonly state: AssistantMachineState;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly compact: boolean;
  readonly suggestions: readonly string[];
  readonly tts: ReturnType<typeof useSpeechReader>;
  readonly onSubmitQuestion: (question: string) => void;
  readonly onCopyText: (text: string) => void;
}

function CompanionFeed({
  state,
  assessment,
  language,
  compact,
  suggestions,
  tts,
  onSubmitQuestion,
  onCopyText,
}: CompanionFeedProps): React.ReactElement {
  const msgs = getMessages(language);
  const showEmpty = state.turns.length === 0 && state.status !== 'synthesizing';
  const synthLabel = state.synthesizingVoice
    ? msgs.companion.synthesizingVoice
    : msgs.companion.synthesizingText;

  return (
    <div
      className={`flex-1 overflow-y-auto space-y-4 pr-1 ${
        compact ? 'max-h-[44vh]' : 'max-h-[520px]'
      }`}
      aria-live="polite"
    >
      {showEmpty ? (
        <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] p-5 space-y-3">
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
            {msgs.companion.emptyPrompt}
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <PromptChip key={s} label={s} onClick={() => onSubmitQuestion(s)} />
            ))}
          </div>
        </div>
      ) : null}

      {state.turns.map((turn) => (
        <AssistantTurnCard
          key={turn.id}
          turn={turn}
          cityName={assessment?.city.name ?? 'India'}
          language={language}
          ttsSupported={tts.supported}
          isSpeaking={tts.activeId === turn.id}
          onToggleSpeak={() =>
            tts.toggleSpeak(
              turn.id,
              `${turn.response.answer}. ${turn.response.quickActions.join('. ')}`,
              turn.response.detectedLanguageCode ?? language
            )
          }
          onCopyText={onCopyText}
        />
      ))}

      {state.status === 'synthesizing' ? (
        <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] p-5 flex items-center gap-4">
          <LoadingIndicator size={40} label="Preparing family guidance" />
          <span className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
            {synthLabel}
          </span>
        </div>
      ) : null}

      {state.status === 'error' && state.errorMessage ? (
        <VoiceStatusBanner tone="error" message={state.errorMessage} className="p-4 text-sm" />
      ) : null}
    </div>
  );
}

/**
 * Grounded Google Gemini conversational panel supporting typed questions, inline Indian
 * voice capture, speech readout, and WhatsApp share.
 */
export function CompanionView({
  state,
  assessment,
  language,
  onSubmitQuestion,
  onSubmitVoice,
  onClearChat,
  onCopyText,
  compact = false,
}: CompanionViewProps): React.ReactElement {
  const msgs = getMessages(language);
  const [input, setInput] = useState('');
  const tts = useSpeechReader();

  const voice = useVoiceCapture({
    language,
    canRecord: Boolean(assessment && onSubmitVoice),
    onBeforeRecord: () => tts.stop(),
    onAudioReady: async (audio) => {
      voice.resetVoice();
      if (onSubmitVoice) await onSubmitVoice(audio);
    },
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || state.status === 'synthesizing') return;
    setInput('');
    onSubmitQuestion(trimmed);
  };

  return (
    <TonalCard
      tone="surface"
      className={`flex flex-col justify-between gap-4 ${
        compact ? '!p-5 max-h-[calc(100vh-120px)]' : '!p-6 sm:!p-7 min-h-[540px]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MorphingShape shape={state.activeShape} size={42} fill="var(--md-sys-color-primary-container)">
            <M3Icon name="auto_awesome" filled size={20} className="text-[var(--md-sys-color-primary)]" />
          </MorphingShape>
          <div>
            <h2 className={compact ? 'm3e-card-heading' : 'm3e-section-heading'}>
              {msgs.companion.heading}
            </h2>
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {resolveCompanionSubtitle(assessment, language)}
            </p>
          </div>
        </div>

        {state.turns.length > 0 ? (
          <button
            type="button"
            onClick={onClearChat}
            aria-label={msgs.companion.clearChatAria}
            title={msgs.companion.clearChatAria}
            className="m3e-pressable w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] cursor-pointer"
          >
            <M3Icon name="delete_sweep" size={18} />
          </button>
        ) : null}
      </div>

      <CompanionFeed
        state={state}
        assessment={assessment}
        language={language}
        compact={compact}
        suggestions={getQuickFamilyPrompts(language, 'chat')}
        tts={tts}
        onSubmitQuestion={onSubmitQuestion}
        onCopyText={onCopyText}
      />

      <AssistantVoiceBar
        language={language}
        input={input}
        onInputChange={setInput}
        onSubmit={handleSend}
        hasAssessment={Boolean(assessment)}
        assistantStatus={state.status}
        voiceState={voice.voiceState}
        onStartRecording={() => void voice.startRecording()}
        onStopAndSend={() => void voice.stopAndSend()}
        onCancelRecording={voice.cancelRecording}
      />
    </TonalCard>
  );
}
