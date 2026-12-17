import { useSyncExternalStore } from 'react';
import type {
  AirQualityAssessment,
  AssistantStructuredResponse,
  HouseholdProfileId,
  LanguageCode,
  SupportedSpeechLocale,
} from '@/types/airQuality';
import { buildPersonalizedTriage } from '@/utils/impactMath';

function stripEmDashes(input: string): string {
  return input.replace(/\u2014/g, ', ').replace(/\u2013/g, '-');
}

function getImpactPeriodLabel(period: 'today' | 'week', language: LanguageCode): string {
  if (period === 'week') {
    return language === 'hi' ? 'इस सप्ताह' : 'This week';
  }
  return language === 'hi' ? 'आज' : 'Today';
}

function getAdvisorySourceSummary(
  assessment: AirQualityAssessment,
  language: LanguageCode
): string {
  const { provenance, city } = assessment;
  const isHi = language === 'hi';
  if (provenance?.freshness !== 'fresh') {
    return isHi
      ? 'पुरानी कैश जानकारी (योजना से पहले ताजा जांच करें)'
      : 'Older cached reading (refresh before outdoor plans)';
  }
  if (provenance.isMeasured) {
    const station = provenance.stationName ?? (isHi ? city.hindiName : city.name);
    return isHi ? `स्थानीय स्टेशन माप (${station})` : `Local station reading (${station})`;
  }
  return isHi
    ? 'क्षेत्रीय वायु अनुमान (भौतिक सेंसर माप नहीं)'
    : 'Regional atmospheric estimate (not a local sensor)';
}

function formatNumberedSteps(steps: readonly string[]): string {
  return steps
    .map((step, index) => `${index + 1}. ${stripEmDashes(step.trim())}`)
    .join('\n');
}

function formatPm25ShareLabel(pm25: number | null, isHi: boolean): string {
  if (pm25 === null) return isHi ? 'उपलब्ध नहीं' : 'Unavailable';
  return `${pm25} ug/m3`;
}

function formatCleanestHoursLabel(
  bestWindow: AirQualityAssessment['bestWindow'],
  isHi: boolean
): string {
  if (!bestWindow) {
    return isHi ? 'अभी विश्वसनीय समय उपलब्ध नहीं' : 'Reliable hours unavailable';
  }
  let prefix = '';
  if (bestWindow.dayLabel === 'Tomorrow') {
    prefix = isHi ? 'कल ' : 'Tomorrow ';
  }
  return isHi
    ? `${prefix}${bestWindow.startHourLabel} से ${bestWindow.endHourLabel}`
    : `${prefix}${bestWindow.startHourLabel} to ${bestWindow.endHourLabel}`;
}

function formatExposureShareLine(
  protectionPct: number,
  dustSavedUg: number,
  isHi: boolean
): string {
  if (protectionPct > 0) {
    return isHi
      ? `1. धूल संपर्क कमी अनुमान: ~${protectionPct}% (~${dustSavedUg} ug कम सांस अनुमान)`
      : `1. Modelled dust exposure change: ~${protectionPct}% (~${dustSavedUg} ug less inhaled estimate)`;
  }
  return isHi
    ? '1. धूल संपर्क अनुमान: अभी कोई कदम लॉग नहीं हुआ'
    : '1. Modelled dust exposure change: Check habits and fresh data to estimate';
}

export function buildFamilyAdvisoryText(
  assessment: AirQualityAssessment,
  profile: HouseholdProfileId,
  language: LanguageCode
): string {
  const { city, cpcb, pollutants } = assessment;
  const bestWindow = assessment.provenance?.freshness === 'fresh' ? assessment.bestWindow : null;
  const triage = buildPersonalizedTriage(assessment, profile);
  const isHi = language === 'hi';
  const windowText = formatCleanestHoursLabel(bestWindow, isHi);
  const pm25Text = formatPm25ShareLabel(pollutants.pm25, isHi);
  const sourceText = getAdvisorySourceSummary(assessment, language);
  const stepsBlock = formatNumberedSteps(
    triage.map((item) => (isHi ? item.hindiTitle : item.title))
  );

  const raw = isHi
    ? [
        `*वायु-वातावरण परिवार सलाह - ${city.hindiName}*`,
        `वायु स्तर: ${cpcb.aqi} (${cpcb.hindiLabel}) | बारीक धूल: ${pm25Text}`,
        `सबसे साफ समय: ${windowText}`,
        `स्रोत: ${sourceText}`,
        '',
        'आज के आसान कदम:',
        stepsBlock,
        '',
        cpcb.hindiHeadline,
        'नोट: यह रोज़मर्रा की सुरक्षा सलाह है, डॉक्टर का विकल्प नहीं।',
      ].join('\n')
    : [
        `*VayuVatavran Family Air Check - ${city.name}*`,
        `Air Quality: ${cpcb.aqi} (${cpcb.label}) | Fine dust (PM2.5): ${pm25Text}`,
        `Cleaner outdoor hours: ${windowText}`,
        `Source: ${sourceText}`,
        '',
        'What to do today:',
        stepsBlock,
        '',
        cpcb.healthHeadline,
        'Note: Everyday guidance only, not a substitute for a doctor.',
      ].join('\n');

  return stripEmDashes(raw);
}

