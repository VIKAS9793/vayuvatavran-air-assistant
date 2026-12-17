import { INDIAN_CITY_PRESETS } from '@/data/indianCities';
import type {
  AssistantFormatMode,
  AssistantIntent,
  CityLocation,
  PollutantKey,
} from '@/types/airQuality';
import { hasAcuteClinicalSymptoms } from '@/utils/recommendationSafety';

export interface ClassifiedAssistantIntent {
  readonly intent: AssistantIntent;
  readonly formatMode: AssistantFormatMode;
  readonly requestedPollutants: readonly PollutantKey[];
  readonly suppressRecommendations: boolean;
  readonly asksForSources: boolean;
  readonly asksForUnits: boolean;
  readonly mentionedOtherCity: string | null;
  readonly isOutOfScope: boolean;
}

const POLLUTANT_PATTERNS: ReadonlyArray<{ readonly key: PollutantKey; readonly pattern: RegExp }> = [
  { key: 'pm25', pattern: /\bpm\s*2\.?5\b|\bfine\s*dust\b/i },
  { key: 'pm10', pattern: /\bpm\s*10\b|\bcoarse\s*dust\b/i },
  { key: 'no2', pattern: /\bno2\b|\bnitrogen\s*dioxide\b/i },
  { key: 'so2', pattern: /\bso2\b|\bsulph?ur\s*dioxide\b/i },
  { key: 'co', pattern: /\bco\b|\bcarbon\s*monoxide\b/i },
  { key: 'o3', pattern: /\bo3\b|\bozone\b/i },
];

const TABLE_FORMAT_REGEX = /\b(table|tabular|markdown\s+table|columns?)\b|तालिका/i;
const VALUES_ONLY_REGEX =
  /\b(values?\s+only|numbers?\s+only|only\s+(?:the\s+)?values?|just\s+(?:the\s+)?values?|no\s+(?:extra\s+)?recommendations?|without\s+(?:advice|recommendations?|explanation)|do\s+not\s+(?:add|give|include)\s+(?:advice|recommendations?|explanations?))\b|केवल\s*मान|सिर्फ\s*मान/i;
const UNITS_REGEX = /\bunits?\b|इकाई|मात्रक/i;
const PROVENANCE_REGEX =
  /\b(data\s+sources?|sources?|providers?|monitoring\s+stations?|physical\s+(?:stations?|sensors?)|regional\s+(?:atmospheric\s+)?model|model\s+estimate|methodology|provenance|measured\s+or\s+model)\b|स्रोत|स्टेशन|मॉडल/i;
const FORECAST_REGEX =
  /\b(forecast|cleanest\s+(?:outdoor\s+)?(?:period|window|hours?)|clean\s+air\s+window|breeze\s+window|hourly\s+(?:trend|outlook)|पूर्वानुमान)\b/i;
const COMPARISON_REGEX =
  /\b(compare|comparison|versus|vs\.?|higher|lower|difference|peak\s+vs)\b|तुलना/i;
const CURRENT_DATA_REGEX =
  /\b(aqi|air\s+quality\s+(?:index|score|category|level)|air\s+score|weather|temperature|humidity|wind\s+speed|current\s+(?:data|reading|air)|right\s+now)\b|वायु\s*(?:गुणवत्ता|स्तर|स्कोर)/i;
const POLLUTANT_GENERAL_REGEX =
  /\b(pollutants?|all\s+six|six\s+pollutants?|gases|dust\s+and\s+gases)\b|प्रदूषक/i;
const ADVISORY_REGEX =
  /\b(should\s+(?:i|we)|can\s+(?:i|my|we|kids?|children|elders?)|plan\s+(?:my|our)|routine|safe(?:\s+to)?|play\s+outside|walk|jog|exercise|commute|travel|mask|windows?|indoor|purifier|cooking|incense|mop|follow\s+this|precautions?|tips?)\b|क्या.*(?:बाहर|खेल|सुरक्षित)|टहल|यात्रा|मास्क|खिड़की|उपाय|सलाह|बचाव|दिनचर्या/i;
const AIR_DOMAIN_REGEX =
  /\b(air|aqi|smog|haze|pollution|pollutant|pm2\.?5|pm10|no2|so2|co|o3|ozone|dust|weather|wind|humidity|temperature|breathe|breathing|asthma|mask|window|indoor|commute|forecast|station|open-meteo|waqi|cpcb|source|unit|table|values?)\b|हवा|वायु|स्मॉग|धुंध|प्रदूषण|प्रदूषक|सांस|मास्क|खिड़की|स्रोत|इकाई/i;
const OUT_OF_SCOPE_REGEX =
  /\b(python|javascript|typescript|code|algorithm|sort|recipe|cricket|football|movie|joke|capital\s+of|president|prime\s+minister|stock\s+price|math|equation)\b/i;

const FOREIGN_CITIES = [
  'london',
  'new york',
  'tokyo',
  'paris',
  'beijing',
  'singapore',
  'dubai',
  'los angeles',
  'chicago',
  'toronto',
  'sydney',
] as const;

function stripNegatedAdviceTerms(question: string): string {
  return question
    .replace(
      /\b(?:no|without|do\s+not\s+(?:add|give|include))(?:\s+any)?\s+(?:recommendations?|advice|tips?|explanations?)\b/gi,
      ' '
    )
    .trim();
}

