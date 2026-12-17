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
import { AssistantTableView } from '@/components/vayuvatavran/AssistantTableView';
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
  const resolvedCityName = turn.cityName ?? cityName;
  const modeLabel =
    turn.response.mode === 'gemini' ? msgs.companion.geminiBadge : msgs.companion.localBadge;
  const copyParts = [turn.response.answer.trim()];
  if (turn.response.quickActions.length > 0) {
    copyParts.push(
      turn.response.quickActions.map((a, idx) => `${idx + 1}. ${a}`).join('\n')
    );
  }
  const copyBody = copyParts
    .filter(Boolean)
    .join('\n\n')
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-');
  const shareUrl = buildWhatsAppShareUrl(
    buildAiReplyShareText(turn.question, turn.response, resolvedCityName, language)
  );
  const showTableOnly = Boolean(
    turn.response.table && turn.response.formatMode === 'table_only'
  );
  const hasWhySection = Boolean(
    turn.response.whyThisMatters.trim() || turn.response.estimatedImpact.trim()
  );
  const turnMetaParts = [resolvedCityName, turn.observedAtLabel, turn.sourceLabel].filter(Boolean);

  return (
    <div className="space-y-2.5">
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-md px-4 py-2.5 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-sm font-medium break-words">
          {turn.question}
        </div>
      </div>

      <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
              <M3Icon name="auto_awesome" filled size={13} />
              {modeLabel}
            </span>
            {turnMetaParts.length > 0 ? (
              <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)] truncate max-w-full">
                {turnMetaParts.join(' · ')}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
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

        {!showTableOnly ? (
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface)] whitespace-pre-line break-words">
            {turn.response.answer}
          </p>
        ) : null}

        {turn.response.table ? <AssistantTableView table={turn.response.table} /> : null}

        {turn.response.quickActions.length > 0 ? (
          <ActionChecklist
            actions={turn.response.quickActions}
            iconSize={17}
            className="space-y-1.5 pt-1"
          />
        ) : null}

        {hasWhySection ? (
          <ExpandableCard title={msgs.companion.whyMattersTitle} tone="surface-low">
            <div className="space-y-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              {turn.response.whyThisMatters ? <p>{turn.response.whyThisMatters}</p> : null}
              {turn.response.estimatedImpact ? (
                <p className="font-semibold text-[var(--md-sys-color-secondary)]">
                  {turn.response.estimatedImpact}
                </p>
              ) : null}
            </div>
          </ExpandableCard>
        ) : null}
      </div>
    </div>
  );
}
