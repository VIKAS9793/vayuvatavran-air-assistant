import type {
  CpcbAqiResult,
  CpcbBand,
  CpcbSubIndexResult,
  PollutantKey,
  PollutantReadings,
} from '@/types/airQuality';
import type { M3ShapeName } from '@/design/shapes';

interface Breakpoint {
  readonly cLow: number;
  readonly cHigh: number;
  readonly iLow: number;
  readonly iHigh: number;
}

/**
 * Official Central Pollution Control Board (CPCB) India NAQI Breakpoints
 * Units: PM2.5, PM10, NO2, SO2, O3 in ug/m3; CO in mg/m3.
 */
const CPCB_BREAKPOINTS: Record<PollutantKey, readonly Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 250, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 430, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 400, cHigh: 800, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1600, cHigh: 2400, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.0, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.0, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.0, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.0, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.0, cHigh: 60.0, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 748, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
};

export interface BandMetadata {
  readonly band: CpcbBand;
  readonly label: string;
  readonly hindiLabel: string;
  readonly rangeLabel: string;
  readonly minAqi: number;
  readonly maxAqi: number;
  readonly iconKey: CpcbAqiResult['iconKey'];
  readonly m3Shape: M3ShapeName;
  readonly healthHeadline: string;
  readonly hindiHeadline: string;
}

export const CPCB_BAND_META: readonly BandMetadata[] = [
  {
    band: 'good',
    label: 'Good',
    hindiLabel: 'अच्छा',
    rangeLabel: '0-50',
    minAqi: 0,
    maxAqi: 50,
    iconKey: 'leaf',
    m3Shape: 'Flower',
    healthHeadline: 'Fresh air all around. Great time for outdoor play and opening windows.',
    hindiHeadline: 'हवा साफ है। बच्चों के बाहर खेलने और घर की खिड़कियां खोलने का उत्तम समय।',
  },
  {
    band: 'satisfactory',
    label: 'Satisfactory',
    hindiLabel: 'संतोषजनक',
    rangeLabel: '51-100',
    minAqi: 51,
    maxAqi: 100,
    iconKey: 'wind',
    m3Shape: 'Clover4Leaf',
    healthHeadline: 'Mostly comfortable air. Regular outdoor walks and home airing are fine.',
    hindiHeadline: 'हवा ठीक है। सामान्य सैर और घर में ताजी हवा लेना सुरक्षित है।',
  },
  {
    band: 'moderate',
    label: 'Moderate',
    hindiLabel: 'मध्यम',
    rangeLabel: '101-200',
    minAqi: 101,
    maxAqi: 200,
    iconKey: 'cloud-sun',
    m3Shape: 'Cookie9Sided',
    healthHeadline: 'Plan outdoor play and walks during today’s cleanest air hours for kids and elders.',
    hindiHeadline: 'बच्चों, बुजुर्गों और अस्थमा रोगियों के लिए आज के सबसे साफ समय में ही बाहर निकलें।',
  },
  {
    band: 'poor',
    label: 'Poor',
    hindiLabel: 'खराब',
    rangeLabel: '201-300',
    minAqi: 201,
    maxAqi: 300,
    iconKey: 'alert-triangle',
    m3Shape: 'Cookie6Sided',
    healthHeadline: 'Keep heavy workouts indoors, avoid early morning haze, and prefer Metro or shared rides.',
    hindiHeadline: 'कठिन व्यायाम घर के भीतर करें, सुबह की धुंध से बचें और सार्वजनिक परिवहन चुनें।',
  },
  {
    band: 'very_poor',
    label: 'Very Poor',
    hindiLabel: 'बहुत खराब',
    rangeLabel: '301-400',
    minAqi: 301,
    maxAqi: 400,
    iconKey: 'shield-alert',
    m3Shape: 'Cookie4Sided',
    healthHeadline: 'Heavy winter smog today: wear a snug N95 mask outdoors and damp-mop rooms instead of sweeping.',
    hindiHeadline: 'आज भारी स्मॉग है: बाहर snug N95 मास्क पहनें और झाड़ू की जगह गीला पोंछा लगाएं।',
  },
  {
    band: 'severe',
    label: 'Severe',
    hindiLabel: 'गंभीर',
    rangeLabel: '401-500',
    minAqi: 401,
    maxAqi: 500,
    iconKey: 'flame',
    m3Shape: 'Burst8',
    healthHeadline: 'Heavy smog emergency: keep children and elders indoors with closed windows.',
    hindiHeadline: 'गंभीर स्मॉग स्तर: बच्चों और बुजुर्गों को बंद खिड़कियों वाले कमरे में सुरक्षित रखें।',
  },
];

