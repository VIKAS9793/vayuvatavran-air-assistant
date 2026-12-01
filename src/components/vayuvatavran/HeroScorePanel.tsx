'use client';

import React from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { getMessages } from '@/i18n/messages';
import { MorphingShape, LoadingIndicator } from '@/components/m3e/MorphingShape';
import { AqiStatusChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { IndiaAqiScaleStrip } from '@/components/vayuvatavran/IndiaAqiScaleStrip';
import { DataSourceStatus } from '@/components/m3e/DataSourceStatus';

interface HeroScorePanelProps {
  readonly assessment: AirQualityAssessment;
  readonly activeShape: M3ShapeName;
  readonly isLoading: boolean;
  readonly language: LanguageCode;
  readonly onRefresh?: () => void;
  readonly onOpenWhySheet?: () => void;
}

/**
 * Morphing CPCB NAQI badge, primary dust metrics, local weather comfort pills,
 * provenance disclosure, and interactive 6-band India scale strip.
 */
export function HeroScorePanel({
  assessment,
  activeShape,
  isLoading,
  language,
  onRefresh,
  onOpenWhySheet,
}: HeroScorePanelProps): React.ReactElement {
  const msgs = getMessages(language);
  const { cpcb, pollutants, weather } = assessment;

  return (
    <div className="relative z-10 rounded-[28px] bg-[var(--md-sys-color-surface-container-lowest)]/94 text-[var(--md-sys-color-on-surface)] p-5 sm:p-6 backdrop-blur-sm shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="shrink-0 flex flex-col items-center">
          <MorphingShape shape={activeShape} size={138} fill="var(--aqi-accent)">
            <div className="text-center text-[var(--aqi-on-accent)]">
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-90">
                {msgs.hero.airIndexLabel}
              </div>
              <div className="text-4xl sm:text-[44px] font-extrabold leading-none tracking-tight mt-0.5">
                {cpcb.aqi}
              </div>
            </div>
          </MorphingShape>
        </div>

        <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <AqiStatusChip
              label={language === 'hi' ? cpcb.hindiLabel : cpcb.label}
              rangeLabel={cpcb.rangeLabel}
              iconKey={cpcb.iconKey}
            />
            {isLoading ? (
              <LoadingIndicator
                size={26}
                label={language === 'hi' ? 'वायु जांच अपडेट हो रही है' : 'Updating air check'}
              />
            ) : null}
            {onOpenWhySheet ? (
              <button
                type="button"
                onClick={onOpenWhySheet}
                className="m3e-pressable min-h-[36px] px-3 rounded-full bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <M3Icon name="info" size={15} />
                <span>{msgs.hero.whyNumbersBtn}</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-1.5 text-sm">
            <div>
              <span className="opacity-70">{msgs.hero.fineDustLabel}</span>
              <strong className="font-bold">{pollutants.pm25 ?? msgs.dataStatus.unavailable}{pollutants.pm25 === null ? '' : ' µg/m³'}</strong>
            </div>
            <div>
              <span className="opacity-70">{msgs.hero.coarseDustLabel}</span>
              <strong className="font-bold">{pollutants.pm10 ?? msgs.dataStatus.unavailable}{pollutants.pm10 === null ? '' : ' µg/m³'}</strong>
            </div>
            <div>
              <span className="opacity-70">{msgs.hero.mainCauseLabel}</span>
              <strong className="font-bold">{cpcb.dominantLabel}</strong>
            </div>
          </div>

          <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
              <M3Icon name="air" size={15} />
              {msgs.hero.breezeLabel(weather.windSpeedKmh)}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
              <M3Icon name="water_drop" size={15} />
              {msgs.hero.humidityLabel(weather.humidityPct)}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] text-xs font-medium">
              <M3Icon name="thermostat" size={15} />
              {weather.temperatureC === null ? msgs.dataStatus.unavailable : `${weather.temperatureC}°C`}
            </span>
          </div>
        </div>
      </div>

      <IndiaAqiScaleStrip currentBand={cpcb.band} language={language} />
      <DataSourceStatus
        provenance={assessment.provenance}
        dataSourceLabel={assessment.dataSourceLabel}
        language={language}
        compact
        onRefresh={onRefresh}
      />
    </div>
  );
}
