'use client';

import React from 'react';
import type { NavTab } from '@/machines/appStateMachine';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
import { INDIAN_CITY_PRESETS, getLandmarkCaption } from '@/data/indianCities';
import { MorphingShape } from '@/components/m3e/MorphingShape';
import { M3Icon } from '@/components/m3e/M3Icon';
import { CitySkylineIllustration } from '@/components/vayuvatavran/CitySkylineIllustration';
import type { M3ShapeName } from '@/design/shapes';

interface NavigationShellProps {
  readonly activeTab: NavTab;
  readonly onSelectTab: (tab: NavTab) => void;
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
  readonly rightPanel?: React.ReactNode;
  readonly children: React.ReactNode;
}

const NAV_ITEMS: readonly {
  readonly id: NavTab;
  readonly label: string;
  readonly hindiLabel: string;
  readonly iconName: string;
}[] = [
  {
    id: 'today',
    label: 'Today',
    hindiLabel: 'आज',
    iconName: 'air',
  },
  {
    id: 'indoor',
    label: 'Home Tips',
    hindiLabel: 'घर के उपाय',
    iconName: 'home',
  },
  {
    id: 'companion',
    label: 'Ask Guide',
    hindiLabel: 'सहायक',
    iconName: 'auto_awesome',
  },
  {
    id: 'impact',
    label: 'My Habits',
    hindiLabel: 'मेरी आदतें',
    iconName: 'analytics',
  },
];

