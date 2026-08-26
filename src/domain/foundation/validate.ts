import {
	MAX_COLUMN_QUANTITY,
	MAX_LENGTH_MM,
	MAX_RESERVE_PERCENT,
} from './defaults'
import { isFiniteNumber } from './math'
import type {
	FoundationCalculationError,
	FoundationCalculationInput,
} from './types'

export type ValidationOutcome =
	| { ok: true }
	| { ok: false; error: FoundationCalculationError }

/**
 * Validates canonical numeric input. Does not parse locale strings —
 * that belongs in the UI adapter (comma/dot handled there).
 */
export function validateFoundationInput(
	input: FoundationCalculationInput,
): ValidationOutcome {
	if (!isFiniteNumber(input.reservePercent) || input.reservePercent < 0) {
		return fail('INVALID_RESERVE', 'reservePercent')
	}

	if (input.reservePercent > MAX_RESERVE_PERCENT) {
		return fail('INVALID_RESERVE', 'reservePercent')
	}

	if (input.foundationType === 'strip') {
		return validateStrip(input)
	}

	if (input.foundationType === 'slab') {
		return validateSlab(input)
	}

	return validateColumn(input)
}

function validateStrip(
	input: Extract<FoundationCalculationInput, { foundationType: 'strip' }>,
): ValidationOutcome {
	if (input.geometry.mode === 'total-length') {
		const { totalLengthMm, widthMm, heightMm } = input.geometry
		if (!isPositiveLength(totalLengthMm)) {
			return fail('INVALID_DIMENSION', 'totalLengthMm')
		}
		if (!isPositiveLength(widthMm)) {
			return fail('INVALID_DIMENSION', 'widthMm')
		}
		if (!isPositiveLength(heightMm)) {
			return fail('INVALID_DIMENSION', 'heightMm')
		}

		if (input.reinforcement.enabled) {
			const coverCheck = validateCoverFits(
				widthMm,
				heightMm,
				input.reinforcement.coverMm,
			)
			if (!coverCheck.ok) {
				return coverCheck
			}
			const rebar = validateStripReinforcement(input.reinforcement)
			if (!rebar.ok) {
				return rebar
			}
		}

		return { ok: true }
	}

	const { outerLengthMm, outerWidthMm, stripWidthMm, heightMm } =
		input.geometry

	if (!isPositiveLength(outerLengthMm)) {
		return fail('INVALID_DIMENSION', 'outerLengthMm')
	}
	if (!isPositiveLength(outerWidthMm)) {
		return fail('INVALID_DIMENSION', 'outerWidthMm')
	}
	if (!isPositiveLength(stripWidthMm)) {
		return fail('INVALID_DIMENSION', 'stripWidthMm')
	}
	if (!isPositiveLength(heightMm)) {
		return fail('INVALID_DIMENSION', 'heightMm')
	}

	// Strip must leave a positive inner opening on both axes.
	if (
		stripWidthMm * 2 >= outerLengthMm ||
		stripWidthMm * 2 >= outerWidthMm
	) {
		return fail('STRIP_WIDTH_EXCEEDS_OUTER', 'stripWidthMm')
	}

	if (input.reinforcement.enabled) {
		const coverCheck = validateCoverFits(
			stripWidthMm,
			heightMm,
			input.reinforcement.coverMm,
		)
		if (!coverCheck.ok) {
			return coverCheck
		}
		const rebar = validateStripReinforcement(input.reinforcement)
		if (!rebar.ok) {
			return rebar
		}
	}

	return { ok: true }
}

function validateSlab(
	input: Extract<FoundationCalculationInput, { foundationType: 'slab' }>,
): ValidationOutcome {
	const { lengthMm, widthMm, thicknessMm } = input.geometry

	if (!isPositiveLength(lengthMm)) {
		return fail('INVALID_DIMENSION', 'lengthMm')
	}
	if (!isPositiveLength(widthMm)) {
		return fail('INVALID_DIMENSION', 'widthMm')
	}
	if (!isPositiveLength(thicknessMm)) {
		return fail('INVALID_DIMENSION', 'thicknessMm')
	}

	if (!input.reinforcement.enabled) {
		return { ok: true }
	}

	const r = input.reinforcement
	if (!isPositiveLength(r.diameterMm) || r.diameterMm > MAX_LENGTH_MM) {
		return fail('INVALID_REINFORCEMENT', 'diameterMm')
	}
	if (!isPositiveLength(r.spacingMm)) {
		return fail('INVALID_REINFORCEMENT', 'spacingMm')
	}
	if (
		!Number.isInteger(r.layers) ||
		r.layers <= 0 ||
		r.layers > 20
	) {
		return fail('INVALID_REINFORCEMENT', 'layers')
	}
	if (!isFiniteNumber(r.edgeCoverMm) || r.edgeCoverMm < 0) {
		return fail('INVALID_REINFORCEMENT', 'edgeCoverMm')
	}
	if (!isFiniteNumber(r.wastePercent) || r.wastePercent < 0) {
		return fail('INVALID_REINFORCEMENT', 'wastePercent')
	}

	const usableLength = lengthMm - 2 * r.edgeCoverMm
	const usableWidth = widthMm - 2 * r.edgeCoverMm
	if (usableLength <= 0 || usableWidth <= 0) {
		return fail('IMPOSSIBLE_COVER', 'edgeCoverMm')
	}

	return { ok: true }
}

