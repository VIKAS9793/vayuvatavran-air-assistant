'use client';

import React from 'react';
import { getMessages } from '@/i18n/messages';
import type { NavTab } from '@/machines/appStateMachine';
import type { CityLocation, LanguageCode } from '@/types/airQuality';
import type { DataProvenance } from '@/types/dataProvenance';
import type { M3ShapeName } from '@/design/shapes';
import { DesktopNavRail } from '@/components/m3e/DesktopNavRail';
import { TopContextHeader } from '@/components/m3e/TopContextHeader';
import { MobileBottomNav } from '@/components/m3e/MobileBottomNav';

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
  readonly provenance?: DataProvenance;
  readonly onRefreshTelemetry?: () => void;
  readonly isModalOpen?: boolean;
  readonly introVideoId?: string;
  readonly onOpenVideoGuide?: () => void;
  readonly rightPanel?: React.ReactNode;
  readonly children: React.ReactNode;
}

/**
 * Responsive Material 3 Expressive workspace frame composing desktop rail, top header,
 * skip-to-content landmark, main content stage, optional companion dock, and mobile dock.
 */
export function NavigationShell(props: NavigationShellProps): React.ReactElement {
  const {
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
    provenance,
    onRefreshTelemetry,
    isModalOpen = false,
    introVideoId,
    onOpenVideoGuide,
    rightPanel,
    children,
  } = props;
  const msgs = getMessages(language);

  return (
    <div
      inert={isModalOpen}
      aria-hidden={isModalOpen || undefined}
      className="min-h-screen flex flex-col md:flex-row bg-[var(--md-sys-color-background)] text-[var(--md-sys-color-on-background)]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[var(--md-sys-color-primary)] focus:text-[var(--md-sys-color-on-primary)] focus:font-semibold"
      >
        {msgs.nav.skipToContent}
      </a>

      <DesktopNavRail
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        city={city}
        activeShape={activeShape}
        theme={theme}
        onToggleTheme={onToggleTheme}
        language={language}
        onToggleLanguage={onToggleLanguage}
        introVideoId={introVideoId}
        onOpenVideoGuide={onOpenVideoGuide}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopContextHeader
          city={city}
          onSelectCityPreset={onSelectCityPreset}
          activeShape={activeShape}
          theme={theme}
          onToggleTheme={onToggleTheme}
          language={language}
          onToggleLanguage={onToggleLanguage}
          onOpenCitySheet={onOpenCitySheet}
          onLocateMe={onLocateMe}
          isLocating={isLocating}
          updatedAtLabel={updatedAtLabel}
          sourceLabel={sourceLabel}
          provenance={provenance}
          onRefreshTelemetry={onRefreshTelemetry}
          introVideoId={introVideoId}
          onOpenVideoGuide={onOpenVideoGuide}
        />

        <div className="workspace-stage-container flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-7 py-6 pb-28 md:pb-10">
          <div className="workspace-stage">
            <main
              id="main-content"
              key={activeTab}
              tabIndex={-1}
              className="workspace-main min-w-0 space-y-6 m3e-view-enter focus:outline-none"
            >
              {children}
            </main>

            {rightPanel ? (
              <aside aria-label="Contextual AI Assistant" className="workspace-assistant">
                {rightPanel}
              </aside>
            ) : null}
          </div>
        </div>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        language={language}
      />
    </div>
  );
}
