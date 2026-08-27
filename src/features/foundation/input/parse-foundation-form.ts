/**
 * Foundation calculator form values — all numeric fields stay as editable strings.
 * Geometry: metres for long spans, millimetres for section / rebar dimensions.
 */
import {
	DEFAULT_COLUMN_LONGITUDINAL_BARS,
	DEFAULT_COLUMN_REINFORCEMENT,
	DEFAULT_COVER_MM,
	DEFAULT_REBAR_DIAMETER_MM,
	DEFAULT_SLAB_LAYERS,
	DEFAULT_SLAB_REINFORCEMENT,
	DEFAULT_SPACING_MM,
	DEFAULT_STIRRUP_DIAMETER_MM,
	DEFAULT_STRIP_LONGITUDINAL_BARS,
	DEFAULT_STRIP_REINFORCEMENT,
	type FoundationCalculationInput,
	type FoundationTypeId,
} from '@/domain/foundation'
import {
	parseUserDecimalNumber,
	type ParseDecimalInputErrorCode,
} from '@/units/parse-decimal-input'

export type StripModeId = 'total-length' | 'rectangular-outer'
export type ColumnShapeId = 'rectangular' | 'circular'
export type ReservePresetId = '0' | '5' | '10' | '15' | 'custom'
export type SlabLayersId = '1' | '2'
/** UI preset for commercial rebar stock length (metres as labels). */
export type CommercialBarLengthPresetId = '6' | '11.7' | '12' | 'custom'

export interface FoundationFormValues {
	foundationType: FoundationTypeId
	stripMode: StripModeId
	totalLengthM: string
	outerLengthM: string
	outerWidthM: string
	stripWidthMm: string
	stripHeightMm: string
	slabLengthM: string
	slabWidthM: string
	slabThicknessMm: string
	columnShape: ColumnShapeId
	columnWidthMm: string
	columnLengthMm: string
	columnDiameterMm: string
	columnHeightMm: string
	columnQuantity: string
	reservePreset: ReservePresetId
	reserveCustomPercent: string
	stripLongDiameterMm: string
	stripLongBarCount: string
	stripStirrupDiameterMm: string
	stripStirrupSpacingMm: string
	stripCoverMm: string
	slabDiameterMm: string
	slabSpacingMm: string
	slabLayers: SlabLayersId
	slabEdgeCoverMm: string
	columnLongDiameterMm: string
	columnLongBars: string
	columnTieDiameterMm: string
	columnTieSpacingMm: string
	columnCoverMm: string
	/**
	 * Commercial bar length preset for purchase equivalents.
	 * Not part of FoundationCalculationInput — presentation / purchase only.
	 */
	commercialBarLengthPreset: CommercialBarLengthPresetId
	/** Custom commercial bar length draft (metres) when preset is 'custom'. */
	commercialBarLengthCustomM: string
	/** Optional RUB/m³ draft — empty means price omitted. */
	concretePricePerM3: string
	/** Optional RUB/kg draft for all diameters — empty means omitted. */
	generalRebarPricePerKg: string
	/** Optional RUB/m² draft — empty means omitted. */
	formworkPricePerM2: string
}

/** Keys that can show field-level validation errors. */
export type FoundationFormFieldKey =
	| 'totalLengthM'
	| 'outerLengthM'
	| 'outerWidthM'
	| 'stripWidthMm'
	| 'stripHeightMm'
	| 'slabLengthM'
	| 'slabWidthM'
	| 'slabThicknessMm'
	| 'columnWidthMm'
	| 'columnLengthMm'
	| 'columnDiameterMm'
	| 'columnHeightMm'
	| 'columnQuantity'
	| 'reserveCustomPercent'
	| 'stripLongDiameterMm'
	| 'stripLongBarCount'
	| 'stripStirrupDiameterMm'
	| 'stripStirrupSpacingMm'
	| 'stripCoverMm'
	| 'slabDiameterMm'
	| 'slabSpacingMm'
	| 'slabEdgeCoverMm'
	| 'columnLongDiameterMm'
	| 'columnLongBars'
	| 'columnTieDiameterMm'
	| 'columnTieSpacingMm'
	| 'columnCoverMm'

export type FormFieldErrors = Partial<
	Record<FoundationFormFieldKey, ParseDecimalInputErrorCode>
