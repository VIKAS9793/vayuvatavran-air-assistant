'use client';

import React from 'react';
import type { AssistantTurn } from '@/machines/appStateMachine';
import type { LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { ExpandableCard } from '@/components/m3e/TonalCard';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { WhatsAppShareLink } from '@/components/m3e/WhatsAppShareLink';
import { ActionChecklist } from '@/components/m3e/ActionChecklist';
import { M3Icon } from '@/components/m3e/M3Icon';
import { buildAiReplyShareText, buildWhatsAppShareUrl } from '@/utils/shareAndTts';

interface AssistantTurnCardProps {
  readonly turn: AssistantTurn;
  readonly cityName: string;
  readonly language: LanguageCode;
  readonly ttsSupported: boolean;
  readonly isSpeaking: boolean;
  readonly onToggleSpeak: () => void;
  readonly onCopyText: (text: string) => void;
}

/**
 * Renders one user question and structured Gemini air-guidance reply bubble with
 * copy, WhatsApp share, TTS audio narration, checklist steps, and expandable rationale.
 */
export function AssistantTurnCard({
  turn,
  cityName,
  language,
  ttsSupported,
  isSpeaking,
  onToggleSpeak,
  onCopyText,
}: AssistantTurnCardProps): React.ReactElement {
  const msgs = getMessages(language);
  const modeLabel =
    turn.response.mode === 'gemini' ? msgs.companion.geminiBadge : msgs.companion.localBadge;
  const copyBody = `${turn.response.answer}\n\n${turn.response.quickActions.map((a, idx) => `${idx + 1}. ${a}`).join('\n')}`
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-');
  const shareUrl = buildWhatsAppShareUrl(
    buildAiReplyShareText(turn.question, turn.response, cityName, language)
  );

  return (
    <div className="space-y-2.5">
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-md px-4 py-2.5 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-sm font-medium">
          {turn.question}
        </div>
      </div>

      <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
            <M3Icon name="auto_awesome" filled size={13} />
            {modeLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onCopyText(copyBody)}
              aria-label={msgs.companion.copyResponseAria}
              className="w-8 h-8 rounded-full bg-[var(--md-sys-color-surface-container)] flex items-center justify-center cursor-pointer"
            >
              <M3Icon name="content_copy" size={16} />
            </button>
            <WhatsAppShareLink
              variant="subtle-icon"
              href={shareUrl}
              ariaLabel={msgs.companion.shareWhatsAppAria}
              title={msgs.companion.shareWhatsAppTitle}
            />
            {ttsSupported ? (
              <SpeechToggleButton
                compactIconOnly
                active={isSpeaking}
                onToggle={onToggleSpeak}
                listenLabel={msgs.companion.listenAnswerAria}
                stopLabel={msgs.companion.stopAnswerAria}
                inactiveToneClass="bg-[var(--md-sys-color-surface-container)]"
              />
            ) : null}
          </div>
        </div>

        <p className="m3e-supporting text-[var(--md-sys-color-on-surface)]">
          {turn.response.answer}
        </p>

        <ActionChecklist actions={turn.response.quickActions} iconSize={17} className="space-y-1.5 pt-1" />

        <ExpandableCard title={msgs.companion.whyMattersTitle} tone="surface-low">
          <div className="space-y-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <p>{turn.response.whyThisMatters}</p>
            <p className="font-semibold text-[var(--md-sys-color-secondary)]">
              {turn.response.estimatedImpact}
            </p>
          </div>
        </ExpandableCard>
      </div>
    </div>
  );
}
