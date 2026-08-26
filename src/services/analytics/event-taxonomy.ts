/**
 * Privacy-first product analytics taxonomy for ForestMusic calculator apps.
 *
 * Custom event parameters are categorical / boolean only.
 * Never attach exact dimensions, free text, or calculation contents.
 */

/** Product screens tracked via `screen()`. */
export type AnalyticsScreenName = 'calculator'

/** Baseline calculator mode for ads / shared instrumentation. */
export type ModeAnalyticsValue = 'calculator'

/** Ad placement ids used in product analytics (not Yandex adUnitId strings). */
export type AdPlacementAnalyticsValue =
	| 'result_banner'
	| 'footer_banner'
	| 'dev_rewarded_test'
	| 'future_pdf_reward'

export type AdFormatAnalyticsValue = 'banner' | 'rewarded'
export type AdErrorCategoryAnalyticsValue = 'load' | 'show' | 'sdk' | 'unavailable'

export type AnalyticsErrorCategory =
	| 'validation'
	| 'unsupported'
	| 'calculation'
	| 'technical'

export type ShareChannelAnalyticsValue = 'sheet' | 'text' | 'pdf'

/**
 * Typed event → params map. Params use only safe categorical values.
 * Calculator-specific events may be added by individual apps.
 */
export interface AnalyticsEventMap {
	app_open: undefined
	calculator_opened: undefined
	calculation_completed: undefined
	calculation_failed: {
		error_category: AnalyticsErrorCategory
	}
	explanation_opened: undefined
	result_shared: {
		channel: ShareChannelAnalyticsValue
	}
	report_exported: {
		format: 'pdf'
	}
	/** Product banner load requested for a placement. */
	ad_banner_load_requested: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	ad_banner_loaded: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	ad_banner_failed: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
		error_category: AdErrorCategoryAnalyticsValue
	}
	ad_banner_impression: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	rewarded_load_requested: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	rewarded_loaded: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	rewarded_failed: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
		error_category: AdErrorCategoryAnalyticsValue
	}
	rewarded_opened: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	rewarded_reward_earned: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
	}
	rewarded_closed: {
		placement: AdPlacementAnalyticsValue
		format: AdFormatAnalyticsValue
		mode: ModeAnalyticsValue
		reward_granted: boolean
	}
}

export type AnalyticsEventName = keyof AnalyticsEventMap

export type AnalyticsPrimitive = string | number | boolean

/**
 * Flattened params object sent to providers — values already privacy-scrubbed.
 */
export type AnalyticsParams = Record<string, AnalyticsPrimitive>

/**
 * Do NOT fire `share_completed`: Android system Share Sheet usually cannot
 * prove the user actually sent the message/file to a destination.
 */