>

export type ParsedFoundationForm =
	| { ok: true; input: FoundationCalculationInput }
	| { ok: false; errors: FormFieldErrors }

const SHARED_DEFAULTS = {
	totalLengthM: '36',
	outerLengthM: '10',
	outerWidthM: '8',
	stripWidthMm: '400',
	stripHeightMm: '1500',
	slabLengthM: '10',
	slabWidthM: '8',
	slabThicknessMm: '200',
	columnWidthMm: '400',
	columnLengthMm: '400',
	columnDiameterMm: '400',
	columnHeightMm: '1500',
	columnQuantity: '12',
	reservePreset: '10' as ReservePresetId,
	reserveCustomPercent: '10',
	stripLongDiameterMm: String(DEFAULT_REBAR_DIAMETER_MM),
	stripLongBarCount: String(DEFAULT_STRIP_LONGITUDINAL_BARS),
	stripStirrupDiameterMm: String(DEFAULT_STIRRUP_DIAMETER_MM),
	stripStirrupSpacingMm: String(DEFAULT_SPACING_MM),
	stripCoverMm: String(DEFAULT_COVER_MM),
	slabDiameterMm: String(DEFAULT_REBAR_DIAMETER_MM),
	slabSpacingMm: String(DEFAULT_SPACING_MM),
	slabLayers: String(DEFAULT_SLAB_LAYERS) as SlabLayersId,
	slabEdgeCoverMm: String(DEFAULT_COVER_MM),
	columnLongDiameterMm: String(DEFAULT_REBAR_DIAMETER_MM),
	columnLongBars: String(DEFAULT_COLUMN_LONGITUDINAL_BARS),
	columnTieDiameterMm: String(DEFAULT_STIRRUP_DIAMETER_MM),
	columnTieSpacingMm: String(DEFAULT_SPACING_MM),
	columnCoverMm: String(DEFAULT_COVER_MM),
	commercialBarLengthPreset: '12' as CommercialBarLengthPresetId,
	commercialBarLengthCustomM: '12',
	concretePricePerM3: '',
	generalRebarPricePerKg: '',
	formworkPricePerM2: '',
}

/** Builds editable defaults for a foundation type (not engineering advice). */
export function createDefaultForm(
	foundationType: FoundationTypeId,
): FoundationFormValues {
	return {
		foundationType,
		stripMode: 'total-length',
		columnShape: 'rectangular',
		...SHARED_DEFAULTS,
	}
}

export const DEFAULT_FOUNDATION_FORM = createDefaultForm('strip')

/**
 * Parses form drafts into canonical domain input.
 * Accepts "4", "4.5", "4,5". Rejects incomplete drafts like "4,".
 */
export function parseFoundationForm(
	form: FoundationFormValues,
): ParsedFoundationForm {
	const errors: FormFieldErrors = {}
	const reservePercent = resolveReservePercent(form, errors)

	if (form.foundationType === 'strip') {
		return parseStrip(form, errors, reservePercent)
	}

	if (form.foundationType === 'slab') {
		return parseSlab(form, errors, reservePercent)
	}

	return parseColumn(form, errors, reservePercent)
}

