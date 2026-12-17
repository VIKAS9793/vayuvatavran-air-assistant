import type {
  AirQualityAssessment,
  PollutantDetail,
  PollutantKey,
  PollutantSymbol,
} from '@/types/airQuality';
import type { PollutantMeasurementType } from '@/types/dataProvenance';

export interface PollutantFieldSpec {
  readonly key: PollutantKey;
  readonly symbol: PollutantSymbol;
  readonly openMeteoField:
    | 'pm2_5'
    | 'pm10'
    | 'nitrogen_dioxide'
    | 'sulphur_dioxide'
    | 'carbon_monoxide'
    | 'ozone';
  readonly waqiField?: 'pm25' | 'pm10';
}

export const POLLUTANT_SPECS: readonly PollutantFieldSpec[] = [
  { key: 'pm25', symbol: 'PM2.5', openMeteoField: 'pm2_5', waqiField: 'pm25' },
  { key: 'pm10', symbol: 'PM10', openMeteoField: 'pm10', waqiField: 'pm10' },
  { key: 'no2', symbol: 'NO2', openMeteoField: 'nitrogen_dioxide' },
  { key: 'so2', symbol: 'SO2', openMeteoField: 'sulphur_dioxide' },
  { key: 'co', symbol: 'CO', openMeteoField: 'carbon_monoxide' },
  { key: 'o3', symbol: 'O3', openMeteoField: 'ozone' },
] as const;

const MICROGRAM_UNIT_PATTERNS = new Set([
  'μg/m³',
  'µg/m³',
  'ug/m3',
  'ug/m^3',
  'mcg/m3',
]);

const MILLIGRAM_UNIT_PATTERNS = new Set(['mg/m³', 'mg/m3', 'mg/m^3']);

/** Returns true when provider metadata explicitly specifies micrograms per cubic meter. */
export function isMicrogramPerM3Unit(rawUnit: string | undefined): boolean {
  if (!rawUnit) return false;
  return MICROGRAM_UNIT_PATTERNS.has(rawUnit.trim().toLowerCase());
}

/** Returns true when provider metadata explicitly specifies milligrams per cubic meter. */
export function isMilligramPerM3Unit(rawUnit: string | undefined): boolean {
  if (!rawUnit) return false;
  return MILLIGRAM_UNIT_PATTERNS.has(rawUnit.trim().toLowerCase());
}

/**
 * Normalizes known provider mass-concentration units while returning `Unknown`
 * whenever provider metadata omits a unit (never guessing from pollutant names).
 */
export function normalizeProviderUnit(rawUnit: string | undefined): string {
  const trimmed = rawUnit?.trim();
  if (!trimmed) return 'Unknown';
  if (isMicrogramPerM3Unit(trimmed)) return 'µg/m³';
  if (isMilligramPerM3Unit(trimmed)) return 'mg/m³';
  return trimmed;
}

function resolveFallbackMeasurementType(
  assessment: AirQualityAssessment
): PollutantMeasurementType {
  const prov = assessment.provenance;
  if (!prov) return 'unknown';
  if (prov.isMeasured === true || prov.kind === 'measured') return 'station_measurement';
  if (prov.kind === 'model_estimate' || prov.kind === 'forecast') return 'regional_model_estimate';
  return 'unknown';
}

function readLegacyPollutantValue(
  assessment: AirQualityAssessment,
  key: PollutantKey
): number | null {
  const valueMap: Record<PollutantKey, number | null> = {
    pm25: assessment.pollutants.pm25,
    pm10: assessment.pollutants.pm10,
    no2: assessment.pollutants.no2,
    so2: assessment.pollutants.so2,
    co: assessment.pollutants.coMgM3,
    o3: assessment.pollutants.o3,
  };
  const val = valueMap[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

/**
 * Returns per-pollutant authoritative details from `assessment.pollutantDetails` when present,
 * or falls back without fabricating units (`Unknown`) when provider unit metadata is absent.
 */
export function getAuthoritativePollutantDetails(
  assessment: AirQualityAssessment
): readonly PollutantDetail[] {
  if (assessment.pollutantDetails && assessment.pollutantDetails.length > 0) {
    return assessment.pollutantDetails;
  }

  const provider = assessment.provenance?.provider?.trim() || 'Unknown';
  const measurementType = resolveFallbackMeasurementType(assessment);
  const averagingPeriod =
    assessment.provenance?.calculationBasis === 'cpcb_24h_official'
      ? 'current_hour_with_cpcb_rolling_aqi'
      : 'unspecified';

  return POLLUTANT_SPECS.map((spec) => {
    const value = readLegacyPollutantValue(assessment, spec.key);
    return {
      key: spec.key,
      symbol: spec.symbol,
      sourceField: spec.openMeteoField,
      value,
      unit: 'Unknown',
      providerUnit: 'Unknown',
      provider,
      measurementType,
      available: value !== null,
      averagingPeriod,
    };
  });
}

/** Formats measurement type into concise human-readable provenance phrasing. */
export function formatMeasurementTypeLabel(
  measurementType: PollutantMeasurementType,
  language: 'en' | 'hi'
): string {
  if (measurementType === 'station_measurement') {
    return language === 'hi' ? 'निगरानी स्टेशन माप' : 'Station measurement';
  }
  if (measurementType === 'regional_model_estimate') {
    return language === 'hi' ? 'क्षेत्रीय वायुमंडलीय मॉडल अनुमान' : 'Regional atmospheric model estimate';
  }
  return language === 'hi' ? 'अज्ञात' : 'Unknown';
}
