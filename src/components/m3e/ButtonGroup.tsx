'use client';

import React, { useRef } from 'react';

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
 * Connected toggle buttons supporting roving tabIndex and ArrowLeft/ArrowRight navigation.
 */
export function ButtonGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  wrap = true,
  className = '',
}: ButtonGroupProps<T>): React.ReactElement {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleRadioKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowUp') {
      return;
    }
    e.preventDefault();
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const nextIdx = (idx + delta + options.length) % options.length;
    const nextOpt = options[nextIdx];
    if (nextOpt) {
      onChange(nextOpt.id);
      buttonRefs.current[nextIdx]?.focus();
    }
  };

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
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleRadioKeyDown(e, idx)}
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
