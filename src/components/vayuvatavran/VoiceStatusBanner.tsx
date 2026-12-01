'use client';

import React from 'react';
import { M3Icon } from '@/components/m3e/M3Icon';

export type VoiceBannerTone = 'warning' | 'error' | 'info';

interface VoiceStatusBannerProps {
  readonly tone: VoiceBannerTone;
  readonly message: string;
  readonly className?: string;
}

const TONE_CLASSES: Record<VoiceBannerTone, string> = {
  warning:
    'bg-[var(--md-sys-color-warning-container)] text-[var(--md-sys-color-on-warning-container)]',
  error:
    'bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]',
  info:
    'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]',
};

const TONE_ICONS: Record<VoiceBannerTone, string> = {
  warning: 'graphic_eq',
  error: 'mic_off',
  info: 'info',
};

/**
 * Accessible alert banner shared between CompanionView and VoiceQuerySheet for
 * microphone permission issues and silent-recording retries.
 */
export function VoiceStatusBanner({
  tone,
  message,
  className = 'px-3.5 py-2 text-xs font-medium',
}: VoiceStatusBannerProps): React.ReactElement {
  return (
    <div
      role="alert"
      className={`rounded-2xl flex items-start gap-2.5 ${TONE_CLASSES[tone]} ${className}`}
    >
      <M3Icon name={TONE_ICONS[tone]} size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
