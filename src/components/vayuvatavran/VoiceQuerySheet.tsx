'use client';

import React, { useEffect, useReducer, useRef, useState } from 'react';
import type { AssistantTurn } from '@/machines/appStateMachine';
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
import type { AirQualityAssessment, LanguageCode, VoiceAudioPayload } from '@/types/airQuality';
import { BottomSheet } from '@/components/m3e/Overlays';
import { MorphingShape, LoadingIndicator } from '@/components/m3e/MorphingShape';
import { PromptChip } from '@/components/m3e/Chips';
import { M3Icon } from '@/components/m3e/M3Icon';
import {
  buildAiReplyShareText,
  buildWhatsAppShareUrl,
  stopSpeaking,
  useSpeechReader,
} from '@/utils/shareAndTts';

interface VoiceQuerySheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly assessment: AirQualityAssessment | null;
  readonly language: LanguageCode;
  readonly autoSpeak: boolean;
  readonly onToggleAutoSpeak: () => void;
  readonly onSubmitAudio: (audio: VoiceAudioPayload) => Promise<AssistantTurn | null>;
  readonly onSubmitSuggestedText: (question: string) => Promise<AssistantTurn | null>;
}

function formatTimer(ms: number): string {
  const secs = Math.min(12, Math.floor(ms / 1000));
  return `0:${secs.toString().padStart(2, '0')}`;
}

/**
 * Designed for less tech-savvy Indian parents & elders:
 * 1-tap speaking in English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Punjabi
 * with automatic spoken audio readout and WhatsApp share card.
 */
