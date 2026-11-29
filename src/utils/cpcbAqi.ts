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
