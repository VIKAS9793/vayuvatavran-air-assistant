import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  AssistantTableData,
  LanguageCode,
  PollutantDetail,
} from '@/types/airQuality';
import type { ClassifiedAssistantIntent } from '@/utils/assistantIntent';
import {
  formatMeasurementTypeLabel,
  getAuthoritativePollutantDetails,
} from '@/utils/pollutantMetadata';

/** Filters authoritative pollutant metadata to the user's requested pollutants (or all six). */
export function selectRequestedPollutants(
  assessment: AirQualityAssessment,
  classification: ClassifiedAssistantIntent
): readonly PollutantDetail[] {
  const all = getAuthoritativePollutantDetails(assessment);
  if (classification.requestedPollutants.length === 0) return all;
  const requestedSet = new Set(classification.requestedPollutants);
  return all.filter((item) => requestedSet.has(item.key));
}

function formatPollutantValueText(value: number | null, isHi: boolean): string {
  if (value === null || !Number.isFinite(value)) {
    return isHi ? 'उपलब्ध नहीं' : 'Unavailable';
  }
  return String(value);
}

/** Builds a source-grounded table of pollutants, units, and providers. */
export function buildPollutantTable(
  assessment: AirQualityAssessment,
  classification: ClassifiedAssistantIntent,
  language: LanguageCode
): AssistantTableData {
  const isHi = language === 'hi';
  const details = selectRequestedPollutants(assessment, classification);
  const cityLabel = isHi ? assessment.city.hindiName : assessment.city.name;
  const headers = isHi
    ? ['प्रदूषक', 'मान', 'इकाई', 'डेटा स्रोत', 'माप प्रकार']
    : ['Pollutant', 'Value', 'Unit', 'Data Source', 'Measurement Type'];

  const rows = details.map((item) => [
    item.symbol,
    formatPollutantValueText(item.value, isHi),
    item.unit,
    item.provider,
    formatMeasurementTypeLabel(item.measurementType, language),
  ]);

  return {
    caption: isHi
      ? `${cityLabel} (${assessment.updatedAtLabel})`
      : `${cityLabel} (${assessment.updatedAtLabel})`,
    headers,
    rows,
  };
}

/** Formats structured table data as a clean Markdown table. */
export function formatMarkdownTable(table: AssistantTableData): string {
  const headerRow = `| ${table.headers.join(' | ')} |`;
  const dividerRow = `| ${table.headers.map(() => '---').join(' | ')} |`;
  const dataRows = table.rows.map((row) => `| ${row.join(' | ')} |`);
  return [headerRow, dividerRow, ...dataRows].join('\n');
}

function formatValueLine(item: PollutantDetail, isHi: boolean): string {
  const valueText = formatPollutantValueText(item.value, isHi);
  if (item.value === null) {
    return `${item.symbol}: ${valueText}`;
  }
  if (item.unit === 'Unknown') {
    return isHi ? `${item.symbol}: ${valueText} (इकाई: Unknown)` : `${item.symbol}: ${valueText} (unit: Unknown)`;
  }
  return `${item.symbol}: ${valueText} ${item.unit}`;
}

function formatStaleNotice(assessment: AirQualityAssessment, isHi: boolean): string {
  if (assessment.provenance?.freshness === 'fresh' && !assessment.isCachedFallback) {
    return '';
  }
  const age = assessment.provenance?.ageMinutes;
  const ageSuffix = typeof age === 'number' ? ` (${age} min old)` : '';
  return isHi
    ? ` डेटा पुराना/अस्थिर है${ageSuffix}; इसे वर्तमान लाइव रीडिंग न मानें।`
    : ` Note: data is marked stale/outdated${ageSuffix} and should not be treated as current live telemetry.`;
}

