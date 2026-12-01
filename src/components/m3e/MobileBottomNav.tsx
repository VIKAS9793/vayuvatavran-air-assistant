'use client';

import React from 'react';
import type { NavTab } from '@/machines/appStateMachine';
import type { LanguageCode } from '@/types/airQuality';
import { M3Icon } from '@/components/m3e/M3Icon';
import { NAV_ITEMS } from '@/components/m3e/navItems';

interface MobileBottomNavProps {
  readonly activeTab: NavTab;
  readonly onSelectTab: (tab: NavTab) => void;
  readonly language: LanguageCode;
}

function getMobileItemToneClass(active: boolean, isAsk: boolean): string {
  if (isAsk && !active) {
    return 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]';
  }
  if (active) {
    return 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold';
  }
  return 'text-[var(--md-sys-color-on-surface-variant)]';
}

/**
 * Mobile Material 3 Expressive docked bottom toolbar separating primary tab destinations.
 */
export function MobileBottomNav({
  activeTab,
  onSelectTab,
  language,
}: MobileBottomNavProps): React.ReactElement {
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-1 pointer-events-none">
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
              className={`m3e-pressable flex flex-col items-center justify-center min-w-[68px] min-h-[52px] px-3 py-1.5 rounded-full cursor-pointer ${getMobileItemToneClass(active, isAsk)}`}
            >
              <M3Icon name={item.iconName} filled={active || isAsk} size={22} />
              <span className="text-[11px] mt-0.5 leading-tight">
                {language === 'hi' ? item.hindiLabel : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
