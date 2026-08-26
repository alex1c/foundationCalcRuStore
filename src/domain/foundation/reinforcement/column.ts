import { applyWastePercent, countBarsAlongSpan } from '../math'
import type {
	ColumnGeometry,
	ColumnReinforcementInput,
	ReinforcementBreakdown,
	ReinforcementByDiameter,
	TraceStep,
} from '../types'
import {
	lengthMmToMeters,
	massFromLengthMm,
	theoreticalMassPerMeterKg,
} from './mass'

export interface ColumnReinforcementResult {
	breakdown: ReinforcementBreakdown
	trace: TraceStep[]
}

/**
 * Column reinforcement (material estimate).
 *
 * Longitudinal: barsPerColumn × height × quantity (+ waste).
 * Rectangular ties: count = floor(height/spacing)+1 per column;
 *   perimeter ≈ 2 × ((W − 2c) + (L − 2c)).
 * Circular ties: not computed in V1 (documented warning) — longitudinal still runs.
 */
export function calculateColumnReinforcement(
	geometry: ColumnGeometry,
	input: ColumnReinforcementInput,
): ColumnReinforcementResult {
	const warnings: string[] = []
	const heightMm = geometry.heightMm
	const quantity = geometry.quantity

	const longitudinalRawMm =
		input.longitudinalBarsPerColumn * heightMm * quantity
	const longitudinalMm = applyWastePercent(
		longitudinalRawMm,
		input.wastePercent,
	)

	let tieMm = 0
	let tieCountPerColumn = 0
	let tiePerimeterMm = 0

	if (geometry.shape === 'circular') {
		warnings.push(
			'CIRCULAR_TIES_NOT_IMPLEMENTED: transverse ties for circular columns are deferred; longitudinal bars only.',
		)
	} else {
		const clearWidthMm = geometry.widthMm - 2 * input.coverMm
		const clearLengthMm = geometry.lengthMm - 2 * input.coverMm
		tiePerimeterMm = 2 * (clearWidthMm + clearLengthMm)
		tieCountPerColumn = countBarsAlongSpan(heightMm, input.tieSpacingMm)
		const tieRawMm = tieCountPerColumn * tiePerimeterMm * quantity
		tieMm = applyWastePercent(tieRawMm, input.wastePercent)
	}

	const items = mergeByDiameter([
		makeItem(input.longitudinalDiameterMm, longitudinalMm),
		...(tieMm > 0 ? [makeItem(input.tieDiameterMm, tieMm)] : []),
	])

	const totalLengthMm = items.reduce((sum, item) => sum + item.lengthMm, 0)
	const totalMassKg = items.reduce((sum, item) => sum + item.massKg, 0)

	const breakdown: ReinforcementBreakdown = {
		items,
		totalLengthMm,
		totalLengthM: lengthMmToMeters(totalLengthMm),
		totalMassKg,
		details: {
			longitudinalBarsPerColumn: input.longitudinalBarsPerColumn,
			quantity,
			heightMm,
			tieCountPerColumn,
			tiePerimeterMm,
			coverMm: input.coverMm,
			wastePercent: input.wastePercent,
			circularTiesImplemented: geometry.shape !== 'circular',
			tieCountRule: 'floor(height/spacing)+1',
		},
		warnings,
	}

	const trace: TraceStep[] = [
		{
			id: 'rebar-column-long',
			title: 'Longitudinal reinforcement',
			detail:
				`${input.longitudinalBarsPerColumn} bars × ${heightMm} mm × ` +
				`${quantity} columns`,
			values: {
				longitudinalBarsPerColumn: input.longitudinalBarsPerColumn,
				heightMm,
				quantity,
				longitudinalMm,
			},
		},
	]

	if (geometry.shape === 'rectangular') {
		trace.push({
			id: 'rebar-column-ties',
			title: 'Transverse ties',
			detail:
				`${tieCountPerColumn} ties/column; perimeter ≈ ${tiePerimeterMm} mm`,
			values: { tieCountPerColumn, tiePerimeterMm, tieMm },
		})
	} else {
		trace.push({
			id: 'rebar-column-ties',
			title: 'Transverse ties',
			detail:
				'Not calculated for circular columns in V1 (correctness over feature count).',
			values: { circularTiesImplemented: false },
		})
	}

	trace.push({
		id: 'rebar-column-mass',
		title: 'Reinforcement mass',
		detail: `total ≈ ${totalMassKg} kg (theoretical d²/162)`,
		values: { totalMassKg, totalLengthMm },
	})

	return { breakdown, trace }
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