function parseStrip(
	form: FoundationFormValues,
	errors: FormFieldErrors,
	reservePercent: number | null,
): ParsedFoundationForm {
	const stripWidthMm = parsePositiveMm(form.stripWidthMm, errors, 'stripWidthMm')
	const stripHeightMm = parsePositiveMm(
		form.stripHeightMm,
		errors,
		'stripHeightMm',
	)
	const longDiameterMm = parsePositiveMm(
		form.stripLongDiameterMm,
		errors,
		'stripLongDiameterMm',
	)
	const longBarCount = parsePositiveInteger(
		form.stripLongBarCount,
		errors,
		'stripLongBarCount',
	)
	const stirrupDiameterMm = parsePositiveMm(
		form.stripStirrupDiameterMm,
		errors,
		'stripStirrupDiameterMm',
	)
	const stirrupSpacingMm = parsePositiveMm(
		form.stripStirrupSpacingMm,
		errors,
		'stripStirrupSpacingMm',
	)
	const coverMm = parseNonNegativeMm(form.stripCoverMm, errors, 'stripCoverMm')

	if (form.stripMode === 'total-length') {
		const totalLengthM = parsePositiveMeters(
			form.totalLengthM,
			errors,
			'totalLengthM',
		)
		if (
			hasErrors(errors) ||
			reservePercent === null ||
			totalLengthM === null ||
			stripWidthMm === null ||
			stripHeightMm === null ||
			longDiameterMm === null ||
			longBarCount === null ||
			stirrupDiameterMm === null ||
			stirrupSpacingMm === null ||
			coverMm === null
		) {
			return { ok: false, errors }
		}

		return {
			ok: true,
			input: {
				foundationType: 'strip',
				geometry: {
					mode: 'total-length',
					totalLengthMm: metersToMm(totalLengthM),
					widthMm: stripWidthMm,
					heightMm: stripHeightMm,
				},
				reservePercent,
				reinforcement: {
					...DEFAULT_STRIP_REINFORCEMENT,
					longitudinalDiameterMm: longDiameterMm,
					longitudinalBarCount: longBarCount,
					stirrupDiameterMm,
					stirrupSpacingMm,
					coverMm,
				},
			},
		}
	}

	const outerLengthM = parsePositiveMeters(
		form.outerLengthM,
		errors,
		'outerLengthM',
	)
	const outerWidthM = parsePositiveMeters(
		form.outerWidthM,
		errors,
		'outerWidthM',
	)

	if (
		hasErrors(errors) ||
		reservePercent === null ||
		outerLengthM === null ||
		outerWidthM === null ||
		stripWidthMm === null ||
		stripHeightMm === null ||
		longDiameterMm === null ||
		longBarCount === null ||
		stirrupDiameterMm === null ||
		stirrupSpacingMm === null ||
		coverMm === null
	) {
		return { ok: false, errors }
	}

	return {
		ok: true,
		input: {
			foundationType: 'strip',
			geometry: {
				mode: 'rectangular-outer',
				outerLengthMm: metersToMm(outerLengthM),
				outerWidthMm: metersToMm(outerWidthM),
				stripWidthMm,
				heightMm: stripHeightMm,
			},
			reservePercent,
			reinforcement: {
				...DEFAULT_STRIP_REINFORCEMENT,
				longitudinalDiameterMm: longDiameterMm,
				longitudinalBarCount: longBarCount,
				stirrupDiameterMm,
				stirrupSpacingMm,
				coverMm,
			},
		},
	}
}

function parseSlab(
	form: FoundationFormValues,
	errors: FormFieldErrors,
	reservePercent: number | null,
): ParsedFoundationForm {
	const lengthM = parsePositiveMeters(form.slabLengthM, errors, 'slabLengthM')
	const widthM = parsePositiveMeters(form.slabWidthM, errors, 'slabWidthM')
	const thicknessMm = parsePositiveMm(
		form.slabThicknessMm,
		errors,
		'slabThicknessMm',
	)
	const diameterMm = parsePositiveMm(
		form.slabDiameterMm,
		errors,
		'slabDiameterMm',
	)
	const spacingMm = parsePositiveMm(form.slabSpacingMm, errors, 'slabSpacingMm')
	const edgeCoverMm = parseNonNegativeMm(
		form.slabEdgeCoverMm,
		errors,
		'slabEdgeCoverMm',
	)
	const layers = Number(form.slabLayers)

	if (
		hasErrors(errors) ||
		reservePercent === null ||
		lengthM === null ||
		widthM === null ||
		thicknessMm === null ||
		diameterMm === null ||
		spacingMm === null ||
		edgeCoverMm === null ||
		!Number.isInteger(layers) ||
		layers <= 0
	) {
		return { ok: false, errors }
	}

	return {
		ok: true,
		input: {
			foundationType: 'slab',
			geometry: {
				lengthMm: metersToMm(lengthM),
				widthMm: metersToMm(widthM),
				thicknessMm,
			},
			reservePercent,
			reinforcement: {
				...DEFAULT_SLAB_REINFORCEMENT,
				diameterMm,
				spacingMm,
				layers,
				edgeCoverMm,
			},
		},
	}
}

