/**
 * Privacy-first product analytics taxonomy for ForestMusic calculator apps.
 *
 * Custom event parameters are categorical / boolean only.
 * Never attach exact dimensions, free text, or calculation contents.
 */

import type {
	CommercialBarLengthAnalytics,
	CalculationSourceAnalytics,
	ColumnShapeAnalytics,
	FoundationTypeAnalytics,
	ReserveBucketAnalytics,
	StripModeAnalytics,
} from '@/features/foundation/analytics/foundation-analytics-params'

/** Product screens tracked via `screen()`. */
export type AnalyticsScreenName =
	| 'calculator'
	| 'home'
	| 'history'
	| 'settings'

/** Baseline calculator mode for ads / shared instrumentation. */
export type ModeAnalyticsValue = 'calculator'

/** Ad placement ids used in product analytics (not Yandex adUnitId strings). */
export type AdPlacementAnalyticsValue =
	| 'result_banner'
	| 'footer_banner'
	| 'dev_rewarded_test'
	| 'future_pdf_reward'

export type AdFormatAnalyticsValue = 'banner' | 'rewarded' | 'interstitial'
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
	calculation_started: undefined
	calculation_completed: {
		foundation_type: FoundationTypeAnalytics
		reserve_bucket: ReserveBucketAnalytics
		reinforcement: boolean
		has_pricing: boolean
		commercial_bar_length: CommercialBarLengthAnalytics
		source: CalculationSourceAnalytics
		strip_mode?: StripModeAnalytics
		column_shape?: ColumnShapeAnalytics
	}
	calculation_failed: {
		error_category: AnalyticsErrorCategory
	}
	foundation_type_selected: {
		foundation_type: FoundationTypeAnalytics
	}
	reinforcement_enabled: undefined
	pricing_used: undefined
	commercial_rebar_length_used: {
		commercial_bar_length: CommercialBarLengthAnalytics
	}
	calculation_saved: {
		foundation_type: FoundationTypeAnalytics
		source: CalculationSourceAnalytics
	}
	history_opened: undefined
	saved_calculation_opened: {
		foundation_type: FoundationTypeAnalytics
		source: 'history'
	}
	share_opened: undefined
	explanation_opened: undefined
	result_shared: {
		channel: ShareChannelAnalyticsValue
	}
	report_exported: {
		format: 'pdf'
	}
	pdf_exported: undefined
	backup_exported: undefined
	backup_restore_started: undefined
	backup_restore_completed: undefined
	backup_restore_failed: undefined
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
	ad_interstitial_eligible: undefined
	ad_interstitial_shown: undefined
	ad_interstitial_failed: {
		error_category: AdErrorCategoryAnalyticsValue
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
