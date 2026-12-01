'use client';

import React from 'react';
import { INDIAN_CITY_PRESETS } from '@/data/indianCities';
import { getMessages } from '@/i18n/messages';
import type { M3ShapeName } from '@/design/shapes';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
import type { DataProvenance } from '@/types/dataProvenance';
import { MorphingShape } from '@/components/m3e/MorphingShape';
import { M3Icon } from '@/components/m3e/M3Icon';

interface TopContextHeaderProps {
  readonly city: CityLocation;
  readonly onSelectCityPreset: (city: CityLocation) => void;
  readonly activeShape: M3ShapeName;
  readonly theme: 'light' | 'dark';
  readonly onToggleTheme: () => void;
  readonly language: LanguageCode;
  readonly onToggleLanguage: () => void;
  readonly onOpenCitySheet: () => void;
  readonly onLocateMe: () => void;
  readonly isLocating: boolean;
  readonly updatedAtLabel: string;
  readonly sourceLabel: string;
  readonly provenance?: DataProvenance;
  readonly onRefreshTelemetry?: () => void;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
}

function getHeaderStatusMeta(
  provenance: DataProvenance | undefined,
  msgs: ReturnType<typeof getMessages>
): { readonly icon: string; readonly toneClass: string; readonly label: string } {
  const freshness = provenance?.freshness ?? 'unavailable';
  if (freshness === 'fresh') {
    return {
      icon: provenance?.isMeasured ? 'verified' : 'public',
      toneClass: 'text-[var(--md-sys-color-primary)]',
      label: msgs.dataStatus.fresh,
    };
  }
  if (freshness === 'stale') {
    return {
      icon: 'history',
      toneClass: 'text-[var(--md-sys-color-error)]',
      label: msgs.dataStatus.stale,
    };
  }
  return {
    icon: 'cloud_off',
    toneClass: 'text-[var(--md-sys-color-error)]',
    label: msgs.dataStatus.unavailable,
  };
}

function MobileHeaderUtilities({
  introVideoId,
  onOpenVideoGuide,
  onToggleLanguage,
  onToggleTheme,
  theme,
  msgs,
}: {
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
  readonly onToggleLanguage: () => void;
  readonly onToggleTheme: () => void;
  readonly theme: 'light' | 'dark';
  readonly msgs: ReturnType<typeof getMessages>;
}): React.ReactElement {
  return (
    <div className="flex md:hidden items-center gap-1.5">
      {introVideoId && onOpenVideoGuide ? (
        <button
          type="button"
          onClick={onOpenVideoGuide}
          aria-label={msgs.nav.watchDemoAria}
          className="w-11 h-11 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] flex items-center justify-center cursor-pointer"
        >
          <M3Icon name="play_circle" filled size={18} />
        </button>
      ) : null}
      <button
        type="button"
        onClick={onToggleLanguage}
        aria-label={msgs.nav.toggleLangAria}
        className="w-11 h-11 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center text-xs font-bold cursor-pointer"
      >
        {msgs.nav.toggleLangText}
      </button>
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? msgs.nav.switchToLightAria : msgs.nav.switchToDarkAria}
        className="w-11 h-11 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer"
      >
        <M3Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} filled size={17} />
      </button>
    </div>
  );
}

/**
 * Sticky top context bar displaying city selector, GPS locator, telemetry status,
 * mobile utility toggles, and quick-switch Indian metro chips.
 */
