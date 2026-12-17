# VayuVatavaran Remediation Report

**Remediation Date:** 2026-12-16 to 2026-12-17  
**Repository:** `https://github.com/VIKAS9793/vayuvatavran-air-assistant.git`  
**Scope:** Phases 3 through 9 - Authoritative provider data & units, intent-separated Gemini pipeline, token optimization, resilient model cascade & deterministic fallback, security hardening, and UI/UAT option parity.

---

## Summary of Changes

All defects reproduced during Phase 2 (Defects A through F plus UI/UAT state-parity leaks) were resolved with targeted, backward-compatible changes that preserve the Material 3 Expressive design system, CPCB AQI engine, privacy/geolocation safeguards, and bilingual (`en` / `hi`) experience.

---

## 1. Authoritative Data, Units & Forecast Window Integrity (Phase 3)

| File | Change |
|---|---|
| `src/types/dataProvenance.ts` | Added `PollutantMeasurementType` (`station_measured`, `regional_model_estimate`, `unavailable`). |
| `src/types/airQuality.ts` | Added `timezone`, `pollutantDetails`, `AssistantIntent`, `AssistantFormatMode`, `AssistantTableData`, `CleanAirWindow.startIsoTime`, `endIsoTime`, `dayLabel`, and optional structured fields on `AssistantStructuredResponse`. |
| `src/utils/pollutantMetadata.ts` *(new)* | Normalized Open-Meteo `hourly_units` (`μg/m³` -> `µg/m³`, `mg/m³`), preserved missing metadata as `'Unknown'` without guessing from pollutant names, mapped authoritative API source fields (`pm2_5`, `pm10`, `nitrogen_dioxide`, `sulphur_dioxide`, `carbon_monoxide`, `ozone`), and distinguished station WAQI PM readings vs Open-Meteo CAMS regional model gas estimates in `getAuthoritativePollutantDetails()`. |
| `src/services/openMeteo.ts` | Parsed `hourly_units` and `timezone` from Open-Meteo CAMS responses; gated `coMgM3` unit conversion (`/ 1000`) strictly on `hourly_units.carbon_monoxide`; removed 8-hour neighbor interpolation (`readHourlyNumber` preserves `null` as `null`); updated `computeBestCleanAirWindow` to rank 3-hour windows by lowest `avgAqi` first within daytime waking hours (`7 AM - 9 PM`, `hour >= 7 && hour <= 18`), tag `Today` vs `Tomorrow`, and omit false percentage reductions when `avgAqi >= peakAqi`. |

---

## 2. Intent Classification, Structured Outputs & Cascade (Phases 4, 5, 6)

| File | Change |
|---|---|
| `src/utils/assistantIntent.ts` *(new)* | Implemented `classifyAssistantRequest()` across 9 intents (`current_data`, `pollutant_lookup`, `data_provenance`, `unit_lookup`, `comparison`, `forecast`, `health_guidance`, `general_conversation`, `out_of_scope`) and 4 format modes (`values_only`, `table_only`, `brief_factual`, `advisory`). Strips negated advice clauses (`"no recommendations"`, `"without any advice"`) before detecting advisory intent, and detects mismatched Indian/non-Indian cities (`mentionedOtherCity`) and off-topic queries (`isOutOfScope`). |
| `src/utils/factualResponse.ts` *(new)* | Added deterministic builders and output validators: `buildPollutantTable()`, `formatMarkdownTable()`, `buildDeterministicFactualResponse()`, `validateGeminiFactualText()`, and `buildValidatedGeminiFactualResponse()`. Blocks unsolicited advice, unverified percentage reductions, ungrounded `AQI` numbers, false monitoring-station claims on model data, guessed units when `'Unknown'`, invented forecast hours, missing-pollutant omissions, and verbose multi-sentence prose on `values_only` queries (with decimal-safe sentence counting). |
| `src/services/geminiAssistant.ts` | Separated `GEMINI_FACTUAL_RESPONSE_SCHEMA` from `GEMINI_ADVISORY_RESPONSE_SCHEMA`; implemented compact factual prompts (`buildFactualGroundedPrompt` / `buildFactualScopedPayload` scoping provider/unit columns only when needed); fixed the `allowsTimeSpecificAdvice = false` prompt contradiction in both advisory prompts and `buildDeterministicFallback`; suppressed cleaner-window injection when AQI is `very_poor`/`severe` or forecast is stale/unavailable; expanded `buildCacheKey` to include coordinates, individual pollutants, unit/provider signature, `observedAtIso`, intent, and formatMode; updated `runModelCascade()` to fail over cleanly across `SERVER_CONFIG.modelCascade` on `503`/`429`/timeout without retrying cooling models unnecessarily. |
| `src/config/server.ts`, `.env.example` | Added built-in `DEFAULT_MODEL_CASCADE = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash']` when `GEMINI_MODEL_CASCADE` is omitted so transient single-model timeouts or `503 UNAVAILABLE` responses recover automatically on live secondary Gemini models. |

---

## 3. Token Optimization Metrics (Phase 5)

Measured live via `@google/genai` (`gemini-3.1-flash-lite`) against live Mumbai Open-Meteo telemetry before and after remediation:

