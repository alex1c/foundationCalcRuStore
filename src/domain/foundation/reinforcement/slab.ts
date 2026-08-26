import { applyWastePercent, countBarsAlongSpan } from '../math'
import type {
	ReinforcementBreakdown,
	SlabGeometry,
	SlabReinforcementInput,
	TraceStep,
} from '../types'
import {
	lengthMmToMeters,
	massFromLengthMm,
	theoreticalMassPerMeterKg,
} from './mass'

export interface SlabReinforcementResult {
	breakdown: ReinforcementBreakdown
	trace: TraceStep[]
}

/**
 * Slab grid reinforcement.
 *
 * Usable spans subtract edge cover on both sides.
 * Bars parallel to length (A): count = floor(usableWidth / spacing) + 1,
 *   each bar length = usableLength.
 * Bars parallel to width (B): count = floor(usableLength / spacing) + 1,
 *   each bar length = usableWidth.
 * Total length = (lengthA + lengthB) × layers × (1 + waste/100).
 *
 * Using floor(span/spacing)+1 places bars at both ends of the usable span
 * and avoids inventing an extra bar when spacing divides the span exactly.
 */
export function calculateSlabReinforcement(
	geometry: SlabGeometry,
	input: SlabReinforcementInput,
): SlabReinforcementResult {
	const usableLengthMm = geometry.lengthMm - 2 * input.edgeCoverMm
	const usableWidthMm = geometry.widthMm - 2 * input.edgeCoverMm

	const barsAlongLength = countBarsAlongSpan(
		usableWidthMm,
		input.spacingMm,
	)
	const barsAlongWidth = countBarsAlongSpan(
		usableLengthMm,
		input.spacingMm,
	)

	const lengthPerLayerMm =
		barsAlongLength * usableLengthMm + barsAlongWidth * usableWidthMm
	const lengthAllLayersMm = lengthPerLayerMm * input.layers
	const totalLengthMm = applyWastePercent(
		lengthAllLayersMm,
		input.wastePercent,
	)

	const massPerMeterKg = theoreticalMassPerMeterKg(input.diameterMm)
	const massKg = massFromLengthMm(totalLengthMm, input.diameterMm)

	const breakdown: ReinforcementBreakdown = {
		items: [
			{
				diameterMm: input.diameterMm,
				lengthMm: totalLengthMm,
				lengthM: lengthMmToMeters(totalLengthMm),
				massKg,
				massPerMeterKg,
			},
		],
		totalLengthMm,
		totalLengthM: lengthMmToMeters(totalLengthMm),
		totalMassKg: massKg,
		details: {
			usableLengthMm,
			usableWidthMm,
			barsAlongLength,
			barsAlongWidth,
			lengthPerLayerMm,
			layers: input.layers,
			spacingMm: input.spacingMm,
			edgeCoverMm: input.edgeCoverMm,
			wastePercent: input.wastePercent,
			barCountRule: 'floor(usableSpan/spacing)+1',
		},
		warnings: [],
	}

	return {
		breakdown,
		trace: [
			{
				id: 'rebar-slab-usable',
				title: 'Usable grid spans',
				detail:
					`${usableLengthMm} × ${usableWidthMm} mm ` +
					`(edge cover ${input.edgeCoverMm} mm each side)`,
				values: { usableLengthMm, usableWidthMm },
			},
			{
				id: 'rebar-slab-counts',
				title: 'Bars per layer',
				detail:
					`along length: ${barsAlongLength}; along width: ${barsAlongWidth} ` +
					'(floor(span/spacing)+1)',
				values: { barsAlongLength, barsAlongWidth },
			},
			{
				id: 'rebar-slab-layers',
				title: 'Layers',
				detail: `${input.layers}`,
				values: {
					layers: input.layers,
					lengthPerLayerMm,
					totalLengthMm,
				},
			},
			{
				id: 'rebar-slab-mass',
				title: 'Reinforcement mass',
				detail: `Ø${input.diameterMm} → ${massKg} kg (d²/162)`,
				values: { massKg, massPerMeterKg },
			},
		],
	}
}