function formatMeasuredStationSummary(
  assessment: AirQualityAssessment,
  provider: string,
  observed: string,
  staleNote: string,
  isHi: boolean
): string {
  const stationText = assessment.provenance?.stationName
    ? ` (${assessment.provenance.stationName})`
    : '';
  return isHi
    ? `${assessment.city.hindiName} का डेटा मिश्रित है: PM2.5/PM10 नजदीकी निगरानी स्टेशन${stationText} से मापे गए हैं, जबकि गैसें (NO2, SO2, CO, O3) Open-Meteo CAMS क्षेत्रीय वायुमंडलीय मॉडल अनुमान हैं। स्रोत: ${provider}; समय: ${observed}।${staleNote}`
    : `For ${assessment.city.name}, particulate readings (PM2.5, PM10) come from physical monitoring station data${stationText}, while gases (NO2, SO2, CO, O3) remain regional atmospheric model estimates from Open-Meteo CAMS. Provider: ${provider}; timestamp: ${observed}.${staleNote}`;
}

function buildProvenanceSummaryText(
  assessment: AirQualityAssessment,
  details: readonly PollutantDetail[],
  isHi: boolean
): string {
  const prov = assessment.provenance;
  const provider = prov?.provider ?? assessment.dataSourceLabel;
  const observed = prov?.observedAtIso ?? assessment.updatedAtLabel;
  const staleNote = formatStaleNotice(assessment, isHi);

  if (prov?.isMeasured) {
    return formatMeasuredStationSummary(assessment, provider, observed, staleNote, isHi);
  }

  const hasModel = details.some((d) => d.measurementType === 'regional_model_estimate');
  if (!prov && !hasModel) {
    return isHi
      ? `${assessment.city.hindiName} के लिए डेटा स्रोत मेटाडेटा उपलब्ध नहीं (Unknown) है।`
      : `Provider provenance metadata for ${assessment.city.name} is Unknown or unavailable.`;
  }

  const basis = prov?.calculationBasis ?? 'unknown';
  return isHi
    ? `${assessment.city.hindiName} के ये आंकड़े भौतिक निगरानी स्टेशन सेंसर के बजाय क्षेत्रीय वायुमंडलीय कंप्यूटर मॉडल अनुमान (${provider}) हैं। समय: ${observed}।${staleNote}`
    : `These values for ${assessment.city.name} are regional atmospheric model estimates from ${provider}, not measurements from physical ground monitoring stations. Basis: ${basis}; observed/forecast time: ${observed}.${staleNote}`;
}

function buildUnavailableForecastText(
  assessment: AirQualityAssessment,
  isFresh: boolean,
  isHi: boolean
): string {
  if (isHi) {
    const detail = formatStaleNotice(assessment, true).trim() || 'अपर्याप्त घंटेवार डेटा';
    return `${assessment.city.hindiName} के लिए विश्वसनीय पूर्वानुमान अवधि अभी उपलब्ध नहीं है (${detail})।`;
  }
  const reason = isFresh
    ? 'fewer than 3 complete hourly forecast slots are available'
    : 'current telemetry/forecast data is stale or outdated';
  return `A reliable cleanest forecast period for ${assessment.city.name} is unavailable because ${reason}.`;
}

function buildForecastSummaryText(assessment: AirQualityAssessment, isHi: boolean): string {
  const validSlots = assessment.hourly24h.filter(
    (slot) => slot.aqi !== null && slot.pm25 !== null
  );
  const isFresh = assessment.provenance?.freshness === 'fresh' && !assessment.isCachedFallback;
  const win = assessment.bestWindow;

  if (!isFresh || !win || validSlots.length < 3) {
    return buildUnavailableForecastText(assessment, isFresh, isHi);
  }

  const provider = assessment.provenance?.provider ?? 'Open-Meteo CAMS';
  if (isHi) {
    const dayPrefix = win.dayLabel === 'Tomorrow' ? 'कल ' : '';
    return `${assessment.city.hindiName} के 24-घंटे पूर्वानुमान में सबसे कम स्तर वाली अवधि ${dayPrefix}${win.startHourLabel} से ${win.endHourLabel} है (पूर्वानुमान स्कोर ${win.avgAqi}, औसत PM2.5 ${win.avgPm25})। स्रोत: ${provider}।`;
  }

  const dayText = win.dayLabel === 'Tomorrow' ? 'tomorrow ' : '';
  const pctNote =
    win.exposureReductionPct > 0
      ? `, about ${win.exposureReductionPct}% lower forecast PM2.5 than the 24h forecast peak (${win.peakPm25} µg/m³)`
      : '';
  const caution =
    assessment.cpcb.aqi >= 201
      ? ` Note: current overall AQI is ${assessment.cpcb.aqi} (${assessment.cpcb.label}), so outdoor exertion remains restricted.`
      : '';
  return `In the verified 24-hour forecast for ${assessment.city.name} (${provider}), the lowest-AQI period is ${dayText}${win.startHourLabel}-${win.endHourLabel} with an hourly screening score of ${win.avgAqi} (average PM2.5 ${win.avgPm25} µg/m³${pctNote}).${caution}`;
}

