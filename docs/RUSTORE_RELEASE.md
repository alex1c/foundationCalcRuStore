# RuStore release checklist (template)

## Before production prebuild

- [ ] [APP_IDENTITY_CHECKLIST.md](./APP_IDENTITY_CHECKLIST.md) completed
- [ ] `FOUNDATION_RELEASE_CHECK=1 npm run check:identity` passes
- [ ] `version` / `versionCode` bumped intentionally
- [ ] Privacy URL live (HTTPS)
- [ ] Analytics / ads production IDs only in CI secrets or local `.env` (not git)
- [ ] Keystore ready for **this** package (`credentials/README.md`)

## Build

```powershell
$env:APP_VARIANT = "production"
npm run prebuild:android:production
npm run apply:release-signing
npm run verify:release-signing
# then Gradle bundleRelease / assembleRelease from generated android/
```

## Verify AAB

- [ ] Package / applicationId matches product
- [ ] versionName / versionCode match listing
- [ ] Signing certificate matches RuStore-registered upload/app signing key
- [ ] Manifest permission audit (no unexpected permissions)

## Listing / disclosure

- [ ] [RUSTORE_LISTING.md](./RUSTORE_LISTING.md) filled for this product
- [ ] Ads disclosure
- [ ] Analytics disclosure
- [ ] Screenshots (launcher ≠ store icon ≠ splash)
- [ ] Release report notes (what changed, foundation version)

## After upload

- [ ] Smoke on a real device build from the uploaded artifact when possible
- [ ] Restore dev autolinking for local work: `npm run restore:dev-autolinking`
