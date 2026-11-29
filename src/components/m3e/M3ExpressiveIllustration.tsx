'use client';

import React from 'react';
import Image from 'next/image';

interface M3ExpressiveIllustrationProps {
  readonly src: string;
  readonly alt: string;
  readonly width?: number;
  readonly height?: number;
  readonly className?: string;
  readonly roundedClass?: string;
  readonly priority?: boolean;
}

/**
 * Blends 2D Indian editorial illustrations organically into Light & Dark M3 tonal surfaces
 * using soft edge vignette masking and theme-aware brightness calibration.
 */
export function M3ExpressiveIllustration({
  src,
  alt,
  width = 480,
  height = 360,
  className = '',
  roundedClass = 'rounded-[28px]',
  priority = false,
}: M3ExpressiveIllustrationProps): React.ReactElement {
  return (
    <div
      className={`relative overflow-hidden ${roundedClass} bg-[var(--md-sys-color-surface-container-low)] ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        sizes="(max-width: 768px) 100vw, 560px"
        className="w-full h-full object-cover transition-all duration-300 [mask-image:radial-gradient(ellipse_92%_90%_at_50%_50%,black_66%,transparent_100%)] dark:brightness-90 dark:contrast-105"
      />
    </div>
  );
}
