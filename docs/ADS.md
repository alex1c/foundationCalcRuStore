# Ads foundation

Yandex Mobile Ads behind `AdService`.

## Placements

- `RESULT_BANNER` / `result_banner`
- `FOOTER_BANNER` / `footer_banner`

Production unit IDs come only from env / config (`EXPO_PUBLIC_YANDEX_ADS_*`).
In `__DEV__` / Jest the app uses official Yandex demo units.

## Rules

- Calculator must work if ads fail to load (fail-open).
- Do not put ads inside domain calculation.
- UI never imports `yandex-mobile-ads` directly — use `ResultBanner` from `src/services/ads`.

See `.env.example` and `src/config/ads-config.ts`.