function formatComparisonMetric(
  details: readonly PollutantDetail[],
  key: 'pm25' | 'o3',
  isHi: boolean
): string {
  const item = details.find((d) => d.key === key);
  const val = formatPollutantValueText(item?.value ?? null, isHi);
  if (isHi || !item) return val;
  return `${val} ${item.unit}`;
}

function buildComparisonText(assessment: AirQualityAssessment, isHi: boolean): string {
  const isFresh = assessment.provenance?.freshness === 'fresh' && !assessment.isCachedFallback;
  const win = assessment.bestWindow;
  const details = getAuthoritativePollutantDetails(assessment);

  if (!isFresh || !win) {
    const pm25Text = formatComparisonMetric(details, 'pm25', isHi);
    const o3Text = formatComparisonMetric(details, 'o3', isHi);
    return isHi
      ? `${assessment.city.hindiName} का वर्तमान AQI ${assessment.cpcb.aqi} (${assessment.cpcb.hindiLabel}) है (PM2.5: ${pm25Text}, O3: ${o3Text})। पूर्वानुमान तुलना उपलब्ध नहीं है।`
      : `${assessment.city.name} current AQI is ${assessment.cpcb.aqi} (${assessment.cpcb.label}) with PM2.5 at ${pm25Text} and O3 at ${o3Text}. Forecast comparison is unavailable.`;
  }

  return isHi
    ? `${assessment.city.hindiName} का वर्तमान AQI ${assessment.cpcb.aqi} (${assessment.cpcb.hindiLabel}) है, जबकि सबसे कम पूर्वानुमान अवधि (${win.startHourLabel}-${win.endHourLabel}) का घंटेवार स्तर ${win.avgAqi} है।`
    : `${assessment.city.name} current CPCB AQI is ${assessment.cpcb.aqi} (${assessment.cpcb.label}, dominant ${assessment.cpcb.dominantLabel}), compared with a lowest forecast screening score of ${win.avgAqi} during ${win.startHourLabel}-${win.endHourLabel}.`;
}

function buildCurrentDataText(assessment: AirQualityAssessment, isHi: boolean): string {
  const { weather, cpcb } = assessment;
  const temp = weather.temperatureC === null ? 'Unavailable' : `${weather.temperatureC}°C`;
  const hum = weather.humidityPct === null ? 'Unavailable' : `${weather.humidityPct}%`;
  const wind = weather.windSpeedKmh === null ? 'Unavailable' : `${weather.windSpeedKmh} km/h`;
  const provider = assessment.provenance?.provider ?? assessment.dataSourceLabel;
  const stale = formatStaleNotice(assessment, isHi);

  if (isHi) {
    return `${assessment.city.hindiName}: AQI ${cpcb.aqi} (${cpcb.hindiLabel}), मुख्य घटक ${cpcb.dominantLabel}। मौसम: तापमान ${temp}, नमी ${hum}, हवा ${wind}। स्रोत: ${provider} (${assessment.updatedAtLabel})।${stale}`;
  }
  return `${assessment.city.name}: AQI ${cpcb.aqi} (${cpcb.label}), dominant pollutant ${cpcb.dominantLabel}. Weather: ${temp}, humidity ${hum}, wind ${wind}. Source: ${provider} (${assessment.updatedAtLabel}).${stale}`;
}

