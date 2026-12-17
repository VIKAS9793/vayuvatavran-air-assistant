import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SERVER_CONFIG } from '@/config/server';
import { fetchAirQualityAssessment } from '@/services/openMeteo';
import {
  generateAssistantAdvice,
  isValidAudioPayload,
  sanitizeUserPrompt,
} from '@/services/geminiAssistant';
import { isTrustedOrigin } from '@/utils/security';
import { checkRateLimit, extractTrustedClientKey } from '@/utils/rateLimiter';
import { recordRouteTelemetry } from '@/utils/metrics';
import { logServerError } from '@/utils/logger';
import { isWithinIndiaBounds } from '@/data/indianCities';
import { ALLOWED_AUDIO_MIMES, CITY_LANDMARK_KEYS, type CityLocation } from '@/types/airQuality';

export const dynamic = 'force-dynamic';

const audioPayloadSchema = z.object({
  mimeType: z.enum(ALLOWED_AUDIO_MIMES),
  dataBase64: z
    .string()
    .min(120)
    .max(520_000)
    .regex(/^[A-Za-z0-9+/=]+$/),
  durationMs: z.number().min(300).max(15_000).optional(),
});

const cityPayloadSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  hindiName: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  landmarkKey: z.enum(CITY_LANDMARK_KEYS),
  isGeolocated: z.boolean().optional(),
});

export const assistantPayloadSchema = z
  .object({
    question: z.string().trim().min(2).max(400).optional(),
    audio: audioPayloadSchema.optional(),
    profile: z.enum(['general', 'kids', 'asthma', 'elderly', 'commuter']),
    language: z.enum(['en', 'hi']).default('en'),
    city: cityPayloadSchema,
  })
  .refine((data) => Boolean(data.question?.trim()) || Boolean(data.audio), {
    message: 'Please provide a text question or voice recording.',
  });

async function readBoundedJsonBody(request: Request): Promise<
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string }
> {
  const declaredLen = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLen) && declaredLen > SERVER_CONFIG.assistantMaxRequestBytes) {
    return { ok: false, status: 413, error: 'Request payload exceeds size limit.' };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (Buffer.byteLength(rawText, 'utf8') > SERVER_CONFIG.assistantMaxRequestBytes) {
    return { ok: false, status: 413, error: 'Request payload exceeds size limit.' };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

function isValidCityLocation(city: CityLocation): boolean {
  return isWithinIndiaBounds(city.latitude, city.longitude);
}

/**
 * Protected assistant endpoint. The browser submits only city identity and user intent;
 * authoritative air-quality telemetry is fetched again on the server before prompting AI.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const startedAt = Date.now();
  if (!isTrustedOrigin(request)) {
    recordRouteTelemetry({
      route: 'assistant',
      status: 403,
      durationMs: Date.now() - startedAt,
      outcome: 'untrusted_origin',
    });
    return NextResponse.json(
      { error: 'Cross-origin assistant requests are not permitted.' },
      { status: 403 }
    );
  }

  const clientKey = extractTrustedClientKey(request);
  const rate = await checkRateLimit({
    namespace: 'assistant',
    clientKey,
    windowMs: SERVER_CONFIG.assistantRateWindowMs,
    maxRequests: SERVER_CONFIG.assistantRateMaxRequests,
  });
  if (rate.limited) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rate.resetAtMs - Date.now()) / 1000));
    recordRouteTelemetry({
      route: 'assistant',
      status: 429,
      durationMs: Date.now() - startedAt,
      outcome: 'rate_limited',
    });
    return NextResponse.json(
      {
        error: 'Rate limit reached. Please wait before asking again.',
        category: 'rate_limited',
        retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          ...rate.headers,
          'Retry-After': String(retryAfterSeconds),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const bodyResult = await readBoundedJsonBody(request);
  if (!bodyResult.ok) {
    recordRouteTelemetry({
      route: 'assistant',
      status: bodyResult.status,
      durationMs: Date.now() - startedAt,
      outcome: 'bad_json_body',
    });
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status, headers: rate.headers });
  }

  const parsed = assistantPayloadSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    recordRouteTelemetry({
      route: 'assistant',
      status: 400,
      durationMs: Date.now() - startedAt,
      outcome: 'schema_invalid',
    });
    return NextResponse.json({ error: 'Invalid assistant request payload.' }, { status: 400, headers: rate.headers });
  }

  const rawCity = parsed.data.city;
  const city: CityLocation = {
    ...rawCity,
    name: sanitizeUserPrompt(rawCity.name).slice(0, 80) || 'India',
    hindiName: sanitizeUserPrompt(rawCity.hindiName).slice(0, 80) || 'भारत',
    state: sanitizeUserPrompt(rawCity.state).slice(0, 80) || 'India',
  };
  if (!isValidCityLocation(city)) {
    return NextResponse.json({ error: 'Assistant location must be within India.' }, { status: 422, headers: rate.headers });
  }

  if (parsed.data.audio && !isValidAudioPayload(parsed.data.audio)) {
    return NextResponse.json(
      { error: 'Recorded audio exceeded the configured size limit or used an unsupported format.' },
      { status: 400, headers: rate.headers }
    );
  }

  try {
    const assessment = await fetchAirQualityAssessment(city);
    const result = await generateAssistantAdvice({
      question: parsed.data.question,
      audio: parsed.data.audio,
      profile: parsed.data.profile,
      language: parsed.data.language,
      assessment,
    });
    recordRouteTelemetry({
      route: 'assistant',
      status: 200,
      durationMs: Date.now() - startedAt,
      outcome: result.mode,
      isFallback: result.mode === 'deterministic_fallback',
    });
    return NextResponse.json(result, {
      headers: {
        ...rate.headers,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    logServerError('assistant/route', err);
    recordRouteTelemetry({
      route: 'assistant',
      status: 503,
      durationMs: Date.now() - startedAt,
      outcome: 'upstream_unavailable',
    });
    return NextResponse.json(
      {
        error: 'Air-quality data is temporarily unavailable. Please retry shortly.',
        category: 'provider_error',
      },
      {
        status: 503,
        headers: { ...rate.headers, 'Cache-Control': 'no-store' },
      }
    );
  }
}
