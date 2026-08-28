/**
 * ForestMusic Foundation Calculator — static product configuration.
 *
 * Created from ForestMusic Calculator Foundation 1.0.0.
 * See docs/APP_IDENTITY_CHECKLIST.md and docs/CREATE_NEW_CALCULATOR.md.
 */
export const FOUNDATION_VERSION = '1.0.0' as const

export const appConfig = {
	/** Template foundation stamp recorded at bootstrap. */
	foundationVersion: FOUNDATION_VERSION,

	/** Primary locale for RuStore-first apps. */
	defaultLocale: 'ru' as const,

	/** Supported locales — EN is structurally ready. */
	supportedLocales: ['ru', 'en'] as const,

	/** Android applicationId / package name. */
	androidPackage: 'com.calculatorplatform.foundation',

	/** Portfolio product id (slug-like). */
	productId: 'foundation-calculator',

	/** Human display name — must match app.config.ts `name`. */
	displayName: 'Калькулятор фундамента',
	/** Public HTTPS privacy policy URL — enable before RuStore submission. */
	privacyPolicyUrl: '',

	/** Support contact — fill before release (see docs/RELEASE_PREP.md). */
	supportEmail: '',
} as const

export type SupportedLocale = (typeof appConfig.supportedLocales)[number]

/** Obvious placeholders that validation scripts should fail on at release. */
export const TEMPLATE_IDENTITY_PLACEHOLDERS = [
	'com.calculatorplatform.template',
	'forestmusic-calculator-template',
	'REPLACE_ME',
	'your-dev-appmetrica-key',
] as const
