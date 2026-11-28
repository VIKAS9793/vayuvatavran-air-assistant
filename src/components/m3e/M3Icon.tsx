'use client';

import React from 'react';

export interface M3IconProps {
  readonly name: string;
  readonly filled?: boolean;
  readonly size?: number;
  readonly weight?: number;
  readonly className?: string;
}

/**
 * Material 3 Expressive Variable Icon using Material Symbols Rounded.
 * Smoothly animates `FILL` (0 -> 1) and optical weight on active/selected states.
 */
export function M3Icon({
  name,
  filled = false,
  size = 22,
  weight = 500,
  className = '',
}: M3IconProps): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-rounded select-none leading-none m3e-effects-transition ${className}`}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' ${filled ? Math.min(700, weight + 150) : weight}, 'GRAD' 0, 'opsz' ${Math.min(48, Math.max(20, size))}`,
      }}
    >
      {name}
    </span>
  );
}
