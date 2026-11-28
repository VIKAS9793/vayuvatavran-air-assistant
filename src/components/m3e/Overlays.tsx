'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { Mic, MicOff, Search, X } from 'lucide-react';

interface BottomSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly children: React.ReactNode;
}

/**
 * Adaptive M3 Expressive Overlay:
 * Slides up as a spacious rounded sheet on mobile and centers as a rounded dialog on desktop.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetProps): React.ReactElement | null {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)] p-6 sm:p-7 shadow-2xl m3e-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-[var(--md-sys-color-outline-variant)] mx-auto mb-5 sm:hidden" />
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="m3e-section-heading">{title}</h2>
            {subtitle ? (
              <p className="m3e-supporting text-[var(--md-sys-color-on-surface-variant)] mt-1">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="m3e-pressable w-11 h-11 rounded-full bg-[var(--md-sys-color-surface-container-high)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface SearchFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly ariaLabel: string;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: SearchFieldProps): React.ReactElement {
  return (
    <div className="relative flex items-center">
      <Search
        className="w-5 h-5 absolute left-4 text-[var(--md-sys-color-on-surface-variant)] pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="text"
        inputMode="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full min-h-[52px] pl-12 pr-11 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] placeholder:text-[var(--md-sys-color-on-surface-variant)] text-base border border-transparent focus:border-[var(--md-sys-color-primary)] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-3 w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

interface VoiceInputProps {
  readonly onTranscript: (text: string) => void;
  readonly languageCode: 'en' | 'hi';
}

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  readonly results: {
    readonly [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function subscribeNoop(): () => void {
  return () => {};
}

function getSpeechSupportSnapshot(): boolean {
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function getSpeechSupportServer(): boolean {
  return true;
}

export function VoiceInput({
  onTranscript,
  languageCode,
}: VoiceInputProps): React.ReactElement {
  const [listening, setListening] = React.useState(false);
  const supported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSupportSnapshot,
    getSpeechSupportServer
  );

  const handleToggle = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      return;
    }

    const recognition = new Ctor();
    recognition.lang = languageCode === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        onTranscript(transcript);
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={!supported}
      aria-label={
        !supported
          ? 'Voice input not supported in this browser'
          : listening
          ? 'Listening for voice query'
          : 'Ask by voice'
      }
      title={supported ? 'Speak your question' : 'Voice input unavailable in this browser'}
      className={`m3e-pressable w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 ${
        listening
          ? 'bg-[var(--md-sys-color-error)] text-[var(--md-sys-color-on-error)] animate-pulse'
          : 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-primary-container)]'
      }`}
    >
      {supported ? (
        <Mic className="w-5 h-5" aria-hidden="true" />
      ) : (
        <MicOff className="w-5 h-5" aria-hidden="true" />
      )}
    </button>
  );
}
