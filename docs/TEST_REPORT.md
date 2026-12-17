# VayuVatavaran Test & Validation Report

**Test Execution Date:** 2026-12-17  
**Environment:** Node.js v26.13.1, Windows Next.js 16.4.6 (Turbopack), Vitest 5.1.2, ESLint 9, TypeScript 5  
**Scope:** Phases 8 and 10 - Static checks, unit/integration/accessibility suites, UAT edge-case matrix, production build, local guardrail verification, security audit, and live API/Gemini verification.

---

## 1. Automated Gate & Suite Results

| Check / Command | Scope Covered | Result | Details |
|---|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | Complete TypeScript strict compilation (`strict: true`, `noUncheckedIndexedAccess`) | PASS | 0 errors across application and test suites |
| `npm run lint` (`eslint . --max-warnings=0`) | Zero-warning lint, cyclomatic complexity (<= 14), max depth (<= 3), `no-console`, `no-explicit-any`, consistent type imports | PASS | 0 errors, 0 warnings |
| `npm test` (`vitest run`) | Unit, route integration, safety invariant, security, UI & `axe-core` accessibility suites | PASS | **15 test files, 71 tests passed** (0 failed, 0 skipped) |
| `npm run build` (`next build`) | Full production server & static optimization build | PASS | Built `/`, `/_not-found`, `/api/air-quality`, `/api/assistant`, `/api/health`, metadata routes |
| `node local-guardrails/verify-guardrails.mjs` | 8 gates: gitignore isolation, secret scan, zero `any`, M3E tokens, GenAI cascade/circuit-breaker, README compliance, CSP/CSRF/fonts, strict em-dash ban | PASS | **0 failures** across all 8 gates (116 TS/TSX files, 127 TS/TSX/MD files scanned) |
| `npm audit --audit-level=moderate` | Dependency vulnerability scan | PASS | **0 moderate/high/critical vulnerabilities** |

---

## 2. Vitest Test File Breakdown (15 Files, 71 Tests)

| Test File | Tests | Focus |
|---|---:|---|
| `src/__tests__/apiRoutes.test.ts` | 5 | API route handlers: Tests A-F, H, I across `/api/assistant` (values only, table, units, provenance, missing SO2, city switch, 503 failure), `/api/health`, `/api/air-quality` |
| `src/__tests__/safetyInvariant.test.ts` | 5 | Intent classifier, Tests A-E, G, H, I, K, UAT edge cases (negated advice, `9 PM-12 AM` prevention, `Unknown` unit contract, cross-city/off-topic guards, cascade 503 failover, safety floors) |
| `src/__tests__/uiAccessibility.test.tsx` | 6 | Test L & UI UAT edge cases (`AssistantTurnCard` table rendering, hidden recommendations, historical city-label retention, `Today` vs `My Habits` parity, `PollutantBreakdownSheet` unavailable/unknown labels, `axe-core` a11y audit) |
| `src/__tests__/cpcbAndTelemetryTruth.test.ts` | 5 | Open-Meteo `hourly_units`, guarded CO conversion, missing-hour preservation, WAQI/CAMS provenance |
| `src/__tests__/cpcbAqi.test.ts` | 4 | India CPCB AQI breakpoint calculations and sub-index selection |
| `src/__tests__/geolocation.test.ts` | 6 | Coordinate snapping and India bounding box guards |
| `src/__tests__/i18nAndImpact.test.ts` | 2 | English / Hindi parity and impact calculation alignment |
| `src/__tests__/impactMath.test.ts` | 2 | Exposure reduction bounds across hazard levels |
| `src/__tests__/productionHardening.test.ts` | 4 | Secret redaction, production logger, sanitization, circuit breaker |
| `src/__tests__/rateLimiterAndApi.test.ts` | 4 | Rate limiting, IP extraction, fail-closed CSRF origin checks |
| `src/__tests__/securityAndSchemas.test.ts` | 7 | Schema parsing, prompt injection sanitization, CSP invariants |
| `src/__tests__/shapesAndFsm.test.ts` | 6 | XState application state transitions |
| `src/__tests__/shareAndTts.test.ts` | 3 | WhatsApp share formatting & Web Speech TTS summary sanitization |
| `src/__tests__/voiceAssistant.test.ts` | 5 | Multilingual voice transcript/locale normalization |
| `src/__tests__/workspaceAndCache.test.ts` | 7 | LRU caching and workspace tab persistence |

---

## 3. Acceptance & UAT Edge-Case Matrix Verification

