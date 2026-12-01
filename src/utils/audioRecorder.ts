import {
  ALLOWED_AUDIO_MIMES,
  type AllowedAudioMime,
  type VoiceAudioPayload,
} from '@/types/airQuality';
import { hasValidAudioSignature } from '@/utils/audioValidation';

export const MAX_VOICE_RECORDING_MS = 12_000;
const MIN_VOICE_RECORDING_MS = 650;
const MIN_SPEECH_RMS_THRESHOLD = 0.004;
export const MAX_AUDIO_DECODED_BYTES = 350 * 1024;

const PREFERRED_RECORDING_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
] as const;

export function normalizeAudioMime(rawMime: string): AllowedAudioMime | null {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
  if ((ALLOWED_AUDIO_MIMES as readonly string[]).includes(base)) {
    return base as AllowedAudioMime;
  }
  return null;
}

export function isVoiceRecordingSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

function pickSupportedRecorderMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  return PREFERRED_RECORDING_MIMES.find((m) => MediaRecorder.isTypeSupported(m));
}

export function isLikelySilentClip(durationMs: number, peakRms: number): boolean {
  return durationMs < MIN_VOICE_RECORDING_MS || peakRms < MIN_SPEECH_RMS_THRESHOLD;
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('Could not encode recorded audio.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function createBitrateRecorder(stream: MediaStream, preferredMime?: string): MediaRecorder {
  try {
    return preferredMime
      ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 24_000 })
      : new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
  } catch {
    return preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
  }
}

interface RmsMeterHandle {
  readonly sampleRms: () => number;
  readonly close: () => void;
}

function attachRmsMeter(stream: MediaStream): RmsMeterHandle {
  let audioCtx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let dataArray: Float32Array<ArrayBuffer> | null = null;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      dataArray = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    }
  } catch {
    audioCtx = null;
  }

  return {
    sampleRms: () => {
      if (!analyser || !dataArray) return 0.05;
      analyser.getFloatTimeDomainData(dataArray);
      let sum = 0;
      for (const sample of dataArray) {
        sum += sample * sample;
      }
      return Math.sqrt(sum / Math.max(1, dataArray.length));
    },
    close: () => {
      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close().catch(() => {});
      }
    },
  };
}

type VoiceExportResult =
  | { ok: true; audio: VoiceAudioPayload }
  | { ok: false; reason: 'silence' | 'too_large' | 'unsupported'; message: string };

async function validateAndEncodeBlob(
  blob: Blob,
  durationMs: number,
  finalRms: number,
  preferredMime?: string
): Promise<VoiceExportResult> {
  if (isLikelySilentClip(durationMs, finalRms) || blob.size < 256) {
    return {
      ok: false,
      reason: 'silence',
      message: 'Did not hear speech clearly. Tap Speak and talk near your microphone.',
    };
  }
  if (blob.size > MAX_AUDIO_DECODED_BYTES) {
    return {
      ok: false,
      reason: 'too_large',
      message: 'Voice clip exceeded 12 seconds. Please ask a shorter question.',
    };
  }

  const normalizedMime = normalizeAudioMime(blob.type || preferredMime || 'audio/webm');
  if (!normalizedMime) {
    return { ok: false, reason: 'unsupported', message: 'Recorded audio format is not supported.' };
  }

  if (typeof blob.slice === 'function') {
    const headerSlice = blob.slice(0, 16);
    if (typeof headerSlice.arrayBuffer === 'function') {
      const headerBytes = new Uint8Array(await headerSlice.arrayBuffer());
      if (headerBytes.length >= 12 && !hasValidAudioSignature(normalizedMime, headerBytes)) {
        return {
          ok: false,
          reason: 'unsupported',
          message: 'Recorded audio header could not be verified.',
        };
      }
    }
  }

  const dataBase64 = await blobToBase64(blob);
  return { ok: true, audio: { mimeType: normalizedMime, dataBase64, durationMs } };
}

export interface ActiveVoiceSession {
  readonly stopAndExport: () => Promise<VoiceExportResult>;
  readonly cancel: () => void;
}

/**
 * Starts a bounded low-bitrate microphone capture session with live RMS energy monitoring
 * so muted/accidental taps never consume API free-tier quota.
 */
export async function startVoiceRecordingSession(callbacks: {
  readonly onTick: (elapsedMs: number, rms: number) => void;
  readonly onAutoTimeout: () => void;
}): Promise<ActiveVoiceSession> {
  if (!isVoiceRecordingSupported()) {
    throw new Error('Microphone recording is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

  const preferredMime = pickSupportedRecorderMime();
  const recorder = createBitrateRecorder(stream, preferredMime);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const rmsMeter = attachRmsMeter(stream);
  const startedAt = Date.now();
  let peakRms = 0;
  let finished = false;

  const cleanupHardware = () => {
    clearInterval(tickTimer);
    clearTimeout(maxTimer);
    for (const track of stream.getTracks()) track.stop();
    rmsMeter.close();
  };

  const tickTimer = setInterval(() => {
    if (finished) return;
    const rms = rmsMeter.sampleRms();
    if (rms > peakRms) peakRms = rms;
    callbacks.onTick(Date.now() - startedAt, rms);
  }, 110);

  const maxTimer = setTimeout(() => {
    if (!finished) callbacks.onAutoTimeout();
  }, MAX_VOICE_RECORDING_MS);

  recorder.start(250);

  const awaitStoppedBlob = (): Promise<Blob> =>
    new Promise((resolve) => {
      const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
      if (recorder.state === 'inactive') {
        resolve(new Blob(chunks, { type: mimeType }));
        return;
      }
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      recorder.stop();
    });

  return {
    stopAndExport: async () => {
      if (finished) {
        return { ok: false, reason: 'silence', message: 'Recording already closed.' };
      }
      finished = true;
      const durationMs = Date.now() - startedAt;
      const finalRms = Math.max(peakRms, rmsMeter.sampleRms());
      const blob = await awaitStoppedBlob();
      cleanupHardware();
      return validateAndEncodeBlob(blob, durationMs, finalRms, preferredMime);
    },
    cancel: () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore recorder stop errors when already closed
        }
      }
      cleanupHardware();
    },
  };
}
