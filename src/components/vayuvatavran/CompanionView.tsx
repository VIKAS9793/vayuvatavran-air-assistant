'use client';

import React, { useEffect, useReducer, useRef, useState } from 'react';
import type { AssistantMachineState } from '@/machines/appStateMachine';
import type {
  AirQualityAssessment,
  LanguageCode,
  SupportedSpeechLocale,
  VoiceAudioPayload,
} from '@/types/airQuality';
import { LoadingIndicator, MorphingShape } from '@/components/m3e/MorphingShape';
import { TonalCard, ExpandableCard } from '@/components/m3e/TonalCard';
import { PromptChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import {
  INITIAL_VOICE_STATE,
  voiceReducer,
} from '@/machines/voiceStateMachine';
import {
  MAX_VOICE_RECORDING_MS,
  isVoiceRecordingSupported,
  startVoiceRecordingSession,
  type ActiveVoiceSession,
} from '@/utils/audioRecorder';
import {
  buildAiReplyShareText,
  buildWhatsAppShareUrl,
  useSpeechReader,
} from '@/utils/shareAndTts';

interface CompanionViewProps {
  readonly state: AssistantMachineState;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly onSubmitQuestion: (question: string) => void;
  readonly onSubmitVoice?: (audio: VoiceAudioPayload) => Promise<unknown>;
  readonly onClearChat: () => void;
  readonly onCopyText: (text: string) => void;
  readonly compact?: boolean;
}

export function CompanionView({
  state,
  assessment,
  language,
  onSubmitQuestion,
  onSubmitVoice,
  onClearChat,
  onCopyText,
  compact = false,
}: CompanionViewProps): React.ReactElement {
  const isHi = language === 'hi';
  const [input, setInput] = useState('');
  const [voiceState, dispatchVoice] = useReducer(voiceReducer, INITIAL_VOICE_STATE);
  const sessionRef = useRef<ActiveVoiceSession | null>(null);
  const tts = useSpeechReader();

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, []);

  async function stopInlineVoice() {
    const sess = sessionRef.current;
    if (!sess) return;
    sessionRef.current = null;

    const exported = await sess.stopAndExport();
    if (!exported.ok) {
      if (exported.reason === 'silence') {
        dispatchVoice({ type: 'SILENCE_DETECTED' });
      } else {
        dispatchVoice({ type: 'VOICE_ERROR', message: exported.message });
      }
      return;
    }

    dispatchVoice({ type: 'RESET' });
    if (onSubmitVoice) {
      await onSubmitVoice(exported.audio);
    }
  }

  async function startInlineVoice() {
    if (!assessment || !onSubmitVoice) return;
    if (!isVoiceRecordingSupported()) {
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: isHi
          ? 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है।'
          : 'Microphone recording is unavailable in this browser.',
      });
      return;
    }

    tts.stop();
    dispatchVoice({ type: 'START_REQUEST' });
    try {
      const sess = await startVoiceRecordingSession({
        onTick: (elapsedMs, rms) => dispatchVoice({ type: 'LEVEL_TICK', elapsedMs, rms }),
        onAutoTimeout: () => void stopInlineVoice(),
      });
      sessionRef.current = sess;
      dispatchVoice({ type: 'MIC_READY' });
    } catch {
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: isHi
          ? 'माइक अनुमति नहीं मिली। कृपया ब्राउज़र में माइक चालू करें।'
          : 'Microphone permission blocked. Allow mic access or type below.',
      });
    }
  }

  const suggestions = isHi
    ? [
        'क्या आज मेरा बच्चा बाहर खेल सकता है?',
        'आज ऑफिस और स्कूल यात्रा की योजना कैसे बनाऊं?',
        'बिना एयर प्यूरीफायर के कमरे की हवा कैसे सुधारें?',
      ]
    : [
        'Can my child play outside today?',
        'How should I plan my commute?',
        'How do I keep indoor air clean cheaply?',
      ];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || state.status === 'synthesizing') return;
    setInput('');
    onSubmitQuestion(trimmed);
  };

  const handleSpeak = (
    id: string,
    text: string,
    locale?: SupportedSpeechLocale
  ) => {
    tts.toggleSpeak(id, text, locale ?? language);
  };

  return (
    <TonalCard
      tone="surface"
      className={`flex flex-col justify-between gap-4 ${
        compact ? '!p-5 max-h-[calc(100vh-120px)]' : '!p-6 sm:!p-7 min-h-[540px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MorphingShape
            shape={state.activeShape}
            size={42}
            fill="var(--md-sys-color-primary-container)"
          >
            <M3Icon
              name="auto_awesome"
              filled
              size={20}
              className="text-[var(--md-sys-color-primary)]"
            />
          </MorphingShape>
          <div>
            <h2 className={compact ? 'm3e-card-heading' : 'm3e-section-heading'}>
              {isHi ? 'VayuVatavran से पूछें' : 'Ask VayuVatavran'}
            </h2>
            <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
              {assessment
                ? `${isHi ? assessment.city.hindiName : assessment.city.name} · ${isHi ? 'स्तर' : 'Score'} ${assessment.cpcb.aqi}`
                : isHi
                ? 'तैयार हो रहा है...'
                : 'Checking local air...'}
            </p>
          </div>
        </div>

        {state.turns.length > 0 ? (
          <button
            type="button"
            onClick={onClearChat}
            aria-label={isHi ? 'चैट साफ करें' : 'Clear conversation'}
            className="m3e-pressable w-9 h-9 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--md-sys-color-on-surface)] cursor-pointer"
            title={isHi ? 'चैट साफ करें' : 'Clear conversation'}
          >
            <M3Icon name="delete_sweep" size={18} />
          </button>
        ) : null}
      </div>

      {/* Conversation History */}
      <div
        className={`flex-1 overflow-y-auto space-y-4 pr-1 ${
          compact ? 'max-h-[44vh]' : 'max-h-[520px]'
        }`}
        aria-live="polite"
      >
        {state.turns.length === 0 && state.status !== 'synthesizing' ? (
          <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] p-5 space-y-3">
            <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
              {isHi
                ? 'बच्चों के बाहर खेलने, यात्रा या घर की सफाई के बारे में कोई भी सवाल पूछें। सलाह आज के स्थानीय स्तर पर आधारित होगी।'
                : 'Ask anything about kids playing outside, school travel, cooking smoke, or airing out rooms. Replies fit your city right now.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <PromptChip key={s} label={s} onClick={() => onSubmitQuestion(s)} />
              ))}
            </div>
          </div>
        ) : null}

        {state.turns.map((turn) => (
          <div key={turn.id} className="space-y-2.5">
            {/* User Prompt Bubble */}
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-3xl rounded-br-md px-4 py-2.5 bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-sm font-medium">
                {turn.question}
              </div>
            </div>

            {/* AI Response Card */}
            <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
                  <M3Icon name="auto_awesome" filled size={13} />
                  {turn.response.mode === 'gemini'
                    ? isHi
                      ? 'Gemini परिवार गाइड'
                      : 'Gemini Air Guide'
                    : isHi
                    ? 'स्थानीय हवा गाइड'
                    : 'Smart Local Guide'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(
                        `${turn.response.answer}\n\n• ${turn.response.quickActions.join('\n• ')}`
                      )
                    }
                    aria-label="Copy response"
                    className="w-8 h-8 rounded-full bg-[var(--md-sys-color-surface-container)] flex items-center justify-center cursor-pointer"
                  >
                    <M3Icon name="content_copy" size={16} />
                  </button>
                  <a
                    href={buildWhatsAppShareUrl(
                      buildAiReplyShareText(
                        turn.question,
                        turn.response,
                        assessment?.city.name ?? 'India',
                        language
                      )
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={isHi ? 'व्हाट्सऐप पर साझा करें' : 'Share answer on WhatsApp'}
                    title={isHi ? 'व्हाट्सऐप पर साझा करें' : 'Share on WhatsApp'}
                    className="w-8 h-8 rounded-full bg-[#1b7a43]/15 text-[#1b7a43] dark:text-[#79da9f] flex items-center justify-center cursor-pointer hover:bg-[#1b7a43]/25"
                  >
                    <M3Icon name="share" filled size={15} />
                  </a>
                  {tts.supported ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak(
                          turn.id,
                          `${turn.response.answer}. ${turn.response.quickActions.join('. ')}`,
                          turn.response.detectedLanguageCode
                        )
                      }
                      aria-label={tts.activeId === turn.id ? 'Stop reading answer' : 'Read answer aloud'}
                      aria-pressed={tts.activeId === turn.id}
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                        tts.activeId === turn.id
                          ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                          : 'bg-[var(--md-sys-color-surface-container)]'
                      }`}
                    >
                      <M3Icon
                        name={tts.activeId === turn.id ? 'volume_off' : 'volume_up'}
                        filled={tts.activeId === turn.id}
                        size={17}
                      />
                    </button>
                  ) : null}
                </div>
              </div>

              <p className="m3e-supporting text-[var(--md-sys-color-on-surface)]">
                {turn.response.answer}
              </p>

              {turn.response.quickActions.length > 0 ? (
                <ul className="space-y-1.5 pt-1">
                  {turn.response.quickActions.map((act) => (
                    <li key={act} className="flex items-start gap-2 text-xs sm:text-sm">
                      <M3Icon
                        name="check_circle"
                        filled
                        size={17}
                        className="mt-0.5 text-[var(--md-sys-color-success)] shrink-0"
                      />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <ExpandableCard
                title={isHi ? 'यह क्यों मायने रखता है' : 'Why this helps today'}
                tone="surface-low"
              >
                <div className="space-y-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  <p>{turn.response.whyThisMatters}</p>
                  <p className="font-semibold text-[var(--md-sys-color-secondary)]">
                    {turn.response.estimatedImpact}
                  </p>
                </div>
              </ExpandableCard>
            </div>
          </div>
        ))}

        {state.status === 'synthesizing' ? (
          <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] p-5 flex items-center gap-4">
            <LoadingIndicator size={40} label="Preparing family guidance" />
            <span className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)]">
              {state.synthesizingVoice
                ? isHi
                  ? 'आपका बोलकर पूछा सवाल समझ रहे हैं...'
                  : 'Listening to your voice & preparing guidance...'
                : isHi
                ? 'आपके परिवार के लिए सलाह तैयार हो रही है...'
                : 'Preparing simple tips for your family...'}
            </span>
          </div>
        ) : null}

        {state.status === 'error' && state.errorMessage ? (
          <div className="rounded-2xl bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] p-4 text-sm">
            {state.errorMessage}
          </div>
        ) : null}
      </div>

      {/* Inline Recording Status / Error Bar */}
      {voiceState.status === 'recording' ? (
        <div className="rounded-2xl bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--md-sys-color-error)] animate-pulse" />
            {isHi ? 'सुन रहे हैं...' : 'Listening...'}{' '}
            {Math.min(12, Math.floor(voiceState.elapsedMs / 1000))}s /{' '}
            {Math.floor(MAX_VOICE_RECORDING_MS / 1000)}s
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void stopInlineVoice()}
              className="px-3 py-1 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] cursor-pointer"
            >
              {isHi ? 'भेजें' : 'Send Voice'}
            </button>
            <button
              type="button"
              onClick={() => {
                sessionRef.current?.cancel();
                sessionRef.current = null;
                dispatchVoice({ type: 'RESET' });
              }}
              className="px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)] cursor-pointer"
            >
              {isHi ? 'रद्द' : 'Cancel'}
            </button>
          </div>
        </div>
      ) : null}

      {voiceState.status === 'silence_retry' ? (
        <div className="rounded-2xl bg-[var(--md-sys-color-warning-container)] text-[var(--md-sys-color-on-warning-container)] px-3.5 py-2 text-xs font-medium">
          {isHi
            ? 'आवाज़ साफ नहीं आई। माइक दबाकर थोड़ा पास से बोलें।'
            : 'Did not hear speech clearly. Tap mic and speak closer.'}
        </div>
      ) : null}

      {voiceState.status === 'error' && voiceState.errorMessage ? (
        <div className="rounded-2xl bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] px-3.5 py-2 text-xs font-medium">
          {voiceState.errorMessage}
        </div>
      ) : null}

      {/* Input Bar */}
      <form onSubmit={handleSend} className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            if (voiceState.status === 'recording') {
              void stopInlineVoice();
            } else {
              void startInlineVoice();
            }
          }}
          disabled={!assessment || state.status === 'synthesizing' || voiceState.status === 'requesting_mic'}
          aria-label={
            voiceState.status === 'recording'
              ? isHi
                ? 'बोलना रोकें और भेजें'
                : 'Stop recording and send'
              : isHi
              ? 'अपनी भाषा में बोलकर पूछें'
              : 'Speak question in any Indian language'
          }
          title={
            isHi
              ? 'बोलकर पूछें (हिंदी/इंग्लिश/Hinglish/मराठी/तमिल...)'
              : 'Speak in Indian English, Hindi, Hinglish, Marathi, Tamil...'
          }
          className={`m3e-pressable w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 ${
            voiceState.status === 'recording'
              ? 'bg-[var(--md-sys-color-error)] text-[var(--md-sys-color-on-error)] animate-pulse'
              : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-primary-container)]'
          }`}
        >
          <M3Icon
            name={voiceState.status === 'recording' ? 'stop' : 'mic'}
            filled
            size={20}
          />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={400}
          placeholder={
            isHi
              ? 'आज की हवा के बारे में पूछें...'
              : 'Ask about today’s air...'
          }
          aria-label="Ask VayuVatavran"
          className="flex-1 min-w-0 min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
        />
        <button
          type="submit"
          disabled={!input.trim() || state.status === 'synthesizing' || !assessment}
          aria-label="Send question"
          className="m3e-pressable w-12 h-12 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45"
        >
          <M3Icon name="send" filled size={20} />
        </button>
      </form>
    </TonalCard>
  );
}
