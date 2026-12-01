'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
import { INDIAN_CITY_PRESETS, getLandmarkCaption } from '@/data/indianCities';
import { BottomSheet, SearchField } from '@/components/m3e/Overlays';
import { M3Icon } from '@/components/m3e/M3Icon';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';

interface CitySelectorSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly language: LanguageCode;
  readonly activeCity: CityLocation;
  readonly cityQuery: string;
  readonly onCityQueryChange: (query: string) => void;
  readonly searchingCities: boolean;
  readonly searchResults: readonly CityLocation[];
  readonly onSelectCity: (city: CityLocation) => void;
}

/**
 * India-only city search modal and 18-landmark regional silhouette picker.
 */
export function CitySelectorSheet({
  open,
  onClose,
  language,
  activeCity,
  cityQuery,
  onCityQueryChange,
  searchingCities,
  searchResults,
  onSelectCity,
}: CitySelectorSheetProps): React.ReactElement {
  const msgs = getMessages(language);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={msgs.sheets.cityTitle}
      subtitle={msgs.sheets.citySubtitle}
      closeAriaLabel={msgs.common.closePanelAria}
    >
      <div className="space-y-5">
        <SearchField
          value={cityQuery}
          onChange={onCityQueryChange}
          placeholder={msgs.sheets.citySearchPlaceholder}
          ariaLabel={msgs.sheets.citySearchPlaceholder}
          clearAriaLabel={msgs.nav.clearSearchAria}
        />

        <div aria-live="polite">
          {searchingCities ? (
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.sheets.searchingText}
            </p>
          ) : null}

          {!searchingCities && cityQuery.trim().length >= 2 && searchResults.length === 0 ? (
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.sheets.noCityFound}
            </p>
          ) : null}
        </div>

        {searchResults.length > 0 ? (
          <div className="space-y-2">
            <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.sheets.citiesFoundTitle}
            </div>
            <div className="m3e-city-search-grid">
              {searchResults.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onCityQueryChange('');
                    onSelectCity(c);
                  }}
                  className="m3e-pressable p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-primary-container)] text-left flex items-center gap-2.5 cursor-pointer"
                >
                  <M3Icon
                    name="location_on"
                    filled
                    size={18}
                    className="text-[var(--md-sys-color-primary)] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{c.name}</div>
                    <div className="text-xs opacity-75 truncate">{c.state}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
            {msgs.sheets.popularCitiesTitle}
          </div>
          <div className="m3e-city-popular-grid">
            {INDIAN_CITY_PRESETS.map((preset) => {
              const selected = activeCity.id === preset.id || activeCity.name === preset.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectCity(preset);
                  }}
                  className={`m3e-pressable p-2.5 rounded-2xl text-left cursor-pointer flex items-center gap-3 ${
                    selected
                      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold shadow-xs'
                      : 'bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--md-sys-color-surface-container-high)]'
                  }`}
                >
                  <div className="w-[76px] h-12 shrink-0 rounded-xl overflow-hidden bg-[var(--aqi-container)]">
                    <CitySkylineIllustration landmarkKey={preset.landmarkKey} height={48} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {language === 'hi' ? preset.hindiName : preset.name}
                    </div>
                    <div className="text-xs opacity-80 truncate">{preset.state}</div>
                    <div className="text-[10px] opacity-70 truncate">
                      {getLandmarkCaption(preset.landmarkKey, language)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
