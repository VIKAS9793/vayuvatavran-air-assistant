'use client';

import React, { useState } from 'react';
import type { AirQualityAssessment, HourlyAirSlot, LanguageCode } from '@/types/airQuality';
import { getMessages } from '@/i18n/messages';
import { computeHourlyChartGeometry } from '@/utils/chartGeometry';
import { getBandForAqi } from '@/utils/cpcbAqi';
import { TonalCard } from '@/components/m3e/TonalCard';
import { AqiStatusChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { HourlySvgChart } from '@/components/vayuvatavran/HourlySvgChart';
import { DataSourceStatus } from '@/components/m3e/DataSourceStatus';

interface DiurnalCleanWindowProps {
  readonly assessment: AirQualityAssessment;
  readonly language: LanguageCode;
}

type AvailableHourlyAirSlot = HourlyAirSlot & { readonly aqi: number; readonly pm25: number };

function UnavailableForecastCard({
  assessment,
  language,
}: DiurnalCleanWindowProps): React.ReactElement {
  const msgs = getMessages(language);
  return (
    <TonalCard tone="surface-low" className="space-y-2">
      <h2 className="m3e-section-heading">{msgs.forecast.kicker}</h2>
      <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
        {msgs.forecast.unavailable}
      </p>
      <DataSourceStatus
        provenance={assessment.provenance}
        dataSourceLabel={assessment.dataSourceLabel}
        language={language}
      />
    </TonalCard>
  );
}

/**
 * Big Visual 24-Hour Air Forecast Curve:
 * Shows families in one glance when morning/evening haze lifts and air feels cleanest.
 */
export function DiurnalCleanWindow({
  assessment,
  language,
}: DiurnalCleanWindowProps): React.ReactElement {
  const msgs = getMessages(language);
  const slots = assessment.hourly24h.filter(
    (slot): slot is AvailableHourlyAirSlot =>
      slot.aqi !== null && slot.pm25 !== null
  );
  const usableWindow = assessment.provenance?.freshness === 'fresh' ? assessment.bestWindow : null;
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (!usableWindow || slots.length === 0) {
    return <UnavailableForecastCard assessment={assessment} language={language} />;
  }

  const geometry = computeHourlyChartGeometry(slots, usableWindow.startHourLabel);
  if (!geometry) return <div />;

  const clampedIdx = Math.min(selectedIdx, Math.max(0, slots.length - 1));
  const selectedCoord = geometry.coords[clampedIdx] ?? geometry.coords[0];
  if (!selectedCoord) {
    return <div />;
  }

  const selectedSlot = selectedCoord.slot;
  const selectedBand = getBandForAqi(selectedSlot.aqi);
  const selectedBandLabel = language === 'hi' ? selectedBand.hindiLabel : selectedBand.label;
  const inCleanWindow =
    clampedIdx >= geometry.cleanStartIdx && clampedIdx <= geometry.cleanEndIdx;

  return (
    <TonalCard tone="surface-low" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--md-sys-color-secondary)]">
            <M3Icon name="wb_sunny" filled size={16} />
            <span>{msgs.forecast.kicker}</span>
          </div>
          <h2 className="m3e-section-heading mt-1">
            {msgs.forecast.heading(
              usableWindow.startHourLabel,
              usableWindow.endHourLabel
            )}
          </h2>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)] mt-1">
            {language === 'hi' ? usableWindow.hindiSummary : usableWindow.summary}
          </p>
        </div>

        <div className="shrink-0 rounded-[22px] bg-[var(--md-sys-color-surface-container-high)] px-4 py-3 flex items-center gap-3">
          <div>
            <div className="text-xs text-[var(--md-sys-color-on-surface-variant)] flex items-center gap-1">
              <M3Icon name="schedule" size={14} />
              <span>{selectedSlot.hourLabel}</span>
            </div>
            <div className="text-2xl font-bold leading-tight">
              {msgs.forecast.scoreLabel(selectedSlot.aqi)}
            </div>
            <div className="text-xs text-[var(--md-sys-color-on-surface-variant)] flex items-center gap-1.5">
              <span>{msgs.forecast.dustLabel(selectedSlot.pm25)}</span>
              <span>·</span>
              <M3Icon name="air" size={13} />
              <span>{msgs.forecast.windLabel(selectedSlot.windSpeedKmh)}</span>
            </div>
          </div>
          <AqiStatusChip
            size="md"
            label={selectedBandLabel}
            rangeLabel={selectedBand.rangeLabel}
            iconKey={selectedBand.iconKey}
          />
        </div>
      </div>

      <div className="w-full overflow-x-auto no-scrollbar pb-1">
        <div className="min-w-[540px]">
          <HourlySvgChart
            geometry={geometry}
            selectedCoord={selectedCoord}
            cleanerBadgeText={msgs.forecast.cleanerBadge}
            svgTitle={msgs.forecast.svgTitle}
            svgDesc={msgs.forecast.svgDesc}
          />

          <div className="px-3 pt-1 flex flex-wrap items-center gap-3">
            <label
              htmlFor="horizon-scrub"
              className="m3e-meta text-[var(--md-sys-color-on-surface-variant)] shrink-0"
            >
              {msgs.forecast.checkHourLabel}
            </label>
            <input
              id="horizon-scrub"
              type="range"
              min={0}
              max={slots.length - 1}
              value={clampedIdx}
              aria-valuetext={`${selectedSlot.hourLabel}, ${msgs.forecast.scoreLabel(selectedSlot.aqi)}, ${selectedBandLabel}`}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="flex-1 min-w-[160px] accent-[var(--md-sys-color-primary)] cursor-pointer h-2"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedIdx(0)}
                className={`m3e-pressable px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  clampedIdx === 0
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                    : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                }`}
              >
                {msgs.forecast.nowBtn}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIdx(geometry.cleanStartIdx)}
                className={`m3e-pressable px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  inCleanWindow
                    ? 'bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]'
                    : 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                }`}
              >
                {msgs.forecast.cleanestBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
      <DataSourceStatus
        provenance={assessment.provenance}
        dataSourceLabel={assessment.dataSourceLabel}
        language={language}
        compact
      />
    </TonalCard>
  );
}
