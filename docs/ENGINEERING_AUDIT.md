# VayuVatavran Engineering Audit

**Audit Date:** 2026-12-16  
**Repository:** `https://github.com/VIKAS9793/vayuvatavran-air-assistant`  
**Branch / Baseline Commit:** `main` (`6463f86` locally at audit start, fast-forwarded cleanly to `origin/main` `bc06119`)  
**Uncommitted User Changes at Audit Start:** None (`git status --short` was empty)  
**Production Target:** Netlify (`https://vayuvatavran.netlify.app`, configured via `netlify.toml`)

---

## 1. Technology Stack & Tooling

- **Languages:** TypeScript (`^6.0.3`, strict mode enabled), CSS (Tailwind CSS v4 via `@tailwindcss/postcss`), TSX/React.
- **Framework:** Next.js `16.4.6` (App Router, Turbopack build, `force-dynamic` root SSR and API routes).
- **UI & Design System:** React `19.3.1`, Material 3 Expressive (`src/styles/tokens.css`, `src/styles/globals.css`, `src/design/shapes.ts`, `src/design/motion.ts`), `lucide-react`, `material-symbols`, self-hosted `@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/roboto-flex`.
- **AI SDK:** `@google/genai` (`^3.6.1`) with structured JSON response schemas (`Type.OBJECT`) and Zod (`^4.6.7`) runtime parsing.
- **Validation & Testing:** Vitest (`^5.1.2`), `@testing-library/react` (`^16.3.3`), `jsdom` (`^31.0.1`), `axe-core` (`^4.14.1`), ESLint (`^9.39.5` with `--max-warnings=0`), `tsc --noEmit`.

---

## 2. Architecture & Service Boundaries

1. **Server Configuration (`src/config/server.ts`):**
   Reads server-only limits, cache TTLs, rate limits, request byte caps, timeouts, retry counts, and model cascade configuration (`GEMINI_MODEL`, `GEMINI_MODEL_CASCADE`).
2. **Telemetry & Geocoding Services (`src/services/openMeteo.ts`, `src/services/indiaGeocoding.ts`):**
   - Queries Open-Meteo Air Quality (`https://air-quality-api.open-meteo.com/v1/air-quality`) for `pm10`, `pm2_5`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone` (`past_hours=24`, `forecast_days=2`, `timezone=Asia/Kolkata`).
   - Queries Open-Meteo Forecast (`https://api.open-meteo.com/v1/forecast`) for `temperature_2m`, `relative_humidity_2m`, `wind_speed_10m`.
   - Optionally queries WAQI (`https://api.waqi.info/feed/...`) when `WAQI_TOKEN` is configured, enforcing `<= 35 km` Haversine distance and `<= 3 h` age, inverting US-EPA IAQI PM2.5/PM10 to estimated `µg/m³`.
   - Confines city search (`geocoding-api.open-meteo.com`) and reverse geocoding (`api.bigdatacloud.net`) to India bounds (`lat 6.0..37.6`, `lon 68.0..97.5`).
   - Computes CPCB NAQI via `src/utils/cpcbAqi.ts` (`computeOfficialCpcbWindowAqi` 24h/8h rolling windows when >= 16h and >= 3 pollutants with PM are available; otherwise `calculateCpcbAqi` hourly screening).
3. **API Routes (`src/app/api/`):**
   - `GET /api/health` (`src/app/api/health/route.ts`): Rate-limited readiness probe returning configuration mode (`unconfigured` / `gemini_developer` / `vertex_express`), guardrail metrics, and route counters without secret exposure.
   - `GET /api/air-quality` (`src/app/api/air-quality/route.ts`): Rate-limited city search (`?q=`) and telemetry hydration (`?lat=&lon=`), returning `no-store` CDN headers.
   - `POST /api/assistant` (`src/app/api/assistant/route.ts`): Same-origin CSRF check (`isTrustedOrigin`), trusted client IP rate limiting, bounded body check (`413` over `700 KB`), Zod schema validation, server-side telemetry rehydration via `fetchAirQualityAssessment(city)`, and delegation to `generateAssistantAdvice`.
