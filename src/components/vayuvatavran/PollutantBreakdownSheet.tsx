'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { BottomSheet } from '@/components/m3e/Overlays';
import { DataSourceStatus } from '@/components/m3e/DataSourceStatus';
import { getAuthoritativePollutantDetails } from '@/utils/pollutantMetadata';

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
  const details = assessment ? getAuthoritativePollutantDetails(assessment) : [];
  const subIndexByKey = new Map(
    (assessment?.cpcb.subIndices ?? []).map((sub) => [sub.pollutant, sub] as const)
  );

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
            {details.map((item) => {
              const sub = subIndexByKey.get(item.key);
              const valueText =
                item.value === null ? msgs.dataStatus.unavailable : String(item.value);
              const showUnit = item.value !== null && item.unit !== 'Unknown';
              return (
                <div
                  key={item.key}
                  className="rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3.5"
                >
                  <div className="text-xs opacity-75 font-semibold">
                    {sub?.label ?? item.symbol}
                  </div>
                  <div className="text-xl font-bold mt-0.5 tabular-nums">
                    {valueText}{' '}
                    {showUnit ? <span className="text-xs font-normal">{item.unit}</span> : null}
                  </div>
                  {item.value !== null && item.unit === 'Unknown' ? (
                    <div className="text-[11px] opacity-75">Unit: Unknown</div>
                  ) : null}
                  <div className="text-xs font-semibold text-[var(--md-sys-color-primary)] mt-1">
                    {sub ? msgs.sheets.whyScorePrefix(sub.subIndex) : msgs.dataStatus.unavailable}
                  </div>
                  <div className="text-[11px] opacity-75 mt-0.5 truncate" title={item.provider}>
                    {item.provider}
                  </div>
                </div>
              );
            })}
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
