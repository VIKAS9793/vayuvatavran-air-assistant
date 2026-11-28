'use client';

import React, { useState } from 'react';
import type { CpcbBand, LanguageCode } from '@/types/airQuality';
import { CPCB_BAND_META } from '@/utils/cpcbAqi';
import { M3Icon } from '@/components/m3e/M3Icon';

interface IndiaAqiScaleStripProps {
  readonly currentBand: CpcbBand;
  readonly language: LanguageCode;
}

const BAND_SWATCH_STYLES: Record<CpcbBand, string> = {
  good: 'bg-[#146c43] text-white',
  satisfactory: 'bg-[#2f6b20] text-white',
  moderate: 'bg-[#825500] text-white',
  poor: 'bg-[#b34900] text-white',
  very_poor: 'bg-[#ba1a1a] text-white',
  severe: 'bg-[#7a146b] text-white',
};

/**
 * Interactive 6-band official India CPCB NAQI scale (0-500) allowing families
 * to tap any category pill to read plain-language English or Hindi health meanings.
 */
export function IndiaAqiScaleStrip({
  currentBand,
  language,
}: IndiaAqiScaleStripProps): React.ReactElement {
  const isHi = language === 'hi';
  const [inspectedBand, setInspectedBand] = useState<CpcbBand | null>(null);

  const inspectedMeta = inspectedBand
    ? CPCB_BAND_META.find((b) => b.band === inspectedBand) ?? null
    : null;

  return (
    <div className="pt-4 border-t border-[var(--md-sys-color-outline-variant)]/40 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
        <span>{isHi ? 'भारत का आधिकारिक वायु स्तर स्केल' : 'India Air Quality Scale'}</span>
        <span className="normal-case font-normal opacity-80">
          {isHi ? 'अर्थ जानने के लिए किसी भी स्तर पर टैप करें' : 'Tap any level to see what it means'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {CPCB_BAND_META.map((band) => {
          const isActive = band.band === currentBand;
          const isInspected = band.band === inspectedBand;
          return (
            <button
              key={band.band}
              type="button"
              aria-pressed={isInspected}
              onClick={() =>
                setInspectedBand((prev) => (prev === band.band ? null : band.band))
              }
              className={`m3e-pressable rounded-xl px-2.5 py-2 text-center cursor-pointer ${
                BAND_SWATCH_STYLES[band.band]
              } ${
                isActive
                  ? 'ring-2 ring-offset-2 ring-[var(--md-sys-color-on-surface)] scale-[1.03] shadow-sm font-bold'
                  : isInspected
                  ? 'ring-2 ring-[var(--md-sys-color-primary)] opacity-100'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <div className="text-xs leading-tight font-semibold whitespace-nowrap">
                {isHi ? band.hindiLabel : band.label}
              </div>
              <div className="text-[11px] opacity-90">{band.rangeLabel}</div>
            </button>
          );
        })}
      </div>

      {inspectedMeta ? (
        <div className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div>
            <strong className="font-bold">
              {isHi ? inspectedMeta.hindiLabel : inspectedMeta.label} ({inspectedMeta.rangeLabel}):
            </strong>{' '}
            {isHi ? inspectedMeta.hindiHeadline : inspectedMeta.healthHeadline}
          </div>
          <button
            type="button"
            aria-label="Close level explanation"
            onClick={() => setInspectedBand(null)}
            className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <M3Icon name="close" size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