4. **AI Assistant & Safety Layer (`src/services/geminiAssistant.ts`, `src/utils/recommendationSafety.ts`):**
   - Sanitizes prompts (`<<<USER_INPUT>>>` fencing, 400-char cap), validates audio signatures (`src/utils/audioValidation.ts`), maintains a 30-minute `TtlBoundedCache` (max 250 entries), pools `GoogleGenAI` clients, and executes a model cascade with cooldown tracking and `buildDeterministicFallback()`.
   - `recommendationSafety.ts` computes `RecommendationSafetyDecision` (`routine`, `timed_window`, `limit_exertion`, `indoors`) across 6 CPCB bands and 5 household profiles and validates Gemini output against policy constraints and fabricated AQI checks.
5. **Frontend State & UI (`src/hooks/`, `src/machines/`, `src/components/`):**
   - Finite state machines (`appStateMachine.ts`, `voiceStateMachine.ts`) manage workspace telemetry, overlay sheets, assistant turns, and voice recording.
   - Four tabs: `Today` (`TodayPulseView`), `Home Tips` (`IndoorDefenseView`), `Ask Guide` (`CompanionView`, also docked as desktop right panel), and `My Habits` (`ImpactLedgerView`), plus modal sheets (`CitySelectorSheet`, `PollutantBreakdownSheet`, `IntroVideoSheet`, `VoiceQuerySheet`).

---

## 3. Data Flow (Provider to UI)

```text
Open-Meteo Air Quality + Weather + Optional WAQI
   -> src/services/openMeteo.ts (15m TTL cache, CPCB NAQI + 24h slots + clean window)
   -> SSR HomePage (src/app/page.tsx) OR GET /api/air-quality
   -> useAirQualityWorkspace (client state)
   -> User submits text/voice in CompanionView / TodayPulseView / VoiceQuerySheet
   -> POST /api/assistant (sends { city, profile, language, question | audio })
   -> Server re-fetches authoritative AirQualityAssessment via fetchAirQualityAssessment(city)
   -> generateAssistantAdvice() -> GoogleGenAI (@google/genai) OR buildDeterministicFallback()
   -> JSON response -> AssistantTurnCard / VoiceReplyCard
```

---

## 4. Environment Variables (Names & Roles Only)

From `.env.example` and `.env` inspection (no secret values exposed):
- **Server-only:** `GEMINI_API_KEY` (set), `GEMINI_MODEL` (set: `gemini-3.5-flash-lite`), `GEMINI_MODEL_CASCADE` (unset in `.env`), `GEMINI_USE_VERTEX` (unset, defaults false), `WAQI_TOKEN` (set), `TELEMETRY_CACHE_TTL_MS`, `GEOCODE_CACHE_TTL_MS`, `ASSISTANT_CACHE_TTL_MS`, `ASSISTANT_MAX_RESPONSE_CACHE`, `ASSISTANT_RATE_WINDOW_MS`, `ASSISTANT_RATE_MAX_REQUESTS`, `ASSISTANT_MAX_RATE_TRACKED_CLIENTS`, `ASSISTANT_MAX_REQUEST_BYTES`, `ASSISTANT_MAX_DECODED_AUDIO_BYTES`, `ASSISTANT_TIMEOUT_MS`, `ASSISTANT_RETRY_COUNT`, `ASSISTANT_RETRY_COOLDOWN_MS`, `ASSISTANT_AUTH_COOLDOWN_MS`, `RATE_LIMIT_REDIS_URL`, `RATE_LIMIT_REDIS_TOKEN`.
- **Public client-safe:** `NEXT_PUBLIC_INTRO_VIDEO_ID` (set), `NEXT_PUBLIC_SITE_URL` (`https://vayuvatavran.netlify.app`).

---

## 5. Gemini Integration & Existing Fallback Strategy

- **Active Model Check (`node local-guardrails/check-key-status.mjs`):**
  - `GEMINI_API_KEY` runs in `gemini_developer` mode (Google AI Studio).
  - `gemini-3.1-flash-lite`: ACTIVE (observed latency ~0.67s - 4.8s; one cold schema run took 23.3s).
  - `gemini-3.5-flash-lite`: ACTIVE on simple check, but exhibited 14s - 19.4s latency and intermittent `503 UNAVAILABLE` high-demand errors.
  - `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash`: returned `503 UNAVAILABLE` during baseline probe.
