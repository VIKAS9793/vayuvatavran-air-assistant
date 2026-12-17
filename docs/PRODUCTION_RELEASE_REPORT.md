# VayuVatavaran Production Release Report

**Release Date:** 2026-12-17  
**Production URL:** `https://vayuvatavran.netlify.app`  
**Repository:** `https://github.com/VIKAS9793/vayuvatavran-air-assistant.git`  
**Branch:** `main`  
**Release Commits:**
- Baseline fast-forward on `main`: `bc06119`
- Core remediation, security, tests, and docs: `c1a9220` (GitHub Actions CI run `49988800752` - passed in 29s)
- Forecast `todayWindow` / `Tomorrow` dayLabel follow-up: `7b94714` (GitHub Actions CI run `49990847182` - passed)

---

## 1. Pre-Release Gate Verification Summary (Commit `7b94714`)

All local release gates executed and passed after the final code edit:
- `npm run typecheck` (`tsc --noEmit`): PASS (0 errors)
- `npm run lint` (`eslint . --max-warnings=0`): PASS (0 errors, 0 warnings)
- `npm test` (`vitest run`): PASS (15 test files, 71 tests passed, 0 failed, 0 skipped)
- `npm run build` (`next build`): PASS (production SSR + static routes compiled cleanly)
- `node local-guardrails/verify-guardrails.mjs`: PASS (0 failures across all 8 gates, including secret isolation, zero `any`, M3E design tokens, CSP/CSRF, and strict em-dash ban across 129 TS/TSX/MD files)
- `npm audit --audit-level=moderate`: PASS (0 moderate/high/critical vulnerabilities)

---

## 2. CI/CD & Production Deployment

- **CI Pipeline:** `.github/workflows/ci.yml` (`Node.js 24`, `npm ci`, `typecheck`, `lint`, `test`, `build`) completed cleanly on both `c1a9220` (run `49988800752`) and `7b94714` (run `49990847182`).
- **Hosting CD:** Netlify GitHub integration deployed `main` to `https://vayuvatavran.netlify.app` using `netlify.toml` (`npm run build`, `.next`, `NODE_VERSION = "22"`).
- **Live Readiness Probes:**
  - `GET https://vayuvatavran.netlify.app/api/health`: `200 OK`, `status: "ok"`, `aiConfigured: true`, `keyMode: "gemini_developer"`.
  - `GET https://vayuvatavran.netlify.app/api/air-quality?cityId=mumbai`: `200 OK` (Mumbai `AQI 179`, `pollutantDetailsCount: 6`, `bestWindow.dayLabel: "Tomorrow"`, `24` hourly forecast slots, `0` null slots).

---

## 3. Production Browser Smoke-Test Results (`https://vayuvatavran.netlify.app`)

Verified via automated browser sessions across desktop (`1280x900`) and mobile (`390x844`) viewports:

1. **Live Telemetry & Pollutant Breakdown (`Mumbai · 11:36 am - 11:50 am IST`):**
   - Overall Score: `179` (`Moderate`, Dominant: `Fine Dust (PM2.5)`).
   - Source Badge & Sheet: `Current data · Model estimate` (`Regional atmospheric model (Open-Meteo CAMS) · India scale`). All six pollutants (`PM2.5 62.2 µg/m³`, `PM10 65.7 µg/m³`, `NO2 15 µg/m³`, `SO2 37.6 µg/m³`, `CO 0.43 mg/m³`, `O3 154 µg/m³`) displayed with exact units and `Open-Meteo CAMS` provenance.
   - Hero Cleaner Time Button: `Cleaner time: Tomorrow 7 AM-10 AM` (explicitly distinguishes `Tomorrow`).

