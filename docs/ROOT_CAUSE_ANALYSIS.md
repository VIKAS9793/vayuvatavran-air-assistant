# VayuVatavran Root-Cause Analysis (RCA)

**Investigation Date:** 2026-12-16  
**Scope:** Reproducible baseline testing of `src/services/geminiAssistant.ts`, `src/services/openMeteo.ts`, `src/utils/recommendationSafety.ts`, `src/components/vayuvatavran/CompanionView.tsx`, `AssistantTurnCard.tsx`, live Open-Meteo responses, live Gemini calls, and live production UI (`https://vayuvatavran.netlify.app`).

---

## Executive Summary

Every reported defect (Defects A through F) and the observed production fallback failure were reproduced with executable evidence. The defects do **not** share a single root cause; instead, they stem from interacting flaws across five layers: (1) missing intent/format classification and a single mandatory advisory schema, (2) missing provider unit/provenance contracts in Open-Meteo normalization, (3) conflicting safety-validator rules vs prompt context, (4) an unresilient single-model default cascade with a 12s timeout and immediate cooldown, and (5) stateful UI assumptions across city, profile, and habit toggles.

---

## Baseline Reproduction Evidence

### Live Production UI (`https://vayuvatavran.netlify.app`, 2026-12-16 ~19:41 IST)
- Resolved city: **Bengaluru** (`AQI 122 Moderate`, dominant pollutant `Ground Ozone (O3)`).
- Submitted prompts:
  1. `"Show PM2.5, PM10, NO2, SO2, CO and O3 values only."`
  2. `"Return only a table with pollutant values and data sources."`
  3. `"For each of the six pollutant values, state its unit and data source. Do not assume missing units."`
- **Observed Result:** Every `POST /api/assistant` call degraded to `mode: "deterministic_fallback"` (`modelUsed: "local-air-guide"`), showing the `"Using local validated air guidance"` banner and returning the **exact same** paragraph (`"In Bengaluru, today's air score is 122 (Moderate)... Cleaner breeze window: 10 AM-1 PM (expected score 124, about 41% fresher than peak haze hours)..."`), plus 3 unsolicited `quickActions` and `"Why this helps today"` card.

### Local Baseline Execution Against `.env` & Live Open-Meteo Mumbai Telemetry
- Mumbai live Open-Meteo payload at `2026-12-16T19:00+05:30`: `cpcb.aqi = 304` (`very_poor`, dominant `o3` 8h rolling average), `pm25 = 49.7`, `pm10 = 56.8`, `no2 = 21.7`, `so2 = 16.8`, `coMgM3 = 0.56`, `o3 = 133`, `bestWindow = 4 PM-6 PM (avgAqi 148, 51% cleaner)`.
- Running `generateAssistantAdvice()` directly failed over to `deterministic_fallback` (`coolingModels: ['gemini-3.5-flash-lite']`) because `MODEL_CASCADE` contained only `['gemini-3.5-flash-lite']`, which timed out past `12,000 ms` (measured 14s - 19.4s latency) or returned `503 UNAVAILABLE`.
- Direct invocation of `gemini-3.1-flash-lite` (576 - 591 prompt tokens, 210 - 303 output tokens) with the baseline system instruction + schema produced:
  - Prompt 1 (`Show ... values only`): Returned conversational AQI sentence + 3 unsolicited indoor/purifier `quickActions` + `whyThisMatters` + `estimatedImpact`.
  - Prompt 2 (`Return only a table...`): Stuffed a pipe-delimited table into the `transcript` field (which the UI discards/treats as question text) while putting conversational advice in `answer` + `quickActions`.
  - Prompt 4 (`When is the cleanest outdoor period today?`): Echoed `4 PM and 6 PM` and `"about half"`, which `validateRecommendationSafety` **rejected** (`allowsTimeSpecificAdvice = false` on Very Poor AQI), triggering `buildDeterministicFallback()` - which then ironically printed `"Cleaner breeze window: 4 PM-6 PM (expected score 148, about 51% fresher)"` anyway.

