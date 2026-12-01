'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  LOADING_MORPH_SEQUENCE,
  type M3ShapeName,
  getMorphSvgPath,
} from '@/design/shapes';
import { MOTION_SCHEME, stepSpring, type SpringState } from '@/design/motion';

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
}

interface MorphingShapeProps {
  readonly shape: M3ShapeName;
  readonly size?: number;
  readonly className?: string;
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly children?: React.ReactNode;
}

/**
 * Renders a Material 3 Expressive shape that smoothly spring-morphs at 60fps
 * whenever `shape` changes via a finite state transition.
 */
export function MorphingShape({
  shape,
  size = 140,
  className = '',
  fill = 'var(--aqi-accent)',
  stroke = 'none',
  strokeWidth = 0,
  children,
}: MorphingShapeProps): React.ReactElement {
  const reducedMotion = usePrefersReducedMotion();
  const pathRef = useRef<SVGPathElement>(null);
  const currentShapeRef = useRef<M3ShapeName>(shape);
  const springRef = useRef<SpringState>({ value: 1, velocity: 0 });
  const rafRef = useRef<number | null>(null);
  const [initialPath] = useState<string>(() => getMorphSvgPath(shape, shape, 1));

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const fromShape = currentShapeRef.current;
    if (reducedMotion || fromShape === shape) {
      pathEl.setAttribute('d', getMorphSvgPath(shape, shape, 1));
      currentShapeRef.current = shape;
      springRef.current = { value: 1, velocity: 0 };
      return;
    }

    springRef.current = { value: 0, velocity: 0 };
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const { next, settled } = stepSpring(
        springRef.current,
        1,
        MOTION_SCHEME.expressiveDefaultSpatial,
        dt
      );
      springRef.current = next;
      pathEl.setAttribute('d', getMorphSvgPath(fromShape, shape, next.value));

      if (!settled) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentShapeRef.current = shape;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      currentShapeRef.current = shape;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [shape, reducedMotion]);

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        aria-hidden="true"
        className="m3e-effects-transition overflow-visible"
      >
        <path
          ref={pathRef}
          d={initialPath}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
      {children ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}

interface LoadingIndicatorProps {
  readonly size?: number;
  readonly label?: string;
  readonly className?: string;
}

/**
 * Official Material 3 Expressive LoadingIndicator:
 * cycles smoothly across wavy organic MaterialShapes polygons instead of a generic spinner.
 */
export function LoadingIndicator({
  size = 48,
  label = 'Loading air quality intelligence',
  className = '',
}: LoadingIndicatorProps): React.ReactElement {
  const [stepIdx, setStepIdx] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const interval = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % LOADING_MORPH_SEQUENCE.length);
    }, 680);
    return () => clearInterval(interval);
  }, [reducedMotion]);

  const currentShape = LOADING_MORPH_SEQUENCE[stepIdx] ?? 'Cookie9Sided';

  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <MorphingShape
        shape={currentShape}
        size={size}
        fill="var(--md-sys-color-primary)"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
