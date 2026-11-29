import { NextResponse } from 'next/server';
import { z } from 'zod';
import { SERVER_CONFIG } from '@/config/server';
import { fetchAirQualityAssessment } from '@/services/openMeteo';
import { generateAssistantAdvice, isValidAudioPayload } from '@/services/geminiAssistant';
import { isTrustedOrigin } from '@/utils/security';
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
  durationMs: z.number().min(300).max(20_000).optional(),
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

const requestLog = new Map<string, number[]>();

function getRateLimitHeaders(remaining: number): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(SERVER_CONFIG.assistantRateMaxRequests),
    'X-RateLimit-Remaining': String(Math.max(0, remaining)),
  };
}

function isRateLimited(clientKey: string): { limited: boolean; remaining: number } {
  const now = Date.now();
  if (!requestLog.has(clientKey) && requestLog.size >= SERVER_CONFIG.assistantMaxRateTrackedClients) {
    const oldest = requestLog.keys().next().value;
    if (oldest !== undefined) requestLog.delete(oldest);
  }

  const recent = (requestLog.get(clientKey) ?? []).filter(
    (timestamp) => now - timestamp < SERVER_CONFIG.assistantRateWindowMs
  );
  if (recent.length >= SERVER_CONFIG.assistantRateMaxRequests) {
    requestLog.set(clientKey, recent);
    return { limited: true, remaining: 0 };
  }
  recent.push(now);
  requestLog.set(clientKey, recent);
  return { limited: false, remaining: SERVER_CONFIG.assistantRateMaxRequests - recent.length };
}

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
  if (!isTrustedOrigin(request)) {
    return NextResponse.json(
      { error: 'Cross-origin assistant requests are not permitted.' },
      { status: 403 }
    );
  }

  const forwarded = request.headers.get('x-forwarded-for') ?? 'local';
  const clientIp = forwarded.split(',')[0]?.trim() || 'local';
  const rate = isRateLimited(clientIp);
  if (rate.limited) {
    return NextResponse.json(
      { error: 'Rate limit reached. Please wait before asking again.' },
      {
        status: 429,
        headers: {
          ...getRateLimitHeaders(0),
          'Retry-After': String(Math.ceil(SERVER_CONFIG.assistantRateWindowMs / 1000)),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const bodyResult = await readBoundedJsonBody(request);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = assistantPayloadSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid assistant request payload.' }, { status: 400 });
  }

  const city = parsed.data.city as CityLocation;
  if (!isValidCityLocation(city)) {
    return NextResponse.json({ error: 'Assistant location must be within India.' }, { status: 422 });
  }

  if (parsed.data.audio && !isValidAudioPayload(parsed.data.audio)) {
    return NextResponse.json(
      { error: 'Recorded audio exceeded the configured size limit or used an unsupported format.' },
      { status: 400 }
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
    return NextResponse.json(result, {
      headers: {
        ...getRateLimitHeaders(rate.remaining),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    logServerError('assistant/route', err);
    return NextResponse.json(
      { error: 'Air-quality data is temporarily unavailable. Please retry shortly.' },
      {
        status: 503,
        headers: { ...getRateLimitHeaders(rate.remaining), 'Cache-Control': 'no-store' },
      }
    );
  }
}
