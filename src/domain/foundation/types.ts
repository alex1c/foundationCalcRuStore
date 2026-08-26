/**
 * Foundation Calculator domain types.
 *
 * Canonical internal units:
 * - linear dimensions / totals: millimeters
 * - areas: square millimeters
 * - volumes: cubic millimeters
 * - reinforcement length: millimeters (output also as metres)
 * - reinforcement mass: kilograms
 *
 * Domain code must not depend on localized display strings.
 */

/** Supported V1 foundation types. */
export type FoundationTypeId = 'strip' | 'slab' | 'column'

/** How strip geometry is provided by the user. */
export type StripGeometryMode = 'total-length' | 'rectangular-outer'

/** Column plan shape. */
export type ColumnShapeId = 'rectangular' | 'circular'

/** Strip geometry: total centreline/path length × section. */
export interface StripTotalLengthGeometry {
	mode: 'total-length'
	/** Total strip length along the path (mm). */
	totalLengthMm: number
	/** Strip width / thickness of the band (mm). */
	widthMm: number
	/** Strip height / depth (mm). */
	heightMm: number
}

/**
 * Strip geometry from outer rectangle + strip width.
 * Volume uses centreline length so corners are not double-counted.
 */
export interface StripRectangularOuterGeometry {
	mode: 'rectangular-outer'
	outerLengthMm: number
	outerWidthMm: number
	stripWidthMm: number
	heightMm: number
}

export type StripGeometry =
	| StripTotalLengthGeometry
	| StripRectangularOuterGeometry

/** User-defined strip reinforcement configuration (material estimate only). */
export interface StripReinforcementInput {
	enabled: boolean
	longitudinalDiameterMm: number
	/** Total longitudinal bars in the cross-section (all faces combined). */
	longitudinalBarCount: number
	stirrupDiameterMm: number
	stirrupSpacingMm: number
	/** Concrete cover to stirrup outer face (mm). */
	coverMm: number
	/** Optional reinforcement length waste percent (0 = none). */
	wastePercent: number
}

export interface SlabGeometry {
	lengthMm: number
	widthMm: number
	thicknessMm: number
}

/** User-defined slab reinforcement grid (material estimate only). */
export interface SlabReinforcementInput {
	enabled: boolean
	diameterMm: number
	spacingMm: number
	layers: number
	/** Edge inset for first/last bars (mm). */
	edgeCoverMm: number
	wastePercent: number
}

export interface RectangularColumnGeometry {
	shape: 'rectangular'
	widthMm: number
	lengthMm: number
	heightMm: number
	quantity: number
}

export interface CircularColumnGeometry {
	shape: 'circular'
	diameterMm: number
	heightMm: number
	quantity: number
}

export type ColumnGeometry =
	| RectangularColumnGeometry
	| CircularColumnGeometry

/**
 * Column reinforcement. Circular ties are deferred in V1 —
 * longitudinal bars are still estimated when enabled.
 */
export interface ColumnReinforcementInput {
	enabled: boolean
	longitudinalDiameterMm: number
	longitudinalBarsPerColumn: number
	tieDiameterMm: number
	tieSpacingMm: number
	coverMm: number
	wastePercent: number
}

export type FoundationCalculationInput =
	| {
			foundationType: 'strip'
			geometry: StripGeometry
			reservePercent: number
			reinforcement: StripReinforcementInput
	  }
	| {
			foundationType: 'slab'
			geometry: SlabGeometry
			reservePercent: number
			reinforcement: SlabReinforcementInput
	  }
	| {
			foundationType: 'column'
			geometry: ColumnGeometry
			reservePercent: number
			reinforcement: ColumnReinforcementInput
	  }

export type FoundationCalculationErrorCode =
	| 'NOT_FINITE'
	| 'INVALID_DIMENSION'
	| 'INVALID_QUANTITY'
	| 'INVALID_RESERVE'
	| 'INVALID_REINFORCEMENT'
	| 'IMPOSSIBLE_COVER'
	| 'STRIP_WIDTH_EXCEEDS_OUTER'

export interface FoundationCalculationError {
	code: FoundationCalculationErrorCode
	/** Optional field hint for future UI mapping. */
	field?: string
	message?: string
}

/** Structured human-readable calculation step for future UI / export. */
export interface TraceStep {
	id: string
	title: string
	detail: string
	values?: Record<string, number | string | boolean>
}

/** Length + mass for one reinforcement diameter. */
export interface ReinforcementByDiameter {
	diameterMm: number
	lengthMm: number
	lengthM: number
	massKg: number
	/** Theoretical mass per metre used (kg/m). */
	massPerMeterKg: number
}

export interface ReinforcementBreakdown {
	items: ReinforcementByDiameter[]
	totalLengthMm: number
	totalLengthM: number
	totalMassKg: number
	/**
	 * Extra geometry counts for UI (bars, stirrups, layers, etc.).
	 * Values are numbers or short machine keys — not localized prose.
	 */
	details: Record<string, number | string | boolean | null>
	warnings: string[]
}

export interface FoundationCalculationResult {
	foundationType: FoundationTypeId
	normalizedInput: FoundationCalculationInput
	baseConcreteVolumeMm3: number
	baseConcreteVolumeM3: number
	reservePercent: number
	reserveConcreteVolumeMm3: number
	reserveConcreteVolumeM3: number
	finalConcreteVolumeMm3: number
	finalConcreteVolumeM3: number
	reinforcement: ReinforcementBreakdown | null
	formworkAreaMm2: number
	formworkAreaM2: number
	warnings: string[]
	trace: TraceStep[]
}

export type FoundationCalculationOutcome =
	| { ok: true; result: FoundationCalculationResult }
	| { ok: false; error: FoundationCalculationError }