function makeFactualShell(params: {
  readonly classification: ClassifiedAssistantIntent;
  readonly language: LanguageCode;
  readonly answer: string;
  readonly table?: AssistantTableData;
  readonly mode: 'gemini' | 'deterministic_fallback';
  readonly modelUsed: string;
  readonly fallbackReason?: string;
}): AssistantStructuredResponse {
  return {
    transcript: undefined,
    detectedLanguageCode: params.language === 'hi' ? 'hi-IN' : 'en-IN',
    intent: params.classification.intent,
    formatMode: params.classification.formatMode,
    answer: params.answer,
    table: params.table,
    quickActions: [],
    whyThisMatters: '',
    estimatedImpact: '',
    guidanceLevel: undefined,
    safetyValidated: true,
    modelUsed: params.modelUsed,
    mode: params.mode,
    fallbackReason: params.fallbackReason,
  };
}

function resolveBriefFactualAnswer(
  assessment: AirQualityAssessment,
  classification: ClassifiedAssistantIntent,
  details: readonly PollutantDetail[],
  isHi: boolean
): string {
  if (classification.intent === 'data_provenance') {
    return buildProvenanceSummaryText(assessment, details, isHi);
  }
  if (classification.intent === 'forecast') {
    return buildForecastSummaryText(assessment, isHi);
  }
  if (classification.intent === 'comparison') {
    return buildComparisonText(assessment, isHi);
  }
  if (classification.intent === 'pollutant_lookup') {
    const listText = details.map((item) => formatValueLine(item, isHi)).join('\n');
    const sourceLine = isHi
      ? `स्रोत: ${assessment.provenance?.provider ?? assessment.dataSourceLabel} (${assessment.updatedAtLabel})`
      : `Source: ${assessment.provenance?.provider ?? assessment.dataSourceLabel} (${assessment.updatedAtLabel})`;
    return `${listText}\n${sourceLine}${formatStaleNotice(assessment, isHi)}`;
  }
  return buildCurrentDataText(assessment, isHi);
}

/**
 * Generates an authoritative, zero-recommendation factual response directly from
 * validated telemetry, provider metadata, and forecast slots.
 */
export function buildDeterministicFactualResponse(params: {
  readonly assessment: AirQualityAssessment;
  readonly language: LanguageCode;
  readonly classification: ClassifiedAssistantIntent;
  readonly fallbackReason?: string;
}): AssistantStructuredResponse {
  const { assessment, language, classification, fallbackReason } = params;
  const isHi = language === 'hi';
  const details = selectRequestedPollutants(assessment, classification);
  const table = buildPollutantTable(assessment, classification, language);

  if (classification.isOutOfScope) {
    const answer = isHi
      ? `मैं केवल चयनित भारतीय शहर (${assessment.city.hindiName}) की वायु गुणवत्ता, प्रदूषकों, मौसम और सुरक्षा जानकारी से जुड़े सवालों के जवाब देता हूं।`
      : `VayuVatavran Air Guide only answers air-quality, pollutant, forecast, and household air-safety questions for the selected Indian city (${assessment.city.name}).`;
    return makeFactualShell({ classification, language, answer, mode: 'deterministic_fallback', modelUsed: 'local-air-guide', fallbackReason });
  }

  if (classification.mentionedOtherCity) {
    const answer = isHi
      ? `अभी ऐप में ${assessment.city.hindiName} का डेटा लोड है, ${classification.mentionedOtherCity} का नहीं। कृपया ऊपर शहर चुनें से ${classification.mentionedOtherCity} चुनें (सेवा केवल भारत के शहरों के लिए है)।`
      : `Currently loaded telemetry is for ${assessment.city.name}, not ${classification.mentionedOtherCity}. Select ${classification.mentionedOtherCity} from the city switcher to view its air data (VayuVatavran covers India only).`;
    return makeFactualShell({ classification, language, answer, mode: 'deterministic_fallback', modelUsed: 'local-air-guide', fallbackReason });
  }

  if (classification.formatMode === 'table_only') {
    return makeFactualShell({
      classification,
      language,
      answer: formatMarkdownTable(table),
      table,
      mode: 'deterministic_fallback',
      modelUsed: 'local-air-guide',
      fallbackReason,
    });
  }

  if (classification.formatMode === 'values_only') {
    return makeFactualShell({
      classification,
      language,
      answer: details.map((item) => formatValueLine(item, isHi)).join('\n'),
      mode: 'deterministic_fallback',
      modelUsed: 'local-air-guide',
      fallbackReason,
    });
  }

  if (classification.intent === 'unit_lookup') {
    const lines = details.map((item) => {
      const val = formatPollutantValueText(item.value, isHi);
      const valPart = item.value === null ? val : `${val} (Unit: ${item.unit})`;
      return `${item.symbol}: ${valPart} | Source: ${item.provider} (${formatMeasurementTypeLabel(item.measurementType, language)})`;
    });
    return makeFactualShell({
      classification,
      language,
      answer: `${lines.join('\n')}${formatStaleNotice(assessment, isHi)}`,
      table,
      mode: 'deterministic_fallback',
      modelUsed: 'local-air-guide',
      fallbackReason,
    });
  }

  return makeFactualShell({
    classification,
    language,
    answer: resolveBriefFactualAnswer(assessment, classification, details, isHi),
    mode: 'deterministic_fallback',
    modelUsed: 'local-air-guide',
    fallbackReason,
  });
}

