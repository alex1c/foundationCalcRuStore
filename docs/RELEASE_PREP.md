# Release preparation — Калькулятор фундамента

Phase 6 release-candidate checklist. **Do not store passwords or keystore secrets here.**

## App identity

| Field | Value |
|-------|-------|
| App name | Калькулятор фундамента |
| Android package | `com.calculatorplatform.foundation` |
| versionName | `1.0.1` |
| versionCode | `2` |
| Foundation stamp | `1.0.0` |

## AppMetrica

| Item | Status |
|------|--------|
| SDK | `@appmetrica/react-native-analytics` via `AnalyticsService` |
| Production key location | `src/config/production-ids.ts` (override via `EXPO_PUBLIC_APPMETRICA_API_KEY`) |
| Init | Once in `initializeAppServices()` (`src/services/index.ts`) |
| Failure behavior | `SafeAnalyticsService` — never blocks startup or calculations |

## Yandex Mobile Ads

| Item | Value |
|------|-------|
| SDK | `yandex-mobile-ads` via `AdService` |
| Banner block | `R-M-19830916-1` (`production-ids.ts` / env override) |
| Interstitial block | `R-M-19830916-2` |
| Dev/test | Official demo units in `__DEV__` / Jest |
| Banner placement | `result_banner` on calculator after result (one slot per screen) |
| Interstitial policy | ≥3 successful calcs/session, 5 min cooldown, max 1/session, never during sensitive flows |
| Failure behavior | Fail-open; no user-facing error modals for ad load/show |

## Production config

| Item | Status |
|------|--------|
| `APP_VARIANT=production` prebuild | Omits `expo-dev-client`, blocks `SYSTEM_ALERT_WINDOW` |
| Dev Client Tools menu | Not in production variant |
| Production IDs in git | Embedded in `production-ids.ts` (application config, not server secrets) |

## Permissions (production expectation)

- Internet / network state — expected from ads & analytics SDKs
- No `SYSTEM_ALERT_WINDOW` in production AAB (blocked in `app.config.ts`)
- No broad external storage — backup/share via system picker & cache
- SQLite — local app storage only

## Privacy / legal

| Item | Status |
|------|--------|
| `docs/privacy.html` | Prepared (Russian, AppMetrica + Ads disclosure) |
| Public HTTPS URL | **Pending** — enable GitHub Pages or other hosting; set `appConfig.privacyPolicyUrl` |
| In-app About | Settings → О приложении (version, privacy link structure, disclaimer) |
| Support email | **Pending** — set `appConfig.supportEmail` before RuStore listing |

## Icon / splash

| Asset | Status |
|-------|--------|
| `assets/icon.png` | Present (tracked in git) |
| Adaptive icons | `android-icon-foreground/background/monochrome.png` |
| Splash | `assets/splash-icon.png`, `#F4F7F5` background |
| RuStore marketing icon | **Not prepared in Phase 6** (see `APP_IDENTITY_CHECKLIST.md`) |

## Screenshots

| Item | Status |
|------|--------|
| Phase 5 acceptance | `docs/screenshots/phase-5/` |
| RuStore store screenshots | **User action** — final marketing set not captured in Phase 6 |

## Signing / AAB

| Item | Status |
|------|--------|
| Keystore | **User action** — `credentials/keystore.properties.example` |
| Production AAB | **Not built in Phase 6** — awaiting final Codex release audit |
| `apply:release-signing` / `verify:release-signing` | Scripts ready; run before bundle |

## Validation (Phase 6)

Run before release audit:

```bash
npm run validate
npx expo-doctor
```

Native dev client rebuild if `yandex-mobile-ads` / AppMetrica native config changed:

```powershell
npm run prebuild:android
# gradlew assembleDebug + device smoke
```

## Manual smoke (remaining before store upload)

- [ ] Strip fixture 36 m × 400 × 1500, 10% → **23.76 m³** on production-oriented build
- [ ] Banner visible below result, not blocking Calculate
- [ ] Interstitial not on first calculation; result visible before any interstitial
- [ ] Save / History / reopen after force-stop
- [ ] Share text + PDF without interstitial interruption
- [ ] Backup export + restore confirmation without ads
- [ ] Merged production manifest / AAB permission audit (post-prebuild)

## Known intentional limitations

- Estimates only — not structural engineering certification
- Circular column ties not calculated (disclosed in UI)
- Commercial rebar length is purchase equivalent, not cutting optimizer
- No cloud sync, accounts, or push notifications
- History banner omitted in V1
- Rewarded ad plumbing exists but is not a product monetization surface in V1

## Remaining user actions

1. Set `appConfig.supportEmail` and RuStore support contact
2. Publish `docs/privacy.html` to HTTPS; set `appConfig.privacyPolicyUrl`
3. Configure production keystore (`credentials/`)
4. Fill `docs/RUSTORE_LISTING.md`
5. Capture final RuStore screenshots
6. Build signed production AAB after Codex release audit
7. Upload to RuStore and complete moderation
