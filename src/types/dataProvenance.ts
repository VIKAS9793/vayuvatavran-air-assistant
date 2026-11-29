export type DataSourceKind =
  | 'measured'
  | 'model_estimate'
  | 'forecast'
  | 'cached'
  | 'stale'
  | 'unavailable';

export type DataFreshness = 'fresh' | 'stale' | 'unavailable';

export type LocationResolution = 'station' | 'coordinate_model' | 'city_model' | 'unknown';

export interface DataProvenance {
  readonly kind: DataSourceKind;
  readonly freshness: DataFreshness;
  readonly provider: string;
  readonly observedAtIso?: string;
  readonly forecastRunAtIso?: string;
  readonly fetchedAtIso?: string;
  readonly ageMinutes?: number;
  readonly locationResolution: LocationResolution;
  readonly limitations: readonly string[];
}