| Query Type | Baseline Prompt Tokens | Remediated Prompt Tokens | Baseline Output Tokens | Remediated Output Tokens | Net Total Change |
|---|---:|---:|---:|---:|---|
| Values only (`Show PM2.5, PM10, NO2, SO2, CO and O3 values only.`) | 591 | 311 | 227 | 98 | 818 -> 409 (-50.0%) |
| Table only (`Return only a table with pollutant values and data sources.`) | 591 | 405 | 303 | 189 | 894 -> 594 (-33.6%) |
| Unit & source lookup | 591 | 427 | 237 | 145 | 828 -> 572 (-30.9%) |
| Cleanest forecast window | 576 | 419 | 210 | 58 | 786 -> 477 (-39.3%) |

Additionally, cross-city queries (`"What is the AQI in Delhi?"` while Mumbai is loaded) and off-topic prompts (`"Write a Python sorting algorithm."`) resolve locally in `<= 1 ms` with **0 Gemini tokens consumed**.

---

## 4. Security & Dependency Hardening (Phase 7)

| Area | Action & Result |
|---|---|
| Prompt Injection / Location Sanitization | Updated `src/app/api/assistant/route.ts` to sanitize `city.name`, `city.hindiName`, and `city.state` through `sanitizeUserPrompt()` before building prompts. |
| Dependency Audit | Executed `npm audit fix`; updated `cross-spawn` to `7.1.2` and verified `minimatch` `11.0.10`. `npm audit --audit-level=moderate` reports **0 vulnerabilities**. |
| Key & Privacy Controls | Preserved server-only `GEMINI_API_KEY`, CSRF same-origin checks on `POST /api/assistant`, bounded request bodies (700,000 bytes max), rate limiting, and non-PII route logging. |

---

## 5. Frontend, Accessibility & UAT Parity Fixes (Phase 9)

| File | Change |
|---|---|
| `src/components/vayuvatavran/AssistantTableView.tsx` *(new)* | Added responsive horizontally scrollable (`overflow-x-auto`) accessible HTML `<table>` rendering structured pollutant, value, unit, provider, and measurement-type columns cleanly on mobile and desktop. |
| `src/components/vayuvatavran/AssistantTurnCard.tsx`, `CompanionView.tsx`, `VoiceReplyCard.tsx`, `VoiceQuerySheet.tsx` | Rendered `AssistantTableView` when `response.table` is present; hid `ActionChecklist` and `"Why this helps today"` cards when arrays/strings are empty on factual replies; preserved `cityId`, `cityName`, `observedAtLabel`, and `sourceLabel` per turn on `AssistantTurn` so city switches never relabel old turns; cleared stale `VoiceQuerySheet` turns when city/language changes. |
| `src/machines/appStateMachine.ts`, `src/hooks/useAirQualityWorkspace.ts`, `src/utils/shareAndTts.ts` | Replaced the `< 1172px` hardcoded viewport heuristic with live `.workspace-assistant` container visibility detection (`getComputedStyle`) so quick prompts are never lost between `1172px` and `1391px`; omitted empty recommendation/impact sections in share text and TTS announcements; kept `AssistantTurn` city attribution immutable at query time. |
| `TodayPulseView.tsx`, `WorkspaceTabContent.tsx`, `HeroHeaderActions.tsx`, `PollutantBreakdownSheet.tsx`, `familyGuidanceContent.ts`, `impactMath.ts`, `messages.en.ts`, `messages.hi.ts` | Keyed `DiurnalCleanWindow` by `assessment.city.id` so the hourly scrubber resets on city change; unified habit counting (`ROUTINE_HABIT_IDS` / `countCompletedRoutineHabits`) between `Today` and `My Habits`; aligned outdoor activity warning suppression (`aqi >= 201`) across `HeroHeaderActions`, `familyGuidanceContent`, and `impactMath`; fixed `audioSummary` fallback when `bestWindow` is unavailable; updated `PollutantBreakdownSheet` to display all six pollutants with `Unavailable`/`Unknown` and per-pollutant source provenance. |

---

## 6. Before-and-After Comparison (Summary)

- **Defects A & B (`values only` / `table only`):** Before - `smart local guide` paragraph + 3 chores (`deterministic_fallback`) or `transcript`-stuffed table + health advice. After - exact 6 value-unit lines or structured HTML/Markdown table (`quickActions: []`, zero intro prose or unsolicited recommendations).
- **Defect C (Units & provenance):** Before - `hourly_units` ignored, blind `CO / 1000`, hardcoded display units, single top-level provenance string. After - contract-validated `hourly_units`, guarded CO conversion, `'Unknown'` for missing units, per-pollutant source/measurement-type attribution.
- **Defect D (Unsolicited recommendations):** Before - forced on every turn by schema, system instruction, and safety validator. After - isolated on factual/provenance/unit/table/forecast intents.
- **Defect E (Unsupported numbers):** Before - `9 PM - 12 AM` late-night window, PM2.5-only window ranking claiming `~41%` exposure drop even when `avgAqi` rose, and fallback printing allowed windows despite `allowsTimeSpecificAdvice = false`. After - `7 AM - 9 PM` AQI-ranked windows, `Today`/`Tomorrow` labeling, no negative/invalid percentages, and validator rejection of fabricated AQI/%/window claims.
- **Defect F & UAT:** Before - single-model cascade `12s` timeout failure, city-switch relabeling, Today vs Habits percentage mismatch, stale scrubber & voice sheet state. After - resilient 3-model cascade, immutable per-turn city tags, unified habit math, synced scrubber/sheet resets, and responsive container auto-routing.
