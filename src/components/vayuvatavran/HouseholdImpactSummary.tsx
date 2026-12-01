'use client';

import React from 'react';
import type {
  AirQualityAssessment,
  ImpactMathEstimate,
  LanguageCode,
} from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { M3Icon } from '@/components/m3e/M3Icon';

interface HouseholdImpactSummaryProps {
  readonly assessment: AirQualityAssessment;
  readonly impact: ImpactMathEstimate;
  readonly language: LanguageCode;
}

/**
 * Plain-language side summary explaining exposure math, live sources, and medical disclaimer.
 */
export function HouseholdImpactSummary({
  assessment,
  impact,
  language,
}: HouseholdImpactSummaryProps): React.ReactElement {
  const msgs = getMessages(language);
  const localizedAssumptions =
    language === 'hi' && impact.hindiAssumptions
      ? impact.hindiAssumptions
      : impact.assumptions;

  return (
    <div className="m3e-today-summary flex flex-col gap-4">
      <TonalCard tone="surface" className="flex-1 flex flex-col justify-between gap-4 !p-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[var(--md-sys-color-primary)]">
            <M3Icon name="auto_awesome" filled size={18} />
            <span>{msgs.today.howHelpsTitle}</span>
          </div>

          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
            {impact.hasReliableInputs
              ? msgs.today.howHelpsBody({
                  dominantLabel: assessment.cpcb.dominantLabel,
                  aqi: assessment.cpcb.aqi,
                  exposurePct: impact.exposureReductionPct,
                  co2Kg: impact.commuteCo2SavedKg,
                })
              : msgs.today.unavailableEstimate}
          </p>

          <ExpandableCard
            title={msgs.today.howWorkedOutTitle}
            subtitle={msgs.today.howWorkedOutSub}
            tone="surface-high"
            icon={
              <M3Icon
                name="verified_user"
                filled
                size={20}
                className="text-[var(--md-sys-color-secondary)]"
              />
            }
          >
            <ul className="space-y-2 m3e-meta text-[var(--md-sys-color-on-surface-variant)] list-disc pl-4">
              <li>{assessment.dataSourceLabel}</li>
              {localizedAssumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </ExpandableCard>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)] pt-2 border-t border-[var(--md-sys-color-outline-variant)]/40">
          <M3Icon name="info" size={16} className="shrink-0" />
          <span>{msgs.today.doctorDisclaimer}</span>
        </div>
      </TonalCard>
    </div>
  );
}
