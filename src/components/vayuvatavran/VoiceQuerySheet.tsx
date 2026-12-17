'use client';

import React, { useEffect, useState } from 'react';
import type { AssistantTurn } from '@/machines/appStateMachine';
import { getMessages } from '@/i18n/messages';
import { getQuickFamilyPrompts } from '@/data/familyGuidanceContent';
import { useVoiceCapture } from '@/hooks/useVoiceCapture';
import type { AirQualityAssessment, LanguageCode, VoiceAudioPayload } from '@/types/airQuality';
import { BottomSheet } from '@/components/m3e/Overlays';
import { PromptChip } from '@/components/m3e/Chips';
import { VoiceRecordingStage } from '@/components/vayuvatavran/VoiceRecordingStage';
import { VoiceReplyCard } from '@/components/vayuvatavran/VoiceReplyCard';
import { stopSpeaking, useSpeechReader } from '@/utils/shareAndTts';

interface VoiceQuerySheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly autoSpeak: boolean;
  readonly onToggleAutoSpeak: () => void;
  readonly onSubmitAudio: (audio: VoiceAudioPayload) => Promise<AssistantTurn | null>;
  readonly onSubmitSuggestedText: (question: string) => Promise<AssistantTurn | null>;
}

/**
 * Accessible 1-tap speaking drawer across Indian English, Hindi, Hinglish, and regional
 * Indian languages with automatic spoken readout and WhatsApp advisory sharing.
 */
export function VoiceQuerySheet({
  open,
  onClose,
  assessment,
  language,
  autoSpeak,
  onToggleAutoSpeak,
  onSubmitAudio,
  onSubmitSuggestedText,
}: VoiceQuerySheetProps): React.ReactElement | null {
  const msgs = getMessages(language);
  const [latestTurn, setLatestTurn] = useState<AssistantTurn | null>(null);
  const tts = useSpeechReader();

  const voice = useVoiceCapture({
    language,
    canRecord: Boolean(assessment),
    onBeforeRecord: () => {
      tts.stop();
      setLatestTurn(null);
    },
    onAudioReady: async (audio) => {
      const turn = await onSubmitAudio(audio);
      if (turn) {
        setLatestTurn(turn);
        voice.markDone();
      } else {
        voice.setVoiceError(msgs.voice.answerFailedError);
      }
    },
  });

  const { cancelRecording, resetVoice, markAnalyzing, markDone } = voice;

  useEffect(() => {
    if (!open) {
      cancelRecording();
      stopSpeaking();
    }
  }, [open, cancelRecording]);

  async function handleTapQuickQuestion(question: string) {
    markAnalyzing();
    const turn = await onSubmitSuggestedText(question);
    if (turn) {
      setLatestTurn(turn);
      markDone();
    } else {
      resetVoice();
    }
  }

  const activeTurn =
    latestTurn &&
    latestTurn.cityId === assessment?.city.id &&
    (latestTurn.response.detectedLanguageCode?.startsWith(language) ?? true)
      ? latestTurn
      : null;

  const starterQuestions = getQuickFamilyPrompts(language, 'voice');

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={msgs.voice.sheetTitle}
      subtitle={msgs.voice.sheetSubtitle}
      closeAriaLabel={msgs.common.closePanelAria}
    >
      <div className="space-y-5">
        <VoiceRecordingStage
          language={language}
          assessment={assessment}
          voiceState={voice.voiceState}
          autoSpeak={autoSpeak}
          onToggleAutoSpeak={onToggleAutoSpeak}
          onStartRecording={() => void voice.startRecording()}
          onStopAndSend={() => void voice.stopAndSend()}
          onCancelRecording={cancelRecording}
        />

        {activeTurn ? (
          <VoiceReplyCard
            turn={activeTurn}
            cityName={activeTurn.cityName ?? assessment?.city.name ?? 'India'}
            language={language}
            ttsSupported={tts.supported}
            isSpeaking={tts.activeId === activeTurn.id}
            onToggleSpeak={() =>
              tts.toggleSpeak(
                activeTurn.id,
                [activeTurn.response.answer, ...activeTurn.response.quickActions]
                  .filter((part) => part.trim().length > 0)
                  .join('. '),
                activeTurn.response.detectedLanguageCode ?? language
              )
            }
          />
        ) : null}

        <div className="space-y-2">
          <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
            {msgs.voice.startersHeading}
          </div>
          <div className="flex flex-wrap gap-2">
            {starterQuestions.map((q) => (
              <PromptChip key={q} label={q} onClick={() => void handleTapQuickQuestion(q)} />
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
