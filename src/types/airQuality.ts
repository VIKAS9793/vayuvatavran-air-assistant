import type { M3ShapeName } from '@/design/shapes';
import type { DataProvenance, PollutantMeasurementType } from '@/types/dataProvenance';
import type { GuidanceLevel } from '@/utils/recommendationSafety';

export type CpcbBand =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very_poor'
  | 'severe';

export type PollutantKey = 'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3';

export type HouseholdProfileId = 'general' | 'kids' | 'asthma' | 'elderly' | 'commuter';

export type LanguageCode = 'en' | 'hi';

export const CITY_LANDMARK_KEYS = [
  'mumbai',
  'pune',
  'delhi',
  'agra',
  'lucknow',
  'jaipur',
  'hyderabad',
  'bengaluru',
  'chennai',
  'kolkata',
  'ahmedabad',
  'kochi',
  'punjab',
  'chandigarh',
  'northeast',
  'himalayas',
  'odisha',
  'generic',
] as const;

export type CityLandmarkKey = (typeof CITY_LANDMARK_KEYS)[number];

export interface CityLocation {
  readonly id: string;
  readonly name: string;
  readonly hindiName: string;
  readonly state: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly landmarkKey: CityLandmarkKey;
  readonly isGeolocated?: boolean;
}

export interface PollutantReadings {
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly no2: number | null;
  readonly so2: number | null;
  readonly coMgM3: number | null;
  readonly o3: number | null;
}

export type PollutantSymbol = 'PM2.5' | 'PM10' | 'NO2' | 'SO2' | 'CO' | 'O3';

export interface PollutantDetail {
  readonly key: PollutantKey;
  readonly symbol: PollutantSymbol;
  readonly sourceField: string;
  readonly value: number | null;
  readonly unit: string;
  readonly providerUnit: string;
  readonly provider: string;
  readonly measurementType: PollutantMeasurementType;
  readonly available: boolean;
  readonly averagingPeriod: string;
}

export interface CpcbSubIndexResult {
  readonly pollutant: PollutantKey;
  readonly label: string;
  readonly concentration: number;
  readonly unit: string;
  readonly subIndex: number;
}

export interface CpcbAqiResult {
  readonly aqi: number;
  readonly band: CpcbBand;
  readonly label: string;
  readonly hindiLabel: string;
  readonly rangeLabel: string;
  readonly iconKey: 'wind' | 'leaf' | 'cloud-sun' | 'alert-triangle' | 'shield-alert' | 'flame';
  readonly m3Shape: M3ShapeName;
  readonly dominantPollutant: PollutantKey;
  readonly dominantLabel: string;
  readonly healthHeadline: string;
  readonly hindiHeadline: string;
  readonly subIndices: readonly CpcbSubIndexResult[];
}

export interface HourlyAirSlot {
  readonly isoTime: string;
  readonly hourLabel: string;
  readonly aqi: number | null;
  readonly pm25: number | null;
  readonly band: CpcbBand | null;
  readonly windSpeedKmh: number | null;
  readonly temperatureC: number | null;
}

export interface CleanAirWindow {
  readonly startHourLabel: string;
  readonly endHourLabel: string;
  readonly startIsoTime?: string;
  readonly endIsoTime?: string;
  readonly dayLabel?: string;
  readonly avgAqi: number;
  readonly avgPm25: number;
  readonly peakPm25: number;
  readonly exposureReductionPct: number;
  readonly summary: string;
  readonly hindiSummary: string;
}

export interface WeatherSnapshot {
  readonly temperatureC: number | null;
  readonly humidityPct: number | null;
  readonly windSpeedKmh: number | null;
  readonly inversionRisk: 'low' | 'moderate' | 'high' | 'unknown';
}

export interface AirQualityAssessment {
  readonly city: CityLocation;
  readonly timezone?: string;
  readonly updatedAtIso: string;
  readonly updatedAtLabel: string;
  readonly dataSourceLabel: string;
  readonly isCachedFallback: boolean;
  readonly provenance?: DataProvenance;
  readonly cpcb: CpcbAqiResult;
  readonly pollutants: PollutantReadings;
  readonly pollutantDetails?: readonly PollutantDetail[];
  readonly weather: WeatherSnapshot;
  readonly hourly24h: readonly HourlyAirSlot[];
  readonly bestWindow: CleanAirWindow | null;
}

export interface ActionTriageItem {
  readonly id: string;
  readonly category: 'outdoor' | 'commute' | 'home';
  readonly title: string;
  readonly hindiTitle: string;
  readonly summary: string;
  readonly hindiSummary: string;
  readonly impactBadge: string;
  readonly hindiImpactBadge: string;
  readonly tone: 'tertiary' | 'primary' | 'secondary';
}

export interface ImpactMathEstimate {
  readonly inhaledPm25SavedUg: number;
  readonly exposureReductionPct: number;
  readonly commuteCo2SavedKg: number;
  readonly hasReliableInputs: boolean;
  readonly assumptions: readonly string[];
  readonly hindiAssumptions?: readonly string[];
}

export const SUPPORTED_SPEECH_LOCALES = [
  'en-IN',
  'hi-IN',
  'mr-IN',
  'ta-IN',
  'te-IN',
  'bn-IN',
  'gu-IN',
  'kn-IN',
  'ml-IN',
  'pa-IN',
] as const;

export type SupportedSpeechLocale = (typeof SUPPORTED_SPEECH_LOCALES)[number];

export const ALLOWED_AUDIO_MIMES = [
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/aac',
] as const;

export type AllowedAudioMime = (typeof ALLOWED_AUDIO_MIMES)[number];

export interface VoiceAudioPayload {
  readonly mimeType: AllowedAudioMime;
  readonly dataBase64: string;
  readonly durationMs?: number;
}

export type AssistantIntent =
  | 'current_data'
  | 'pollutant_lookup'
  | 'data_provenance'
  | 'unit_lookup'
  | 'comparison'
  | 'forecast'
  | 'health_guidance'
  | 'general_conversation'
  | 'out_of_scope';

export type AssistantFormatMode = 'values_only' | 'table_only' | 'brief_factual' | 'advisory';

export interface AssistantTableData {
  readonly caption?: string;
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface AssistantStructuredResponse {
  readonly transcript?: string;
  readonly detectedLanguageCode?: SupportedSpeechLocale;
  readonly intent?: AssistantIntent;
  readonly formatMode?: AssistantFormatMode;
  readonly answer: string;
  readonly table?: AssistantTableData;
  readonly quickActions: readonly string[];
  readonly whyThisMatters: string;
  readonly estimatedImpact: string;
  readonly guidanceLevel?: GuidanceLevel;
  readonly safetyValidated?: boolean;
  readonly modelUsed: string;
  readonly mode: 'gemini' | 'deterministic_fallback';
  readonly fallbackReason?: string;
}
