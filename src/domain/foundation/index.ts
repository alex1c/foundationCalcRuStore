export { calculateFoundation } from './calculate'
export {
	DEFAULT_COLUMN_LONGITUDINAL_BARS,
	DEFAULT_COLUMN_REINFORCEMENT,
	DEFAULT_COVER_MM,
	DEFAULT_REBAR_DIAMETER_MM,
	DEFAULT_RESERVE_PERCENT,
	DEFAULT_SLAB_LAYERS,
	DEFAULT_SLAB_REINFORCEMENT,
	DEFAULT_SPACING_MM,
	DEFAULT_STIRRUP_DIAMETER_MM,
	DEFAULT_STRIP_LONGITUDINAL_BARS,
	DEFAULT_STRIP_REINFORCEMENT,
	MAX_COLUMN_QUANTITY,
	MAX_LENGTH_MM,
	MAX_RESERVE_PERCENT,
	createDefaultColumnInput,
	createDefaultSlabInput,
	createDefaultStripInput,
} from './defaults'
export {
	COMMERCIAL_BAR_LENGTH_PRESETS_M,
	DEFAULT_COMMERCIAL_BAR_LENGTH_M,
	buildCommercialRebarBreakdown,
	computeCommercialBarEquivalent,
	type CommercialBarEquivalent,
	type CommercialBarLengthPresetM,
	type CommercialRebarBreakdown,
} from './commercial-rebar'
export {
	calculateFoundationPricing,
	type FoundationPricingInput,
	type FoundationPricingQuantities,
	type FoundationPricingResult,
	type PricedLine,
} from './pricing'
export {
	roundLengthMForDisplay,
	roundMassKgForDisplay,
	roundVolumeM3ForDisplay,
} from './math'
export { normalizeFoundationInput } from './normalize'
export { theoreticalMassPerMeterKg } from './reinforcement/mass'
export { validateFoundationInput } from './validate'
export type {
	ColumnGeometry,
	ColumnReinforcementInput,
	ColumnShapeId,
	FoundationCalculationError,
	FoundationCalculationErrorCode,
	FoundationCalculationInput,
	FoundationCalculationOutcome,
	FoundationCalculationResult,
	FoundationTypeId,
	ReinforcementBreakdown,
	ReinforcementByDiameter,
	SlabGeometry,
	SlabReinforcementInput,
	StripGeometry,
	StripGeometryMode,
	StripReinforcementInput,
	TraceStep,
} from './types'
