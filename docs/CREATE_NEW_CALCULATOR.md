# Create a new ForestMusic calculator

Goal: a simple niche calculator should reach Android MVP in **hours**, not days.

**Foundation version:** 1.0.0

## Workflow

1. **Copy / clone this template** into a new folder and create a new git remote.
   On Windows, prefer a **short path** (e.g. `D:\apps\myCalculator`). Long paths
   can break CMake / native Android builds. A temporary junction is OK for
   diagnosis only — never hard-code it into the project.
2. **Replace identity** — follow [APP_IDENTITY_CHECKLIST.md](./APP_IDENTITY_CHECKLIST.md).
3. **Replace stub domain** — delete/rename `src/domain/stub` → `src/domain/<product>`.
4. **Replace stub feature** — `src/features/stub` → form parse, presenter, screen.
5. **Add product strings** — rewrite `src/i18n` catalogs (keep Russian plurals helper).
6. **Optional visualization** — pass a node into `VisualizationSlot` / `CalculationResult.visualization`.
7. **Wire ExportReport** — presenter builds share/PDF DTO (no math in export layer).
8. **Write acceptance tests** — domain + parse + presenter smoke.
9. **Run gates:** `npm run validate` then `npx expo-doctor`.
10. **Android smoke** — `npm run android` (dev client).
11. **Share / PDF smoke** — calculate → Share sheet → text + PDF.
12. **Configure analytics / ads** — local `.env` from `.env.example` (no secrets in git).
13. **Release checklist** — [RUSTORE_RELEASE.md](./RUSTORE_RELEASE.md) + listing + privacy.

## Files normally modified for a new calculator

### Always

| Area | Paths |
|------|-------|
| Identity | `app.config.ts`, `app.json`, `package.json`, `src/config/app-config.ts` |
| Icons / splash | `assets/*` |
| Domain | `src/domain/<product>/**` |
| Feature | `src/features/<product>/**` (input, presenter, screen, optional viz) |
| Route | `src/app/index.tsx` |
| i18n | `src/i18n/types.ts`, `locales/ru.ts`, `locales/en.ts` |
| Docs | privacy, RuStore listing, product spec (new) |
| Tests | domain + feature acceptance |

### Usually unchanged (foundation)

| Area | Paths |
|------|-------|
| Decimal input | `src/units/parse-decimal-input.ts`, `decimal-input-text.ts`, `ui/inputs/*` |
| Result shell | `src/presentation/`, `src/ui/result/*`, `ui/explanation/*` |
| Share / PDF | `src/export/*`, `src/services/sharing/*`, `ShareExportSheet` |
| Analytics | `src/services/analytics/*` (extend taxonomy only if needed) |
| Ads | `src/services/ads/*`, `src/config/ads-config.ts` |
| Release scripts | `scripts/*`, `credentials/*` |

If your “new calculator” list still includes rebuilding decimal input, result shell,
Share, PDF, analytics, ads, or Android release scripts — the foundation is incomplete;
fix the template first.

## Suggested first commit message after cloning

```
chore: bootstrap <Product Name> from ForestMusic Calculator Foundation 1.0.0
```

Record foundation version in product docs / ADR so drift is visible later.
