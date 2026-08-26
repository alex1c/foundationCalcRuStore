# Калькулятор фундамента (Foundation Calculator)

> **Source of truth for AI agents and developers.** Read this before substantial work.

## What this is

ForestMusic niche Android calculator for foundation material estimates
(RuStore-first).

**Created from ForestMusic Calculator Foundation:** `1.0.0`

Package: `com.calculatorplatform.foundation`

## Tech stack

| Layer | Choice |
|-------|--------|
| Runtime | Expo SDK 57, React Native 0.86, React 19 |
| Navigation | Expo Router (`src/app/`) |
| Target | Android-first, Development Build (not Expo Go) |
| Language | TypeScript (strict) |
| Tests | Jest |
| Lint | ESLint (eslint-config-expo) |

## Architecture rules

1. **UI** must not import Yandex/AppMetrica/native ad SDKs directly.
2. **Domain** lives in `src/domain/foundation` — pure TypeScript, no React/Expo.
3. **Ads** go through `AdService` (`src/services/ads/`).
4. **Analytics** go through `AnalyticsService` (`src/services/analytics/`).
5. **User-facing strings** only via `src/i18n/`.
6. **Presentation:** domain → presenter → `PresentedResult` → shared result UI.
7. **Export:** presenter builds `ExportReport` → shared text/PDF formatters → Share service.
8. **No secrets** in git — `.env.example` + local `.env` (gitignored).

## Phase guidance

- Phase 0–1 focus: identity + domain engine + tests.
- Do not implement polished UI, history, PDF product polish, ads production, or store assets until those phases are requested.

## Do NOT

- Commit or push without explicit user instruction
- Put formulas inside React components
- Recalculate domain math inside Share/PDF layers
- Use kg/m³ reinforcement density as the primary algorithm
- Claim structural adequacy of reinforcement
- Inherit unnecessary `SYSTEM_ALERT_WINDOW` into production AABs

## Read next

| Document | Purpose |
|----------|---------|
| [docs/FOUNDATION_PRODUCT_SPEC.md](docs/FOUNDATION_PRODUCT_SPEC.md) | Product / calculation scope |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Material decisions |
| [docs/FOUNDATION_WEB_REFERENCE_AUDIT.md](docs/FOUNDATION_WEB_REFERENCE_AUDIT.md) | Website comparison |
| [docs/CREATE_NEW_CALCULATOR.md](docs/CREATE_NEW_CALCULATOR.md) | Template spawn guide (historical) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layer boundaries |

## Validation

```bash
npm install
npm run check:identity
npm run lint
npm run typecheck
npm test
```