export function VoiceQuerySheet({
  open,
  onClose,
  assessment,
  language,
  autoSpeak,
  onToggleAutoSpeak,
  onSubmitAudio,
  onSubmitSuggestedText,
}: VoiceQuerySheetProps): React.ReactElement | null {
  const isHi = language === 'hi';
  const [voiceState, dispatchVoice] = useReducer(voiceReducer, INITIAL_VOICE_STATE);
  const [latestTurn, setLatestTurn] = useState<AssistantTurn | null>(null);
  const sessionRef = useRef<ActiveVoiceSession | null>(null);
  const tts = useSpeechReader();

  useEffect(() => {
    if (!open) {
      sessionRef.current?.cancel();
      sessionRef.current = null;
      dispatchVoice({ type: 'RESET' });
      stopSpeaking();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, []);

  async function handleStopAndSend() {
    const activeSession = sessionRef.current;
    if (!activeSession) return;
    sessionRef.current = null;

    const exported = await activeSession.stopAndExport();
    if (!exported.ok) {
      if (exported.reason === 'silence') {
        dispatchVoice({ type: 'SILENCE_DETECTED' });
      } else {
        dispatchVoice({ type: 'VOICE_ERROR', message: exported.message });
      }
      return;
    }

    dispatchVoice({ type: 'START_ANALYZE' });
    const turn = await onSubmitAudio(exported.audio);
    if (turn) {
      setLatestTurn(turn);
      dispatchVoice({ type: 'ANALYZE_DONE' });
    } else {
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: isHi
          ? 'सवाल का उत्तर अभी नहीं मिल सका। कृपया दोबारा बोलें।'
          : 'Could not get an answer right now. Please try speaking again.',
      });
    }
  }

  async function handleStartRecording() {
    if (!assessment) return;
    if (!isVoiceRecordingSupported()) {
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: isHi
          ? 'इस ब्राउज़र में माइक रिकॉर्डिंग उपलब्ध नहीं है। नीचे दिए तैयार सवाल पर टैप करें।'
          : 'Microphone recording is unavailable in this browser. Tap a starter question below.',
      });
      return;
    }

    tts.stop();
    setLatestTurn(null);
    dispatchVoice({ type: 'START_REQUEST' });

    try {
      const session = await startVoiceRecordingSession({
        onTick: (elapsedMs, rms) => {
          dispatchVoice({ type: 'LEVEL_TICK', elapsedMs, rms });
        },
        onAutoTimeout: () => {
          void handleStopAndSend();
        },
      });
      sessionRef.current = session;
      dispatchVoice({ type: 'MIC_READY' });
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      const denied = raw.toLowerCase().includes('denied') || raw.toLowerCase().includes('permission');
      dispatchVoice({
        type: 'VOICE_ERROR',
        message: denied
          ? isHi
            ? 'माइक की अनुमति बंद है। ब्राउज़र बार में माइक की अनुमति दें या नीचे सवाल चुनें।'
            : 'Microphone permission was declined. Allow mic access in your browser or tap a quick question below.'
          : isHi
          ? 'माइक शुरू नहीं हो सका। कृपया माइक जांचें या नीचे सवाल चुनें।'
          : 'Could not start microphone. Check your mic or tap a quick question below.',
      });
    }
  }

  function handleCancelRecording() {
    sessionRef.current?.cancel();
    sessionRef.current = null;
    dispatchVoice({ type: 'RESET' });
  }

  async function handleTapQuickQuestion(question: string) {
    dispatchVoice({ type: 'START_ANALYZE' });
    const turn = await onSubmitSuggestedText(question);
    if (turn) {
      setLatestTurn(turn);
      dispatchVoice({ type: 'ANALYZE_DONE' });
    } else {
      dispatchVoice({ type: 'RESET' });
    }
  }

  const starterQuestions = isHi
    ? [
        'क्या आज मेरा बच्चा बाहर खेल सकता है?',
        'बुजुर्गों के टहलने का सबसे अच्छा समय कब है?',
        'आज घर के अंदर हवा कैसे साफ रखें?',
      ]
    : [
        'Can kids play outside right now?',
        'When should elders go for a walk today?',
        'How can I keep home air clean today?',
      ];

  const isRecording = voiceState.status === 'recording';
  const isAnalyzing = voiceState.status === 'analyzing';

  const morphShape = isRecording
    ? 'Burst8'
    : isAnalyzing
    ? 'Cookie9Sided'
    : voiceState.status === 'ready'
    ? 'Flower'
    : 'Circle';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isHi ? 'अपनी भाषा में बोलकर पूछें' : 'Ask by Voice in Any Indian Language'}
      subtitle={
        isHi
          ? 'हिंदी, इंग्लिश, Hinglish, मराठी, தமிழ், తెలుగు, বাংলা या गुजराती में सीधे सवाल पूछें'
          : 'Speak naturally in Indian English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali, or Punjabi'
      }
    >
      <div className="space-y-5">
        {/* Main Large Accessible Mic Stage */}
        <div className="rounded-[26px] bg-[var(--md-sys-color-surface-container)] p-5 sm:p-6 flex flex-col items-center text-center gap-4">
          {!isAnalyzing ? (
            <button
              type="button"
              disabled={!assessment || voiceState.status === 'requesting_mic'}
              onClick={() => {
                if (isRecording) {
                  void handleStopAndSend();
                } else {
                  void handleStartRecording();
                }
              }}
              aria-label={
                isRecording
                  ? isHi
                    ? 'रिकॉर्डिंग रोकें और उत्तर पाएं'
                    : 'Stop recording and get answer'
                  : isHi
                  ? 'बोलना शुरू करने के लिए टैप करें'
                  : 'Tap to start speaking'
              }
              className="m3e-pressable cursor-pointer rounded-full focus:outline-none disabled:opacity-50"
            >
              <MorphingShape
                shape={morphShape}
                size={112}
                fill={
                  isRecording
                    ? 'var(--md-sys-color-error)'
                    : 'var(--md-sys-color-primary)'
                }
              >
                <M3Icon
                  name={isRecording ? 'stop' : 'mic'}
                  filled
                  size={40}
                  className={
                    isRecording
                      ? 'text-[var(--md-sys-color-on-error)]'
                      : 'text-[var(--md-sys-color-on-primary)]'
                  }
                />
              </MorphingShape>
            </button>
          ) : (
            <div className="h-[112px] flex items-center justify-center">
              <LoadingIndicator size={64} label="Listening to your spoken question" />
            </div>
          )}

          {/* Clear Step Prompt */}
          {voiceState.status === 'idle' || voiceState.status === 'requesting_mic' ? (
            <div className="space-y-1">
              <div className="m3e-card-heading">
                {voiceState.status === 'requesting_mic'
                  ? isHi
                    ? 'माइक तैयार हो रहा है...'
                    : 'Opening microphone...'
                  : isHi
                  ? 'बोलने के लिए माइक बटन दबाएं'
                  : 'Tap the big microphone to speak'}
              </div>
              <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
                {isHi
                  ? 'उदाहरण: "मेरा बेटा 5 साल का है, क्या शाम को पार्क जा सकता है?"'
                  : 'Example: "Mera beta 5 saal ka hai, can he play outside this evening?"'}
              </p>
            </div>
          ) : null}

          {isRecording ? (
            <div className="w-full max-w-sm space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 text-[var(--md-sys-color-error)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--md-sys-color-error)] animate-pulse" />
                  {isHi ? 'सुन रहे हैं... बोलिए' : 'Listening... speak naturally'}
                </span>
                <span>
                  {formatTimer(voiceState.elapsedMs)} / {formatTimer(MAX_VOICE_RECORDING_MS)}
                </span>
              </div>

              {/* Audio Energy Level Indicator */}
              <div className="w-full h-2.5 rounded-full bg-[var(--md-sys-color-surface-container-highest)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--md-sys-color-primary)] transition-[width] duration-100"
                  style={{ width: `${Math.max(12, Math.round(voiceState.liveLevel * 100))}%` }}
                />
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleStopAndSend()}
                  className="m3e-pressable min-h-[48px] px-6 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] inline-flex items-center gap-2 text-sm font-bold cursor-pointer shadow-sm"
                >
                  <M3Icon name="check_circle" filled size={18} />
                  <span>{isHi ? 'हो गया, उत्तर सुनें' : 'Done, Get Answer'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelRecording}
                  className="m3e-pressable min-h-[48px] px-4 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] text-sm font-semibold cursor-pointer"
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
              </div>
            </div>
          ) : null}

          {isAnalyzing ? (
            <div className="space-y-1">
              <div className="m3e-card-heading">
                {isHi ? 'आपकी बात समझ रहे हैं...' : 'Listening & preparing family advice...'}
              </div>
              <p className="m3e-meta text-[var(--md-sys-color-on-surface-variant)]">
                {assessment
                  ? `${assessment.city.name} (${assessment.cpcb.aqi})`
                  : 'VayuVatavran'}
              </p>
            </div>
          ) : null}

          {voiceState.status === 'silence_retry' ? (
            <div className="rounded-2xl bg-[var(--md-sys-color-warning-container)] text-[var(--md-sys-color-on-warning-container)] px-4 py-3 text-sm space-y-2">
              <div className="font-semibold">
                {isHi
                  ? 'आवाज़ साफ सुनाई नहीं दी। माइक के पास थोड़ा स्पष्ट बोलकर फिर कोशिश करें।'
                  : 'We did not catch any speech. Tap the mic above and speak slightly closer.'}
              </div>
            </div>
          ) : null}

          {voiceState.status === 'error' && voiceState.errorMessage ? (
            <div className="rounded-2xl bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] px-4 py-3 text-sm font-medium">
              {voiceState.errorMessage}
            </div>
          ) : null}

          {/* Auto-Speak Preference Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={autoSpeak}
            onClick={onToggleAutoSpeak}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container-lowest)] text-xs font-semibold cursor-pointer"
          >
            <M3Icon
              name={autoSpeak ? 'volume_up' : 'volume_off'}
              filled
              size={16}
              className="text-[var(--md-sys-color-primary)]"
            />
            <span>
              {isHi
                ? `उत्तर अपने आप सुनाएं: ${autoSpeak ? 'चालू' : 'बंद'}`
                : `Auto-read answer aloud: ${autoSpeak ? 'ON' : 'OFF'}`}
            </span>
          </button>
        </div>

        {/* Instant Spoken Answer Card */}
        {latestTurn ? (
          <div className="rounded-[24px] bg-[var(--md-sys-color-surface-container-lowest)] p-5 space-y-3 border border-[var(--md-sys-color-outline-variant)]/40 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--md-sys-color-primary)]">
                {isHi ? 'आपने पूछा:' : 'You asked:'}{' '}
                <span className="text-[var(--md-sys-color-on-surface)]">
                  &ldquo;{latestTurn.question}&rdquo;
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={buildWhatsAppShareUrl(
                    buildAiReplyShareText(
                      latestTurn.question,
                      latestTurn.response,
                      assessment?.city.name ?? 'India',
                      language
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share answer on WhatsApp"
                  className="w-8 h-8 rounded-full bg-[#1b7a43] text-white inline-flex items-center justify-center"
                >
                  <M3Icon name="share" filled size={15} />
                </a>
                {tts.supported ? (
                  <button
                    type="button"
                    onClick={() =>
                      tts.toggleSpeak(
                        latestTurn.id,
                        `${latestTurn.response.answer}. ${latestTurn.response.quickActions.join('. ')}`,
                        latestTurn.response.detectedLanguageCode ?? language
                      )
                    }
                    className={`min-h-[32px] px-3 rounded-full inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                      tts.activeId === latestTurn.id
                        ? 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]'
                        : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]'
                    }`}
                  >
                    <M3Icon
                      name={tts.activeId === latestTurn.id ? 'volume_off' : 'volume_up'}
                      filled
                      size={15}
                    />
                    <span>
                      {tts.activeId === latestTurn.id
                        ? isHi
                          ? 'रोकें'
                          : 'Stop'
                        : isHi
                        ? 'फिर सुनें'
                        : 'Listen'}
                    </span>
                  </button>
                ) : null}
              </div>
            </div>

            <p className="m3e-body text-[var(--md-sys-color-on-surface)]">
              {latestTurn.response.answer}
            </p>

            {latestTurn.response.quickActions.length > 0 ? (
              <ul className="space-y-1.5">
                {latestTurn.response.quickActions.map((act) => (
                  <li key={act} className="flex items-start gap-2 text-xs sm:text-sm">
                    <M3Icon
                      name="check_circle"
                      filled
                      size={16}
                      className="mt-0.5 text-[var(--md-sys-color-success)] shrink-0"
                    />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {/* Backup 1-Tap Starters (No Typing Needed Even Without Mic) */}
        <div className="space-y-2">
          <div className="m3e-meta font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
            {isHi ? 'या सीधे एक सवाल चुनें' : 'Or tap a common question (zero typing)'}
          </div>
          <div className="flex flex-wrap gap-2">
            {starterQuestions.map((q) => (
              <PromptChip key={q} label={q} onClick={() => void handleTapQuickQuestion(q)} />
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}