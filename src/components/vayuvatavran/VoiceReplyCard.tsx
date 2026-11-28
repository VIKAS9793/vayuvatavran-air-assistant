'use client';

import React from 'react';
import type { AssistantTurn } from '@/machines/appStateMachine';
import type { LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { WhatsAppShareLink } from '@/components/m3e/WhatsAppShareLink';
import { ActionChecklist } from '@/components/m3e/ActionChecklist';
import { buildAiReplyShareText, buildWhatsAppShareUrl } from '@/utils/shareAndTts';

interface VoiceReplyCardProps {
  readonly turn: AssistantTurn;
  readonly cityName: string;
  readonly language: LanguageCode;
  readonly ttsSupported: boolean;
  readonly isSpeaking: boolean;
  readonly onToggleSpeak: () => void;
}

/**
 * Instant spoken-answer card displayed inside `VoiceQuerySheet` with detected transcript,
 * audio read-aloud toggle, WhatsApp share action, and shared checklist recommendations.
 */
export function VoiceReplyCard({
  turn,
  cityName,
  language,
  ttsSupported,
  isSpeaking,
  onToggleSpeak,
}: VoiceReplyCardProps): React.ReactElement {
  const msgs = getMessages(language);

  return (
    <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-5 space-y-3 border border-[var(--md-sys-color-outline-variant)]/40 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-[var(--md-sys-color-primary)]">
          {msgs.voice.youAskedLabel}{' '}
          <span className="text-[var(--md-sys-color-on-surface)]">
            &ldquo;{turn.question}&rdquo;
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <WhatsAppShareLink
            variant="solid-icon"
            href={buildWhatsAppShareUrl(
              buildAiReplyShareText(turn.question, turn.response, cityName, language)
            )}
            ariaLabel={msgs.companion.shareWhatsAppAria}
          />
          {ttsSupported ? (
            <SpeechToggleButton
              active={isSpeaking}
              onToggle={onToggleSpeak}
              listenLabel={msgs.voice.listenAgain}
              stopLabel={msgs.common.stop}
              className="min-h-[32px] px-3 text-xs"
            />
          ) : null}
        </div>
      </div>

      <p className="m3e-body text-[var(--md-sys-color-on-surface)]">
        {turn.response.answer}
      </p>

      <ActionChecklist actions={turn.response.quickActions} />
    </div>
  );
}
