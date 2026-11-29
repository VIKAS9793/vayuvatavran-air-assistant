'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export type CardTone =
  | 'surface'
  | 'surface-low'
  | 'surface-high'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'aqi';

interface TonalCardProps {
  readonly tone?: CardTone;
  readonly className?: string;
  readonly children: React.ReactNode;
}

const TONE_CLASSES: Record<CardTone, string> = {
  surface:
    'bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]',
  'surface-low':
    'bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)]',
  'surface-high':
    'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]',
  primary:
    'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]',
  secondary:
    'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]',
  tertiary:
    'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]',
  aqi: 'bg-[var(--aqi-container)] text-[var(--aqi-on-container)]',
};

export function TonalCard({
  tone = 'surface',
  className = '',
  children,
}: TonalCardProps): React.ReactElement {
  return (
    <section
      className={`m3e-effects-transition rounded-[28px] p-6 sm:p-7 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </section>
  );
}

interface ExpandableCardProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: React.ReactNode;
  readonly badge?: string;
  readonly tone?: CardTone;
  readonly defaultExpanded?: boolean;
  readonly children: React.ReactNode;
}

export function ExpandableCard({
  title,
  subtitle,
  icon,
  badge,
  tone = 'surface-low',
  defaultExpanded = false,
  children,
}: ExpandableCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div
      className={`m3e-spatial-default rounded-[26px] ${TONE_CLASSES[tone]} overflow-hidden`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full min-w-0 text-left p-5 sm:p-6 flex items-center justify-between gap-4 cursor-pointer hover:brightness-97 transition-all"
      >
        <div className="flex min-w-0 flex-1 items-start gap-4">
          {icon ? (
            <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-surface-container-lowest)]/80 flex items-center justify-center shrink-0">
              {icon}
            </div>
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m3e-card-heading break-words">{title}</h3>
              {badge ? (
                <span className="m3e-meta px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)]/75 font-medium">
                  {badge}
                </span>
              ) : null}
            </div>
            {subtitle ? (
              <p className="m3e-supporting break-words opacity-85 mt-1">{subtitle}</p>
            ) : null}
          </div>
        </div>
        <ChevronDown
          aria-hidden="true"
          className={`w-6 h-6 shrink-0 m3e-spatial-fast ${
            expanded ? 'rotate-180' : 'rotate-0'
          }`}
        />
      </button>

      <div
        data-open={expanded ? 'true' : 'false'}
        aria-hidden={!expanded}
        inert={!expanded ? true : undefined}
        className="m3e-expand-panel"
      >
        <div className="m3e-expand-inner">
          <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-[var(--md-sys-color-outline-variant)]/35">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