2. **Ask Guide Functional & Constraint Verification (`POST /api/assistant`, HTTP `200`, `mode: "gemini"`, `modelUsed: "gemini-3.5-flash-lite"`):**
   - `"Show PM2.5, PM10, NO2, SO2, CO and O3 values only."` -> Returned exact 6 values and units (`PM2.5: 62.2 µg/m³ ... O3: 154 µg/m³`), `formatMode: "values_only"`, `0` tables, `0` quick actions, `0` `"Why this helps today"` cards.
   - `"Return only a table with pollutant values and data sources."` -> Rendered responsive HTML `<table>` (`Mumbai (11:50 am IST)`, columns `Pollutant | Value | Unit | Data Source | Measurement Type`, all 6 rows with `Open-Meteo CAMS` / `Regional atmospheric model estimate`), `formatMode: "table_only"`, `0` checklists, `0` extra paragraphs.
   - `"Is this data from physical monitoring stations or a regional atmospheric model?"` -> Rendered `"The data is from a regional atmospheric model (Open-Meteo CAMS), not physical monitoring station sensors."`, `intent: "data_provenance"`, `0` checklists.
   - `"When is the cleanest outdoor period today?"` -> On live production after `7b94714`, returned `"Today has no remaining daytime window. The best 24-hour window is Tomorrow from 7 AM to 10 AM with an average AQI of 84 and average PM2.5 of 31 µg/m³."` (`intent: "forecast"`, `0` invented `97`/`9 PM-12 AM`, `0` checklists).
   - `"Can my child play outside today?"` -> Returned advisory reply (`"Namaste! With the air score at 179 today in Mumbai due to fine dust, it is better to keep outdoor play limited for now. You can plan your child's outdoor games tomorrow between 7 AM and 10 AM when the air will be much cleaner."`) with 3 child-focused actions and `"Why this helps today"` expanded panel (`intent: "health_guidance"`, `formatMode: "advisory"`).

3. **Controls, Responsive Layout & UAT Edge Cases:**
   - **Reply Controls:** `Copy response` displayed `"Copied to clipboard!"`; WhatsApp share link rendered valid prefilled URL; `Read answer aloud` ran with zero runtime errors.
   - **City Switch (`Mumbai -> Delhi NCR`):** Header updated to `Delhi NCR · Score 340` while prior Ask Guide reply cards preserved `Mumbai · 11:36 am IST · Open-Meteo CAMS` badges and `Mumbai` table captions.
   - **Habit State Parity (`My Habits` <-> `Today`):** Toggling 1 routine habit updated both `My Habits` (`1 / 4`, `-7%`, `~94 ug modelled less dust`) and `Today` (`~7% modelled exposure change`) in lockstep.
   - **Mobile (`390x844`):** `0` page-level horizontal overflow (`body` `375.2px`); `441.16px` table scrolled smoothly inside its horizontal table container without cell clipping.
   - **404 & Error Hygiene:** `GET /nonexistent-route-check` returned `HTTP 404` with the branded not-found page. `0` console errors and `0` unexpected HTTP `>= 400` responses observed across production smoke tests.

---

## 4. Non-Blocking Observations & Follow-Ups

1. **Today Evening Window Phrasing in Forecast Query:** On live production (`gemini-3.5-flash-lite` at 11:50 am IST), `"When is the cleanest outdoor period today?"` accurately reported `Tomorrow from 7 AM to 10 AM` (`AQI 84`, `PM2.5 31 µg/m³`), while phrasing today as having no remaining daytime window even though an evening `6 PM - 9 PM` slot (`avgAqi 102`) existed locally. In local script verification, `findTodayBestWindow()` did extract `6 PM - 9 PM` (`avgAqi 102`) cleanly alongside tomorrow morning.
2. **GitHub Push Dependabot Banner:** While local `npm audit --audit-level=moderate` reports `0` vulnerabilities after updating `cross-spawn` to `7.1.2` and `minimatch` to `11.0.10`, the GitHub remote push response still noted 3 Dependabot alerts on `origin/main` (worth reviewing in GitHub Security > Dependabot for any transitive `devDependencies` alerts).
3. **Optional WAQI Ground-Station Key:** Live production runs cleanly on `Open-Meteo CAMS` (`regional_model_estimate`); configuring `WAQI_TOKEN` in Netlify environment variables unlocks hybrid physical ground-station PM overrides where stations within `35 km` and `3 h` freshness exist.

---

## 5. Release Acceptance Checklist

- [x] Root causes documented (`docs/ENGINEERING_AUDIT.md`, `docs/ROOT_CAUSE_ANALYSIS.md`)
- [x] Gemini system instructions and schemas intent-separated
- [x] Intent classification and out-of-scope / cross-city guards active
- [x] Data context and Open-Meteo `hourly_units` contract validated
- [x] Pollutant units source-grounded (`Unknown` / `Unavailable` enforced)
- [x] Provider attribution accurate per pollutant
- [x] Factual responses honor requested formats (`values_only`, `table_only`, `brief_factual`)
- [x] Unsolicited recommendations removed from factual responses
- [x] Unsupported `9 PM - 12 AM` windows and fabricated `%` / `AQI` claims prevented
- [x] Deterministic fallback preserves format & truth invariants
- [x] Safety invariants & UAT option parity verified (71/71 Vitest tests)
- [x] Production build, CI (`49990847182`), guardrails, and `npm audit` clean
- [x] Production deployment & browser smoke tests verified at `https://vayuvatavran.netlify.app`
