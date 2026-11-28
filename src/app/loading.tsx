import React from 'react';
import { LoadingIndicator } from '@/components/m3e/MorphingShape';

/**
 * App Router streaming suspense fallback while live server air-quality telemetry initializes.
 */
export default function AppLoading(): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-[var(--md-sys-color-background)] text-[var(--md-sys-color-on-background)]">
      <LoadingIndicator size={64} label="Loading VayuVatavran air quality check" />
      <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
        Checking today’s local air quality across India...
      </p>
    </div>
  );
}
