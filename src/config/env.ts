/**
 * Typed access to public environment variables.
 *
 * AppMetrica API key and Yandex ad unit IDs are client-embedded identifiers
 * (not private server secrets). Production defaults live in `production-ids.ts`;
 * `.env` / CI may override for staging.
 */
import { productionIds } from '@/config/production-ids'

function resolveAppMetricaKey(): string {
	const fromEnv = process.env.EXPO_PUBLIC_APPMETRICA_API_KEY ?? ''
	if (fromEnv.trim().length > 0) {
		return fromEnv
	}
	if (!__DEV__) {
		return productionIds.appMetricaApiKey
	}
	return ''
}

export const env = {
	/**
	 * When true, the DevAnalyticsService logs events to the console.
	 * Defaults to true in `__DEV__`.
	 */
	analyticsDevMode:
		process.env.EXPO_PUBLIC_ANALYTICS_DEV_MODE === 'true' ||
		__DEV__,

	/**
	 * AppMetrica application API key from the AppMetrica console.
	 * Empty / placeholder in dev → DevAnalyticsService (no native activate).
	 */
	appMetricaApiKey: resolveAppMetricaKey(),

	/**
	 * Production Yandex banner ad unit (R-M-…).
	 * Ignored in `__DEV__` — demo-banner-yandex is used instead.
	 */
	yandexAdsBannerUnitId:
		process.env.EXPO_PUBLIC_YANDEX_ADS_BANNER_UNIT_ID ??
		process.env.EXPO_PUBLIC_YANDEX_BANNER_BLOCK_ID ??
		'',

	/**
	 * Production Yandex interstitial ad unit (R-M-…).
	 * Ignored in `__DEV__` — demo-interstitial-yandex is used instead.
	 */
	yandexAdsInterstitialUnitId:
		process.env.EXPO_PUBLIC_YANDEX_ADS_INTERSTITIAL_UNIT_ID ??
		process.env.EXPO_PUBLIC_YANDEX_INTERSTITIAL_BLOCK_ID ??
		'',

	/**
	 * Production Yandex rewarded ad unit (R-M-…).
	 * Ignored in `__DEV__` — demo-rewarded-yandex is used instead.
	 */
	yandexAdsRewardedUnitId:
		process.env.EXPO_PUBLIC_YANDEX_ADS_REWARDED_UNIT_ID ??
		process.env.EXPO_PUBLIC_YANDEX_REWARDED_BLOCK_ID ??
		'',
} as const
