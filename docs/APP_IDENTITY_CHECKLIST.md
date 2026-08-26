# App identity checklist

Every new ForestMusic calculator must replace template identity before store
submission. **Do not ship placeholders.**

## Icons are not interchangeable

| Asset | Purpose | Typical path |
|-------|---------|--------------|
| **Launcher icon** | Expo `icon` — general app icon reference | `assets/icon.png` |
| **Adaptive icon** | Android adaptive foreground / background / monochrome | `assets/android-icon-*.png` |
| **Splash** | Boot splash image wired through the `expo-splash-screen` config plugin; replace image and background deliberately | `assets/splash-icon.png` |
| **RuStore store icon** | Store listing artwork (often 512×512) — uploaded in RuStore Console, **not** the same file as adaptive foreground | release assets / Console |

**Rule:** launcher icon ≠ adaptive icon ≠ splash ≠ RuStore store icon.
Update each deliberately. Reusing one PNG for all four is a common shipping bug.

## Must replace / verify

- [ ] Display name (`app.config.ts` `name`, i18n `app.title`)
- [ ] Android `applicationId` / package (`app.config.ts` `android.package`, `ios.bundleIdentifier`)
- [ ] Slug / product ID (`app.config.ts` `slug`, `src/config/app-config.ts` `productId`)
- [ ] URL scheme (`app.config.ts` `scheme`)
- [ ] `version` / `versionName` and Android `versionCode`
- [ ] Launcher icon
- [ ] Adaptive icon (foreground, background, monochrome)
- [ ] Splash image + splash background color
- [ ] Support / contact metadata in privacy docs
- [ ] Privacy policy URL (hosted HTTPS)
- [ ] RuStore store icon (Console)
- [ ] Screenshots (phone; tablet if claimed)
- [ ] Analytics / ads env values (local `.env`, never committed production secrets)
- [ ] Keystore alias / package match for **this** product (never reuse Wallpaper/Tile keys by accident)

## Validation

```bash
# Blocks Wallpaper / Tile package leftovers (always)
npm run check:identity

# Blocks remaining template placeholders before store upload
FOUNDATION_RELEASE_CHECK=1 npm run check:identity
```

## Source of truth files

| Concern | File(s) |
|---------|---------|
| Expo identity | `app.config.ts` (preferred), keep `app.json` in sync |
| Product constants | `src/config/app-config.ts` |
| npm package name | `package.json` `name` |
| Strings | `src/i18n/locales/ru.ts`, `en.ts` |
| Foundation stamp | `FOUNDATION_VERSION` in `app-config.ts` / `extra.foundationVersion` |
