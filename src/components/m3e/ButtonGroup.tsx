'use client';

import React from 'react';

export interface ButtonGroupOption<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly subLabel?: string;
  readonly icon?: React.ReactNode;
}

interface ButtonGroupProps<T extends string> {
  readonly options: readonly ButtonGroupOption<T>[];
  readonly value: T;
  readonly onChange: (next: T) => void;
  readonly ariaLabel: string;
  readonly wrap?: boolean;
  readonly className?: string;
}

export function getSegmentShapeClass(
  isSelected: boolean,
  isFirst: boolean,
  isLast: boolean
): string {
  if (isSelected) return 'rounded-full';
  if (isFirst) return 'rounded-l-full rounded-r-[12px]';
  if (isLast) return 'rounded-r-full rounded-l-[12px]';
  return 'rounded-[12px]';
}

/**
 * Material 3 Expressive ButtonGroup:
 * Connected toggle buttons that fluidly morph from square-ish connected corners
 * into distinct pill shapes when selected.
 */
export function ButtonGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  wrap = true,
  className = '',
}: ButtonGroupProps<T>): React.ReactElement {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex ${wrap ? 'flex-wrap' : ''} gap-1.5 ${className}`}
    >
      {options.map((opt, idx) => {
        const isSelected = opt.id === value;
        const shapeClass = getSegmentShapeClass(
          isSelected,
          idx === 0,
          idx === options.length - 1
        );

        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(opt.id)}
            className={`m3e-pressable inline-flex items-center gap-2 min-h-[46px] px-4 py-2 text-sm sm:text-base font-medium cursor-pointer ${shapeClass} ${
              isSelected
                ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-sm px-5'
                : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-highest)]'
            }`}
          >
            {opt.icon ? (
              <span className="inline-flex shrink-0" aria-hidden="true">
                {opt.icon}
              </span>
            ) : null}
            <span className="whitespace-nowrap">{opt.label}</span>
            {opt.subLabel ? (
              <span className="opacity-75 text-xs hidden sm:inline">
                {opt.subLabel}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
