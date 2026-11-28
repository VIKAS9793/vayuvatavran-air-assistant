'use client';

import React from 'react';
import { M3Icon } from '@/components/m3e/M3Icon';

interface WhatsAppShareLinkProps {
  readonly href: string;
  readonly ariaLabel: string;
  readonly label?: string;
  readonly title?: string;
  readonly variant?: 'solid' | 'solid-icon' | 'subtle-icon';
  readonly className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<WhatsAppShareLinkProps['variant']>, string> = {
  solid:
    'm3e-pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--md-sys-color-whatsapp)] text-white font-semibold cursor-pointer hover:brightness-110',
  'solid-icon':
    'm3e-pressable w-8 h-8 rounded-full bg-[var(--md-sys-color-whatsapp)] text-white inline-flex items-center justify-center cursor-pointer hover:brightness-110 shrink-0',
  'subtle-icon':
    'w-8 h-8 rounded-full bg-[var(--md-sys-color-whatsapp-tint)] text-[var(--md-sys-color-whatsapp)] dark:text-[var(--md-sys-color-on-whatsapp-dark)] flex items-center justify-center cursor-pointer hover:brightness-95 shrink-0',
};

/**
 * Safe external WhatsApp share anchor enforcing `noopener noreferrer` across family
 * advisories, assistant replies, and habit impact cards.
 */
export function WhatsAppShareLink({
  href,
  ariaLabel,
  label,
  title,
  variant = 'solid',
  className = '',
}: WhatsAppShareLinkProps): React.ReactElement {
  const iconOnly = variant !== 'solid';
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={title}
      className={`${VARIANT_CLASSES[variant]} ${className}`}
    >
      <M3Icon name="share" filled size={iconOnly ? 15 : 14} />
      {!iconOnly && label ? <span>{label}</span> : null}
    </a>
  );
}