---

## Defect-by-Defect Root Causes

### DEFECT A - Failure to follow output constraints ("values only")
- **Root Cause 1 (Schema Coupling):** `GEMINI_RESPONSE_SCHEMA` in `src/services/geminiAssistant.ts` (lines 388-425) requires `answer`, `quickActions` (`min(1)`), `whyThisMatters`, `estimatedImpact`, and `guidanceLevel` on every call. `geminiReplySchema` rejects any JSON omitting `quickActions`.
- **Root Cause 2 (Persona & Instruction Bias):** `buildSystemInstruction` (lines 435-445) instructs Gemini to always act as a warm family advisor (`"formatted for Indian families in 2-3 short readable sentences"` and `"Tailor all 3 quickActions"`), explicitly overriding concise constraint prompts.
- **Root Cause 3 (UI Unconditional Rendering):** `AssistantTurnCard.tsx` (lines 89-102) unconditionally renders `ActionChecklist` and `ExpandableCard("Why this helps today")` regardless of query intent.

### DEFECT B - Failure to produce requested structured output ("table only")
- **Root Cause 1 (No Table Contract in Schema or UI):** `GEMINI_RESPONSE_SCHEMA` contains no `table` / `rows` field and explicitly constrains `answer` to `"2-3 short readable sentences"`. When tested on `gemini-3.1-flash-lite`, Gemini placed the table in `transcript`, leaving `answer` as a generic paragraph.
- **Root Cause 2 (Plain-Text Paragraph Rendering):** `AssistantTurnCard.tsx` (line 89) renders `turn.response.answer` inside a single `<p>` tag with no structured `<table>` renderer.
- **Root Cause 3 (Intent-Blind Fallback):** `buildDeterministicFallback()` (lines 243-386) inspects only `indoor` / `commute` keywords and ignores table or data-lookup requests entirely.

### DEFECT C - Inconsistent data provenance and unit reporting
- **Root Cause 1 (Missing Provider Unit Extraction):** `OpenMeteoAirResponse` (`src/services/openMeteo.ts`, lines 31-41) ignores `hourly_units` from Open-Meteo's response (live API returns `"μg/m³"` for all six pollutants, including `carbon_monoxide`).
- **Root Cause 2 (Unconditional CO Conversion & Hardcoded Units):** `extractPollutantsAt` (lines 108-111) blindly divides `carbon_monoxide` by `1000` without verifying `hourly_units.carbon_monoxide`. `buildGroundedPrompt` (line 472) hardcodes `ug/m3` and `mg/m3` as plain text, and `POLLUTANT_LABELS` (`src/utils/cpcbAqi.ts`, lines 188-195) hardcodes display units rather than preserving provider metadata or marking absent units `Unknown`.
- **Root Cause 3 (Collapsed Per-Pollutant Provenance):** `AirQualityAssessment` carries a single top-level `provenance` object. When `WAQI_TOKEN` is configured, `PM2.5` and `PM10` come from WAQI US-EPA IAQI inversion (`measured` / station) while `NO2`, `SO2`, `CO`, and `O3` come from Open-Meteo CAMS (`model_estimate`), yet `buildGroundedPrompt` passes only a flat string without per-pollutant source mapping.

### DEFECT D - Unsolicited recommendations
- **Root Cause 1 (No Intent Routing):** `geminiAssistant.ts` has no intent classifier separating factual/provenance/unit/table/forecast queries from advisory queries.
- **Root Cause 2 (Safety Validator Forces Advisory Language):** `validateRecommendationSafety` (`src/utils/recommendationSafety.ts`, lines 259-284) requires cautionary advisory terms (`indoors`, `essential`, `avoid strenuous`, `cleaner`) on every response whenever AQI is `moderate` or worse, rejecting pure factual answers as safety violations.

