'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ExpressiveButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: React.ReactNode;
  readonly fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  filled:
    'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:brightness-110 shadow-sm',
  tonal:
    'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] hover:brightness-95',
  outlined:
    'bg-transparent border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container-low)]',
  text:
    'bg-transparent text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary-container)]/40',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 py-2 text-sm gap-2',
  md: 'min-h-[48px] px-6 py-3 text-base gap-2.5',
  lg: 'min-h-[56px] px-7 py-3.5 text-base font-semibold gap-3',
};

export function ExpressiveButton({
  variant = 'filled',
  size = 'md',
  icon,
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}: ExpressiveButtonProps): React.ReactElement {
  return (
    <button
      type={type}
      className={`m3e-pressable inline-flex items-center justify-center rounded-full active:rounded-2xl font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
      <span>{children}</span>
    </button>
  );
}

interface SplitButtonProps {
  readonly primaryLabel: string;
  readonly primaryIcon?: React.ReactNode;
  readonly onPrimaryClick: () => void;
  readonly secondaryAriaLabel: string;
  readonly onSecondaryClick: () => void;
  readonly variant?: 'filled' | 'tonal';
}

/**
 * Material 3 Expressive SplitButtonLayout:
 * Asymmetric connected capsules (pill outside, crisp 8px inner seam).
 */
export function SplitButton({
  primaryLabel,
  primaryIcon,
  onPrimaryClick,
  secondaryAriaLabel,
  onSecondaryClick,
  variant = 'filled',
}: SplitButtonProps): React.ReactElement {
  const colorStyle =
    variant === 'filled'
      ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
      : 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';

  return (
    <div className="inline-flex items-stretch gap-[2px]" role="group">
      <button
        type="button"
        onClick={onPrimaryClick}
        className={`m3e-pressable inline-flex items-center gap-2 min-h-[48px] pl-5 pr-4 rounded-l-full rounded-r-[10px] font-medium cursor-pointer hover:brightness-105 ${colorStyle}`}
      >
        {primaryIcon}
        <span>{primaryLabel}</span>
      </button>
      <button
        type="button"
        onClick={onSecondaryClick}
        aria-label={secondaryAriaLabel}
        className={`m3e-pressable inline-flex items-center justify-center min-h-[48px] px-3.5 rounded-r-full rounded-l-[10px] cursor-pointer hover:brightness-105 ${colorStyle}`}
      >
        <ChevronDown className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}
