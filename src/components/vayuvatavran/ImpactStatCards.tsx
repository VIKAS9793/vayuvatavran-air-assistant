'use client';

import React from 'react';
import type { ImpactMathEstimate, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { TonalCard } from '@/components/m3e/TonalCard';

interface ImpactStatCardsProps {
  readonly impact: ImpactMathEstimate;
  readonly completedCount: number;
  readonly totalChecklistCount: number;
  readonly sharedCommuteTrips: number;
  readonly multiplier: number;
  readonly period: 'today' | 'week';
  readonly language: LanguageCode;
}

function getDustHeadline(impact: ImpactMathEstimate, unavailableText: string): string {
  if (!impact.hasReliableInputs) return unavailableText;
  return impact.exposureReductionPct > 0 ? `-${impact.exposureReductionPct}%` : '0%';
}

/**
 * Three-card KPI summary quantifying modelled dust reduction, commute CO2e avoided, and logged habits.
 */
export function ImpactStatCards({
  impact,
  completedCount,
  totalChecklistCount,
  sharedCommuteTrips,
  multiplier,
  period,
  language,
}: ImpactStatCardsProps): React.ReactElement {
  const msgs = getMessages(language);
  let dustSavedLabel = msgs.impact.unavailableEstimate;
  if (impact.hasReliableInputs) {
    dustSavedLabel =
      completedCount === 0
        ? msgs.impact.checkOffHint
        : msgs.impact.lessDustLabel(impact.inhaledPm25SavedUg * multiplier);
  }
  const dustHeadline = getDustHeadline(impact, msgs.dataStatus.unavailable);

  return (
    <div className="m3e-impact-grid-container">
      <div className="m3e-impact-grid">
        <TonalCard tone="secondary" className="min-w-0 !p-6 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold uppercase tracking-wider opacity-85">
            <span>{msgs.impact.cleanerAirLabel}</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/60 text-[10px] normal-case">
              {msgs.impact.calculatedEstimateTag}
            </span>
          </div>
          <div className="m3e-display">{dustHeadline}</div>
          <p className="m3e-supporting opacity-85">{dustSavedLabel}</p>
        </TonalCard>

        <TonalCard tone="primary" className="min-w-0 !p-6 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold uppercase tracking-wider opacity-85">
            <span>{msgs.impact.pollutionAvoidedLabel}</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/60 text-[10px] normal-case">
              {msgs.impact.calculatedEstimateTag}
            </span>
          </div>
          <div className="m3e-display">{(impact.commuteCo2SavedKg * multiplier).toFixed(1)} kg</div>
          <p className="m3e-supporting opacity-85">
            {sharedCommuteTrips * multiplier} {msgs.impact.ridesCountSuffix}
          </p>
        </TonalCard>

        <TonalCard tone="tertiary" className="min-w-0 !p-6 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold uppercase tracking-wider opacity-85">
            <span>{msgs.impact.habitsPracticedLabel}</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/60 text-[10px] normal-case">
              {msgs.impact.userReportedTag}
            </span>
          </div>
          <div className="m3e-display">
            {completedCount * multiplier}
            {period === 'today' ? ` / ${totalChecklistCount}` : ''}
          </div>
          <p className="m3e-supporting opacity-85">
            {period === 'week' ? msgs.impact.stepsTickedWeekLabel : msgs.impact.stepsTickedLabel}
          </p>
        </TonalCard>
      </div>
    </div>
  );
}
