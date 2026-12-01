# VayuVatavran (`वायु-वातावरण`)
### GenAI Urban Air Quality Assistant: Material 3 Expressive + State-Machine Morphing UI

Built for **PromptWars: Virtual (Main Challenge 06: Urban Air Quality Assistant)** by Hack2skill & Google for Developers using **Google Antigravity** and **Google Gemini**.

* **Live Deployed App (Netlify):** [https://vayuvatavran.netlify.app](https://vayuvatavran.netlify.app)
* **Source Repository:** [https://github.com/VIKAS9793/vayuvatavran-air-assistant](https://github.com/VIKAS9793/vayuvatavran-air-assistant)
* **Participation Demo Video (2m 23s Walkthrough):** [https://youtu.be/Fc_DZVrPsv4](https://youtu.be/Fc_DZVrPsv4)

---

## 1. Chosen Vertical

**Environmental Health & Family Climate Resilience (Urban India)**

Severe winter smog and chilly morning/evening trapped haze across Indian cities (Mumbai, Delhi NCR, Lucknow, Kolkata, Bengaluru, and surrounding towns) expose families, infants, elderly caregivers, and daily commuters to hazardous `PM2.5` spikes. Raw AQI numbers alone rarely tell parents *when* to air out rooms, *when* to schedule a senior's walk, or *which low-cost indoor adjustments* meaningfully reduce dusty air breathed.

**VayuVatavran** (`वायु-वातावरण`) translates live atmospheric data into localized, household-specific routines, clean-air time windows, low-cost Indian indoor air tips, and transparent habit impact estimates in both **English and Hindi**.

---

## 2. Approach and Logic

1. **Deterministic Grounding First (Zero LLM Hallucinations on AQI/Math):**
   - Live hourly pollutant concentrations (`PM2.5`, `PM10`, `NO2`, `SO2`, `CO`, `O3`) and weather readings (wind speed, humidity, temperature) are fetched from **Open-Meteo Air Quality, Weather Forecast, and Geocoding APIs** (with optional `WAQI_TOKEN` ground-station cross-check and India-confined GPS reverse geocoding).
   - Official Indian **Central Pollution Control Board (CPCB) NAQI** piecewise linear interpolation (`src/utils/cpcbAqi.ts`) deterministically computes sub-indices, overall score, dominant pollutant, and category band (`Good` through `Severe`).
   - A 24-hour Clean-Air Window algorithm (`computeBestCleanAirWindow`) identifies the safest daytime window and calculates peak-vs-window exposure reduction percentage.
   - Commute `CO2` savings and indoor dust reductions are computed deterministically (`src/utils/impactMath.ts`).

2. **Grounded Google Gemini Orchestration (Text + 1-Tap Multimodal Voice):**
   - Verified local readings, CPCB results, Clean-Air Window hours, and the user's selected household profile (`General`, `Kids & Infants`, `Asthma / Sensitive`, `Elderly`, `Daily Commuter`) are sent server-side to **Google Gemini** (`@google/genai`, cascading cleanly across `gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-3.5-flash` -> `gemini-3.6-flash` -> `gemini-3.8-flash`) to generate plain-language, culturally grounded family guidance.
   - **Zero-Typing Indian Voice Query:** Less tech-savvy parents and elders can tap **"Ask by Voice / बोलकर पूछें"** and speak naturally in Indian English, Hindi, Hinglish, or Indian regional languages (`mr-IN`, `ta-IN`, `te-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`). A single multimodal Gemini call transcribes the spoken query, detects the spoken locale, answers in that same language, and auto-reads the reply aloud.
   - A client-side RMS silence gate + 12-second audio cap + 30-minute semantic cache + per-model cooldown circuit breaker + grounded deterministic local fallback guarantee `200 OK` resilience inside free-tier quotas.

3. **Material 3 Expressive (M3E) + Modular Architecture:**
   - Pure TypeScript FSMs (`src/machines/appStateMachine.ts`, `src/machines/voiceStateMachine.ts`) drive visual state transitions cleanly without boolean soup.
   - Focused component decomposition keeps application UI modules small and single-responsibility (`DesktopNavRail`, `TopContextHeader`, `MobileBottomNav`, `HeroHeaderActions`, `HeroScorePanel`, `TriageStepGrid`, `HouseholdImpactSummary`, `HourlySvgChart`, `AssistantTurnCard`, `AssistantVoiceBar`, `VoiceRecordingStage`, `WorkspaceTabContent`, `WorkspaceModalStack`) backed by a centralized typed localization dictionary (`src/i18n/messages.ts`) and semantic tokens (`src/styles/tokens.css`).
   - State changes trigger smooth **48-point SVG `MaterialShapes` morphing** (`Flower` -> `Clover4Leaf` -> `Cookie9Sided` -> `Cookie6Sided` -> `Cookie4Sided` -> `Burst8`) powered by a damped harmonic spring solver matching `MotionScheme.expressive()`.

---

## 3. How the Solution Works

```text
[Browser / Mobile / Tablet / Desktop UI]
   |  • Cold-load default: Mumbai (with India-confined GPS & City Search)
   |  • Adaptive Nav: Mobile DockedToolbar <-> Tablet/Desktop NavigationRail
   v
[Next.js App Router API Layer (Server-Side Only)]
   ├── GET /api/air-quality  ──> Open-Meteo + Reverse Geocode + Optional WAQI (15m TTL cache)
   │                             └──> Deterministic CPCB NAQI + Clean-Air Window Math
   └── POST /api/assistant   ──> Zod Schema + Origin CSRF Guard + Prompt Fence
                                 └──> Google Gemini (@google/genai) + Safe Fallback
```

### Core Views (One Dominant Objective per View)
1. **Today (`TodayPulseView`):** Big-visual morphing Hero Atmosphere Canvas (18 regional Indian city & state skyline silhouettes + interactive 6-band India scale + 1-tap Voice Question drawer + WhatsApp sharing & bilingual TTS read-aloud), tactile Household `ButtonGroup`, scrubbable 24-Hour Air Forecast, 3-Card Family Action Plan, and plain-language `"How this helps your family"`.
2. **Home Tips (`IndoorDefenseView`):** Live window-open/close directive synced to today's cleaner hours + low-cost Indian home tips (damp mopping vs. dry sweeping, kitchen exhaust, avoiding incense smoke on hazy days, budget room-fan air filter) with smooth spring-animated accordions and per-tip audio read-aloud.
3. **Ask Guide (`CompanionView` + `VoiceQuerySheet`):** Conversational Gemini assistant (persistent desktop right panel / full mobile tab + prominent Hero voice sheet) with direct `MediaRecorder` multimodal voice capture across Indian accents and regional languages (`en-IN`, `hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`), auto-spoken read-aloud replies, direct WhatsApp/clipboard sharing, and English/Hindi toggling.
4. **My Habits (`ImpactLedgerView`):** Daily air-smart checklist, Metro/shared ride counter, WhatsApp progress share, and transparent habit-based protection & pollution savings view.

---

## 4. Assumptions Made

* **Telemetry Source:** Open-Meteo provides Copernicus CAMS regional atmospheric estimates (augmented by nearest WAQI ground stations when `WAQI_TOKEN` is supplied).
* **Inhalation & Infiltration Estimates:** Resting indoor breathing rate is modeled at `0.45 m3/hr` and active outdoor exertion at `1.5 m3/hr`. Closing peak-smog windows, damp mopping, and kitchen exhaust are modeled as lowering indoor dust entry from `68%` to `42%`.
* **Commute Emissions:** Swapping one 12 km solo urban car/two-wheeler trip for Metro/bus/shared transit is modeled at `1.68 kg CO2` avoided per trip.
* **Medical Disclaimer:** Guidance is preventative everyday support, not a medical diagnosis.

---

## 5. Evaluation Focus Areas

| Dimension | Engineering Implementation |
| :--- | :--- |
| **Code Quality** | Next.js 16.4.6 App Router, React 19, strict TypeScript (`"strict": true`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, zero `any`, zero `!` assertions), SOLID/DRY/KISS/YAGNI decomposition (`<= 130` lines/function, `complexity <= 14`, `max-depth <= 3`), centralized typed i18n dictionary (`src/i18n/messages.ts`), App Router `error.tsx`/`loading.tsx`/`not-found.tsx` boundaries, Prettier + zero-warning ESLint enforcement, and GitHub Actions CI. |
| **Security** | `GEMINI_API_KEY` and `WAQI_TOKEN` isolated server-side with redacted `logServerError`; zero `NEXT_PUBLIC_` secret exposure; runtime **Zod** validation on API inputs and `@google/genai` JSON outputs; `413` bounded request size guard (`700 KB`) & bounded rate-limit map; same-origin `POST /api/assistant` CSRF checks; `<<<USER_INPUT>>>` prompt-injection fencing; strict COOP/CORP + production CSP (`dangerouslyAllowSVG: false`). |
| **Efficiency** | Shared `TtlBoundedCache` (15-minute Open-Meteo & geocoding cache, 30-minute semantic AI cache); pooled `@google/genai` client reuse; self-hosted `@fontsource-variable` fonts & `material-symbols` with zero build-time external font fetches; pure SVG geometry calculations (`chartGeometry.ts`). |
| **Testing** | Automated **Vitest** suite (`src/__tests__/`) verifying CPCB breakpoints, impact formulas, `TtlBoundedCache` eviction, `computeBestCleanAirWindow`, `inferLandmarkKey` rule precedence, 48-point SVG shape interpolation, spring convergence, FSM transitions, voice guardrails, bilingual message parity, Zod Gemini output validation, `computeHourlyChartGeometry`, and full App Router API integration tests (`/api/health`, `/api/air-quality`, `/api/assistant`). |
| **Accessibility** | Light & Dark semantic M3E tokens (`>= 4.5:1` contrast); dynamic `<html lang>` sync (`en`/`hi`); Skip Navigation link (`#main-content`); modal focus restoration & body scroll lock; SVG `<title>`/`<desc>` + `aria-valuetext` slider announcements; color-independent CPCB status chips; `aria-live="polite"` announcements; Web Speech voice & read-aloud support; `@media (prefers-reduced-motion: reduce)` spring collapse. |

---

## 6. Setup & Local Run Instructions

### Prerequisites
* Node.js `>= 22.x` (Node 24 LTS recommended)
* Optional: A Google AI Studio key (`GEMINI_API_KEY`) for live Gemini answers, plus optional `WAQI_TOKEN` and `NEXT_PUBLIC_INTRO_VIDEO_ID` (defaults to the project 15s explainer video).

### Installation & Configuration
1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Add your server-side Gemini key in `.env`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

### Verify & Run
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run dev
```
Open `http://localhost:3000` in your browser, or visit the live deployment at [https://vayuvatavran.netlify.app](https://vayuvatavran.netlify.app).

---

## 7. Author & License

* **Author:** VIKAS SAHANI ([GitHub: VIKAS9793](https://github.com/VIKAS9793) | [LinkedIn](https://www.linkedin.com/in/vikas-sahani-727420358/))
* **Repository Assets:** [Hero Family](https://raw.githubusercontent.com/VIKAS9793/vayuvatavran-air-assistant/main/public/images/hero-indian-family.jpg) | [Indoor Air Guide](https://raw.githubusercontent.com/VIKAS9793/vayuvatavran-air-assistant/main/public/images/indoor-cozy-home.jpg) | [Commute Walk](https://raw.githubusercontent.com/VIKAS9793/vayuvatavran-air-assistant/main/public/images/commute-metro-walk.jpg) | [Daily Checklist](https://raw.githubusercontent.com/VIKAS9793/vayuvatavran-air-assistant/main/public/images/routine-checklist-character.jpg)
* **License:** Released under the [MIT License](https://github.com/VIKAS9793/vayuvatavran-air-assistant/blob/main/LICENSE) (c) 2026 VIKAS SAHANI.
