'use client';

import React, { useState } from 'react';
import type { CpcbBand, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { CPCB_BAND_META } from '@/utils/cpcbAqi';
import { M3Icon } from '@/components/m3e/M3Icon';

interface IndiaAqiScaleStripProps {
  readonly currentBand: CpcbBand;
  readonly language: LanguageCode;
}

const BAND_SWATCH_STYLES: Record<CpcbBand, string> = {
  good: 'bg-[var(--aqi-swatch-good)] text-white',
  satisfactory: 'bg-[var(--aqi-swatch-satisfactory)] text-white',
  moderate: 'bg-[var(--aqi-swatch-moderate)] text-white',
  poor: 'bg-[var(--aqi-swatch-poor)] text-white',
  very_poor: 'bg-[var(--aqi-swatch-very-poor)] text-white',
  severe: 'bg-[var(--aqi-swatch-severe)] text-white',
};

function getBandRingClass(isActive: boolean, isInspected: boolean): string {
  if (isActive) {
    return 'ring-2 ring-offset-2 ring-offset-[var(--md-sys-color-surface)] ring-[var(--md-sys-color-on-surface)] scale-[1.02] shadow-sm font-bold';
  }
  if (isInspected) {
    return 'ring-2 ring-offset-1 ring-offset-[var(--md-sys-color-surface)] ring-[var(--md-sys-color-primary)]';
  }
  return 'border border-white/25 hover:brightness-105';
}

/**
 * Interactive 6-band official India CPCB NAQI scale (0-500) allowing families
 * to tap any category pill to read plain-language English or Hindi health meanings.
 */
export function IndiaAqiScaleStrip({
  currentBand,
  language,
}: IndiaAqiScaleStripProps): React.ReactElement {
  const msgs = getMessages(language);
  const [inspectedBand, setInspectedBand] = useState<CpcbBand | null>(null);

  const inspectedMeta = inspectedBand
    ? CPCB_BAND_META.find((b) => b.band === inspectedBand) ?? null
    : null;

  return (
    <div className="m3e-aqi-scale-container pt-4 border-t border-[var(--md-sys-color-outline-variant)]/40 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
        <span>{msgs.scale.title}</span>
        <span className="normal-case font-normal opacity-80">{msgs.scale.hint}</span>
      </div>

      <div className="m3e-aqi-scale-grid">
        {CPCB_BAND_META.map((band) => {
          const isActive = band.band === currentBand;
          const isInspected = band.band === inspectedBand;
          return (
            <button
              key={band.band}
              type="button"
              aria-pressed={isInspected}
              aria-current={isActive ? 'true' : undefined}
              onClick={() =>
                setInspectedBand((prev) => (prev === band.band ? null : band.band))
              }
              className={`m3e-pressable min-h-[48px] rounded-xl px-2.5 py-2 text-center cursor-pointer ${
                BAND_SWATCH_STYLES[band.band]
              } ${getBandRingClass(isActive, isInspected)}`}
            >
              <div className="min-w-0 text-xs leading-tight font-semibold break-words flex items-center justify-center gap-1">
                {isActive ? <M3Icon name="my_location" filled size={12} /> : null}
                <span>{language === 'hi' ? band.hindiLabel : band.label}</span>
              </div>
              <div className="text-[11px] font-medium">
                {band.rangeLabel}
                {isActive ? ` · ${msgs.scale.currentBadge}` : ''}
              </div>
            </button>
          );
        })}
      </div>

      {inspectedMeta ? (
        <div
          aria-live="polite"
          className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3"
        >
          <div>
            <strong className="font-bold">
              {language === 'hi' ? inspectedMeta.hindiLabel : inspectedMeta.label} (
              {inspectedMeta.rangeLabel}):
            </strong>{' '}
            {language === 'hi' ? inspectedMeta.hindiHeadline : inspectedMeta.healthHeadline}
          </div>
          <button
            type="button"
            aria-label={msgs.scale.closeExplanationAria}
            onClick={() => setInspectedBand(null)}
            className="shrink-0 w-10 h-10 -my-1.5 -mr-1.5 rounded-full inline-flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container-high)] cursor-pointer"
          >
            <M3Icon name="close" size={18} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
