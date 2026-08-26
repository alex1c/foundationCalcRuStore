# Credentials (template)

**Never commit** real keystores, `keystore.properties`, or passwords.

`credentials/keystore.properties` is gitignored. Only
`keystore.properties.example` belongs in git.

## Per-product keystore

Each calculator product needs its **own** signing identity. Do not reuse
Wallpaper or Tile keystores for a new package name.

Suggested local (outside repo) layout:

| Item | Example |
|------|---------|
| Keystore file | `%USERPROFILE%\secure\calculator-platform\<product>-release.jks` |
| Alias | `<product>` |
| Package | your `applicationId` (not `com.calculatorplatform.template`) |

Generate:

```powershell
keytool -genkeypair -v -storetype PKCS12 `
  -keystore "$env:USERPROFILE\secure\calculator-platform\<product>-release.jks" `
  -alias <product> `
  -keyalg RSA -keysize 2048 -validity 10000
```

Copy `keystore.properties.example` → `keystore.properties` and fill absolute
`storeFile` paths. Then:

```bash
npm run apply:release-signing
npm run verify:release-signing
```

See `docs/RUSTORE_RELEASE.md` for AAB / RuStore certificate steps.
