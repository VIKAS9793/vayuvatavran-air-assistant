'use client';

import React from 'react';
import { ExpressiveButton } from '@/components/m3e/ExpressiveButton';
import { M3Icon } from '@/components/m3e/M3Icon';

interface RouteErrorBoundaryProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

/**
 * App Router error boundary catching unexpected client rendering failures gracefully.
 */
export default function RouteErrorBoundary({
  error: _error,
  reset,
}: RouteErrorBoundaryProps): React.ReactElement {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--md-sys-color-background)]">
      <div className="max-w-md w-full rounded-[32px] bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] p-7 space-y-4 shadow-md">
        <div className="flex items-center gap-3">
          <M3Icon name="error" filled size={28} />
          <h1 className="m3e-section-heading">Something went wrong</h1>
        </div>
        <p className="m3e-supporting opacity-90">
          Unable to load the air quality view cleanly. Your air data is not lost. Please reload and try again.
        </p>
        <ExpressiveButton
          onClick={reset}
          icon={<M3Icon name="refresh" size={18} />}
        >
          Reload VayuVatavran
        </ExpressiveButton>
      </div>
    </div>
  );
}
