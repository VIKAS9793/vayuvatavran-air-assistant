import type { HourlyAirSlot } from '@/types/airQuality';

export type ChartableHourlyAirSlot = HourlyAirSlot & {
  readonly aqi: number;
  readonly pm25: number;
};

export interface ChartCoordPoint {
  readonly x: number;
  readonly y: number;
  readonly slot: ChartableHourlyAirSlot;
  readonly index: number;
}

export interface HourlyChartGeometry {
  readonly width: number;
  readonly height: number;
  readonly padX: number;
  readonly padY: number;
  readonly coords: readonly ChartCoordPoint[];
  readonly curvePath: string;
  readonly areaPath: string;
  readonly cleanStartIdx: number;
  readonly cleanEndIdx: number;
  readonly xStart: number;
  readonly xEnd: number;
}

/**
 * Pure geometry builder computing smooth SVG Catmull/cubic curves and highlighted
 * cleaner-hours intervals for the 24-hour diurnal forecast chart (zero non-null bangs).
 */
export function computeHourlyChartGeometry(
  slots: readonly HourlyAirSlot[],
  cleanWindowStartLabel: string
): HourlyChartGeometry | null {
  const chartableSlots = slots.filter(
    (slot): slot is ChartableHourlyAirSlot => slot.aqi !== null && slot.pm25 !== null
  );
  const firstSlot = chartableSlots[0];
  if (!firstSlot || chartableSlots.length === 0) return null;

  const width = 760;
  const height = 170;
  const padX = 24;
  const padY = 22;
  const maxAqi = Math.max(200, ...chartableSlots.map((s) => s.aqi));

  const coords: ChartCoordPoint[] = chartableSlots.map((slot, index) => {
    const x = padX + (index / Math.max(1, chartableSlots.length - 1)) * (width - padX * 2);
    const y = height - padY - (Math.min(slot.aqi, maxAqi) / maxAqi) * (height - padY * 2);
    return { x, y, slot, index };
  });

  const curvePath = coords.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = coords[idx - 1];
    if (!prev) return acc;
    const midX = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${midX} ${prev.y.toFixed(1)}, ${midX} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPath =
    firstCoord && lastCoord
      ? `${curvePath} L ${lastCoord.x.toFixed(1)} ${height - padY} L ${firstCoord.x.toFixed(1)} ${height - padY} Z`
      : '';

  const foundStart = chartableSlots.findIndex((s) => s.hourLabel === cleanWindowStartLabel);
  const cleanStartIdx = Math.max(0, foundStart);
  const cleanEndIdx = Math.min(chartableSlots.length - 1, cleanStartIdx + 3);
  const xStart = coords[cleanStartIdx]?.x ?? padX;
  const xEnd = coords[cleanEndIdx]?.x ?? padX + 90;

  return {
    width,
    height,
    padX,
    padY,
    coords,
    curvePath,
    areaPath,
    cleanStartIdx,
    cleanEndIdx,
    xStart,
    xEnd,
  };
}
