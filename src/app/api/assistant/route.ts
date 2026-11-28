import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  generateAssistantAdvice,
  isValidAudioPayload,
  redactSecrets,
} from '@/services/geminiAssistant';
import { isTrustedOrigin } from '@/utils/security';
import {
  ALLOWED_AUDIO_MIMES,
  CITY_LANDMARK_KEYS,
  type AirQualityAssessment,
} from '@/types/airQuality';

const audioPayloadSchema = z.object({
  mimeType: z.enum(ALLOWED_AUDIO_MIMES),
  dataBase64: z
    .string()
    .min(120)
    .max(520_000)
    .regex(/^[A-Za-z0-9+/=]+$/),
  durationMs: z.number().min(300).max(20_000).optional(),
});

export const assistantPayloadSchema = z
  .object({
    question: z.string().trim().min(2).max(400).optional(),
    audio: audioPayloadSchema.optional(),
    profile: z.enum(['general', 'kids', 'asthma', 'elderly', 'commuter']),
    language: z.enum(['en', 'hi']).default('en'),
  assessment: z.object({
    city: z.object({
      id: z.string(),
      name: z.string().max(80),
      hindiName: z.string().max(80),
      state: z.string().max(80),
      latitude: z.number(),
      longitude: z.number(),
      landmarkKey: z.enum(CITY_LANDMARK_KEYS),
    }),
    updatedAtIso: z.string(),
    updatedAtLabel: z.string(),
    dataSourceLabel: z.string(),
    isCachedFallback: z.boolean(),
    cpcb: z.object({
      aqi: z.number().min(0).max(500),
      band: z.enum(['good', 'satisfactory', 'moderate', 'poor', 'very_poor', 'severe']),
      label: z.string(),
      hindiLabel: z.string(),
      rangeLabel: z.string(),
      iconKey: z.enum(['wind', 'leaf', 'cloud-sun', 'alert-triangle', 'shield-alert', 'flame']),
      m3Shape: z.enum([
        'Flower',
        'Clover4Leaf',
        'Circle',
        'Pill',
        'Cookie9Sided',
        'Cookie6Sided',
        'Cookie4Sided',
        'Slanted',
        'Burst8',
        'Pentagon',
      ]),
      dominantPollutant: z.enum(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']),
      dominantLabel: z.string(),
      healthHeadline: z.string(),
      hindiHeadline: z.string(),
      subIndices: z.array(
        z.object({
          pollutant: z.enum(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']),
          label: z.string(),
          concentration: z.number(),
          unit: z.string(),
          subIndex: z.number(),
        })
      ),
    }),
    pollutants: z.object({
      pm25: z.number(),
      pm10: z.number(),
      no2: z.number(),
      so2: z.number(),
      coMgM3: z.number(),
      o3: z.number(),
    }),
    weather: z.object({
      temperatureC: z.number(),
      humidityPct: z.number(),
      windSpeedKmh: z.number(),
      inversionRisk: z.enum(['low', 'moderate', 'high']),
    }),
    hourly24h: z.array(
      z.object({
        isoTime: z.string(),
        hourLabel: z.string(),
        aqi: z.number(),
        pm25: z.number(),
        band: z.enum(['good', 'satisfactory', 'moderate', 'poor', 'very_poor', 'severe']),
        windSpeedKmh: z.number(),
        temperatureC: z.number(),
      })
    ),
    bestWindow: z.object({
      startHourLabel: z.string(),
      endHourLabel: z.string(),
      avgAqi: z.number(),
      avgPm25: z.number(),
      peakPm25: z.number(),
      exposureReductionPct: z.number(),
      summary: z.string(),
      hindiSummary: z.string(),
    }),
  }),
})
  .refine((data) => Boolean(data.question?.trim()) || Boolean(data.audio), {
    message: 'Please provide a text question or voice recording.',
  });

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 15;
const requestLog = new Map<string, number[]>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const recent = (requestLog.get(clientKey) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    requestLog.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(clientKey, recent);
  return false;
}

/**
 * Protected server-side Gemini assistant endpoint handling both typed family questions
 * and base64 multimodal Indian voice recordings with CSRF origin, rate-limit, and Zod checks.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { error: 'Cross-origin assistant requests are not permitted.' },
      { status: 403 }
    );
  }

  const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
  const clientIp = forwarded.split(',')[0]?.trim() || 'local';

  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { error: 'Rate limit reached. Please wait a minute before asking again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = assistantPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid assistant request payload.' },
      { status: 400 }
    );
  }

  if (parsed.data.audio && !isValidAudioPayload(parsed.data.audio)) {
    return NextResponse.json(
      { error: 'Recorded audio exceeded the 12-second size limit or used an unsupported format.' },
      { status: 400 }
    );
  }

  try {
    const result = await generateAssistantAdvice({
      question: parsed.data.question,
      audio: parsed.data.audio,
      profile: parsed.data.profile,
      language: parsed.data.language,
      assessment: parsed.data.assessment as AirQualityAssessment,
    });
    return NextResponse.json(result);
  } catch (err) {
    const safeMsg = redactSecrets(err instanceof Error ? err.message : 'Service error');
    console.error('[assistant/route] unhandled error:', safeMsg);
    return NextResponse.json(
      { error: 'Assistant temporarily unavailable. Please retry shortly.' },
      { status: 500 }
    );
  }
}