const UNSOLICITED_ADVICE_PATTERNS: readonly RegExp[] = [
  /\b(damp[- ]?mop|kitchen exhaust|incense|air purifier|wear (?:an? )?n95|shared (?:ride|transit)|take metro|avoid strenuous|stay indoors|keep windows (?:closed|shut)|why this helps)\b/i,
  /(गीला पोंछा|रसोई एग्जॉस्ट|अगरबत्ती|एयर प्यूरीफायर|N95 मास्क|घर के अंदर रहें)/,
];

function hasUnverifiedPercentage(text: string, assessment: AirQualityAssessment): boolean {
  const allowedPcts = new Set<number>();
  if (assessment.weather.humidityPct !== null) allowedPcts.add(assessment.weather.humidityPct);
  if (assessment.provenance?.freshness === 'fresh' && assessment.bestWindow) {
    allowedPcts.add(assessment.bestWindow.exposureReductionPct);
  }
  for (const match of text.matchAll(/\b(\d{1,3})\s?%/g)) {
    const pct = Number(match[1]);
    if (!Number.isFinite(pct)) continue;
    const closeMatch = Array.from(allowedPcts).some((allowed) => Math.abs(allowed - pct) <= 2);
    if (!closeMatch) return true;
  }
  return false;
}

function hasUnverifiedAqiNumber(text: string, assessment: AirQualityAssessment): boolean {
  const allowedAqis = new Set<number>([assessment.cpcb.aqi]);
  if (assessment.bestWindow) allowedAqis.add(assessment.bestWindow.avgAqi);
  for (const slot of assessment.hourly24h) {
    if (slot.aqi !== null) allowedAqis.add(slot.aqi);
  }
  for (const sub of assessment.cpcb.subIndices) {
    allowedAqis.add(sub.subIndex);
  }

  const regex = /(?:aqi|air\s+(?:index|score)|expected\s+score|एयर\s*स्कोर|वायु\s*स्तर)[^0-9]{0,16}(\d{1,3})\b/gi;
  for (const match of text.matchAll(regex)) {
    const cited = Number(match[1]);
    if (!Number.isFinite(cited)) continue;
    const known = Array.from(allowedAqis).some((a) => Math.abs(a - cited) <= 3);
    if (!known) return true;
  }
  return false;
}

function claimsSensorWhenModel(text: string, assessment: AirQualityAssessment): boolean {
  if (assessment.provenance?.isMeasured) return false;
  const positiveSensorClaim =
    /(?<!not\s)(?<!not from\s)(?<!not a\s)\b(?:measured by|verified by|from)\s+(?:physical\s+)?(?:monitoring\s+stations?|ground\s+sensors?)\b/i;
  return positiveSensorClaim.test(text);
}

function guessesMissingUnit(
  text: string,
  details: readonly PollutantDetail[],
  classification: ClassifiedAssistantIntent
): boolean {
  if (classification.intent !== 'unit_lookup' && !classification.asksForUnits) return false;
  const hasUnknownUnit = details.some((item) => item.unit === 'Unknown');
  if (!hasUnknownUnit) return false;
  const allUnknown = details.every((item) => item.unit === 'Unknown');
  if (allUnknown && /\b(?:ug\/m3|mg\/m3|µg\/m³|μg\/m³)\b/i.test(text)) return true;
  return !/\bunknown\b/i.test(text);
}

