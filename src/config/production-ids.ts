/**
 * ForestMusic Foundation Calculator — production client identifiers.
 *
 * Embedded application configuration (not private server secrets).
 * Local `.env` / CI may override via `env.ts` for staging or rotation.
 *
 * Do not log these values in product code.
 */
export const productionIds = {
	/** AppMetrica application API key. */
	appMetricaApiKey: '0947256b-ce53-4adc-9f96-127ed783be5f',

	/** Yandex Mobile Ads banner block. */
	yandexBannerUnitId: 'R-M-19830916-1',

	/** Yandex Mobile Ads interstitial block. */
	yandexInterstitialUnitId: 'R-M-19830916-2',
} as const
