import type { CityLandmarkKey } from '@/types/airQuality';
import type { LandmarkArt } from './types';
import { METRO_SKYLINES } from './metroSkylines';
import { HERITAGE_SKYLINES } from './heritageSkylines';
import { REGIONAL_SKYLINES } from './regionalSkylines';

export type { LandmarkArt } from './types';

/**
 * Exhaustive typed artwork map covering all 18 regional Indian landmark keys.
 */
export const INDIAN_LANDMARK_REGISTRY: Record<CityLandmarkKey, LandmarkArt> = {
  ...METRO_SKYLINES,
  ...HERITAGE_SKYLINES,
  ...REGIONAL_SKYLINES,
};
