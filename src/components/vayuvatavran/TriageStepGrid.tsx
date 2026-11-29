'use client';

import React from 'react';
import type { ActionTriageItem, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { TonalCard } from '@/components/m3e/TonalCard';
import { SpeechToggleButton } from '@/components/m3e/SpeechToggleButton';
import { M3Icon } from '@/components/m3e/M3Icon';
import { M3ExpressiveIllustration } from '@/components/m3e/M3ExpressiveIllustration';
import { useSpeechReader } from '@/utils/shareAndTts';

interface TriageStepGridProps {
  readonly triage: readonly ActionTriageItem[];
  readonly language: LanguageCode;
  readonly onAskPrompt: (prompt: string) => void;
  readonly onNavigateIndoor: () => void;
}

const TRIAGE_ICON_MAP: Record<ActionTriageItem['category'], string> = {
  outdoor: 'directions_walk',
  commute: 'directions_transit',
  home: 'home',
};

/**
 * 3-card daily household triage grid translating NAQI telemetry into outdoor,
 * commute, and indoor protective actions with audio narration.
 */
export function TriageStepGrid({
  triage,
  language,
  onAskPrompt,
  onNavigateIndoor,
}: TriageStepGridProps): React.ReactElement {
  const msgs = getMessages(language);
  const tts = useSpeechReader();

  return (
    <div className="m3e-triage-column space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="m3e-section-heading">{msgs.today.stepsTitle}</h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {tts.supported ? (
            <SpeechToggleButton
              active={tts.activeId === 'today-steps'}
              onToggle={() => {
                const stepsText = triage
                  .map((item, i) =>
                    msgs.today.stepSpoken(
                      i + 1,
                      language === 'hi' ? item.hindiTitle : item.title,
                      language === 'hi' ? item.hindiSummary : item.summary
                    )
                  )
                  .join(' ');
                tts.toggleSpeak('today-steps', stepsText, language);
              }}
              listenLabel={msgs.common.listen}
              stopLabel={msgs.common.stop}
              className="px-3 py-1.5 text-xs sm:text-sm"
            />
          ) : null}
          <button
            type="button"
            onClick={onNavigateIndoor}
            className="m3e-pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <span>{msgs.today.homeTipsBtn}</span>
            <M3Icon name="arrow_forward" size={16} />
          </button>
        </div>
      </div>

      <div className="m3e-triage-grid">
        {triage.map((item) => {
          const title = language === 'hi' ? item.hindiTitle : item.title;
          const summary = language === 'hi' ? item.hindiSummary : item.summary;
          const badge = language === 'hi' ? item.hindiImpactBadge : item.impactBadge;

          return (
            <TonalCard
              key={item.id}
              tone={item.tone}
              className="flex min-w-0 flex-col justify-between gap-4 !p-5"
            >
              <div className="min-w-0 space-y-3">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] flex items-center justify-center">
                    <M3Icon name={TRIAGE_ICON_MAP[item.category]} filled size={24} />
                  </span>
                  <span className="max-w-full text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/85 text-[var(--md-sys-color-on-surface)] break-words">
                    {badge}
                  </span>
                </div>

                {item.category === 'commute' ? (
                  <M3ExpressiveIllustration
                    src="/images/commute-metro-walk-520.webp"
                    alt="Masked Indian commuter walking toward an elevated Metro train away from road traffic"
                    width={260}
                    height={140}
                    className="h-24 w-full"
                    roundedClass="rounded-2xl"
                  />
                ) : null}

                <h3 className="m3e-card-heading leading-snug break-words">{title}</h3>
                <p className="m3e-supporting break-words opacity-85">{summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onAskPrompt(msgs.today.tailoredPrompt(title))}
                className="m3e-pressable self-start inline-flex items-center gap-1.5 text-xs font-bold underline-offset-4 hover:underline cursor-pointer"
              >
                <M3Icon name="auto_awesome" filled size={15} />
                <span>{msgs.today.tailoredStepsBtn}</span>
              </button>
            </TonalCard>
          );
        })}
      </div>
    </div>
  );
}
