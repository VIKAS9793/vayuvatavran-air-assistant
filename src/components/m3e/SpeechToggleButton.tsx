'use client';

import React from 'react';
import { M3Icon } from '@/components/m3e/M3Icon';

interface SpeechToggleButtonProps {
  readonly active: boolean;
  readonly onToggle: () => void;
  readonly listenLabel: string;
  readonly stopLabel: string;
  readonly ariaLabel?: string;
  readonly compactIconOnly?: boolean;
  readonly inactiveToneClass?: string;
  readonly className?: string;
}

/**
 * Accessible bilingual audio read-aloud toggle pill shared across advisory views,
 * tips, habit ledger, and Gemini assistant replies.
 */
export function SpeechToggleButton({
  active,
  onToggle,
  listenLabel,
  stopLabel,
  ariaLabel,
  compactIconOnly = false,
  inactiveToneClass = 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]',
  className = '',
}: SpeechToggleButtonProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={ariaLabel ?? (active ? stopLabel : listenLabel)}
      className={`m3e-pressable inline-flex items-center justify-center rounded-full cursor-pointer ${
        compactIconOnly ? 'w-8 h-8' : 'gap-1.5 font-semibold'
      } ${
        active
          ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
          : inactiveToneClass
      } ${className}`}
    >
      <M3Icon
        name={active ? 'volume_off' : 'volume_up'}
        filled={compactIconOnly ? active : true}
        size={compactIconOnly ? 17 : 16}
      />
      {!compactIconOnly ? <span>{active ? stopLabel : listenLabel}</span> : null}
    </button>
  );
}