export function TopContextHeader({
  city,
  onSelectCityPreset,
  activeShape,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
  onOpenCitySheet,
  onLocateMe,
  isLocating,
  updatedAtLabel,
  sourceLabel,
  provenance,
  onRefreshTelemetry,
  introVideoId,
  onOpenVideoGuide,
}: TopContextHeaderProps): React.ReactElement {
  const msgs = getMessages(language);
  const quickCities = INDIAN_CITY_PRESETS.slice(0, 4);
  const statusMeta = getHeaderStatusMeta(provenance, msgs);

  return (
    <header className="sticky top-0 z-30 bg-[var(--md-sys-color-background)]/92 backdrop-blur-md border-b border-[var(--md-sys-color-outline-variant)]/30 px-4 sm:px-7 py-2.5 space-y-2">
      <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-full md:hidden items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <MorphingShape shape={activeShape} size={32} fill="var(--aqi-accent)">
              <M3Icon name="air" filled size={15} className="text-[var(--aqi-on-accent)]" />
            </MorphingShape>
            <span className="font-bold text-sm truncate">VayuVatavran</span>
          </div>
          <MobileHeaderUtilities
            introVideoId={introVideoId}
            onOpenVideoGuide={onOpenVideoGuide}
            onToggleLanguage={onToggleLanguage}
            onToggleTheme={onToggleTheme}
            theme={theme}
            msgs={msgs}
          />
        </div>

        <div className="flex items-center gap-2 min-w-0 flex-wrap w-full md:w-auto">
          <button
            type="button"
            onClick={onOpenCitySheet}
            className="m3e-pressable min-h-[44px] px-3.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] hover:bg-[var(--md-sys-color-primary-container)] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer max-w-[180px] sm:max-w-none"
          >
            <M3Icon
              name="location_on"
              filled
              size={16}
              className="text-[var(--md-sys-color-primary)] shrink-0"
            />
            <span className="truncate">{language === 'hi' ? city.hindiName : city.name}</span>
            <span className="text-xs opacity-70 hidden sm:inline shrink-0">· {city.state}</span>
          </button>

          <button
            type="button"
            onClick={onLocateMe}
            disabled={isLocating}
            aria-busy={isLocating}
            aria-label={msgs.nav.useGpsAria}
            className="m3e-pressable min-h-[44px] px-3 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
          >
            <M3Icon name="my_location" filled size={15} />
            <span>{isLocating ? msgs.nav.findingGpsBtn : msgs.nav.useGpsBtn}</span>
          </button>

          <button
            type="button"
            onClick={onRefreshTelemetry}
            aria-label={msgs.dataStatus.refreshBtn}
            title={`${statusMeta.label} · ${sourceLabel} · ${updatedAtLabel}`}
            className="m3e-pressable md:hidden ml-auto min-w-0 max-w-full min-h-[40px] flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container-high)] text-xs text-[var(--md-sys-color-on-surface-variant)] cursor-pointer"
          >
            <M3Icon name={statusMeta.icon} filled size={15} className={`${statusMeta.toneClass} shrink-0`} />
            <span className="font-semibold truncate">{statusMeta.label}</span>
          </button>
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefreshTelemetry}
            aria-label={msgs.dataStatus.refreshBtn}
            title={`${statusMeta.label} · ${sourceLabel} · ${updatedAtLabel}`}
            className="m3e-pressable min-w-0 max-w-full min-h-[40px] flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container-high)] text-xs text-[var(--md-sys-color-on-surface-variant)] cursor-pointer"
          >
            <M3Icon name={statusMeta.icon} filled size={15} className={`${statusMeta.toneClass} shrink-0`} />
            <span className="font-medium truncate max-w-[230px]">
              {statusMeta.label} · {sourceLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{updatedAtLabel}</span>
          </button>
        </div>
      </div>

      <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] mr-1 shrink-0">
          {msgs.nav.citiesLabel}
        </span>
        {quickCities.map((preset) => {
          const selected = city.id === preset.id || city.name === preset.name;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectCityPreset(preset)}
              aria-pressed={selected}
              className={`m3e-pressable px-3 py-1 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                selected
                  ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-xs'
                  : 'bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]'
              }`}
            >
              {language === 'hi' ? preset.hindiName : preset.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenCitySheet}
          className="m3e-pressable px-3 py-1 rounded-full text-xs font-semibold shrink-0 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)] cursor-pointer"
        >
          {msgs.nav.searchIndiaBtn}
        </button>
      </div>
    </header>
  );
}
