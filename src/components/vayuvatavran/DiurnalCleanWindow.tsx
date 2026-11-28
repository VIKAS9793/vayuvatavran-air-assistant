'use client';

import React, { useState } from 'react';
import type { AirQualityAssessment, LanguageCode } from '@/types/airQuality';
import { TonalCard } from '@/components/m3e/TonalCard';
import { AqiStatusChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import { getBandForAqi } from '@/utils/cpcbAqi';

interface DiurnalCleanWindowProps {
  readonly assessment: AirQualityAssessment;
  readonly language: LanguageCode;
}

/**
 * Big Visual 24-Hour Air Forecast Curve:
 * Shows families in one glance when morning/evening haze lifts and air feels cleanest.
 */
export function DiurnalCleanWindow({
  assessment,
  language,
}: DiurnalCleanWindowProps): React.ReactElement {
  const isHi = language === 'hi';
  const slots = assessment.hourly24h;
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (slots.length === 0) {
    return <div />;
  }

  const maxAqi = Math.max(200, ...slots.map((s) => s.aqi));
  const width = 760;
  const height = 170;
  const padX = 24;
  const padY = 22;

  const coords = slots.map((slot, i) => {
    const x = padX + (i / Math.max(1, slots.length - 1)) * (width - padX * 2);
    const y =
      height -
      padY -
      (Math.min(slot.aqi, maxAqi) / maxAqi) * (height - padY * 2);
    return { x, y, slot, i };
  });

  const curvePath = coords.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = coords[idx - 1]!;
    const midX = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${midX} ${prev.y.toFixed(1)}, ${midX} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const areaPath = `${curvePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${height - padY} L ${coords[0]!.x.toFixed(1)} ${height - padY} Z`;

  const clampedIdx = Math.min(selectedIdx, Math.max(0, slots.length - 1));
  const selectedSlot = slots[clampedIdx] ?? slots[0]!;
  const selectedCoord = coords[clampedIdx] ?? coords[0]!;
  const selectedBand = getBandForAqi(selectedSlot.aqi);

  const cleanStartIdx = Math.max(
    0,
    slots.findIndex((s) => s.hourLabel === assessment.bestWindow.startHourLabel)
  );
  const cleanEndIdx = Math.min(slots.length - 1, cleanStartIdx + 3);
  const xStart = coords[cleanStartIdx]?.x ?? padX;
  const xEnd = coords[cleanEndIdx]?.x ?? padX + 90;

  return (
    <TonalCard tone="surface-low" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--md-sys-color-secondary)]">
            <M3Icon name="wb_sunny" filled size={16} />
            <span>
              {isHi
                ? 'अगले 24 घंटे का हवा पूर्वानुमान'
                : 'Today’s Air Forecast: Best Time to Step Out'}
            </span>
          </div>
          <h2 className="m3e-section-heading mt-1">
            {isHi
              ? `खिड़की खोलने व बाहर टहलने का श्रेष्ठ समय: ${assessment.bestWindow.startHourLabel} - ${assessment.bestWindow.endHourLabel}`
              : `Best hours to open windows & walk: ${assessment.bestWindow.startHourLabel} - ${assessment.bestWindow.endHourLabel}`}
          </h2>
          <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)] mt-1">
            {isHi ? assessment.bestWindow.hindiSummary : assessment.bestWindow.summary}
          </p>
        </div>

        {/* Selected Hour Pill Inspector */}
        <div className="shrink-0 rounded-[22px] bg-[var(--md-sys-color-surface-container-high)] px-4 py-3 flex items-center gap-3">
          <div>
            <div className="text-xs text-[var(--md-sys-color-on-surface-variant)] flex items-center gap-1">
              <M3Icon name="schedule" size={14} />
              <span>{selectedSlot.hourLabel}</span>
            </div>
            <div className="text-2xl font-bold leading-tight">
              {isHi ? `स्तर ${selectedSlot.aqi}` : `Score ${selectedSlot.aqi}`}
            </div>
            <div className="text-xs text-[var(--md-sys-color-on-surface-variant)] flex items-center gap-1.5">
              <span>{isHi ? `धूल ${selectedSlot.pm25}` : `Dust ${selectedSlot.pm25}`}</span>
              <span>·</span>
              <M3Icon name="air" size={13} />
              <span>{selectedSlot.windSpeedKmh} km/h</span>
            </div>
          </div>
          <AqiStatusChip
            size="md"
            label={isHi ? selectedBand.hindiLabel : selectedBand.label}
            rangeLabel={selectedBand.rangeLabel}
            iconKey={selectedBand.iconKey}
          />
        </div>
      </div>

      {/* Interactive SVG Forecast Curve */}
      <div className="w-full overflow-x-auto no-scrollbar pb-1">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-44 overflow-visible"
            role="img"
            aria-label="24-hour air forecast highlighting the cleanest outdoor hours"
          >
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
              {isHi ? 'साफ हवा समय' : 'CLEANER HOURS'}
            </text>

            <path d={areaPath} fill="var(--aqi-accent)" opacity={0.14} />

            <path
              d={curvePath}
              fill="none"
              stroke="var(--aqi-accent)"
              strokeWidth="4"
              strokeLinecap="round"
            />

            <g
              className="m3e-spatial-fast"
              style={{ transform: `translateX(${selectedCoord.x}px)` }}
            >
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

          <div className="px-3 pt-1 flex flex-wrap items-center gap-3">
            <label
              htmlFor="horizon-scrub"
              className="m3e-meta text-[var(--md-sys-color-on-surface-variant)] shrink-0"
            >
              {isHi ? 'समय चुनें:' : 'Check hour:'}
            </label>
            <input
              id="horizon-scrub"
              type="range"
              min={0}
              max={slots.length - 1}
              value={clampedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="flex-1 min-w-[160px] accent-[var(--md-sys-color-primary)] cursor-pointer h-2"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedIdx(0)}
                className={`m3e-pressable px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  clampedIdx === 0
                    ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                    : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                }`}
              >
                {isHi ? 'अभी' : 'Now'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIdx(cleanStartIdx)}
                className={`m3e-pressable px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  clampedIdx >= cleanStartIdx && clampedIdx <= cleanEndIdx
                    ? 'bg-[var(--md-sys-color-secondary)] text-[var(--md-sys-color-on-secondary)]'
                    : 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]'
                }`}
              >
                {isHi ? 'साफ समय' : 'Cleanest'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </TonalCard>
  );
}
