# VayuVatavran Data Contracts

## `DataProvenance`

Defined in `src/types/dataProvenance.ts`.

- `kind`: `measured`, `model_estimate`, `forecast`, `cached`, `stale`, or `unavailable`.
- `freshness`: `fresh`, `stale`, or `unavailable`.
- `provider`: human-readable provider chain.
- `observedAtIso`, `forecastRunAtIso`, `fetchedAtIso`: optional ISO timestamps.
- `ageMinutes`: optional cache or observation age.
- `locationResolution`: `station`, `coordinate_model`, `city_model`, or `unknown`.
- `limitations`: user-visible caveats.

## `AirQualityAssessment`

- `pollutants` values are `number | null`. Missing provider values are never converted to zero.
- `weather` values are nullable and `inversionRisk` may be `unknown`.
- `hourly24h` values are nullable per slot.
- `bestWindow` is `CleanAirWindow | null`. It is null when fewer than three complete slots are available.
- `provenance` describes the freshest available source and must be shown near actionable telemetry.

## `/api/assistant` request

The request accepts:

```text
city: CityLocation
profile: general | kids | asthma | elderly | commuter
language: en | hi
question?: string
audio?: { mimeType, dataBase64, durationMs? }
```

It intentionally does not accept a browser-supplied `AirQualityAssessment`. The route rehydrates telemetry server-side.

## `AssistantStructuredResponse`

Responses include `guidanceLevel` and `safetyValidated`. The guidance level is one of `routine`, `timed_window`, `limit_exertion`, or `indoors`. A response must pass deterministic policy validation before it is returned as Gemini output.
