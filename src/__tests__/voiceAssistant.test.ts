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
import { calculateCpcbAqi } from '@/utils/cpcbAqi';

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

  it('validates decoded byte caps and base64 integrity before sending audio to Gemini', () => {
    const validBase64 = Buffer.alloc(1024, 1).toString('base64');
    expect(
      isValidAudioPayload({
        mimeType: 'audio/webm',
        dataBase64: validBase64,
        durationMs: 2200,
      })
    ).toBe(true);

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
    const cpcb = calculateCpcbAqi({
      pm25: 90,
      pm10: 140,
      no2: 30,
      so2: 10,
      coMgM3: 0.8,
      o3: 32,
    });
    const baseAssessment = {
      city: DEFAULT_CITY,
      updatedAtIso: new Date().toISOString(),
      updatedAtLabel: '11:00 AM IST',
      dataSourceLabel: 'Live local air check',
      isCachedFallback: false,
      cpcb,
      pollutants: { pm25: 90, pm10: 140, no2: 30, so2: 10, coMgM3: 0.8, o3: 32 },
      weather: { temperatureC: 27, humidityPct: 55, windSpeedKmh: 9, inversionRisk: 'moderate' as const },
      hourly24h: [],
      bestWindow: {
        startHourLabel: '2 PM',
        endHourLabel: '5 PM',
        avgAqi: 135,
        avgPm25: 62,
        peakPm25: 110,
        exposureReductionPct: 42,
        summary: 'Summary',
        hindiSummary: 'सारांश',
      },
    };

    const validVoiceOnly = assistantPayloadSchema.safeParse({
      audio: {
        mimeType: 'audio/webm',
        dataBase64: Buffer.alloc(600, 4).toString('base64'),
        durationMs: 3200,
      },
      profile: 'kids',
      language: 'en',
      assessment: baseAssessment,
    });
    expect(validVoiceOnly.success).toBe(true);

    const missingBoth = assistantPayloadSchema.safeParse({
      profile: 'kids',
      language: 'en',
      assessment: baseAssessment,
    });
    expect(missingBoth.success).toBe(false);
  });
});