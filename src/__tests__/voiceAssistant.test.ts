import { describe, expect, it } from 'vitest';
import {
  INITIAL_VOICE_STATE,
  voiceReducer,
} from '@/machines/voiceStateMachine';
import {
  MAX_AUDIO_DECODED_BYTES,
  isLikelySilentClip,
  normalizeAudioMime,
} from '@/utils/audioRecorder';
import {
  buildMultimodalPromptParts,
  isValidAudioPayload,
  normalizeSpeechLocale,
} from '@/services/geminiAssistant';
import { assistantPayloadSchema } from '@/app/api/assistant/route';
import { resolveSpeechLocale } from '@/utils/shareAndTts';
import { DEFAULT_CITY } from '@/data/indianCities';

describe('1-Tap Indian Voice Query FSM, Audio Guardrails & Regional Speech', () => {
  it('transitions voice FSM cleanly through recording, silence interception, analysis, and error recovery', () => {
    const req = voiceReducer(INITIAL_VOICE_STATE, { type: 'START_REQUEST' });
    expect(req.status).toBe('requesting_mic');

    const rec = voiceReducer(req, { type: 'MIC_READY' });
    expect(rec.status).toBe('recording');

    const tick = voiceReducer(rec, { type: 'LEVEL_TICK', elapsedMs: 2400, rms: 0.08 });
    expect(tick.elapsedMs).toBe(2400);
    expect(tick.peakRms).toBe(0.08);
    expect(tick.liveLevel).toBeGreaterThan(0);

    const silenced = voiceReducer(tick, { type: 'SILENCE_DETECTED' });
    expect(silenced.status).toBe('silence_retry');

    const analyzing = voiceReducer(tick, { type: 'START_ANALYZE' });
    expect(analyzing.status).toBe('analyzing');

    const ready = voiceReducer(analyzing, { type: 'ANALYZE_DONE' });
    expect(ready.status).toBe('ready');

    const reset = voiceReducer(ready, { type: 'RESET' });
    expect(reset).toEqual(INITIAL_VOICE_STATE);
  });

  it('normalizes codec-suffixed MIME types and intercepts silent/short recordings', () => {
    expect(normalizeAudioMime('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(normalizeAudioMime('audio/mp4')).toBe('audio/mp4');
    expect(normalizeAudioMime('video/mp4')).toBeNull();

    expect(isLikelySilentClip(350, 0.05)).toBe(true);
    expect(isLikelySilentClip(2500, 0.001)).toBe(true);
    expect(isLikelySilentClip(2500, 0.03)).toBe(false);
  });

  it('validates decoded byte caps, base64 integrity, and audio magic bytes before sending audio to Gemini', () => {
    const webmBuf = Buffer.alloc(1024, 1);
    webmBuf.set([0x1a, 0x45, 0xdf, 0xa3], 0);
    const validBase64 = webmBuf.toString('base64');
    expect(
      isValidAudioPayload({
        mimeType: 'audio/webm',
        dataBase64: validBase64,
        durationMs: 2200,
      })
    ).toBe(true);

    const spoofedHtmlBase64 = Buffer.from('<html>not real audio payload at all '.repeat(5)).toString('base64');
    expect(
      isValidAudioPayload({
        mimeType: 'audio/webm',
        dataBase64: spoofedHtmlBase64,
        durationMs: 2200,
      })
    ).toBe(false);

    const tooBigBase64 = Buffer.alloc(MAX_AUDIO_DECODED_BYTES + 2048, 2).toString('base64');
    expect(
      isValidAudioPayload({
        mimeType: 'audio/webm',
        dataBase64: tooBigBase64,
      })
    ).toBe(false);

    expect(
      isValidAudioPayload({
        mimeType: 'audio/webm',
        dataBase64: 'not-valid-base64-!!!',
      })
    ).toBe(false);
  });

  it('builds multimodal parts and resolves Indian regional BCP-47 speech locales', () => {
    const sampleB64 = Buffer.alloc(512, 3).toString('base64');
    const parts = buildMultimodalPromptParts('Answer in user language', {
      mimeType: 'audio/webm',
      dataBase64: sampleB64,
    });
    expect(parts).toHaveLength(2);
    expect(parts[1]).toEqual({
      inlineData: { mimeType: 'audio/webm', data: sampleB64 },
    });

    expect(normalizeSpeechLocale('mr-IN', 'en')).toBe('mr-IN');
    expect(normalizeSpeechLocale('ta-IN', 'en')).toBe('ta-IN');
    expect(normalizeSpeechLocale('unknown-XX', 'hi')).toBe('hi-IN');

    expect(resolveSpeechLocale('hi')).toBe('hi-IN');
    expect(resolveSpeechLocale('bn-IN')).toBe('bn-IN');
  });

  it('accepts voice-only payload in assistantPayloadSchema while rejecting empty payloads', () => {
    const validVoiceOnly = assistantPayloadSchema.safeParse({
      audio: {
        mimeType: 'audio/webm',
        dataBase64: Buffer.alloc(600, 4).toString('base64'),
        durationMs: 3200,
      },
      profile: 'kids',
      language: 'en',
      city: DEFAULT_CITY,
    });
    expect(validVoiceOnly.success).toBe(true);

    const missingBoth = assistantPayloadSchema.safeParse({
      profile: 'kids',
      language: 'en',
      city: DEFAULT_CITY,
    });
    expect(missingBoth.success).toBe(false);
  });
});
