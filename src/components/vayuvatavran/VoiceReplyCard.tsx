'use client';

import React from 'react';
import type { AssistantTurn } from '@/machines/appStateMachine';
import type { LanguageCode } from '@/types/airQuality';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { WhatsAppShareLink } from '@/components/m3e/WhatsAppShareLink';
import { M3Icon } from '@/components/m3e/M3Icon';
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
 * audio read-aloud toggle, WhatsApp share action, and 3 family quick actions.
 */
export function VoiceReplyCard({
  turn,
  cityName,
  language,
  ttsSupported,
  isSpeaking,
  onToggleSpeak,
}: VoiceReplyCardProps): React.ReactElement {
  const isHi = language === 'hi';

  return (
    <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-5 space-y-3 border border-[var(--md-sys-color-outline-variant)]/40 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-[var(--md-sys-color-primary)]">
          {isHi ? 'आपने पूछा:' : 'You asked:'}{' '}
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
            ariaLabel="Share answer on WhatsApp"
          />
          {ttsSupported ? (
            <SpeechToggleButton
              active={isSpeaking}
              onToggle={onToggleSpeak}
              listenLabel={isHi ? 'फिर सुनें' : 'Listen'}
              stopLabel={isHi ? 'रोकें' : 'Stop'}
              className="min-h-[32px] px-3 text-xs"
            />
          ) : null}
        </div>
      </div>

      <p className="m3e-body text-[var(--md-sys-color-on-surface)]">
        {turn.response.answer}
      </p>

      {turn.response.quickActions.length > 0 ? (
        <ul className="space-y-1.5">
          {turn.response.quickActions.map((act) => (
            <li key={act} className="flex items-start gap-2 text-xs sm:text-sm">
              <M3Icon
                name="check_circle"
                filled
                size={16}
                className="mt-0.5 text-[var(--md-sys-color-success)] shrink-0"
              />
              <span>{act}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