### DEFECT E - Potentially unsupported numerical claims (`~50%`, `9 PM - 12 AM`, `expected AQI 97`)
- **Root Cause 1 (Late-Night Window Inclusion):** `findLowestPmWindowStart` (`src/services/openMeteo.ts`, line 191) filters `hour >= 7 && hour <= 21`. Starting a 3-hour window at hour `21` (`9 PM`) produces a **`9 PM - 12 AM`** window (`21:00` to `00:00`), and when near the end of the 24h slice (`bestStartIdx = 21`), `wEnd` clamped to `w2` (`4 PM-6 PM` instead of 3 hours).
- **Root Cause 2 (PM2.5-Only Ranking & Percentage Claim):** `computeBestCleanAirWindow` ranks windows by lowest `pm25` rather than lowest `aqi`. On Bengaluru live data (`O3`-dominated AQI 122), it selected `10 AM-1 PM` with `avgAqi = 124` (higher than current AQI!) while still claiming `"about 41% fresher than peak haze hours"` computed strictly from PM2.5.
- **Root Cause 3 (Prompt Injection of Disallowed Windows & Unchecked Fallback):** Even when `allowsTimeSpecificAdvice = false` (`very_poor` AQI 304), `buildGroundedPrompt` (line 474) still sent `Cleaner Breeze Window Today: 4 PM-6 PM (Score ~148, ~51% cleaner...)` to Gemini, and `buildDeterministicFallback()` (line 348) checked only `freshness === 'fresh'`, outputting the ~51% step-out estimate even for `kids` with `guidanceLevel = 'indoors'`.
- **Root Cause 4 (8-Hour Neighbor Borrowing):** `readNearestValidVal` (`src/services/openMeteo.ts`, lines 70-85) fills `null` hourly readings from up to `+-8` hours away, obscuring missing forecast slots.
- **Root Cause 5 (Output Number Validation Gap):** `validateRecommendationSafety` checks only fabricated `AQI \d+` mentions (within `+-25` tolerance), not unverified exposure-reduction percentages or ungrounded forecast window claims.

### DEFECT F - Context, timeout, cascade, rendering & fallback defects
- **Root Cause 1 (Single-Model Cascade & 12s Timeout):** `readModelCascade()` (`src/config/server.ts`, lines 6-11) has no default fallback list when `GEMINI_MODEL_CASCADE` is unset, and `assistantTimeoutMs` (`12,000 ms`) + immediate 45s cooldown in `runModelAttempt` caused `gemini-3.5-flash-lite` latency/503s to force every production request into `deterministic_fallback`.
- **Root Cause 2 (Cache Key Blind Spots):** `buildCacheKey` (`src/services/geminiAssistant.ts`, line 536) omits individual pollutant readings, coordinates, `provenance.kind`, and `observedAtIso`, risking stale cached answers when AQI happens to match.
- **Root Cause 3 (UAT State Leaks Across Options):**
  - `CompanionView.tsx` passes live `assessment.city.name` to all historical `AssistantTurnCard` items, relabeling old-city answers when switching cities.
  - `VoiceQuerySheet.tsx` keeps `latestTurn` in local state across city, language, and profile switches.
  - `DiurnalCleanWindow.tsx` keeps `selectedIdx` across city switches.
  - `TodayPulseView.tsx` counts `completedHackIds.length` (5 tips) while `ImpactLedgerView.tsx` counts only `routineItems` (4 habits), producing different modelled exposure percentages on two tabs for the same user selections.
  - `useAirQualityWorkspace.ts` switches to `companion` only when `window.innerWidth < 1172`, while `globals.css` hides `.workspace-assistant` whenever the `workspace-stage` container is `< 1080px` (~1392px viewport), leaving quick-prompt taps invisible between 1172px and 1391px.
  - `HeroHeaderActions.tsx` formats unavailable `bestWindow` into `"Cleaner-air window unavailable to Cleaner-air window unavailable"` in TTS audio summaries.
