import type React from 'react';

/**
 * Architectural foreground layer plus optional SVG mask cutout silhouettes
 * allowing background sky gradients to shine cleanly through archways and windows.
 */
export interface LandmarkArt {
  readonly solid: React.ReactNode;
  readonly cutouts?: React.ReactNode;
}
