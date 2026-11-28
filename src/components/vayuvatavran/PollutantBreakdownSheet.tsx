'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { BottomSheet } from '@/components/m3e/Overlays';

interface PollutantBreakdownSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
}

/**
 * Plain-language breakdown of India CPCB NAQI sub-indices across all 6 monitored pollutants.
 */
export function PollutantBreakdownSheet({
  open,
  onClose,
  assessment,
  language,
}: PollutantBreakdownSheetProps): React.ReactElement {
  const isHi = language === 'hi';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isHi ? 'हवा में क्या मिला है' : 'What is in your air today'}
      subtitle={assessment?.dataSourceLabel}
    >
      {assessment ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                  {isHi ? `स्तर: ${sub.subIndex}` : `Score: ${sub.subIndex}`}
                </div>
              </div>
            ))}
          </div>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
            {isHi
              ? 'आपकी मुख्य वायु गुणवत्ता संख्या (0 से 500 के बीच) इन 6 कणों और गैसों में सबसे अधिक प्रभावित घटक से तय होती है।'
              : 'Your overall Air Quality Index (0 to 500 on India’s official scale) reflects whichever dust or gas level is highest in your area right now.'}
          </p>
        </div>
      ) : null}
    </BottomSheet>
  );
}
