/**
 * Categorical analytics params for foundation calculator events.
 * Never attach exact dimensions, project names, or free-text user input.
 */
import type { FoundationCalculationResult } from '@/domain/foundation'
import type { FoundationFormValues } from '@/features/foundation/input/parse-foundation-form'

export type FoundationTypeAnalytics = 'strip' | 'slab' | 'column'
export type StripModeAnalytics = 'total_length' | 'rectangular_outer'
export type ColumnShapeAnalytics = 'rectangular' | 'circular'
export type ReserveBucketAnalytics = '0' | '5' | '10' | '15' | 'custom'
export type CommercialBarLengthAnalytics = '6' | '11.7' | '12' | 'custom'
export type CalculationSourceAnalytics = 'calculator' | 'history'

/** Maps foundation type id to a low-cardinality analytics value. */
export function mapFoundationType(
	type: FoundationFormValues['foundationType'],
): FoundationTypeAnalytics {
	return type
}

/** Maps strip geometry mode to analytics strip_mode. */
export function mapStripMode(
	mode: FoundationFormValues['stripMode'],
): StripModeAnalytics {
	return mode === 'total-length' ? 'total_length' : 'rectangular_outer'
}

/** Maps column shape to analytics column_shape. */
export function mapColumnShape(
	shape: FoundationFormValues['columnShape'],
): ColumnShapeAnalytics {
	return shape === 'circular' ? 'circular' : 'rectangular'
}

/** Maps reserve preset chip to analytics reserve_bucket. */
export function mapReserveBucket(
	preset: FoundationFormValues['reservePreset'],
): ReserveBucketAnalytics {
	if (preset === 'custom') {
		return 'custom'
	}
	return preset
}

/** Maps commercial bar length preset to analytics commercial_bar_length. */
export function mapCommercialBarLength(
	preset: FoundationFormValues['commercialBarLengthPreset'],
): CommercialBarLengthAnalytics {
	if (preset === 'custom') {
		return 'custom'
	}
	if (preset === '11.7') {
		return '11.7'
	}
	return preset
}

/** True when any optional pricing field has user input. */
export function hasPricingInput(form: FoundationFormValues): boolean {
	return Boolean(
		form.concretePricePerM3.trim() ||
			form.generalRebarPricePerKg.trim() ||
			form.formworkPricePerM2.trim(),
	)
}

/** Params for calculation_completed — categorical only. */
export function buildCalculationCompletedParams(
	form: FoundationFormValues,
	result: FoundationCalculationResult,
	source: CalculationSourceAnalytics,
) {
	const params: {
		foundation_type: FoundationTypeAnalytics
		reserve_bucket: ReserveBucketAnalytics
		reinforcement: boolean
		has_pricing: boolean
		commercial_bar_length: CommercialBarLengthAnalytics
		source: CalculationSourceAnalytics
		strip_mode?: StripModeAnalytics
		column_shape?: ColumnShapeAnalytics
	} = {
		foundation_type: mapFoundationType(form.foundationType),
		reserve_bucket: mapReserveBucket(form.reservePreset),
		reinforcement: result.reinforcement !== null,
		has_pricing: hasPricingInput(form),
		commercial_bar_length: mapCommercialBarLength(
			form.commercialBarLengthPreset,
		),
		source,
	}

	if (form.foundationType === 'strip') {
		params.strip_mode = mapStripMode(form.stripMode)
	}

	if (form.foundationType === 'column') {
		params.column_shape = mapColumnShape(form.columnShape)
	}

	return params
}
