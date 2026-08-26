/**
 * Minimal Phase-1 form adapter for Foundation Calculator.
 * Full input UI belongs to a later phase — this only exercises the engine.
 */
import {
	DEFAULT_COLUMN_REINFORCEMENT,
	DEFAULT_SLAB_REINFORCEMENT,
	DEFAULT_STRIP_REINFORCEMENT,
	type FoundationCalculationInput,
	type FoundationTypeId,
} from '@/domain/foundation'
import {
	parseUserDecimalNumber,
	type ParseDecimalInputErrorCode,
} from '@/units/parse-decimal-input'

export type FoundationFormValues = {
	foundationType: FoundationTypeId
	totalLengthM: string
	stripWidthM: string
	stripHeightM: string
	slabLengthM: string
	slabWidthM: string
	slabThicknessM: string
	columnWidthM: string
	columnLengthM: string
	columnHeightM: string
	columnQuantity: string
	reservePercent: string
}

export type FoundationFormFieldKey = Exclude<
	keyof FoundationFormValues,
	'foundationType'
>

export type FormFieldErrors = Partial<
	Record<FoundationFormFieldKey, ParseDecimalInputErrorCode>
>

/** Sensible editable defaults (not engineering recommendations). */
export const DEFAULT_FOUNDATION_FORM: FoundationFormValues = {
	foundationType: 'strip',
	totalLengthM: '36',
	stripWidthM: '0,4',
	stripHeightM: '1,5',
	slabLengthM: '10',
	slabWidthM: '8',
	slabThicknessM: '0,2',
	columnWidthM: '0,4',
	columnLengthM: '0,4',
	columnHeightM: '1,5',
	columnQuantity: '12',
	reservePercent: '10',
}

export type ParsedFoundationForm =
	| { ok: true; input: FoundationCalculationInput }
	| { ok: false; errors: FormFieldErrors }

/**
 * Parses form drafts into canonical domain input (meters → mm).
 * Accepts "4", "4.5", "4,5". Rejects incomplete drafts like "4,".
 */
export function parseFoundationForm(
	form: FoundationFormValues,
): ParsedFoundationForm {
	const errors: FormFieldErrors = {}
	const reserve = parseUserDecimalNumber(form.reservePercent, {
		allowZero: true,
	})
	if (!reserve.ok) {
		errors.reservePercent = reserve.code
	}

	if (form.foundationType === 'strip') {
		const totalLength = parseMeters(form.totalLengthM, errors, 'totalLengthM')
		const width = parseMeters(form.stripWidthM, errors, 'stripWidthM')
		const height = parseMeters(form.stripHeightM, errors, 'stripHeightM')

		if (Object.keys(errors).length > 0 || !reserve.ok) {
			return { ok: false, errors }
		}

		return {
			ok: true,
			input: {
				foundationType: 'strip',
				geometry: {
					mode: 'total-length',
					totalLengthMm: metersToMm(totalLength!),
					widthMm: metersToMm(width!),
					heightMm: metersToMm(height!),
				},
				reservePercent: reserve.value,
				reinforcement: { ...DEFAULT_STRIP_REINFORCEMENT },
			},
		}
	}

	if (form.foundationType === 'slab') {
		const length = parseMeters(form.slabLengthM, errors, 'slabLengthM')
		const width = parseMeters(form.slabWidthM, errors, 'slabWidthM')
		const thickness = parseMeters(
			form.slabThicknessM,
			errors,
			'slabThicknessM',
		)

		if (Object.keys(errors).length > 0 || !reserve.ok) {
			return { ok: false, errors }
		}

		return {
			ok: true,
			input: {
				foundationType: 'slab',
				geometry: {
					lengthMm: metersToMm(length!),
					widthMm: metersToMm(width!),
					thicknessMm: metersToMm(thickness!),
				},
				reservePercent: reserve.value,
				reinforcement: { ...DEFAULT_SLAB_REINFORCEMENT },
			},
		}
	}

	const width = parseMeters(form.columnWidthM, errors, 'columnWidthM')
	const length = parseMeters(form.columnLengthM, errors, 'columnLengthM')
	const height = parseMeters(form.columnHeightM, errors, 'columnHeightM')
	const quantityParsed = parseUserDecimalNumber(form.columnQuantity, {
		allowZero: false,
	})
	if (!quantityParsed.ok) {
		errors.columnQuantity = quantityParsed.code
	} else if (!Number.isInteger(quantityParsed.value)) {
		errors.columnQuantity = 'INVALID_FORMAT'
	}

	if (Object.keys(errors).length > 0 || !reserve.ok || !quantityParsed.ok) {
		return { ok: false, errors }
	}

	return {
		ok: true,
		input: {
			foundationType: 'column',
			geometry: {
				shape: 'rectangular',
				widthMm: metersToMm(width!),
				lengthMm: metersToMm(length!),
				heightMm: metersToMm(height!),
				quantity: quantityParsed.value,
			},
			reservePercent: reserve.value,
			reinforcement: { ...DEFAULT_COLUMN_REINFORCEMENT },
		},
	}
}

function parseMeters(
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

function metersToMm(meters: number): number {
	return Math.round(meters * 1000)
}
