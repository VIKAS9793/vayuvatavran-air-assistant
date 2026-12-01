'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { BottomSheet } from '@/components/m3e/Overlays';
import { DataSourceStatus } from '@/components/m3e/DataSourceStatus';

interface PollutantBreakdownSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly onRefresh?: () => void;
}

/**
 * Plain-language breakdown of India CPCB NAQI sub-indices across all 6 monitored pollutants.
 */
export function PollutantBreakdownSheet({
  open,
  onClose,
  assessment,
  language,
  onRefresh,
}: PollutantBreakdownSheetProps): React.ReactElement {
  const msgs = getMessages(language);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={msgs.sheets.whyTitle}
      closeAriaLabel={msgs.common.closePanelAria}
      subtitle={assessment?.dataSourceLabel}
    >
      {assessment ? (
        <div className="space-y-4">
          <div className="m3e-pollutant-grid">
            {assessment.cpcb.subIndices.map((sub) => (
              <div
                key={sub.pollutant}
                className="rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3.5"
              >
                <div className="text-xs opacity-75 font-semibold">{sub.label}</div>
                <div className="text-xl font-bold mt-0.5">
                  {sub.concentration} <span className="text-xs font-normal">{sub.unit}</span>
                </div>
                <div className="text-xs font-semibold text-[var(--md-sys-color-primary)] mt-1">
                  {msgs.sheets.whyScorePrefix(sub.subIndex)}
                </div>
              </div>
            ))}
          </div>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
            {msgs.sheets.whyExplainer}
          </p>
          <DataSourceStatus
            provenance={assessment.provenance}
            dataSourceLabel={assessment.dataSourceLabel}
            language={language}
            onRefresh={onRefresh}
          />
        </div>
      ) : null}
    </BottomSheet>
  );
}
