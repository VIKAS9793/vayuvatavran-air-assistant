'use client';

import React, { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface BottomSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly closeAriaLabel?: string;
  readonly children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trapDialogFocus(event: KeyboardEvent, container: HTMLElement | null): void {
  if (event.key !== 'Tab' || !container) return;
  const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) return;

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Adaptive M3 Expressive Overlay:
 * Slides up as a spacious rounded sheet on mobile and centers as a rounded dialog on desktop.
 * Enforces Tab focus trapping, body scroll lock, Escape dismissal, and trigger focus restoration.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  closeAriaLabel = 'Close panel',
  children,
}: BottomSheetProps): React.ReactElement | null {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frameId = requestAnimationFrame(() => {
      if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
        closeButtonRef.current?.focus();
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      trapDialogFocus(e, panelRef.current);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => onCloseRef.current()}
    >
      <div
        ref={panelRef}
        className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-7 shadow-2xl m3e-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-[var(--md-sys-color-outline-variant)] mx-auto mb-5 sm:hidden" />
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="min-w-0 flex-1">
            <h2 className="m3e-section-heading break-words">{title}</h2>
            {subtitle ? (
              <p className="m3e-supporting break-words text-[var(--md-sys-color-on-surface-variant)] mt-1">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => onCloseRef.current()}
            aria-label={closeAriaLabel}
            className="m3e-pressable w-11 h-11 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface SearchFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly ariaLabel: string;
  readonly clearAriaLabel?: string;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  clearAriaLabel = 'Clear search',
}: SearchFieldProps): React.ReactElement {
  return (
    <div className="relative flex items-center">
      <Search
        className="w-5 h-5 absolute left-4 text-[var(--md-sys-color-on-surface-variant)] pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="text"
        inputMode="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full min-h-[52px] pl-12 pr-12 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] text-base border-2 border-transparent focus:border-[var(--md-sys-color-primary)]"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={clearAriaLabel}
          className="absolute right-1.5 w-11 h-11 rounded-full flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
