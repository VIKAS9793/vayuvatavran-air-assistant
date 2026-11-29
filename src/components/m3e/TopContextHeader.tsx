'use client';

import React from 'react';
import { INDIAN_CITY_PRESETS } from '@/data/indianCities';
import { getMessages } from '@/i18n/messages';
import type { M3ShapeName } from '@/design/shapes';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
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
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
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
  introVideoId,
  onOpenVideoGuide,
}: TopContextHeaderProps): React.ReactElement {
  const msgs = getMessages(language);
  const quickCities = INDIAN_CITY_PRESETS.slice(0, 4);

  return (
    <header className="sticky top-0 z-30 bg-[var(--md-sys-color-background)]/92 backdrop-blur-md border-b border-[var(--md-sys-color-outline-variant)]/30 px-4 sm:px-7 py-2.5 space-y-2">
      <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <div className="flex items-center gap-1.5 md:hidden">
            <MorphingShape shape={activeShape} size={32} fill="var(--aqi-accent)">
              <M3Icon name="air" filled size={15} className="text-[var(--aqi-on-accent)]" />
            </MorphingShape>
            <span className="font-bold text-sm">VayuVatavran</span>
          </div>

          <button
            type="button"
            onClick={onOpenCitySheet}
            className="m3e-pressable min-h-[38px] px-3.5 rounded-full bg-[var(--md-sys-color-surface-container-high)] hover:bg-[var(--md-sys-color-primary-container)] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer max-w-[200px] sm:max-w-none"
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
            className="m3e-pressable min-h-[38px] px-3 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
          >
            <M3Icon name="my_location" filled size={15} />
            <span>{isLocating ? msgs.nav.findingGpsBtn : msgs.nav.useGpsBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden min-w-0 max-w-full sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-low)] text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <span className="w-2 h-2 rounded-full bg-[var(--md-sys-color-success)]" aria-hidden="true" />
            <span className="font-medium truncate">{sourceLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{updatedAtLabel}</span>
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            {introVideoId && onOpenVideoGuide ? (
              <button
                type="button"
                onClick={onOpenVideoGuide}
                aria-label="Watch walkthrough demo video"
                className="w-9 h-9 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] flex items-center justify-center cursor-pointer"
              >
                <M3Icon name="play_circle" filled size={18} />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={msgs.nav.toggleLangAria}
              className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center text-xs font-bold cursor-pointer"
            >
              {msgs.nav.toggleLangText}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? msgs.nav.switchToLightAria : msgs.nav.switchToDarkAria}
              className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer"
            >
              <M3Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} filled size={17} />
            </button>
          </div>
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
