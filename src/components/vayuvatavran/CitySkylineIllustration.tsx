'use client';

import React, { useId } from 'react';
import type { CityLandmarkKey } from '@/types/airQuality';
import { INDIAN_LANDMARK_REGISTRY } from '@/components/vayuvatavran/skylines';

interface CitySkylineIllustrationProps {
  readonly landmarkKey: CityLandmarkKey;
  readonly height?: number;
  readonly className?: string;
}

/**
 * Editorial SVG Indian City & State Skyline paired dynamically to selected city/state
 * and rendered with SVG architectural cutout masks + live M3 Expressive AQI palette.
 */
export function CitySkylineIllustration({
  landmarkKey,
  height = 118,
  className = '',
}: CitySkylineIllustrationProps): React.ReactElement {
  const uid = useId();
  const gradId = `sky-${landmarkKey}-${uid}`;
  const maskId = `cut-${landmarkKey}-${uid}`;
  const art = INDIAN_LANDMARK_REGISTRY[landmarkKey] ?? INDIAN_LANDMARK_REGISTRY.generic;

  return (
    <svg
      key={landmarkKey}
      viewBox="0 0 260 132"
      width="100%"
      height={height}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={`rounded-2xl overflow-hidden m3e-view-enter ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--aqi-horizon-top)" />
          <stop offset="100%" stopColor="var(--aqi-horizon-bottom)" />
        </linearGradient>

        {art.cutouts ? (
          <mask id={maskId}>
            <rect width="260" height="132" fill="#fff" />
            {art.cutouts}
          </mask>
        ) : null}
      </defs>

      <rect width="260" height="132" fill={`url(#${gradId})`} />

      {/* Warm Indian Sun / Haze Disc */}
      <g className="m3e-sun-breathe">
        <circle cx="206" cy="34" r="22" fill="var(--aqi-accent)" opacity="0.2" />
        <circle cx="206" cy="34" r="12" fill="var(--aqi-accent)" opacity="0.38" />
      </g>

      {/* Distant Civic Skyline Contour */}
      <path
        d="M0 100 L14 100 L14 74 L30 74 L30 88 L46 88 L46 66 L62 66 L62 96 L194 96 L194 68 L210 68 L210 84 L226 84 L226 58 L244 58 L244 88 L260 88 L260 132 L0 132 Z"
        fill="var(--aqi-accent)"
        opacity="0.16"
      />

      {/* Regional Landmark Silhouette */}
      <g mask={art.cutouts ? `url(#${maskId})` : undefined}>{art.solid}</g>

      {/* Foreground Atmospheric Breeze Wave */}
      <path
        d="M-12 112 Q65 98 130 111 T272 106 L272 132 L-12 132 Z"
        fill="var(--aqi-accent)"
        opacity="0.3"
        className="m3e-drift-slow"
      />
    </svg>
  );
}