function parseColumn(
	form: FoundationFormValues,
	errors: FormFieldErrors,
	reservePercent: number | null,
): ParsedFoundationForm {
	const heightMm = parsePositiveMm(
		form.columnHeightMm,
		errors,
		'columnHeightMm',
	)
	const quantity = parsePositiveInteger(
		form.columnQuantity,
		errors,
		'columnQuantity',
	)
	const longDiameterMm = parsePositiveMm(
		form.columnLongDiameterMm,
		errors,
		'columnLongDiameterMm',
	)
	const longBars = parsePositiveInteger(
		form.columnLongBars,
		errors,
		'columnLongBars',
	)
	const coverMm = parseNonNegativeMm(
		form.columnCoverMm,
		errors,
		'columnCoverMm',
	)

	let tieDiameterMm: number | null = DEFAULT_COLUMN_REINFORCEMENT.tieDiameterMm
	let tieSpacingMm: number | null = DEFAULT_COLUMN_REINFORCEMENT.tieSpacingMm

	if (form.columnShape === 'rectangular') {
		tieDiameterMm = parsePositiveMm(
			form.columnTieDiameterMm,
			errors,
			'columnTieDiameterMm',
		)
		tieSpacingMm = parsePositiveMm(
			form.columnTieSpacingMm,
			errors,
			'columnTieSpacingMm',
		)
	}

	if (form.columnShape === 'rectangular') {
		const widthMm = parsePositiveMm(
			form.columnWidthMm,
			errors,
			'columnWidthMm',
		)
		const lengthMm = parsePositiveMm(
			form.columnLengthMm,
			errors,
			'columnLengthMm',
		)

		if (
			hasErrors(errors) ||
			reservePercent === null ||
			widthMm === null ||
			lengthMm === null ||
			heightMm === null ||
			quantity === null ||
			longDiameterMm === null ||
			longBars === null ||
			tieDiameterMm === null ||
			tieSpacingMm === null ||
			coverMm === null
		) {
			return { ok: false, errors }
		}

		return {
			ok: true,
			input: {
				foundationType: 'column',
				geometry: {
					shape: 'rectangular',
					widthMm,
					lengthMm,
					heightMm,
					quantity,
				},
				reservePercent,
				reinforcement: {
					...DEFAULT_COLUMN_REINFORCEMENT,
					longitudinalDiameterMm: longDiameterMm,
					longitudinalBarsPerColumn: longBars,
					tieDiameterMm,
					tieSpacingMm,
					coverMm,
				},
			},
		}
	}

	const diameterMm = parsePositiveMm(
		form.columnDiameterMm,
		errors,
		'columnDiameterMm',
	)

	if (
		hasErrors(errors) ||
		reservePercent === null ||
		diameterMm === null ||
		heightMm === null ||
		quantity === null ||
		longDiameterMm === null ||
		longBars === null ||
		coverMm === null
	) {
		return { ok: false, errors }
	}

	return {
		ok: true,
		input: {
			foundationType: 'column',
			geometry: {
				shape: 'circular',
				diameterMm,
				heightMm,
				quantity,
			},
			reservePercent,
			reinforcement: {
				...DEFAULT_COLUMN_REINFORCEMENT,
				longitudinalDiameterMm: longDiameterMm,
				longitudinalBarsPerColumn: longBars,
				coverMm,
				// Ties unused for circular in V1 — keep defaults for type completeness.
			},
		},
	}
}

function resolveReservePercent(
	form: FoundationFormValues,
	errors: FormFieldErrors,
): number | null {
	if (form.reservePreset !== 'custom') {
		return Number(form.reservePreset)
	}

	const parsed = parseUserDecimalNumber(form.reserveCustomPercent, {
		allowZero: true,
	})
	if (!parsed.ok) {
		errors.reserveCustomPercent = parsed.code
		return null
	}

	return parsed.value
}

function parsePositiveMeters(
	raw: string,
	errors: FormFieldErrors,
	key: FoundationFormFieldKey,
): number | null {
	const parsed = parseUserDecimalNumber(raw, { allowZero: false })
	if (!parsed.ok) {
		errors[key] = parsed.code
		return null
	}
	return parsed.value
}

function parsePositiveMm(
	raw: string,
	errors: FormFieldErrors,
	key: FoundationFormFieldKey,
): number | null {
	const parsed = parseUserDecimalNumber(raw, { allowZero: false })
	if (!parsed.ok) {
		errors[key] = parsed.code
		return null
	}
	return Math.round(parsed.value)
}

