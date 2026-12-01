'use client';

import React, { useEffect } from 'react';
import { M3Icon } from '@/components/m3e/M3Icon';

interface ToastProps {
  readonly message: string | null;
  readonly onDismiss: () => void;
}

/**
 * Material 3 Expressive Non-Intrusive Feedback Toast
 */
export function Toast({ message, onDismiss }: ToastProps): React.ReactElement | null {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-7 left-1/2 -translate-x-1/2 z-50 pointer-events-auto"
    >
      <div className="m3e-toast-enter inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[var(--md-sys-color-on-surface)] text-[var(--md-sys-color-surface)] shadow-xl text-sm font-medium">
        <M3Icon
          name="check_circle"
          filled
          size={20}
          className="text-[var(--md-sys-color-inverse-success)] shrink-0"
        />
        <span>{message}</span>
      </div>
    </div>
  );
}
