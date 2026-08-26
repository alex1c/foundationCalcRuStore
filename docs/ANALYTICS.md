# Analytics foundation

AppMetrica behind `AnalyticsService` with Safe / Noop / Dev adapters.

## Baseline events

- `app_open`
- `calculator_opened`
- `calculation_completed`
- `calculation_failed`
- `explanation_opened`
- `result_shared`
- `report_exported`

Plus categorical ad lifecycle events for banner/rewarded placements.

## Rules

- No exact dimensions / free text in event params.
- No production API keys in git (`.env.example` placeholder only).
- Avoid event spam; product-specific events are added per app.

See `src/services/analytics/event-taxonomy.ts`.