export function computeSubIndex(pollutant: PollutantKey, rawValue: number): number {
  const safeVal = Math.max(0, Number.isFinite(rawValue) ? rawValue : 0);
  const table = CPCB_BREAKPOINTS[pollutant];
  for (const bp of table) {
    if (safeVal <= bp.cHigh) {
      const span = bp.cHigh - bp.cLow;
      if (span <= 0) return bp.iLow;
      const value = ((bp.iHigh - bp.iLow) / span) * (safeVal - bp.cLow) + bp.iLow;
      return Math.min(500, Math.max(0, Math.round(value)));
    }
  }
  return 500;
}

export function getBandForAqi(aqi: number): BandMetadata {
  const clamped = Math.min(500, Math.max(0, Math.round(aqi)));
  for (const meta of CPCB_BAND_META) {
    if (clamped >= meta.minAqi && clamped <= meta.maxAqi) {
      return meta;
    }
  }
  const fallback = CPCB_BAND_META[CPCB_BAND_META.length - 1];
  if (!fallback) {
    throw new Error('CPCB band metadata table is empty.');
  }
  return fallback;
}

const POLLUTANT_LABELS: Record<PollutantKey, { label: string; unit: string }> = {
  pm25: { label: 'Fine Dust (PM2.5)', unit: 'µg/m³' },
  pm10: { label: 'Coarse Dust (PM10)', unit: 'µg/m³' },
  no2: { label: 'Traffic Gas (NO2)', unit: 'µg/m³' },
  so2: { label: 'Smoke Gas (SO2)', unit: 'µg/m³' },
  co: { label: 'Carbon Monoxide (CO)', unit: 'mg/m³' },
  o3: { label: 'Ground Ozone (O3)', unit: 'µg/m³' },
};

/**
 * Computes CPCB NAQI sub-indices, dominant pollutant, category band, and M3E emblem shape.
 */
export function calculateCpcbAqi(readings: PollutantReadings): CpcbAqiResult {
  const values: Record<PollutantKey, number | null> = {
    pm25: readings.pm25,
    pm10: readings.pm10,
    no2: readings.no2,
    so2: readings.so2,
    co: readings.coMgM3,
    o3: readings.o3,
  };

  const subIndices: CpcbSubIndexResult[] = (Object.keys(values) as PollutantKey[])
    .filter((key) => typeof values[key] === 'number' && Number.isFinite(values[key]))
    .map((key) => ({
      pollutant: key,
      label: POLLUTANT_LABELS[key].label,
      concentration: Number(Math.max(0, values[key] ?? 0).toFixed(1)),
      unit: POLLUTANT_LABELS[key].unit,
      subIndex: computeSubIndex(key, values[key] ?? 0),
    }));

  let dominant = subIndices[0];
  if (!dominant) {
    throw new Error('No pollutant sub-indices were calculated.');
  }
  for (const item of subIndices) {
    if (item.subIndex > dominant.subIndex) {
      dominant = item;
    }
  }

  const bandMeta = getBandForAqi(dominant.subIndex);

  return {
    aqi: dominant.subIndex,
    band: bandMeta.band,
    label: bandMeta.label,
    hindiLabel: bandMeta.hindiLabel,
    rangeLabel: bandMeta.rangeLabel,
    iconKey: bandMeta.iconKey,
    m3Shape: bandMeta.m3Shape,
    dominantPollutant: dominant.pollutant,
    dominantLabel: dominant.label,
    healthHeadline: bandMeta.healthHeadline,
    hindiHeadline: bandMeta.hindiHeadline,
    subIndices,
  };
}

/**
 * Safely computes CPCB NAQI when at least one pollutant reading is finite,
 * returning null instead of throwing when all readings are unavailable.
 */
