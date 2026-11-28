/**
 * Material 3 Expressive: Normalized 48-Point Closed Shape Library & Morphing Engine
 * Implements morphable geometries corresponding to MaterialShapes:
 * Flower, Clover4Leaf, Circle, Pill, Cookie9Sided, Cookie6Sided, Cookie4Sided, Slanted, Burst8, Pentagon.
 */

export type M3ShapeName =
  | 'Flower'
  | 'Clover4Leaf'
  | 'Circle'
  | 'Pill'
  | 'Cookie9Sided'
  | 'Cookie6Sided'
  | 'Cookie4Sided'
  | 'Slanted'
  | 'Burst8'
  | 'Pentagon';

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

const SAMPLE_COUNT = 48;
const CENTER = 50;
const BASE_RADIUS = 43;

function samplePolarShape(radiusFn: (theta: number) => number): readonly Point2D[] {
  const points: Point2D[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const theta = (i / SAMPLE_COUNT) * Math.PI * 2 - Math.PI / 2;
    const r = radiusFn(theta);
    points.push({
      x: Number((CENTER + r * Math.cos(theta)).toFixed(3)),
      y: Number((CENTER + r * Math.sin(theta)).toFixed(3)),
    });
  }
  return points;
}

function samplePolygon(sides: number, roundness: number, rotationRad = -Math.PI / 2): readonly Point2D[] {
  const sector = (Math.PI * 2) / sides;
  return samplePolarShape((theta) => {
    const shifted = theta - rotationRad;
    const local = ((shifted % sector) + sector) % sector - sector / 2;
    const polyR = BASE_RADIUS * (Math.cos(sector / 2) / Math.cos(local));
    return polyR * (1 - roundness) + BASE_RADIUS * roundness;
  });
}

export const MATERIAL_SHAPES: Record<M3ShapeName, readonly Point2D[]> = {
  Circle: samplePolarShape(() => BASE_RADIUS),

  Pill: samplePolarShape((theta) => {
    const rx = BASE_RADIUS * 1.06;
    const ry = BASE_RADIUS * 0.78;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return (rx * ry) / Math.sqrt((ry * cos) ** 2 + (rx * sin) ** 2);
  }),

  Flower: samplePolarShape((theta) => {
    const lobe = Math.abs(Math.cos(4 * theta));
    return BASE_RADIUS * (0.76 + 0.24 * Math.pow(lobe, 0.75));
  }),

  Clover4Leaf: samplePolarShape((theta) => {
    const lobe = Math.abs(Math.cos(2 * (theta + Math.PI / 4)));
    return BASE_RADIUS * (0.72 + 0.28 * Math.pow(lobe, 0.65));
  }),

  Cookie9Sided: samplePolarShape((theta) => {
    const wave = 0.5 + 0.5 * Math.cos(9 * theta);
    return BASE_RADIUS * (0.87 + 0.13 * wave);
  }),

  Cookie6Sided: samplePolarShape((theta) => {
    const wave = 0.5 + 0.5 * Math.cos(6 * theta);
    return BASE_RADIUS * (0.83 + 0.17 * wave);
  }),

  Cookie4Sided: samplePolarShape((theta) => {
    const wave = 0.5 + 0.5 * Math.cos(4 * theta);
    return BASE_RADIUS * (0.79 + 0.21 * wave);
  }),

  Slanted: samplePolygon(4, 0.35, -Math.PI / 3.2),

  Burst8: samplePolarShape((theta) => {
    const spike = Math.pow(0.5 + 0.5 * Math.cos(8 * theta), 1.6);
    return BASE_RADIUS * (0.70 + 0.30 * spike);
  }),

  Pentagon: samplePolygon(5, 0.3, -Math.PI / 2),
};

export const LOADING_MORPH_SEQUENCE: readonly M3ShapeName[] = [
  'Burst8',
  'Cookie9Sided',
  'Pentagon',
  'Clover4Leaf',
  'Pill',
];

/**
 * Interpolates vertex-by-vertex between two normalized 48-point shapes.
 * Supports spring overshoot (t slightly < 0 or > 1) safely.
 */
export function interpolateShapePoints(
  from: M3ShapeName,
  to: M3ShapeName,
  progress: number
): readonly Point2D[] {
  const fromPts = MATERIAL_SHAPES[from];
  const toPts = MATERIAL_SHAPES[to];

  return fromPts.map((p1, idx) => {
    const p2 = toPts[idx] ?? p1;
    return {
      x: p1.x + (p2.x - p1.x) * progress,
      y: p1.y + (p2.y - p1.y) * progress,
    };
  });
}

/**
 * Converts a closed point ring into a smooth Catmull-Rom Cubic Bezier SVG path string.
 */
function pointsToSmoothSvgPath(points: readonly Point2D[]): string {
  const n = points.length;
  if (n < 3) return '';

  const first = points[0];
  if (!first) return '';

  const tension = 0.2;
  const segments: string[] = [`M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`];

  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    if (!p0 || !p1 || !p2 || !p3) continue;

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    segments.push(
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
    );
  }

  segments.push('Z');
  return segments.join(' ');
}

export function getMorphSvgPath(from: M3ShapeName, to: M3ShapeName, progress: number): string {
  return pointsToSmoothSvgPath(interpolateShapePoints(from, to, progress));
}