export function NavigationShell({
  activeTab,
  onSelectTab,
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
  rightPanel,
  children,
}: NavigationShellProps): React.ReactElement {
  const isHi = language === 'hi';
  const quickCities = INDIAN_CITY_PRESETS.slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--md-sys-color-background)] text-[var(--md-sys-color-on-background)]">
      {/* Tablet Compact Rail & Desktop Wide Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-[92px] lg:w-[256px] shrink-0 flex-col justify-between p-4 lg:p-5 bg-[var(--md-sys-color-surface-container-low)] border-r border-[var(--md-sys-color-outline-variant)]/35 sticky top-0 h-screen"
      >
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-1">
            <MorphingShape shape={activeShape} size={44} fill="var(--aqi-accent)">
              <M3Icon name="air" filled size={20} className="text-[var(--aqi-on-accent)]" />
            </MorphingShape>
            <div className="hidden lg:block min-w-0">
              <div className="font-bold text-xl tracking-tight leading-tight">
                VayuVatavran
              </div>
              <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {isHi ? 'वायु-वातावरण · परिवार सुरक्षा' : 'वायु-वातावरण · Family Air Guide'}
              </div>
            </div>
          </div>

          {/* 4 Consolidated Navigation Destinations */}
          <nav className="flex flex-col gap-2" aria-label="Views">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`m3e-pressable flex items-center justify-center lg:justify-start gap-3.5 min-h-[52px] px-3 lg:px-4 rounded-full cursor-pointer ${
                    active
                      ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] font-semibold shadow-xs'
                      : 'text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  <M3Icon name={item.iconName} filled={active} size={22} />
                  <span className="hidden lg:inline text-base">
                    {isHi ? item.hindiLabel : item.label}
                  </span>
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
              <span>{isHi ? 'डेमो वीडियो देखें' : 'Watch Demo'}</span>
            </button>
          ) : null}
        </div>

        {/* Lower Utility Controls + Illustrated Indian Landmark Card */}
        <div className="flex flex-col gap-3">
          <div className="hidden lg:block rounded-[24px] overflow-hidden bg-[var(--aqi-container)] text-[var(--aqi-on-container)] p-3 border border-[var(--md-sys-color-outline-variant)]/25">
            <CitySkylineIllustration landmarkKey={city.landmarkKey} height={118} />
            <div className="pt-2.5 px-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold truncate">
                  {isHi ? city.hindiName : city.name}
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
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="m3e-pressable flex-1 min-h-[44px] px-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center gap-2 text-sm font-medium cursor-pointer"
            >
              <M3Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} filled size={18} />
              <span className="hidden lg:inline">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Toggle English or Hindi language"
              className="m3e-pressable flex-1 min-h-[44px] px-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center gap-1.5 text-sm font-medium cursor-pointer"
            >
              <M3Icon name="translate" size={18} />
              <span className="hidden lg:inline">{isHi ? 'EN' : 'हिं'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area + Optional Contextual Desktop Right Panel */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Adaptive Context Bar + One-Tap Quick City Chips */}
        <header className="sticky top-0 z-30 bg-[var(--md-sys-color-background)]/92 backdrop-blur-md border-b border-[var(--md-sys-color-outline-variant)]/30 px-4 sm:px-7 py-2.5 space-y-2">
          <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-2">
            {/* Brand (mobile) + Location Controls */}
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
                <M3Icon name="location_on" filled size={16} className="text-[var(--md-sys-color-primary)] shrink-0" />
                <span className="truncate">{isHi ? city.hindiName : city.name}</span>
                <span className="text-xs opacity-70 hidden sm:inline shrink-0">· {city.state}</span>
              </button>

              <button
                type="button"
                onClick={onLocateMe}
                disabled={isLocating}
                aria-label="Use my location in India"
                className="m3e-pressable min-h-[38px] px-3 rounded-full bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
              >
                <M3Icon name="my_location" filled size={15} />
                <span>
                  {isLocating
                    ? isHi
                      ? 'खोज रहे...'
                      : 'Finding...'
                    : isHi
                    ? 'मेरा स्थान'
                    : 'Use GPS'}
                </span>
              </button>
            </div>

            {/* Freshness Status & Mobile Quick Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-low)] text-xs text-[var(--md-sys-color-on-surface-variant)]">
                <span className="w-2 h-2 rounded-full bg-[var(--md-sys-color-success)]" aria-hidden="true" />
                <span className="font-medium">{sourceLabel}</span>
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
                  aria-label="Toggle language"
                  className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center text-xs font-bold cursor-pointer"
                >
                  {isHi ? 'EN' : 'हिं'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle theme"
                  className="w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer"
                >
                  <M3Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} filled size={17} />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollbar-Free Quick City Switch Strip */}
          <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)] mr-1 shrink-0">
              {isHi ? 'शहर:' : 'Cities:'}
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
                  {isHi ? preset.hindiName : preset.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenCitySheet}
              className="m3e-pressable px-3 py-1 rounded-full text-xs font-semibold shrink-0 bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)] cursor-pointer"
            >
              {isHi ? '+ अन्य शहर' : '+ Search India'}
            </button>
          </div>
        </header>

        {/* Main Stage + Optional Desktop Right Companion Panel */}
        <div className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-7 py-6 pb-28 md:pb-10 flex gap-6 items-start">
          <main key={activeTab} className="flex-1 min-w-0 space-y-6 m3e-view-enter">
            {children}
          </main>

          {rightPanel ? (
            <aside
              aria-label="Contextual AI Assistant"
              className="hidden xl:block w-[370px] shrink-0 sticky top-[104px]"
            >
              {rightPanel}
            </aside>
          ) : null}
        </div>
      </div>

      {/* Mobile Material 3 Expressive DockedToolbar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-3 pt-1 pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto max-w-md mx-auto rounded-[28px] bg-[var(--md-sys-color-surface-container-highest)]/95 backdrop-blur-md shadow-xl px-2 py-2 flex items-center justify-around border border-[var(--md-sys-color-outline-variant)]/35"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const isAsk = item.id === 'companion';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`m3e-pressable flex flex-col items-center justify-center min-w-[68px] min-h-[52px] px-3 py-1.5 rounded-full cursor-pointer ${
                  isAsk && !active
                    ? 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]'
                    : active
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold'
                    : 'text-[var(--md-sys-color-on-surface-variant)]'
                }`}
              >
                <M3Icon name={item.iconName} filled={active || isAsk} size={22} />
                <span className="text-[11px] mt-0.5 leading-tight">
                  {isHi ? item.hindiLabel : item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
