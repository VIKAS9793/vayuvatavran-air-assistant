# VayuVatavran Bug Register

Entries are append-only.

## BUG-001 - Missing forecast values were treated as measured zeroes

**Date:** 2026-11-29
**Symptom:** Missing provider values could become zero-like readings, allowing a clean-air window or exposure estimate to be shown without complete inputs.
**Root Cause:** Telemetry normalization used a numeric zero fallback and window calculations assumed every slot was complete.
**Fix:** Preserve missing readings as null, filter incomplete slots, and return null for incomplete clean-air windows and exposure estimates.
**Prevention Rule:** Nullable provider values must remain nullable through scoring, UI, and assistant prompt construction.
**Files Changed:** `src/services/openMeteo.ts`, `src/types/airQuality.ts`, `src/utils/impactMath.ts`, `src/utils/chartGeometry.ts`.

## BUG-002 - Assistant trusted browser telemetry

**Date:** 2026-11-29
**Symptom:** A client could submit an assessment that did not match the server's latest telemetry.
**Root Cause:** `/api/assistant` accepted the full assessment object from the browser.
**Fix:** The endpoint now accepts city identity and rehydrates telemetry server-side before invoking the assistant.
**Prevention Rule:** Provider telemetry and provenance are server-authoritative request context.
**Files Changed:** `src/app/api/assistant/route.ts`, `src/hooks/useAirQualityWorkspace.ts`.

## BUG-003 - Desktop assistant dock compressed primary content

**Date:** 2026-11-29
**Symptom:** At 1280px, Today action cards, the impact summary, and My Habits panels were cramped, with text wrapping into narrow vertical columns and appearing cropped.
**Root Cause:** A fixed 370px assistant dock was enabled beside a 256px navigation rail, leaving a 559px main pane. Child views then applied independent viewport breakpoints and split that already narrow pane again.
**Fix:** The workspace now uses a container-query stage. The assistant stacks until the stage has enough width, and child grids use intrinsic minimum card widths with `auto-fit`.
**Prevention Rule:** Responsive decisions must be based on the component's available container width, not only the browser viewport width.
**Files Changed:** `src/components/m3e/NavigationShell.tsx`, `src/styles/globals.css`, `src/components/vayuvatavran/TodayPulseView.tsx`, `src/components/vayuvatavran/TriageStepGrid.tsx`, `src/components/vayuvatavran/ImpactLedgerView.tsx`, `src/components/vayuvatavran/ImpactStatCards.tsx`.
