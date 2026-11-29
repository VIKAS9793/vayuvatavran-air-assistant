# VayuVatavran Decisions

## DEC-001 - Provider-independent recommendation safety

**Date:** 2026-11-29

AI prose cannot lower the safety level implied by CPCB band, household vulnerability, or data freshness. Invalid generated output is discarded and replaced with deterministic local guidance.

## DEC-002 - Server-side assistant telemetry rehydration

**Date:** 2026-11-29

The assistant endpoint accepts city identity rather than a full assessment. This prevents stale or tampered browser values from becoming model context while retaining a small request payload.

## DEC-003 - Process-local rate limiting

**Date:** 2026-11-29

No external shared limiter is introduced. Environment-driven limits and `Retry-After` metadata are implemented locally. Distributed deployments must treat this as a best-effort control and add a shared store before relying on it for enforcement.

## DEC-004 - No offline current-AQI claim

**Date:** 2026-11-29

Installability metadata is added without a service worker. Stale telemetry remains explicitly stale and is never presented as current.

## DEC-005 - Responsive card density follows available width

**Date:** 2026-11-29

The workspace uses CSS container queries and intrinsic `auto-fit/minmax` grids. The assistant docks only when the content stage itself is at least 1220px wide; otherwise it stacks below the active view. Card grids choose columns from their actual container width, so navigation rails, assistant panes, localization, and page padding cannot force narrow cards.
