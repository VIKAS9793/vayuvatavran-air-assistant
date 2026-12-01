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
  return input.replace(/\u2014/g, ', ');
}

function getImpactPeriodLabel(period: 'today' | 'week', language: LanguageCode): string {
  if (period === 'week') {
    return language === 'hi' ? 'इस सप्ताह' : 'This week';
  }
  return language === 'hi' ? 'आज' : 'Today';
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

  let windowText = 'Reliable window unavailable';
  if (isHi) windowText = 'विश्वसनीय समय उपलब्ध नहीं';
  if (bestWindow) windowText = `${bestWindow.startHourLabel}-${bestWindow.endHourLabel}`;
  let pm25Text = isHi ? 'उपलब्ध नहीं' : 'Unavailable';
  if (pollutants.pm25 !== null) pm25Text = `${pollutants.pm25} µg/m³`;
  const raw = isHi
    ? `*VayuVatavran परिवार सलाह (${city.hindiName})*\nवायु स्तर: ${cpcb.aqi} (${cpcb.hindiLabel}) · बारीक धूल: ${pm25Text}\nसाफ हवा का समय: ${windowText}\n\n• ${triage.map((t) => t.hindiTitle).join('\n• ')}\n\n${cpcb.hindiHeadline}`
    : `*VayuVatavran Family Advisory (${city.name})*\nAir Quality Score: ${cpcb.aqi} (${cpcb.label}) · Fine Dust: ${pm25Text}\nCleanest Hours: ${windowText}\n\n• ${triage.map((t) => t.title).join('\n• ')}\n\n${cpcb.healthHeadline}`;

  return stripEmDashes(raw);
}

export function buildAiReplyShareText(
  question: string,
  response: AssistantStructuredResponse,
  cityName: string,
  language: LanguageCode
): string {
  const isHi = language === 'hi';
  const raw = isHi
    ? `*VayuVatavran (${cityName})*\nसवाल: ${question}\n\n${response.answer}\n\n• ${response.quickActions.join('\n• ')}\n\nअसर: ${response.estimatedImpact}`
    : `*VayuVatavran (${cityName})*\nQuestion: ${question}\n\n${response.answer}\n\n• ${response.quickActions.join('\n• ')}\n\nImpact: ${response.estimatedImpact}`;

  return stripEmDashes(raw);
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

  const raw = isHi
    ? `*मेरी VayuVatavran साफ-हवा प्रगति (${params.cityName}, ${periodLabel})*\n• साफ हवा सुरक्षा: ${params.protectionPct}%\n• पूरे किए गए घरेलू कदम: ${params.completedCount}\n• मेट्रो / साझा यात्राएं: ${params.sharedRides} (~${params.co2SavedKg.toFixed(1)} kg वाहन धुआं बचाया)`
    : `*My VayuVatavran Clean-Air Habits (${params.cityName}, ${periodLabel})*\n• Cleaner air protection: ${params.protectionPct}%\n• Home air habits practiced: ${params.completedCount}\n• Metro or shared rides: ${params.sharedRides} (~${params.co2SavedKg.toFixed(1)} kg vehicle pollution avoided)`;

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
