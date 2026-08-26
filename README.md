# ForestMusic — Калькулятор фундамента

**Created from ForestMusic Calculator Foundation 1.0.0**

RuStore-first Android app: estimate concrete, reinforcement, and formwork for strip, slab, and column foundations.

Package: `com.calculatorplatform.foundation`

## Quick start

```powershell
cd D:\petProject\foundationCalcRuStore
npm install
npm run validate
npm start
```

Android development build (when SDK is configured):

```powershell
$env:JAVA_HOME = "<path-to-jdk-17>"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"
npm run android
```

## Phase status

| Phase | Status |
|-------|--------|
| 0 — Bootstrap from template | Done |
| 1 — Domain calculation engine | Done |
| Later — full UI, ads prod, listing | Not started |

## Identity

| Field | Value |
|-------|--------|
| Display name | Калькулятор фундамента |
| Android package | `com.calculatorplatform.foundation` |
| Slug / productId | `foundation-calculator` |

## Validation

```bash
npm run check:identity
npm run lint
npm run typecheck
npm test
npm run validate
```

## Architecture

- Domain: `src/domain/foundation` (pure TypeScript)
- Feature adapter: `src/features/foundation`
- Shell (ads/analytics/export/units): inherited from Foundation 1.0.0

See `docs/FOUNDATION_PRODUCT_SPEC.md` and `docs/DECISIONS.md`.
