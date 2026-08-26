import {
	cubicMillimetersToCubicMeters,
	squareMillimetersToSquareMeters,
} from '@/units/volume'
import {
	calculateColumnConcrete,
	calculateSlabConcrete,
	calculateStripConcrete,
} from './concrete'
import {
	calculateColumnFormwork,
	calculateSlabFormwork,
	calculateStripFormwork,
} from './formwork'
import { normalizeFoundationInput } from './normalize'
import { calculateColumnReinforcement } from './reinforcement/column'
import { calculateSlabReinforcement } from './reinforcement/slab'
import { calculateStripReinforcement } from './reinforcement/strip'
import type {
	FoundationCalculationInput,
	FoundationCalculationOutcome,
	FoundationCalculationResult,
	ReinforcementBreakdown,
	TraceStep,
} from './types'
import { validateFoundationInput } from './validate'

/**
 * Public calculation entry: normalize → validate → calculate.
 * React components must call this instead of duplicating formulas.
 */
export function calculateFoundation(
	input: FoundationCalculationInput,
): FoundationCalculationOutcome {
	const normalized = normalizeFoundationInput(input)
	const validation = validateFoundationInput(normalized)

	if (!validation.ok) {
		return validation
	}

	return { ok: true, result: computeFoundation(normalized) }
}

function computeFoundation(
	input: FoundationCalculationInput,
): FoundationCalculationResult {
	const warnings: string[] = []
	const trace: TraceStep[] = []

	let baseVolumeMm3 = 0
	let formworkAreaMm2 = 0
	let reinforcement: ReinforcementBreakdown | null = null
	let stripPathLengthMm: number | null = null
	let sectionWidthMm = 0
	let sectionHeightMm = 0

	if (input.foundationType === 'strip') {
		const concrete = calculateStripConcrete(input.geometry)
		baseVolumeMm3 = concrete.baseVolumeMm3
		stripPathLengthMm = concrete.stripPathLengthMm
		trace.push(...concrete.trace)

		const formwork = calculateStripFormwork(input.geometry)
		formworkAreaMm2 = formwork.areaMm2
		trace.push(...formwork.trace)
		warnings.push(...formwork.assumptions.map((a) => `FORMWORK: ${a}`))

		if (input.geometry.mode === 'total-length') {
			sectionWidthMm = input.geometry.widthMm
			sectionHeightMm = input.geometry.heightMm
		} else {
			sectionWidthMm = input.geometry.stripWidthMm
			sectionHeightMm = input.geometry.heightMm
		}

		if (input.reinforcement.enabled && stripPathLengthMm !== null) {
			const rebar = calculateStripReinforcement(
				input.geometry,
				stripPathLengthMm,
				sectionWidthMm,
				sectionHeightMm,
				input.reinforcement,
			)
			reinforcement = rebar.breakdown
			trace.push(...rebar.trace)
			warnings.push(...rebar.breakdown.warnings)
		}
	} else if (input.foundationType === 'slab') {
		const concrete = calculateSlabConcrete(input.geometry)
		baseVolumeMm3 = concrete.baseVolumeMm3
		trace.push(...concrete.trace)

		const formwork = calculateSlabFormwork(input.geometry)
		formworkAreaMm2 = formwork.areaMm2
		trace.push(...formwork.trace)
		warnings.push(...formwork.assumptions.map((a) => `FORMWORK: ${a}`))

		if (input.reinforcement.enabled) {
			const rebar = calculateSlabReinforcement(
				input.geometry,
				input.reinforcement,
			)
			reinforcement = rebar.breakdown
			trace.push(...rebar.trace)
			warnings.push(...rebar.breakdown.warnings)
		}
	} else {
		const concrete = calculateColumnConcrete(input.geometry)
		baseVolumeMm3 = concrete.baseVolumeMm3
		trace.push(...concrete.trace)

		const formwork = calculateColumnFormwork(input.geometry)
		formworkAreaMm2 = formwork.areaMm2
		trace.push(...formwork.trace)
		warnings.push(...formwork.assumptions.map((a) => `FORMWORK: ${a}`))

		if (input.reinforcement.enabled) {
			const rebar = calculateColumnReinforcement(
				input.geometry,
				input.reinforcement,
			)
			reinforcement = rebar.breakdown
			trace.push(...rebar.trace)
			warnings.push(...rebar.breakdown.warnings)
		}
	}

	const reserveFactor = 1 + input.reservePercent / 100
	const finalVolumeMm3 = baseVolumeMm3 * reserveFactor
	const reserveVolumeMm3 = finalVolumeMm3 - baseVolumeMm3

	const baseConcreteVolumeM3 = cubicMillimetersToCubicMeters(baseVolumeMm3)
	const reserveConcreteVolumeM3 =
		cubicMillimetersToCubicMeters(reserveVolumeMm3)
	const finalConcreteVolumeM3 = cubicMillimetersToCubicMeters(finalVolumeMm3)

	trace.push({
		id: 'reserve',
		title: `Reserve ${input.reservePercent}%`,
		detail: `${reserveConcreteVolumeM3} m³`,
		values: {
			reservePercent: input.reservePercent,
			reserveVolumeMm3,
			reserveConcreteVolumeM3,
		},
	})
	trace.push({
		id: 'final-concrete',
		title: 'Final concrete',
		detail: `base × (1 + reserve/100) = ${finalConcreteVolumeM3} m³`,
		values: {
			baseConcreteVolumeM3,
			finalConcreteVolumeM3,
		},
	})

	return {
		foundationType: input.foundationType,
		normalizedInput: input,
		baseConcreteVolumeMm3: baseVolumeMm3,
		baseConcreteVolumeM3,
		reservePercent: input.reservePercent,
		reserveConcreteVolumeMm3: reserveVolumeMm3,
		reserveConcreteVolumeM3,
		finalConcreteVolumeMm3: finalVolumeMm3,
		finalConcreteVolumeM3,
		reinforcement,
		formworkAreaMm2,
		formworkAreaM2: squareMillimetersToSquareMeters(formworkAreaMm2),
		warnings,
		trace,
	}
}