export function buildAiReplyShareText(
  question: string,
  response: AssistantStructuredResponse,
  cityName: string,
  language: LanguageCode
): string {
  const isHi = language === 'hi';
  const lines: string[] = [
    isHi ? `*वायु-वातावरण सुझाव - ${cityName}*` : `*VayuVatavran Air Guide - ${cityName}*`,
    isHi ? `सवाल: ${question.trim()}` : `Question: ${question.trim()}`,
    '',
    response.answer.trim(),
  ];

  if (response.quickActions.length > 0) {
    lines.push('', isHi ? 'आसान कदम:' : 'Simple steps:', formatNumberedSteps(response.quickActions));
  }

  const why = response.whyThisMatters.trim();
  const impact = response.estimatedImpact.trim();
  if (why || impact) {
    lines.push('');
    if (why) lines.push(isHi ? `क्यों मदद मिलती है: ${why}` : `Why it helps: ${why}`);
    if (impact) lines.push(isHi ? `अनुमानित लाभ: ${impact}` : `Benefit: ${impact}`);
    lines.push(
      isHi
        ? 'नोट: यह सामान्य परिवार सलाह है, डॉक्टर का विकल्प नहीं।'
        : 'Note: Everyday family guidance only, not medical advice.'
    );
  }

  return stripEmDashes(lines.join('\n'));
}

export function buildImpactShareText(params: {
  readonly cityName: string;
  readonly protectionPct: number;
  readonly dustSavedUg: number;
  readonly co2SavedKg: number;
  readonly completedCount: number;
  readonly sharedRides: number;
  readonly period: 'today' | 'week';
  readonly language: LanguageCode;
}): string {
  const isHi = params.language === 'hi';
  const periodLabel = getImpactPeriodLabel(params.period, params.language);
  const exposureLine = formatExposureShareLine(params.protectionPct, params.dustSavedUg, isHi);

  const raw = isHi
    ? [
        `*मेरी वायु-वातावरण साफ-हवा आदतें - ${params.cityName} (${periodLabel})*`,
        exposureLine,
        `2. पूरे किए गए घरेलू कदम: ${params.completedCount}`,
        `3. मेट्रो / साझा यात्राएं: ${params.sharedRides} (~${params.co2SavedKg.toFixed(1)} kg वाहन उत्सर्जन बचत अनुमान)`,
        'नोट: यह घरेलू आदतों और शहर के वायु अनुमान पर आधारित है।',
      ].join('\n')
    : [
        `*My VayuVatavran Clean-Air Habits - ${params.cityName} (${periodLabel})*`,
        exposureLine,
        `2. Home air steps done: ${params.completedCount}`,
        `3. Metro or shared rides: ${params.sharedRides} (~${params.co2SavedKg.toFixed(1)} kg vehicle pollution avoided)`,
        'Note: Modelled estimate based on logged family habits and local air data.',
      ].join('\n');

  return stripEmDashes(raw);
}

export function buildWhatsAppShareUrl(message: string): string {
  const clipped = stripEmDashes(message).trim().slice(0, 1500);
  return `https://wa.me/?text=${encodeURIComponent(clipped)}`;
}

// ---------------------------------------------------------------------------
// Centralized Bilingual Text-to-Speech (TTS) Engine
// ---------------------------------------------------------------------------

let currentSpeakingId: string | null = null;
const ttsListeners = new Set<() => void>();

function notifyTts(): void {
  for (const listener of ttsListeners) listener();
}

