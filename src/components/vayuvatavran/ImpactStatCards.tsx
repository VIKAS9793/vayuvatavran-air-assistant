'use client';

import React from 'react';
import type { ImpactMathEstimate, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { TonalCard } from '@/components/m3e/TonalCard';

interface ImpactStatCardsProps {
  readonly impact: ImpactMathEstimate;
  readonly completedCount: number;
  readonly sharedCommuteTrips: number;
  readonly multiplier: number;
  readonly language: LanguageCode;
}

/**
 * Three-card KPI summary row quantifying dust exposure reduction, CO2 avoided, and checked habits.
 */
export function ImpactStatCards({
  impact,
  completedCount,
  sharedCommuteTrips,
  multiplier,
  language,
}: ImpactStatCardsProps): React.ReactElement {
  const msgs = getMessages(language);
  const dustSavedLabel =
    completedCount === 0
      ? msgs.impact.checkOffHint
      : msgs.impact.lessDustLabel(impact.inhaledPm25SavedUg * multiplier);

  return (
    <div className="m3e-impact-grid-container">
      <div className="m3e-impact-grid">
        <TonalCard tone="secondary" className="min-w-0 !p-6 space-y-1.5">
        <div className="text-xs font-bold uppercase tracking-wider opacity-80">
          {msgs.impact.cleanerAirLabel}
        </div>
        <div className="m3e-display">
          {impact.exposureReductionPct > 0 ? `-${impact.exposureReductionPct}%` : '0%'}
        </div>
        <p className="m3e-supporting opacity-85">{dustSavedLabel}</p>
        </TonalCard>

        <TonalCard tone="primary" className="min-w-0 !p-6 space-y-1.5">
        <div className="text-xs font-bold uppercase tracking-wider opacity-80">
          {msgs.impact.pollutionAvoidedLabel}
        </div>
        <div className="m3e-display">{(impact.commuteCo2SavedKg * multiplier).toFixed(1)} kg</div>
        <p className="m3e-supporting opacity-85">
          {sharedCommuteTrips * multiplier} {msgs.impact.ridesCountSuffix}
        </p>
        </TonalCard>

        <TonalCard tone="tertiary" className="min-w-0 !p-6 space-y-1.5">
        <div className="text-xs font-bold uppercase tracking-wider opacity-80">
          {msgs.impact.habitsPracticedLabel}
        </div>
        <div className="m3e-display">{completedCount}</div>
        <p className="m3e-supporting opacity-85">{msgs.impact.stepsTickedLabel}</p>
        </TonalCard>
      </div>
    </div>
  );
}
