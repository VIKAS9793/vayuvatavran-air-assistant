# VayuVatavran Architecture Context

**Last updated:** 2026-11-29

## Product layers

- Layer 1 intake: city selection, voice capture, text questions, and household profile selection.
- Layer 2 data: Open-Meteo regional model feeds and optional WAQI station observations are normalized by `src/services/openMeteo.ts`.
- Layer 2 scoring: CPCB NAQI calculation remains in `src/utils/cpcbAqi.ts` and does not call Gemini.
- Layer 2 NLP: `src/services/geminiAssistant.ts` produces structured advice only after receiving server-authoritative telemetry.
- Layer 3 dashboard: React components render read-only telemetry, recommendations, provenance, and user habits.
- Functions and API routes: `src/app/api/` validates requests, fetches data, and delegates. Business rules stay in services and utilities.

## Provenance and freshness

Every new assessment produced by the telemetry service includes `DataProvenance`. The contract distinguishes measured station data, model estimates, forecast values, cached data, stale fallback, and unavailable values. Nullable pollutant and weather values are preserved through the scoring boundary. A clean-air window is `null` unless at least three complete forecast slots exist.

## Assistant safety boundary

The browser submits city identity, profile, language, and user intent to `/api/assistant`. The route fetches telemetry again and passes that result to the assistant service. The browser cannot override AQI, pollutants, weather, provenance, or forecast windows in the AI prompt.

Generated guidance is validated by `src/utils/recommendationSafety.ts`. The policy uses CPCB band, profile, activity, and freshness. Invalid or contradictory model output falls back to deterministic localized guidance.

## Runtime configuration

Server-only limits, cache TTLs, model cascade, payload caps, timeout, and retry count are read by `src/config/server.ts`. Rate limiting is deliberately process-local. This is suitable for a single serverless instance but is not a distributed abuse-prevention mechanism.

## Delivery and metadata

Next image optimization is enabled. Responsive WebP and AVIF derivatives live beside the source JPGs in `public/images/`. The hero illustration is priority loaded; secondary illustrations are lazy loaded. `manifest.ts`, `robots.ts`, `sitemap.ts`, icons, and the generated Open Graph image provide installability and share metadata without claiming offline current-AQI support.

## Localization loading

English is the default-loaded dictionary. Hindi is kept in a separate locale module and loaded on demand through `src/i18n/messages.ts`; the app refreshes after the selected dictionary is available. Regional speech locales remain request metadata rather than UI dictionaries.