export function tryCalculateCpcbAqi(readings: PollutantReadings): CpcbAqiResult | null {
  try {
    return calculateCpcbAqi(readings);
  } catch {
    return null;
  }
}

const US_EPA_PM25_BREAKPOINTS_2024: readonly Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 400 },
  { cLow: 325.5, cHigh: 500.4, iLow: 401, iHigh: 500 },
];

const US_EPA_PM10_BREAKPOINTS: readonly Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 504, iLow: 301, iHigh: 400 },
  { cLow: 505, cHigh: 604, iLow: 401, iHigh: 500 },
];

/**
 * Inverts WAQI's dimensionless US-EPA IAQI sub-index back into estimated physical mass
 * concentration (ug/m3) before feeding CPCB NAQI breakpoints, eliminating scale conflation.
 */
export function invertWaqiUsEpaSubIndexToUgM3(
  pollutant: 'pm25' | 'pm10',
  rawIaqi: number
): number {
  const safeAqi = Math.max(0, Math.min(500, Number.isFinite(rawIaqi) ? rawIaqi : 0));
  const table = pollutant === 'pm25' ? US_EPA_PM25_BREAKPOINTS_2024 : US_EPA_PM10_BREAKPOINTS;
  for (const bp of table) {
    if (safeAqi <= bp.iHigh) {
      const aqiSpan = bp.iHigh - bp.iLow;
      if (aqiSpan <= 0) return bp.cLow;
      const clampedOffset = Math.max(0, safeAqi - bp.iLow);
      const ug = ((bp.cHigh - bp.cLow) / aqiSpan) * clampedOffset + bp.cLow;
      return Number(ug.toFixed(1));
    }
  }
  return table[table.length - 1]?.cHigh ?? 500;
}

export interface HourlyPollutantSeries {
  readonly pm25?: readonly (number | null)[];
  readonly pm10?: readonly (number | null)[];
  readonly no2?: readonly (number | null)[];
  readonly so2?: readonly (number | null)[];
  readonly coMgM3?: readonly (number | null)[];
  readonly o3?: readonly (number | null)[];
}

function computeTrailingMean(
  values: readonly (number | null)[] | undefined,
  endIdx: number,
  windowHours: number,
  minValidHours: number
): number | null {
  if (!values || values.length === 0 || endIdx < 0) return null;
  const startIdx = Math.max(0, endIdx - windowHours + 1);
  let sum = 0;
  let validCount = 0;
  for (let i = startIdx; i <= endIdx && i < values.length; i++) {
    const val = values[i];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      sum += val;
      validCount += 1;
    }
  }
  return validCount >= minValidHours ? sum / validCount : null;
}

/**
 * Evaluates official CPCB NAQI running averaging windows (24h with >=16 captures for PM2.5,
 * PM10, NO2, SO2; 8h with >=6 captures for CO, O3) and enforces the minimum 3-pollutant
 * rule with PM2.5 or PM10 present before labeling a score `cpcb_24h_official`.
 */
export function computeOfficialCpcbWindowAqi(
  series: HourlyPollutantSeries,
  endIdx: number
): { readonly cpcb: CpcbAqiResult; readonly basis: 'cpcb_24h_official' } | null {
  const windowedReadings: PollutantReadings = {
    pm25: computeTrailingMean(series.pm25, endIdx, 24, 16),
    pm10: computeTrailingMean(series.pm10, endIdx, 24, 16),
    no2: computeTrailingMean(series.no2, endIdx, 24, 16),
    so2: computeTrailingMean(series.so2, endIdx, 24, 16),
    coMgM3: computeTrailingMean(series.coMgM3, endIdx, 8, 6),
    o3: computeTrailingMean(series.o3, endIdx, 8, 6),
  };

  const hasParticulate = windowedReadings.pm25 !== null || windowedReadings.pm10 !== null;
  const validPollutantCount = Object.values(windowedReadings).filter((v) => v !== null).length;
  if (!hasParticulate || validPollutantCount < 3) {
    return null;
  }

  const cpcb = tryCalculateCpcbAqi(windowedReadings);
  return cpcb ? { cpcb, basis: 'cpcb_24h_official' } : null;
}
