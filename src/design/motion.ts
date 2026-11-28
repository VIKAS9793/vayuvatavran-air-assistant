/**
 * Material 3 Expressive (M3E) Spring Physics Engine
 * Mirrors Android MotionScheme.expressive() and MotionScheme.standard()
 */

export interface SpringSpec {
  readonly stiffness: number;
  readonly dampingRatio: number;
  readonly precision: number;
}

export const MOTION_SCHEME = {
  /** Quick, bouncy snap for pills, chips, and button morphs */
  expressiveFastSpatial: {
    stiffness: 800,
    dampingRatio: 0.6,
    precision: 0.002,
  },
  /** General layout shifts, hero shape transitions, bottom sheets */
  expressiveDefaultSpatial: {
    stiffness: 380,
    dampingRatio: 0.8,
    precision: 0.002,
  },
  /** Larger scenic horizon transitions */
  expressiveSlowSpatial: {
    stiffness: 220,
    dampingRatio: 0.85,
    precision: 0.002,
  },
  /** Critically damped spring (zero overshoot) for opacity, tint & font weight */
  effectsDefault: {
    stiffness: 800,
    dampingRatio: 1.0,
    precision: 0.002,
  },
} as const satisfies Record<string, SpringSpec>;

export interface SpringState {
  value: number;
  velocity: number;
}

/**
 * Advances a damped harmonic oscillator by dt seconds using semi-implicit Euler integration.
 * Sub-steps internally so large frame deltas stay unconditionally stable.
 */
export function stepSpring(
  current: SpringState,
  target: number,
  spec: SpringSpec,
  dtSeconds: number
): { next: SpringState; settled: boolean } {
  const clampedDt = Math.min(Math.max(dtSeconds, 0.001), 0.05);
  const subSteps = 4;
  const subDt = clampedDt / subSteps;

  const damping = 2 * spec.dampingRatio * Math.sqrt(spec.stiffness);
  let value = current.value;
  let velocity = current.velocity;

  for (let i = 0; i < subSteps; i++) {
    const displacement = value - target;
    const springForce = -spec.stiffness * displacement;
    const dampingForce = -damping * velocity;
    const acceleration = springForce + dampingForce;

    velocity += acceleration * subDt;
    value += velocity * subDt;
  }

  const settled =
    Math.abs(target - value) < spec.precision && Math.abs(velocity) < spec.precision;

  if (settled) {
    return { next: { value: target, velocity: 0 }, settled: true };
  }

  return { next: { value, velocity }, settled: false };
}
