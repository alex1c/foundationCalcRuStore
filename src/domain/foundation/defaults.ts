import type {
	ColumnReinforcementInput,
	FoundationCalculationInput,
	SlabReinforcementInput,
	StripReinforcementInput,
} from './types'

/**
 * Input defaults for future UI initialization.
 * These are NOT engineering recommendations — editable starting values only.
 */

export const DEFAULT_RESERVE_PERCENT = 10

export const DEFAULT_REBAR_DIAMETER_MM = 12

export const DEFAULT_STIRRUP_DIAMETER_MM = 8

export const DEFAULT_SPACING_MM = 200

export const DEFAULT_SLAB_LAYERS = 2

export const DEFAULT_COVER_MM = 50

export const DEFAULT_STRIP_LONGITUDINAL_BARS = 4

export const DEFAULT_COLUMN_LONGITUDINAL_BARS = 4

/** Upper bound for a single length in millimeters (~1000 m). */
export const MAX_LENGTH_MM = 1_000_000

/** Upper bound for column quantity (practical material estimate). */
export const MAX_COLUMN_QUANTITY = 10_000

/** Upper bound for reserve percent. */
export const MAX_RESERVE_PERCENT = 100

/**
 * Treat values this close to an integer as exact so IEEE remainder
 * does not inflate floor/ceil bar counts.
 */
export const INTEGER_EPSILON = 1e-9

export const DEFAULT_STRIP_REINFORCEMENT: StripReinforcementInput = {
	enabled: true,
	longitudinalDiameterMm: DEFAULT_REBAR_DIAMETER_MM,
	longitudinalBarCount: DEFAULT_STRIP_LONGITUDINAL_BARS,
	stirrupDiameterMm: DEFAULT_STIRRUP_DIAMETER_MM,
	stirrupSpacingMm: DEFAULT_SPACING_MM,
	coverMm: DEFAULT_COVER_MM,
	wastePercent: 0,
}

export const DEFAULT_SLAB_REINFORCEMENT: SlabReinforcementInput = {
	enabled: true,
	diameterMm: DEFAULT_REBAR_DIAMETER_MM,
	spacingMm: DEFAULT_SPACING_MM,
	layers: DEFAULT_SLAB_LAYERS,
	edgeCoverMm: DEFAULT_COVER_MM,
	wastePercent: 0,
}

export const DEFAULT_COLUMN_REINFORCEMENT: ColumnReinforcementInput = {
	enabled: true,
	longitudinalDiameterMm: DEFAULT_REBAR_DIAMETER_MM,
	longitudinalBarsPerColumn: DEFAULT_COLUMN_LONGITUDINAL_BARS,
	tieDiameterMm: DEFAULT_STIRRUP_DIAMETER_MM,
	tieSpacingMm: DEFAULT_SPACING_MM,
	coverMm: DEFAULT_COVER_MM,
	wastePercent: 0,
}

/**
 * Example strip (total-length mode): 36 m × 0.4 m × 1.5 m, 10% reserve.
 * Matches the product-spec illustration for concrete volume.
 */
export function createDefaultStripInput(): FoundationCalculationInput {
	return {
		foundationType: 'strip',
		geometry: {
			mode: 'total-length',
			totalLengthMm: 36_000,
			widthMm: 400,
			heightMm: 1_500,
		},
		reservePercent: DEFAULT_RESERVE_PERCENT,
		reinforcement: { ...DEFAULT_STRIP_REINFORCEMENT },
	}
}

/** Example slab: 10 × 8 × 0.2 m. */
export function createDefaultSlabInput(): FoundationCalculationInput {
	return {
		foundationType: 'slab',
		geometry: {
			lengthMm: 10_000,
			widthMm: 8_000,
			thicknessMm: 200,
		},
		reservePercent: DEFAULT_RESERVE_PERCENT,
		reinforcement: { ...DEFAULT_SLAB_REINFORCEMENT },
	}
}

/** Example rectangular columns: 0.4 × 0.4 × 1.5 m × 12. */
export function createDefaultColumnInput(): FoundationCalculationInput {
	return {
		foundationType: 'column',
		geometry: {
			shape: 'rectangular',
			widthMm: 400,
			lengthMm: 400,
			heightMm: 1_500,
			quantity: 12,
		},
		reservePercent: DEFAULT_RESERVE_PERCENT,
		reinforcement: { ...DEFAULT_COLUMN_REINFORCEMENT },
	}
}
