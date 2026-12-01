'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { NavTab } from '@/machines/appStateMachine';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';
import { getLandmarkCaption } from '@/data/indianCities';
import { MorphingShape } from '@/components/m3e/MorphingShape';
import { M3Icon } from '@/components/m3e/M3Icon';
import { NAV_ITEMS } from '@/components/m3e/navItems';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';

interface DesktopNavRailProps {
  readonly activeTab: NavTab;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly city: CityLocation;
  readonly activeShape: M3ShapeName;
  readonly theme: 'light' | 'dark';
  readonly onToggleTheme: () => void;
  readonly language: LanguageCode;
  readonly onToggleLanguage: () => void;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
}

/**
 * Tablet compact navigation rail & desktop wide drawer with live landmark silhouette card.
 */
export function DesktopNavRail({
  activeTab,
  onSelectTab,
  city,
  activeShape,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
  introVideoId,
  onOpenVideoGuide,
}: DesktopNavRailProps): React.ReactElement {
  const msgs = getMessages(language);

  return (
    <aside
      aria-label={msgs.nav.primaryNavAria}
      className="hidden md:flex md:w-[92px] lg:w-[256px] shrink-0 flex-col justify-between p-4 lg:p-5 bg-[var(--md-sys-color-surface-container-low)] border-r border-[var(--md-sys-color-outline-variant)]/35 sticky top-0 h-screen"
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3 px-1">
          <MorphingShape shape={activeShape} size={44} fill="var(--aqi-accent)">
            <M3Icon name="air" filled size={20} className="text-[var(--aqi-on-accent)]" />
          </MorphingShape>
          <div className="hidden lg:block min-w-0">
            <div className="font-bold text-xl tracking-tight leading-tight">VayuVatavran</div>
            <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              {msgs.nav.brandTagline}
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-2" aria-label={msgs.nav.viewsNavAria}>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const navLabel = language === 'hi' ? item.hindiLabel : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-label={navLabel}
                aria-current={active ? 'page' : undefined}
                className={`m3e-pressable flex items-center justify-center lg:justify-start gap-3.5 min-h-[52px] px-3 lg:px-4 rounded-full cursor-pointer ${
                  active
                    ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-semibold shadow-xs'
                    : 'text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)]'
                }`}
              >
                <M3Icon name={item.iconName} filled={active} size={22} />
                <span className="hidden lg:inline text-base">{navLabel}</span>
              </button>
            );
          })}
        </nav>

        {introVideoId && onOpenVideoGuide ? (
          <button
            type="button"
            onClick={onOpenVideoGuide}
            className="hidden lg:inline-flex m3e-pressable items-center gap-2.5 px-4 py-2.5 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-sm font-semibold cursor-pointer"
          >
            <M3Icon name="play_circle" filled size={20} />
            <span>{msgs.nav.watchDemo}</span>
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <div className="hidden lg:block rounded-[24px] overflow-hidden bg-[var(--aqi-container)] text-[var(--aqi-on-container)] p-3 border border-[var(--md-sys-color-outline-variant)]/25">
          <CitySkylineIllustration landmarkKey={city.landmarkKey} height={118} />
          <div className="pt-2.5 px-1 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">
                {language === 'hi' ? city.hindiName : city.name}
              </span>
              <span className="text-[11px] opacity-80 truncate">{city.state}</span>
            </div>
            <div className="text-[10px] opacity-75 truncate">
              {getLandmarkCaption(city.landmarkKey, language)}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? msgs.nav.switchToLightAria : msgs.nav.switchToDarkAria}
            className="m3e-pressable flex-1 min-h-[44px] px-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center gap-2 text-sm font-medium cursor-pointer"
          >
            <M3Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} filled size={18} />
            <span className="hidden lg:inline">
              {theme === 'dark' ? msgs.nav.lightThemeLabel : msgs.nav.darkThemeLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={msgs.nav.toggleLangAria}
            className="m3e-pressable flex-1 min-h-[44px] px-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center gap-1.5 text-sm font-medium cursor-pointer"
          >
            <M3Icon name="translate" size={18} />
            <span className="hidden lg:inline">{msgs.nav.toggleLangText}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
