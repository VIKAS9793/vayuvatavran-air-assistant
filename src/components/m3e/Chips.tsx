'use client';

import React from 'react';
import {
  AlertTriangle,
  CloudSun,
  Flame,
  Leaf,
  ShieldAlert,
  Sparkles,
  Wind,
} from 'lucide-react';
import type { CpcbAqiResult } from '@/types/airQuality';

export function renderAqiIcon(iconKey: CpcbAqiResult['iconKey'], className = 'w-4 h-4'): React.ReactElement {
  switch (iconKey) {
    case 'leaf':
      return <Leaf className={className} aria-hidden="true" />;
    case 'wind':
      return <Wind className={className} aria-hidden="true" />;
    case 'cloud-sun':
      return <CloudSun className={className} aria-hidden="true" />;
    case 'alert-triangle':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
  }
}

interface AqiStatusChipProps {
  readonly label: string;
  readonly rangeLabel: string;
  readonly iconKey: CpcbAqiResult['iconKey'];
  readonly size?: 'md' | 'lg';
}

/**
 * Accessible color-independent AQI status badge:
 * Always combines semantic color + explicit icon + text category + numeric band.
 */
export function AqiStatusChip({
  label,
  rangeLabel,
  iconKey,
  size = 'lg',
}: AqiStatusChipProps): React.ReactElement {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full font-bold bg-[var(--aqi-accent)] text-[var(--aqi-on-accent)] shadow-sm ${
        size === 'lg' ? 'px-4 py-1.5 text-sm sm:text-base' : 'px-3 py-1 text-xs'
      }`}
    >
      {renderAqiIcon(iconKey, size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5')}
      <span className="uppercase tracking-wide">{label}</span>
      <span className="opacity-85 font-medium text-xs">({rangeLabel})</span>
    </span>
  );
}

interface PromptChipProps {
  readonly label: string;
  readonly icon?: React.ReactNode;
  readonly onClick: () => void;
}

export function PromptChip({
  label,
  icon,
  onClick,
}: PromptChipProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      className="m3e-pressable inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2 rounded-full bg-[var(--md-sys-color-surface-container-low)] hover:bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-surface)] hover:text-[var(--md-sys-color-on-primary-container)] text-sm font-medium cursor-pointer text-left"
    >
      <span className="shrink-0 text-[var(--md-sys-color-primary)]" aria-hidden="true">
        {icon ?? <Sparkles className="w-4 h-4" />}
      </span>
      <span>{label}</span>
    </button>
  );
}
