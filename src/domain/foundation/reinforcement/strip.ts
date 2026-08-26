import { applyWastePercent, countBarsAlongSpan } from '../math'
import type {
	ReinforcementBreakdown,
	ReinforcementByDiameter,
	StripGeometry,
	StripReinforcementInput,
	TraceStep,
} from '../types'
import {
	lengthMmToMeters,
	massFromLengthMm,
	theoreticalMassPerMeterKg,
} from './mass'

export interface StripReinforcementResult {
	breakdown: ReinforcementBreakdown
	trace: TraceStep[]
}

/**
 * Strip reinforcement from user-defined geometry parameters.
 *
 * Longitudinal: barCount × pathLength (with optional waste).
 * Stirrups: count = floor(pathLength / spacing) + 1;
 *   centreline perimeter ≈ 2 × ((W − 2c) + (H − 2c)).
 * Hooks / lap splices are not invented — only explicit wastePercent.
 */
export function calculateStripReinforcement(
	geometry: StripGeometry,
	pathLengthMm: number,
	sectionWidthMm: number,
	sectionHeightMm: number,
	input: StripReinforcementInput,
): StripReinforcementResult {
	const clearWidthMm = sectionWidthMm - 2 * input.coverMm
	const clearHeightMm = sectionHeightMm - 2 * input.coverMm
	const stirrupPerimeterMm = 2 * (clearWidthMm + clearHeightMm)
	const stirrupCount = countBarsAlongSpan(pathLengthMm, input.stirrupSpacingMm)

	const longitudinalRawMm =
		input.longitudinalBarCount * pathLengthMm
	const stirrupRawMm = stirrupCount * stirrupPerimeterMm

	const longitudinalMm = applyWastePercent(
		longitudinalRawMm,
		input.wastePercent,
	)
	const stirrupMm = applyWastePercent(stirrupRawMm, input.wastePercent)

	const items = mergeByDiameter([
		makeItem(input.longitudinalDiameterMm, longitudinalMm),
		makeItem(input.stirrupDiameterMm, stirrupMm),
	])

	const totalLengthMm = items.reduce((sum, item) => sum + item.lengthMm, 0)
	const totalMassKg = items.reduce((sum, item) => sum + item.massKg, 0)

	const breakdown: ReinforcementBreakdown = {
		items,
		totalLengthMm,
		totalLengthM: lengthMmToMeters(totalLengthMm),
		totalMassKg,
		details: {
			pathLengthMm,
			longitudinalBarCount: input.longitudinalBarCount,
			stirrupCount,
			stirrupPerimeterMm,
			clearWidthMm,
			clearHeightMm,
			coverMm: input.coverMm,
			wastePercent: input.wastePercent,
			stirrupCountRule: 'floor(pathLength/spacing)+1',
		},
		warnings: [],
	}

	const geometryNote =
		geometry.mode === 'total-length'
			? 'path = total strip length'
			: 'path = centreline strip length'

	return {
		breakdown,
		trace: [
			{
				id: 'rebar-strip-long',
				title: 'Longitudinal reinforcement',
				detail:
					`${input.longitudinalBarCount} bars × ${pathLengthMm} mm ` +
					`(${geometryNote})`,
				values: {
					longitudinalBarCount: input.longitudinalBarCount,
					pathLengthMm,
					longitudinalMm,
				},
			},
			{
				id: 'rebar-strip-stirrups',
				title: 'Stirrups',
				detail:
					`count = floor(L/spacing)+1 = ${stirrupCount}; ` +
					`perimeter ≈ 2×((W−2c)+(H−2c)) = ${stirrupPerimeterMm} mm`,
				values: {
					stirrupCount,
					stirrupPerimeterMm,
					stirrupSpacingMm: input.stirrupSpacingMm,
				},
			},
			{
				id: 'rebar-strip-mass',
				title: 'Reinforcement mass',
				detail: `total ≈ ${totalMassKg} kg (theoretical d²/162)`,
				values: { totalMassKg, totalLengthMm },
			},
		],
	}
}

function makeItem(diameterMm: number, lengthMm: number): ReinforcementByDiameter {
	return {
		diameterMm,
		lengthMm,
		lengthM: lengthMmToMeters(lengthMm),
		massKg: massFromLengthMm(lengthMm, diameterMm),
		massPerMeterKg: theoreticalMassPerMeterKg(diameterMm),
	}
}

/** Merges lengths for identical diameters (e.g. if long == stirrup Ø). */
function mergeByDiameter(
	items: ReinforcementByDiameter[],
): ReinforcementByDiameter[] {
	const map = new Map<number, ReinforcementByDiameter>()

	for (const item of items) {
		const existing = map.get(item.diameterMm)
		if (!existing) {
			map.set(item.diameterMm, { ...item })
			continue
		}

		const lengthMm = existing.lengthMm + item.lengthMm
		map.set(item.diameterMm, {
			diameterMm: item.diameterMm,
			lengthMm,
			lengthM: lengthMmToMeters(lengthMm),
			massKg: massFromLengthMm(lengthMm, item.diameterMm),
			massPerMeterKg: item.massPerMeterKg,
		})
	}

	return [...map.values()].sort((a, b) => a.diameterMm - b.diameterMm)
}