- **Fallback Strategy:**
  - `SERVER_CONFIG.modelCascade` reads `GEMINI_MODEL` + `GEMINI_MODEL_CASCADE`. When `GEMINI_MODEL_CASCADE` is unset (as in `.env`), the cascade contains only 1 model (`['gemini-3.5-flash-lite']`), leaving zero model-level redundancy.
  - `queryModelCandidate` races `ai.models.generateContent` against a `12,000 ms` timeout (`assistantTimeoutMs`).
  - `runModelAttempt` unconditionally calls `markModelCooldown(model, safeMessage)` on any error before retrying, cooling down the sole model for 45s even on a single transient timeout.
  - On cascade exhaustion or safety rejection, `generateAssistantAdvice` returns `buildDeterministicFallback()`.

---

## 6. Baseline Build, Test, Guardrail & Security Status

- **`npm run typecheck` (`tsc --noEmit`):** Passed (0 errors).
- **`npm run lint` (`eslint . --max-warnings=0`):** Passed (0 errors, 0 warnings).
- **`npm test` (`vitest run`):** Passed (15 test files, 68 tests).
- **`npm run build` (`next build`):** Passed cleanly.
- **`node local-guardrails/verify-guardrails.mjs`:** Passed (0 failures across all 8 gates, including strict em-dash ban across TS/TSX/MD).
- **`npm audit --audit-level=moderate`:** Reported 2 devDependency vulnerabilities (`cross-spawn` critical `7.0.0 - 7.1.0` via `eslint`; `minimatch` low `11.0.6 - 11.0.9` already patched to `11.0.10` in `origin/main` `bc06119`).

---

## 7. Identified Technical Debt & Reliability Risks

1. **Zero intent separation & forced advisory JSON schema** in `geminiAssistant.ts` (`GEMINI_RESPONSE_SCHEMA` requires `quickActions`, `whyThisMatters`, `estimatedImpact`, `guidanceLevel` on every request).
2. **Missing provider unit contract in `openMeteo.ts`:** `OpenMeteoAirResponse` omits `hourly_units`, CO `/ 1000` division is unconditional, and `AirQualityAssessment` does not carry per-pollutant authoritative units or per-pollutant providers/methodology.
3. **8-hour neighbor interpolation in `readNearestValidVal` (`openMeteo.ts`):** Masks missing hourly slots by borrowing from `+-8` hours.
4. **`computeBestCleanAirWindow` flaws:** Minimizes `pm25` without ranking by `aqi` (selecting a higher-AQI ozone window in Bengaluru `124` vs current `122`), permits `hour <= 21` (generating `9 PM - 12 AM` windows), and labels PM2.5-only delta as `"fresher"` even when `O3` is dominant.
5. **Model cascade & timeout fragility:** No built-in fallback cascade when `GEMINI_MODEL_CASCADE` is unset, plus 12s timeout + immediate 45s cooldown on attempt 0 caused production (`https://vayuvatavran.netlify.app`) to fall back to `deterministic_fallback` (`Smart Local Guide`) on all tested prompts.
6. **Cache key omissions (`buildCacheKey`):** Keys only on `city.id`, `cpcb.aqi`, `bestWindow.startHourLabel`, `freshness`, `profile`, `language`, and `question` - omitting individual pollutant concentrations, coordinates, `provenance.kind`, and `observedAtIso`.
7. **UAT state leaks in UI:** `AssistantTurnCard` dynamically binds to active `assessment.city.name` across city switches; `VoiceQuerySheet` retains stale `latestTurn` across city/language/profile changes; `DiurnalCleanWindow` retains `selectedIdx` across city switches; `TodayPulseView` vs `ImpactLedgerView` disagree on habit counts (`completedHackIds.length` vs `routineItems` count); `useAirQualityWorkspace` width check (`< 1172`) disagrees with CSS container query (`1080px` stage width); `HeroHeaderActions` audio summary repeats `"Cleaner-air window unavailable to Cleaner-air window unavailable"` when `bestWindow` is null.
8. **Deployment Automation:** `netlify.toml` targets `npm run build` / `.next` on Node 22; GitHub Actions runs CI (`typecheck`, `lint`, `test`, `build`) on Node 24. Netlify MCP plugin currently requires user sign-in if manual CLI/API deploy is needed, whereas Git pushes to `main` are wired to the repository.