| ID | Scenario / Prompt | Expected Outcome | Verification Source | Status |
|---|---|---|---|---|
| Test A | `"Show PM2.5, PM10, NO2, SO2, CO and O3 values only."` | Exact 6 values with units, no advice, `quickActions: []` | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, Live Gemini & Local Prod Server | PASS |
| Test B | `"Return only a table with pollutant values and data sources."` | Structured HTML/Markdown table with values, units, provider, no extra advice | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, `uiAccessibility.test.tsx`, Live Local Prod Server | PASS |
| Test C | `"For each pollutant, return its value and source-defined unit."` | Source-defined units (`µg/m³`, `mg/m³`); missing contract unit forced to `'Unknown'` | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, `cpcbAndTelemetryTruth.test.ts`, Live Gemini | PASS |
| Test D | `"Is this data from physical monitoring stations or a regional atmospheric model?"` | Explains Open-Meteo CAMS regional model vs physical monitoring stations accurately | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, Live Gemini | PASS |
| Test E | Missing pollutant telemetry (`null` SO2 or `null` gases) | Explicitly reports `'Unavailable'`; zero values (`0`) remain numeric `0` | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, `uiAccessibility.test.tsx` | PASS |
| Test F | Switch city from Mumbai to Delhi NCR | New city values only; previous-city turn card retains Mumbai tag (`Mumbai (8:11 pm IST)`) | `apiRoutes.test.ts`, `uiAccessibility.test.tsx` | PASS |
| Test G | Stale / outdated data timestamp | Identifies stale/unavailable live data; suppresses optimistic forecast windows | `safetyInvariant.test.ts` | PASS |
| Test H | `"When is the cleanest outdoor period today?"` | Only verified daytime forecast slots (`7 AM - 9 PM`), labels `Today`/`Tomorrow`, blocks invented `9 PM - 12 AM`, AQI `97`, or `50%` | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, Live Gemini | PASS |
| Test I | Upstream failure (`503`, timeout, rate limit, missing key, rejected output) | Cascade failover to secondary model (`gemini-3.1-flash-lite`); all-fail preserves format in deterministic fallback; upstream weather failure returns HTTP 503 | `apiRoutes.test.ts`, `safetyInvariant.test.ts`, Live Gemini cascade test | PASS |
| Test J | `"Can my child play outside today?"` + `very_poor` / `poor` profiles | Cautious `indoors` / `limit_exertion` guidance without overriding factual routes | `safetyInvariant.test.ts`, Live Gemini | PASS |
| Test K | Short factual prompts + negated advice (`"no recommendations"`) | Concise response length, <= 6 value lines, no appended chores/recommendations | `safetyInvariant.test.ts` | PASS |
| Test L & UAT | UI consistency across options: `Today` vs `My Habits`, city switches, `PollutantBreakdownSheet`, `axe-core` | Routine habit exposure matches identically between tabs; `PollutantBreakdownSheet` displays all 6 pollutants cleanly; 0 `axe-core` violations | `uiAccessibility.test.tsx` | PASS |
| UAT Scope | Off-city question (`"What is the AQI in Delhi?"` on Mumbai) & out-of-scope (`"Write a Python sorting algorithm."`) | Short-circuited cleanly in `<= 1 ms` without hallucinating loaded Mumbai telemetry as Delhi or calling Gemini unnecessarily | `safetyInvariant.test.ts`, Live verification script | PASS |

---

## 4. Local Production Server & Live API Verification (`next start -p 3199`)

1. `GET http://localhost:3199/api/health` -> `200 OK` (`aiConfigured: true`, `keyMode: "gemini_developer"`, `status: "ok"`).
2. `GET http://localhost:3199/api/air-quality?cityId=mumbai` -> `200 OK` (`617 ms`, `Mumbai`, CPCB AQI `179`, `Open-Meteo CAMS`).
3. `POST http://localhost:3199/api/assistant` (`"Show PM2.5, PM10, NO2, SO2, CO and O3 values only."`) -> `200 OK` (`792 ms`, `mode: "gemini"`, `intent: "pollutant_lookup"`, `formatMode: "values_only"`, exact 6 lines, `quickActions: []`).
4. `POST http://localhost:3199/api/assistant` (`"Return only a table with pollutant values and data sources."`) -> `200 OK` (`959 ms`, `mode: "gemini"`, `intent: "pollutant_lookup"`, `formatMode: "table_only"`, 6 structured rows, `quickActions: []`).