function hasTimeRangeWhenForecastUnavailable(
  text: string,
  assessment: AirQualityAssessment,
  classification: ClassifiedAssistantIntent
): boolean {
  if (classification.intent !== 'forecast') return false;
  const validSlots = assessment.hourly24h.filter((s) => s.aqi !== null && s.pm25 !== null);
  const isFresh = assessment.provenance?.freshness === 'fresh' && !assessment.isCachedFallback;
  if (isFresh && assessment.bestWindow && validSlots.length >= 3) return false;
  return /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/i.test(text);
}

function omitsMissingPollutantMarker(
  text: string,
  details: readonly PollutantDetail[],
  classification: ClassifiedAssistantIntent
): boolean {
  if (
    classification.intent !== 'pollutant_lookup' &&
    classification.intent !== 'unit_lookup' &&
    classification.formatMode !== 'values_only'
  ) {
    return false;
  }
  const hasMissing = details.some((item) => item.value === null);
  if (!hasMissing) return false;
  return !/(unavailable|not available|missing|उपलब्ध नहीं)/i.test(text);
}

/**
 * Validates Gemini factual text against authoritative telemetry, format constraints,
 * unit provenance, and zero-unsolicited-advice rules.
 */
export function validateGeminiFactualText(params: {
  readonly answer: string;
  readonly assessment: AirQualityAssessment;
  readonly classification: ClassifiedAssistantIntent;
}): boolean {
  const { answer, assessment, classification } = params;
  const trimmed = answer.trim();
  if (trimmed.length < 2) return false;

  const details = selectRequestedPollutants(assessment, classification);

  if (classification.suppressRecommendations) {
    if (UNSOLICITED_ADVICE_PATTERNS.some((p) => p.test(trimmed))) return false;
  }
  if (hasUnverifiedPercentage(trimmed, assessment)) return false;
  if (hasUnverifiedAqiNumber(trimmed, assessment)) return false;
  if (claimsSensorWhenModel(trimmed, assessment)) return false;
  if (guessesMissingUnit(trimmed, details, classification)) return false;
  if (hasTimeRangeWhenForecastUnavailable(trimmed, assessment, classification)) return false;
  if (omitsMissingPollutantMarker(trimmed, details, classification)) return false;

  if (classification.formatMode === 'values_only') {
    const sentenceCount = trimmed
      .split(/(?<!\d)[.!?]+(?:\s+|$)/)
      .filter((s) => s.trim().length > 0).length;
    if (trimmed.length > 340 || sentenceCount > 2) return false;
    if (/\b(?:here are|recommendations?|you should)\b/i.test(trimmed)) return false;
  }

  return true;
}

/**
 * Wraps a validated Gemini factual answer with deterministic table/provenance grounding.
 */
export function buildValidatedGeminiFactualResponse(params: {
  readonly answer: string;
  readonly transcript?: string;
  readonly detectedLanguageCode: AssistantStructuredResponse['detectedLanguageCode'];
  readonly model: string;
  readonly assessment: AirQualityAssessment;
  readonly classification: ClassifiedAssistantIntent;
  readonly language: LanguageCode;
}): AssistantStructuredResponse {
  const { answer, transcript, detectedLanguageCode, model, assessment, classification, language } =
    params;
  const includeTable =
    classification.formatMode === 'table_only' || classification.intent === 'unit_lookup';
  const table = includeTable
    ? buildPollutantTable(assessment, classification, language)
    : undefined;
  const finalAnswer =
    classification.formatMode === 'table_only' && table
      ? formatMarkdownTable(table)
      : answer.trim();

  return {
    transcript,
    detectedLanguageCode,
    intent: classification.intent,
    formatMode: classification.formatMode,
    answer: finalAnswer,
    table,
    quickActions: [],
    whyThisMatters: '',
    estimatedImpact: '',
    guidanceLevel: undefined,
    safetyValidated: true,
    modelUsed: model,
    mode: 'gemini',
  };
}
