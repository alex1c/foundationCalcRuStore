# Architecture

ForestMusic calculators keep a strict layering so niche formulas never leak into
shared shell code.

```
UI (Expo Router screens)
  → feature input parse (draft strings)
  → domain calculate (pure TS)
  → feature presenter → PresentedResult + ExportReport
  → shared result UI / Share / PDF
Services (analytics, ads, sharing) sit beside UI — never inside domain.
```

## Layers

| Layer | Location | Rules |
|-------|----------|-------|
| Domain | `src/domain/<product>` | Pure TS. No React, Expo, i18n, ads. |
| Units | `src/units` | Decimal parse / length helpers. No product formulas. |
| Presentation contract | `src/presentation` | `PresentedResult` only. |
| Export contract | `src/export` | `ExportReport` + formatters. No formulas. |
| Feature | `src/features/<product>` | Form, presenter, screen, optional viz. |
| UI primitives | `src/ui` | Reusable calculator chrome. |
| Services | `src/services` | Ads / analytics / share adapters. |
| Config | `src/config` | Identity, ads, env. |

## Contracts

### PresentedResult

`domain result → presenter → PresentedResult → CalculationResult`

### ExportReport

`presenter → ExportReport → formatExportTextReport / formatExportPdfHtml → ShareService`

Share and PDF must never recalculate.

### Visualization

Optional `ReactNode` slot. Each product owns its drawing. No shared canvas engine.

## Ads & analytics

UI uses `getAdService()` / `getAnalyticsService()` only.
Native SDKs stay behind adapters (`Safe*` wrappers fail open).
