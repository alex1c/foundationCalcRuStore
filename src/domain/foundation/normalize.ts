import { roundToMillimeters } from './math'
import type {
	ColumnReinforcementInput,
	FoundationCalculationInput,
	SlabReinforcementInput,
	StripReinforcementInput,
} from './types'

/**
 * Normalizes harmless numeric noise (nearest mm) without repairing invalid data.
 * Does not invent missing dimensions or clamp invalid reinforcement.
 */
export function normalizeFoundationInput(
	input: FoundationCalculationInput,
): FoundationCalculationInput {
	if (input.foundationType === 'strip') {
		if (input.geometry.mode === 'total-length') {
			return {
				...input,
				geometry: {
					mode: 'total-length',
					totalLengthMm: roundToMillimeters(input.geometry.totalLengthMm),
					widthMm: roundToMillimeters(input.geometry.widthMm),
					heightMm: roundToMillimeters(input.geometry.heightMm),
				},
				reinforcement: normalizeStripReinforcement(input.reinforcement),
			}
		}

		return {
			...input,
			geometry: {
				mode: 'rectangular-outer',
				outerLengthMm: roundToMillimeters(input.geometry.outerLengthMm),
				outerWidthMm: roundToMillimeters(input.geometry.outerWidthMm),
				stripWidthMm: roundToMillimeters(input.geometry.stripWidthMm),
				heightMm: roundToMillimeters(input.geometry.heightMm),
			},
			reinforcement: normalizeStripReinforcement(input.reinforcement),
		}
	}

	if (input.foundationType === 'slab') {
		return {
			...input,
			geometry: {
				lengthMm: roundToMillimeters(input.geometry.lengthMm),
				widthMm: roundToMillimeters(input.geometry.widthMm),
				thicknessMm: roundToMillimeters(input.geometry.thicknessMm),
			},
			reinforcement: normalizeSlabReinforcement(input.reinforcement),
		}
	}

	if (input.geometry.shape === 'rectangular') {
		return {
			...input,
			geometry: {
				shape: 'rectangular',
				widthMm: roundToMillimeters(input.geometry.widthMm),
				lengthMm: roundToMillimeters(input.geometry.lengthMm),
				heightMm: roundToMillimeters(input.geometry.heightMm),
				quantity: input.geometry.quantity,
			},
			reinforcement: normalizeColumnReinforcement(input.reinforcement),
		}
	}

	return {
		...input,
		geometry: {
			shape: 'circular',
			diameterMm: roundToMillimeters(input.geometry.diameterMm),
			heightMm: roundToMillimeters(input.geometry.heightMm),
			quantity: input.geometry.quantity,
		},
		reinforcement: normalizeColumnReinforcement(input.reinforcement),
	}
}

function normalizeStripReinforcement(
	reinforcement: StripReinforcementInput,
): StripReinforcementInput {
	return {
		...reinforcement,
		longitudinalDiameterMm: roundToMillimeters(
			reinforcement.longitudinalDiameterMm,
		),
		stirrupDiameterMm: roundToMillimeters(reinforcement.stirrupDiameterMm),
		stirrupSpacingMm: roundToMillimeters(reinforcement.stirrupSpacingMm),
		coverMm: roundToMillimeters(reinforcement.coverMm),
	}
}

function normalizeSlabReinforcement(
	reinforcement: SlabReinforcementInput,
): SlabReinforcementInput {
	return {
		...reinforcement,
		diameterMm: roundToMillimeters(reinforcement.diameterMm),
		spacingMm: roundToMillimeters(reinforcement.spacingMm),
		edgeCoverMm: roundToMillimeters(reinforcement.edgeCoverMm),
	}
}

function normalizeColumnReinforcement(
	reinforcement: ColumnReinforcementInput,
): ColumnReinforcementInput {
	return {
		...reinforcement,
		longitudinalDiameterMm: roundToMillimeters(
			reinforcement.longitudinalDiameterMm,
		),
		tieDiameterMm: roundToMillimeters(reinforcement.tieDiameterMm),
		tieSpacingMm: roundToMillimeters(reinforcement.tieSpacingMm),
		coverMm: roundToMillimeters(reinforcement.coverMm),
	}
}