function detectMentionedOtherCity(question: string, activeCity: CityLocation): string | null {
  const lower = question.toLowerCase();
  const activeNameLower = activeCity.name.toLowerCase();
  const activeHindiLower = activeCity.hindiName.toLowerCase();

  for (const preset of INDIAN_CITY_PRESETS) {
    const presetLower = preset.name.toLowerCase();
    const shortName = presetLower.replace(/\s+ncr$/, '');
    if (preset.id === activeCity.id || presetLower === activeNameLower) continue;
    if (activeNameLower.includes(shortName) || activeHindiLower.includes(preset.hindiName)) {
      continue;
    }
    const wordRe = new RegExp(`\\b${shortName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (wordRe.test(lower) || question.includes(preset.hindiName)) {
      return preset.name;
    }
  }

  for (const foreign of FOREIGN_CITIES) {
    if (activeNameLower.includes(foreign)) continue;
    const wordRe = new RegExp(`\\b${foreign}\\b`, 'i');
    if (wordRe.test(lower)) {
      return foreign
        .split(' ')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
    }
  }
  return null;
}

function extractRequestedPollutants(question: string): readonly PollutantKey[] {
  return POLLUTANT_PATTERNS.filter(({ pattern }) => pattern.test(question)).map(({ key }) => key);
}

function resolveFactualIntent(params: {
  readonly asksForUnits: boolean;
  readonly asksForSources: boolean;
  readonly requestedPollutants: readonly PollutantKey[];
  readonly mentionsGeneralPollutants: boolean;
  readonly asksForForecast: boolean;
  readonly asksForComparison: boolean;
  readonly asksForCurrentData: boolean;
  readonly formatMode: AssistantFormatMode;
}): AssistantIntent | null {
  const {
    asksForUnits,
    asksForSources,
    requestedPollutants,
    mentionsGeneralPollutants,
    asksForForecast,
    asksForComparison,
    asksForCurrentData,
    formatMode,
  } = params;
  const hasPollutantFocus = requestedPollutants.length > 0 || mentionsGeneralPollutants;

  if (asksForUnits) return 'unit_lookup';
  if (formatMode === 'table_only' && hasPollutantFocus) return 'pollutant_lookup';
  if (asksForSources && !hasPollutantFocus) return 'data_provenance';
  if (hasPollutantFocus) return 'pollutant_lookup';
  if (asksForForecast) return 'forecast';
  if (asksForComparison) return 'comparison';
  if (asksForCurrentData) return 'current_data';
  if (asksForSources) return 'data_provenance';
  return null;
}

function resolveFormatMode(
  wantsTable: boolean,
  wantsValuesOnly: boolean,
  asksForAdvice: boolean
): AssistantFormatMode {
  if (wantsTable) return 'table_only';
  if (wantsValuesOnly) return 'values_only';
  return asksForAdvice ? 'advisory' : 'brief_factual';
}

function buildEarlyClassification(
  trimmed: string,
  hasAudio: boolean,
  baseEmpty: ClassifiedAssistantIntent
): ClassifiedAssistantIntent | null {
  if (hasAudio && !trimmed) return baseEmpty;
  if (hasAcuteClinicalSymptoms(trimmed)) {
    return { ...baseEmpty, intent: 'health_guidance' };
  }
  if (OUT_OF_SCOPE_REGEX.test(trimmed) && !AIR_DOMAIN_REGEX.test(trimmed)) {
    return {
      ...baseEmpty,
      intent: 'out_of_scope',
      formatMode: 'brief_factual',
      suppressRecommendations: true,
      isOutOfScope: true,
    };
  }
  return null;
}

/**
 * Deterministically classifies user intent, requested output format constraints,
 * pollutant scope, and out-of-scope or cross-city mismatches before invoking Gemini.
 */
export function classifyAssistantRequest(
  question: string,
  hasAudio: boolean,
  activeCity: CityLocation
): ClassifiedAssistantIntent {
  const trimmed = question.trim();
  const baseEmpty: ClassifiedAssistantIntent = {
    intent: 'general_conversation',
    formatMode: 'advisory',
    requestedPollutants: [],
    suppressRecommendations: false,
    asksForSources: false,
    asksForUnits: false,
    mentionedOtherCity: null,
    isOutOfScope: false,
  };

  const early = buildEarlyClassification(trimmed, hasAudio, baseEmpty);
  if (early) return early;

  const mentionedOtherCity = detectMentionedOtherCity(trimmed, activeCity);
  const wantsTable = TABLE_FORMAT_REGEX.test(trimmed);
  const wantsValuesOnly = VALUES_ONLY_REGEX.test(trimmed);
  const asksForSources = PROVENANCE_REGEX.test(trimmed);
  const asksForUnits = UNITS_REGEX.test(trimmed);
  const requestedPollutants = extractRequestedPollutants(trimmed);
  const asksForAdvice = ADVISORY_REGEX.test(stripNegatedAdviceTerms(trimmed));
  const formatMode = resolveFormatMode(wantsTable, wantsValuesOnly, asksForAdvice);
  const factualIntent = resolveFactualIntent({
    asksForUnits,
    asksForSources,
    requestedPollutants,
    mentionsGeneralPollutants: POLLUTANT_GENERAL_REGEX.test(trimmed),
    asksForForecast: FORECAST_REGEX.test(trimmed),
    asksForComparison: COMPARISON_REGEX.test(trimmed),
    asksForCurrentData: CURRENT_DATA_REGEX.test(trimmed),
    formatMode,
  });

  if (wantsTable || wantsValuesOnly || (factualIntent && !asksForAdvice)) {
    return {
      intent: factualIntent ?? 'pollutant_lookup',
      formatMode,
      requestedPollutants,
      suppressRecommendations: true,
      asksForSources,
      asksForUnits,
      mentionedOtherCity,
      isOutOfScope: false,
    };
  }

  return {
    intent: asksForAdvice ? 'health_guidance' : 'general_conversation',
    formatMode: 'advisory',
    requestedPollutants,
    suppressRecommendations: false,
    asksForSources,
    asksForUnits,
    mentionedOtherCity,
    isOutOfScope: false,
  };
}