function subscribeTts(cb: () => void): () => void {
  ttsListeners.add(cb);
  return () => ttsListeners.delete(cb);
}

function getActiveSpeakingSnapshot(): string | null {
  return currentSpeakingId;
}

function getActiveSpeakingServer(): string | null {
  return null;
}

function subscribeNoop(): () => void {
  return () => {};
}

function getTtsSupportSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function getTtsSupportServer(): boolean {
  return true;
}

function sanitizeSpeechText(text: string): string {
  return text
    .replace(/[*_`#]/g, '')
    .replace(/·/g, ', ')
    .replace(/\u2014/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

function refreshCachedVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  if (!voicesListenerAttached && typeof window.speechSynthesis.addEventListener === 'function') {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedVoices = window.speechSynthesis.getVoices();
    });
  }
  const latest = window.speechSynthesis.getVoices();
  if (latest.length > 0) {
    cachedVoices = latest;
  }
  return cachedVoices;
}

function pickPreferredVoice(targetLang: SupportedSpeechLocale): SpeechSynthesisVoice | null {
  const voices = refreshCachedVoices();
  if (voices.length === 0) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
  if (exact) return exact;

  const prefix = targetLang.slice(0, 2).toLowerCase();
  const regional = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (regional) return regional;

  const fallbackIn = voices.find(
    (v) => v.lang.toLowerCase() === 'hi-in' || v.lang.toLowerCase() === 'en-in'
  );
  return fallbackIn ?? null;
}

export function resolveSpeechLocale(
  languageOrLocale: LanguageCode | SupportedSpeechLocale
): SupportedSpeechLocale {
  if (languageOrLocale === 'hi') return 'hi-IN';
  if (languageOrLocale === 'en') return 'en-IN';
  return languageOrLocale;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (currentSpeakingId !== null) {
    currentSpeakingId = null;
    notifyTts();
  }
}

function toggleSpeakText(
  id: string,
  text: string,
  languageOrLocale: LanguageCode | SupportedSpeechLocale,
  onError?: () => void
): boolean {
  if (!getTtsSupportSnapshot()) return false;

  if (currentSpeakingId === id) {
    stopSpeaking();
    return false;
  }

  window.speechSynthesis.cancel();
  const cleanText = sanitizeSpeechText(text);
  if (!cleanText) {
    currentSpeakingId = null;
    notifyTts();
    return false;
  }

  const targetLang = resolveSpeechLocale(languageOrLocale);
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = targetLang;
  utterance.rate = 0.96;
  utterance.pitch = 1.0;

  const voice = pickPreferredVoice(targetLang);
  if (voice) utterance.voice = voice;

  currentSpeakingId = id;
  notifyTts();

  utterance.onend = () => {
    if (currentSpeakingId === id) {
      currentSpeakingId = null;
      notifyTts();
    }
  };

  utterance.onerror = () => {
    if (currentSpeakingId === id) {
      currentSpeakingId = null;
      notifyTts();
    }
    onError?.();
  };

  try {
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    currentSpeakingId = null;
    notifyTts();
    onError?.();
    return false;
  }
}

export function speakNowText(
  id: string,
  text: string,
  languageOrLocale: LanguageCode | SupportedSpeechLocale,
  onError?: () => void
): boolean {
  if (currentSpeakingId === id) {
    currentSpeakingId = null;
  }
  return toggleSpeakText(id, text, languageOrLocale, onError);
}

export function useSpeechReader(): {
  readonly activeId: string | null;
  readonly supported: boolean;
  readonly toggleSpeak: (
    id: string,
    text: string,
    languageOrLocale: LanguageCode | SupportedSpeechLocale,
    onError?: () => void
  ) => boolean;
  readonly speakNow: (
    id: string,
    text: string,
    languageOrLocale: LanguageCode | SupportedSpeechLocale,
    onError?: () => void
  ) => boolean;
  readonly stop: () => void;
} {
  const activeId = useSyncExternalStore(
    subscribeTts,
    getActiveSpeakingSnapshot,
    getActiveSpeakingServer
  );
  const supported = useSyncExternalStore(
    subscribeNoop,
    getTtsSupportSnapshot,
    getTtsSupportServer
  );

  return {
    activeId,
    supported,
    toggleSpeak: toggleSpeakText,
    speakNow: speakNowText,
    stop: stopSpeaking,
  };
}