function validateColumn(
	input: Extract<FoundationCalculationInput, { foundationType: 'column' }>,
): ValidationOutcome {
	const g = input.geometry

	if (
		!Number.isInteger(g.quantity) ||
		g.quantity <= 0 ||
		g.quantity > MAX_COLUMN_QUANTITY
	) {
		return fail('INVALID_QUANTITY', 'quantity')
	}

	if (g.shape === 'rectangular') {
		if (!isPositiveLength(g.widthMm)) {
			return fail('INVALID_DIMENSION', 'widthMm')
		}
		if (!isPositiveLength(g.lengthMm)) {
			return fail('INVALID_DIMENSION', 'lengthMm')
		}
		if (!isPositiveLength(g.heightMm)) {
			return fail('INVALID_DIMENSION', 'heightMm')
		}

		if (input.reinforcement.enabled) {
			const coverCheck = validateCoverFits(
				g.widthMm,
				g.lengthMm,
				input.reinforcement.coverMm,
			)
			if (!coverCheck.ok) {
				return coverCheck
			}
		}
	} else {
		if (!isPositiveLength(g.diameterMm)) {
			return fail('INVALID_DIMENSION', 'diameterMm')
		}
		if (!isPositiveLength(g.heightMm)) {
			return fail('INVALID_DIMENSION', 'heightMm')
		}

		if (input.reinforcement.enabled) {
			// Cover only constrains circular ties (deferred); still reject nonsense cover.
			if (
				!isFiniteNumber(input.reinforcement.coverMm) ||
				input.reinforcement.coverMm < 0 ||
				input.reinforcement.coverMm * 2 >= g.diameterMm
			) {
				return fail('IMPOSSIBLE_COVER', 'coverMm')
			}
		}
	}

	if (input.reinforcement.enabled) {
		return validateColumnReinforcement(input.reinforcement)
	}

	return { ok: true }
}

function validateStripReinforcement(
	r: Extract<
		FoundationCalculationInput,
		{ foundationType: 'strip' }
	>['reinforcement'],
): ValidationOutcome {
	if (
		!isPositiveLength(r.longitudinalDiameterMm) ||
		!isPositiveLength(r.stirrupDiameterMm)
	) {
		return fail('INVALID_REINFORCEMENT', 'diameterMm')
	}
	if (
		!Number.isInteger(r.longitudinalBarCount) ||
		r.longitudinalBarCount <= 0
	) {
		return fail('INVALID_REINFORCEMENT', 'longitudinalBarCount')
	}
	if (!isPositiveLength(r.stirrupSpacingMm)) {
		return fail('INVALID_REINFORCEMENT', 'stirrupSpacingMm')
	}
	if (!isFiniteNumber(r.coverMm) || r.coverMm < 0) {
		return fail('INVALID_REINFORCEMENT', 'coverMm')
	}
	if (!isFiniteNumber(r.wastePercent) || r.wastePercent < 0) {
		return fail('INVALID_REINFORCEMENT', 'wastePercent')
	}

	return { ok: true }
}

function validateColumnReinforcement(
	r: Extract<
		FoundationCalculationInput,
		{ foundationType: 'column' }
	>['reinforcement'],
): ValidationOutcome {
	if (
		!isPositiveLength(r.longitudinalDiameterMm) ||
		!isPositiveLength(r.tieDiameterMm)
	) {
		return fail('INVALID_REINFORCEMENT', 'diameterMm')
	}
	if (
		!Number.isInteger(r.longitudinalBarsPerColumn) ||
		r.longitudinalBarsPerColumn <= 0
	) {
		return fail('INVALID_REINFORCEMENT', 'longitudinalBarsPerColumn')
	}
	if (!isPositiveLength(r.tieSpacingMm)) {
		return fail('INVALID_REINFORCEMENT', 'tieSpacingMm')
	}
	if (!isFiniteNumber(r.coverMm) || r.coverMm < 0) {
		return fail('INVALID_REINFORCEMENT', 'coverMm')
	}
	if (!isFiniteNumber(r.wastePercent) || r.wastePercent < 0) {
		return fail('INVALID_REINFORCEMENT', 'wastePercent')
	}

	return { ok: true }
}

function validateCoverFits(
	sectionAMm: number,
	sectionBMm: number,
	coverMm: number,
): ValidationOutcome {
	if (!isFiniteNumber(coverMm) || coverMm < 0) {
		return fail('INVALID_REINFORCEMENT', 'coverMm')
	}

	if (coverMm * 2 >= sectionAMm || coverMm * 2 >= sectionBMm) {
		return fail('IMPOSSIBLE_COVER', 'coverMm')
	}

	return { ok: true }
}

function isPositiveLength(value: number): boolean {
	return (
		isFiniteNumber(value) &&
		value > 0 &&
		value <= MAX_LENGTH_MM
	)
}

function fail(
	code: FoundationCalculationError['code'],
	field?: string,
): ValidationOutcome {
	return { ok: false, error: { code, field } }
}