function parseNonNegativeMm(
	raw: string,
	errors: FormFieldErrors,
	key: FoundationFormFieldKey,
): number | null {
	const parsed = parseUserDecimalNumber(raw, { allowZero: true })
	if (!parsed.ok) {
		errors[key] = parsed.code
		return null
	}
	return Math.round(parsed.value)
}

function parsePositiveInteger(
	raw: string,
	errors: FormFieldErrors,
	key: FoundationFormFieldKey,
): number | null {
	const parsed = parseUserDecimalNumber(raw, { allowZero: false })
	if (!parsed.ok) {
		errors[key] = parsed.code
		return null
	}
	if (!Number.isInteger(parsed.value)) {
		errors[key] = 'INVALID_FORMAT'
		return null
	}
	return parsed.value
}

function hasErrors(errors: FormFieldErrors): boolean {
	return Object.keys(errors).length > 0
}

function metersToMm(meters: number): number {
	return Math.round(meters * 1000)
}

/**
 * Soft-parse a draft for live visualization.
 * Incomplete/invalid drafts return null without throwing.
 */
export function tryParseDraftNumber(
	raw: string,
	options: { allowZero?: boolean } = {},
): number | null {
	const parsed = parseUserDecimalNumber(raw, {
		allowZero: options.allowZero ?? false,
	})
	return parsed.ok ? parsed.value : null
}

/**
 * Resolves commercial bar length (metres) from preset chips or custom draft.
 * Accepts comma decimals in the custom field. Returns null when invalid.
 */
export function resolveCommercialBarLengthM(
	form: FoundationFormValues,
): number | null {
	if (form.commercialBarLengthPreset !== 'custom') {
		const preset = Number(form.commercialBarLengthPreset)
		return Number.isFinite(preset) && preset > 0 ? preset : null
	}

	const parsed = parseUserDecimalNumber(form.commercialBarLengthCustomM, {
		allowZero: false,
	})
	return parsed.ok ? parsed.value : null
}

/**
 * Optional money draft: blank → null (omit), valid non-negative → number,
 * invalid → error code for field-level UI.
 */
export type OptionalPriceParseResult =
	| { ok: true; value: number | null }
	| { ok: false; code: ParseDecimalInputErrorCode }

export function parseOptionalPrice(draft: string): OptionalPriceParseResult {
	const trimmed = draft.trim()
	if (trimmed.length === 0) {
		return { ok: true, value: null }
	}

	const parsed = parseUserDecimalNumber(trimmed, { allowZero: true })
	if (!parsed.ok) {
		return parsed
	}

	return { ok: true, value: parsed.value }
}

/** Field keys used by the optional pricing draft (presentation only). */
export type FoundationPricingDraftFieldKey =
	| 'concretePricePerM3'
	| 'generalRebarPricePerKg'
	| 'formworkPricePerM2'

/**
 * Parses optional price drafts for presentation / pricing domain input.
 * Does NOT feed into FoundationCalculationInput.
 */
export interface FoundationPricingDraft {
	concretePricePerM3: number | null
	generalRebarPricePerKg: number | null
	formworkPricePerM2: number | null
	errors: Partial<
		Record<FoundationPricingDraftFieldKey, ParseDecimalInputErrorCode>
	>
}

export function parseFoundationPricingDraft(
	form: FoundationFormValues,
): FoundationPricingDraft {
	const errors: FoundationPricingDraft['errors'] = {}

	const concrete = parseOptionalPrice(form.concretePricePerM3)
	const rebar = parseOptionalPrice(form.generalRebarPricePerKg)
	const formwork = parseOptionalPrice(form.formworkPricePerM2)

	if (!concrete.ok) {
		errors.concretePricePerM3 = concrete.code
	}
	if (!rebar.ok) {
		errors.generalRebarPricePerKg = rebar.code
	}
	if (!formwork.ok) {
		errors.formworkPricePerM2 = formwork.code
	}

	return {
		concretePricePerM3: concrete.ok ? concrete.value : null,
		generalRebarPricePerKg: rebar.ok ? rebar.value : null,
		formworkPricePerM2: formwork.ok ? formwork.value : null,
		errors,
	}
}
