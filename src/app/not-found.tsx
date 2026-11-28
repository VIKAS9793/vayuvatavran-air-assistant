import React from 'react';
import Link from 'next/link';
import { M3Icon } from '@/components/m3e/M3Icon';

/**
 * Next.js App Router 404 route styled with Material 3 Expressive semantic tokens.
 */
export default function NotFound(): React.ReactElement {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-[var(--md-sys-color-background)] text-[var(--md-sys-color-on-background)]">
      <div className="max-w-md w-full rounded-[32px] bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)]/40 p-7 space-y-4 shadow-sm">
        <div className="flex items-center gap-3 text-[var(--md-sys-color-primary)]">
          <M3Icon name="air" filled size={28} />
          <h1 className="m3e-section-heading">Page not found</h1>
        </div>
        <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
          We could not find that air quality route. Return to the live India air check dashboard
          to inspect your city.
        </p>
        <Link
          href="/"
          className="m3e-pressable inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] font-semibold"
        >
          <M3Icon name="home" filled size={18} />
          <span>Back to VayuVatavran</span>
        </Link>
      </div>
    </main>
  );
}
