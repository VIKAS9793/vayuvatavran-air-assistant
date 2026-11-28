'use client';

import React from 'react';
import type { ChartCoordPoint, HourlyChartGeometry } from '@/utils/chartGeometry';

interface HourlySvgChartProps {
  readonly geometry: HourlyChartGeometry;
  readonly selectedCoord: ChartCoordPoint;
  readonly cleanerBadgeText: string;
  readonly svgTitle: string;
  readonly svgDesc: string;
}

/**
 * Accessible vector curve rendering 24-hour NAQI progression and cleaner daytime hours.
 */
export function HourlySvgChart({
  geometry,
  selectedCoord,
  cleanerBadgeText,
  svgTitle,
  svgDesc,
}: HourlySvgChartProps): React.ReactElement {
  const { width, height, padY, coords, curvePath, areaPath, xStart, xEnd } = geometry;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-44 overflow-visible"
      role="img"
      aria-labelledby="forecast-svg-title forecast-svg-desc"
    >
      <title id="forecast-svg-title">{svgTitle}</title>
      <desc id="forecast-svg-desc">{svgDesc}</desc>

      <rect
        x={xStart}
        y={10}
        width={Math.max(36, xEnd - xStart)}
        height={height - padY - 10}
        rx={16}
        fill="var(--md-sys-color-secondary-container)"
        opacity={0.75}
      />
      <text
        x={(xStart + xEnd) / 2}
        y={26}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="var(--md-sys-color-on-secondary-container)"
      >
        {cleanerBadgeText}
      </text>

      <path d={areaPath} fill="var(--aqi-accent)" opacity={0.14} />

      <path
        d={curvePath}
        fill="none"
        stroke="var(--aqi-accent)"
        strokeWidth="4"
        strokeLinecap="round"
      />

      <g className="m3e-spatial-fast" style={{ transform: `translateX(${selectedCoord.x}px)` }}>
        <line
          x1={0}
          y1={selectedCoord.y}
          x2={0}
          y2={height - padY}
          stroke="var(--md-sys-color-primary)"
          strokeDasharray="4 4"
          strokeWidth="2"
        />
      </g>
      <circle
        cx={0}
        cy={0}
        r={8}
        fill="var(--md-sys-color-primary)"
        stroke="var(--md-sys-color-surface-container-lowest)"
        strokeWidth="3"
        className="m3e-spatial-fast"
        style={{ transform: `translate(${selectedCoord.x}px, ${selectedCoord.y}px)` }}
      />

      {coords
        .filter((_, i) => i % 4 === 0 || i === coords.length - 1)
        .map((pt) => (
          <text
            key={pt.slot.isoTime}
            x={pt.x}
            y={height - 4}
            textAnchor="middle"
            fontSize="11"
            fill="var(--md-sys-color-on-surface-variant)"
          >
            {pt.slot.hourLabel}
          </text>
        ))}
    </svg>
  );
}
