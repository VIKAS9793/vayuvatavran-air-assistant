export type DataSourceKind =
  | 'measured'
  | 'model_estimate'
  | 'forecast'
  | 'cached'
  | 'stale'
  | 'unavailable';

export type DataFreshness = 'fresh' | 'stale' | 'unavailable';

export type LocationResolution = 'station' | 'coordinate_model' | 'city_model' | 'unknown';

export type PollutantMeasurementType =
  | 'regional_model_estimate'
  | 'station_measurement'
  | 'unknown';

export type AqiCalculationBasis =
  | 'cpcb_24h_official'
  | 'hourly_screening'
  | 'station_pm_blended'
  | 'unavailable';

export interface DataProvenance {
  readonly kind: DataSourceKind;
  readonly freshness: DataFreshness;
  readonly isMeasured?: boolean;
  readonly calculationBasis?: AqiCalculationBasis;
  readonly provider: string;
  readonly stationName?: string;
  readonly stationDistanceKm?: number;
  readonly observedAtIso?: string;
  readonly forecastRunAtIso?: string;
  readonly fetchedAtIso?: string;
  readonly ageMinutes?: number;
  readonly locationResolution: LocationResolution;
  readonly limitations: readonly string[];
}
