import { normalizeDecimalInput, parseUserDecimalNumber } from '@/units'
import {
	calculateFoundation,
	createDefaultStripInput,
	roundVolumeM3ForDisplay,
	theoreticalMassPerMeterKg,
} from '../index'
import type { FoundationCalculationInput } from '../types'

describe('reinforcement mass (d²/162)', () => {
	const fixtures: { d: number; expectedKgPerM: number }[] = [
		{ d: 6, expectedKgPerM: 36 / 162 },
		{ d: 8, expectedKgPerM: 64 / 162 },
		{ d: 10, expectedKgPerM: 100 / 162 },
		{ d: 12, expectedKgPerM: 144 / 162 },
		{ d: 14, expectedKgPerM: 196 / 162 },
		{ d: 16, expectedKgPerM: 256 / 162 },
	]

	it.each(fixtures)('Ø$d matches theoretical mass', ({ d, expectedKgPerM }) => {
		expect(theoreticalMassPerMeterKg(d)).toBeCloseTo(expectedKgPerM, 10)
		// Cross-check against common handbook rounded values (±0.5%).
		const handbook: Record<number, number> = {
			6: 0.222,
			8: 0.395,
			10: 0.617,
			12: 0.888,
			14: 1.21,
			16: 1.58,
		}
		expect(theoreticalMassPerMeterKg(d)).toBeCloseTo(handbook[d], 2)
	})
})

describe('strip foundation', () => {
	it('calculates total-length concrete with explicit reserve', () => {
		const input = createDefaultStripInput()
		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		// 36 m × 0.4 m × 1.5 m = 21.6 m³
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(21.6, 9)
		expect(outcome.result.reservePercent).toBe(10)
		expect(outcome.result.reserveConcreteVolumeM3).toBeCloseTo(2.16, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(23.76, 9)
	})

	it('derives rectangular-outer volume without double-counting corners', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'strip',
			geometry: {
				mode: 'rectangular-outer',
				outerLengthMm: 10_000,
				outerWidthMm: 8_000,
				stripWidthMm: 400,
				heightMm: 1_500,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: false,
				longitudinalDiameterMm: 12,
				longitudinalBarCount: 4,
				stirrupDiameterMm: 8,
				stirrupSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		// Lc = 2×((10000−400)+(8000−400)) = 2×(9600+7600) = 34400 mm
		// V = 34.4 × 0.4 × 1.5 = 20.64 m³
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(20.64, 9)

		// Equivalence check vs outer − inner:
		const outer = 10 * 8 * 1.5
		const inner = (10 - 0.8) * (8 - 0.8) * 1.5
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(outer - inner, 9)

		const centrelineStep = outcome.result.trace.find(
			(step) => step.id === 'strip-centreline',
		)
		expect(centrelineStep?.values?.centrelineLengthMm).toBe(34_400)
	})

	it('calculates longitudinal bars, stirrups, mass, and formwork', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'strip',
			geometry: {
				mode: 'total-length',
				totalLengthMm: 10_000,
				widthMm: 400,
				heightMm: 600,
			},
			reservePercent: 10,
			reinforcement: {
				enabled: true,
				longitudinalDiameterMm: 12,
				longitudinalBarCount: 4,
				stirrupDiameterMm: 8,
				stirrupSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		const rebar = outcome.result.reinforcement
		// Longitudinal: 4 × 10 m = 40 m
		// Stirrups: floor(10000/200)+1 = 51; perimeter = 2×((400−100)+(600−100)) = 1600 mm
		// Stirrup length = 51 × 1.6 = 81.6 m
		expect(rebar.details.stirrupCount).toBe(51)
		expect(rebar.details.stirrupPerimeterMm).toBe(1_600)

		const d12 = rebar.items.find((item) => item.diameterMm === 12)
		const d8 = rebar.items.find((item) => item.diameterMm === 8)
		expect(d12?.lengthM).toBeCloseTo(40, 9)
		expect(d12?.massKg).toBeCloseTo(40 * (144 / 162), 9)
		expect(d8?.lengthM).toBeCloseTo(81.6, 9)
		expect(d8?.massKg).toBeCloseTo(81.6 * (64 / 162), 9)

		// Formwork both sides: 2 × 10 × 0.6 = 12 m²
		expect(outcome.result.formworkAreaM2).toBeCloseTo(12, 9)
	})

	it('handles non-even stirrup spacing with floor(L/s)+1', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'strip',
			geometry: {
				mode: 'total-length',
				totalLengthMm: 1_050,
				widthMm: 400,
				heightMm: 600,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: true,
				longitudinalDiameterMm: 12,
				longitudinalBarCount: 4,
				stirrupDiameterMm: 8,
				stirrupSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		// floor(1050/200)+1 = 5+1 = 6
		expect(outcome.result.reinforcement.details.stirrupCount).toBe(6)
	})
})

describe('slab foundation', () => {
	it('calculates volume and reserve', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'slab',
			geometry: {
				lengthMm: 10_000,
				widthMm: 8_000,
				thicknessMm: 200,
			},
			reservePercent: 10,
			reinforcement: {
				enabled: false,
				diameterMm: 12,
				spacingMm: 200,
				layers: 2,
				edgeCoverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(16, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(17.6, 9)
	})

	it('calculates two-layer grid when span is divisible by spacing', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'slab',
			geometry: {
				lengthMm: 4_000,
				widthMm: 3_000,
				thicknessMm: 200,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: true,
				diameterMm: 12,
				spacingMm: 200,
				layers: 2,
				edgeCoverMm: 0,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		const rebar = outcome.result.reinforcement
		// usable 4000×3000; barsAlongLength = floor(3000/200)+1 = 16
		// barsAlongWidth = floor(4000/200)+1 = 21
		expect(rebar.details.barsAlongLength).toBe(16)
		expect(rebar.details.barsAlongWidth).toBe(21)
		// per layer: 16×4 + 21×3 = 64 + 63 = 127 m; ×2 layers = 254 m
		expect(rebar.totalLengthM).toBeCloseTo(254, 9)
		expect(rebar.totalMassKg).toBeCloseTo(254 * (144 / 162), 9)
	})

	it('calculates grid when dimensions are not divisible by spacing', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'slab',
			geometry: {
				lengthMm: 4_100,
				widthMm: 3_050,
				thicknessMm: 200,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: true,
				diameterMm: 12,
				spacingMm: 200,
				layers: 1,
				edgeCoverMm: 0,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		// floor(3050/200)+1 = 15+1 = 16; floor(4100/200)+1 = 20+1 = 21
		expect(outcome.result.reinforcement.details.barsAlongLength).toBe(16)
		expect(outcome.result.reinforcement.details.barsAlongWidth).toBe(21)
		// 16×4.1 + 21×3.05 = 65.6 + 64.05 = 129.65 m
		expect(outcome.result.reinforcement.totalLengthM).toBeCloseTo(129.65, 9)
	})
})

describe('column foundation', () => {
	it('calculates rectangular volume for multiple columns with reserve', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'column',
			geometry: {
				shape: 'rectangular',
				widthMm: 400,
				lengthMm: 400,
				heightMm: 1_500,
				quantity: 12,
			},
			reservePercent: 10,
			reinforcement: {
				enabled: false,
				longitudinalDiameterMm: 12,
				longitudinalBarsPerColumn: 4,
				tieDiameterMm: 8,
				tieSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		// 0.4×0.4×1.5×12 = 2.88 m³; +10% = 3.168
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(2.88, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(3.168, 9)
	})

	it('calculates circular volume with π×r²×H×N', () => {
		const input: FoundationCalculationInput = {
			foundationType: 'column',
			geometry: {
				shape: 'circular',
				diameterMm: 400,
				heightMm: 1_500,
				quantity: 4,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: false,
				longitudinalDiameterMm: 12,
				longitudinalBarsPerColumn: 6,
				tieDiameterMm: 8,
				tieSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const outcome = calculateFoundation(input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		const expectedOne = Math.PI * 0.2 * 0.2 * 1.5
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(expectedOne * 4, 9)
	})

	it('calculates rectangular reinforcement and warns for circular ties', () => {
		const rect: FoundationCalculationInput = {
			foundationType: 'column',
			geometry: {
				shape: 'rectangular',
				widthMm: 400,
				lengthMm: 400,
				heightMm: 2_000,
				quantity: 2,
			},
			reservePercent: 0,
			reinforcement: {
				enabled: true,
				longitudinalDiameterMm: 12,
				longitudinalBarsPerColumn: 4,
				tieDiameterMm: 8,
				tieSpacingMm: 200,
				coverMm: 50,
				wastePercent: 0,
			},
		}

		const rectOutcome = calculateFoundation(rect)
		expect(rectOutcome.ok).toBe(true)
		if (!rectOutcome.ok || !rectOutcome.result.reinforcement) {
			return
		}

		// Long: 4 × 2 m × 2 = 16 m
		// Ties: floor(2000/200)+1 = 11; perimeter = 2×((400−100)+(400−100)) = 1200 mm
		// Tie length = 11 × 1.2 × 2 = 26.4 m
		expect(rectOutcome.result.reinforcement.details.tieCountPerColumn).toBe(11)
		const d12 = rectOutcome.result.reinforcement.items.find(
			(item) => item.diameterMm === 12,
		)
		const d8 = rectOutcome.result.reinforcement.items.find(
			(item) => item.diameterMm === 8,
		)
		expect(d12?.lengthM).toBeCloseTo(16, 9)
		expect(d8?.lengthM).toBeCloseTo(26.4, 9)

		const circular: FoundationCalculationInput = {
			...rect,
			geometry: {
				shape: 'circular',
				diameterMm: 400,
				heightMm: 2_000,
				quantity: 2,
			},
		}
		const circOutcome = calculateFoundation(circular)
		expect(circOutcome.ok).toBe(true)
		if (!circOutcome.ok || !circOutcome.result.reinforcement) {
			return
		}

		expect(
			circOutcome.result.reinforcement.warnings.some((w) =>
				w.includes('CIRCULAR_TIES_NOT_IMPLEMENTED'),
			),
		).toBe(true)
		expect(
			circOutcome.result.reinforcement.items.every(
				(item) => item.diameterMm === 12,
			),
		).toBe(true)
	})
})

describe('validation and normalization', () => {
	it('rejects zero and negative dimensions', () => {
		const zero = calculateFoundation({
			foundationType: 'slab',
			geometry: { lengthMm: 0, widthMm: 5_000, thicknessMm: 200 },
			reservePercent: 10,
			reinforcement: {
				enabled: false,
				diameterMm: 12,
				spacingMm: 200,
				layers: 1,
				edgeCoverMm: 0,
				wastePercent: 0,
			},
		})
		expect(zero.ok).toBe(false)
		if (!zero.ok) {
			expect(zero.error.code).toBe('INVALID_DIMENSION')
		}

		const negative = calculateFoundation({
			foundationType: 'slab',
			geometry: { lengthMm: -1, widthMm: 5_000, thicknessMm: 200 },
			reservePercent: 10,
			reinforcement: {
				enabled: false,
				diameterMm: 12,
				spacingMm: 200,
				layers: 1,
				edgeCoverMm: 0,
				wastePercent: 0,
			},
		})
		expect(negative.ok).toBe(false)
	})

	it('rejects negative reserve and impossible cover', () => {
		const reserve = calculateFoundation({
			...createDefaultStripInput(),
			reservePercent: -1,
		})
		expect(reserve.ok).toBe(false)
		if (!reserve.ok) {
			expect(reserve.error.code).toBe('INVALID_RESERVE')
		}

		const cover = calculateFoundation({
			foundationType: 'strip',
			geometry: {
				mode: 'total-length',
				totalLengthMm: 10_000,
				widthMm: 200,
				heightMm: 200,
			},
			reservePercent: 10,
			reinforcement: {
				enabled: true,
				longitudinalDiameterMm: 12,
				longitudinalBarCount: 4,
				stirrupDiameterMm: 8,
				stirrupSpacingMm: 200,
				coverMm: 100,
				wastePercent: 0,
			},
		})
		expect(cover.ok).toBe(false)
		if (!cover.ok) {
			expect(cover.error.code).toBe('IMPOSSIBLE_COVER')
		}
	})

	it('rejects slab cover that leaves a zero usable grid span', () => {
		const outcome = calculateFoundation({
			foundationType: 'slab',
			geometry: { lengthMm: 4_000, widthMm: 3_000, thicknessMm: 200 },
			reservePercent: 0,
			reinforcement: {
				enabled: true,
				diameterMm: 12,
				spacingMm: 200,
				layers: 1,
				edgeCoverMm: 1_500,
				wastePercent: 0,
			},
		})

		expect(outcome.ok).toBe(false)
		if (!outcome.ok) {
			expect(outcome.error.code).toBe('IMPOSSIBLE_COVER')
			expect(outcome.error.field).toBe('edgeCoverMm')
		}
	})

	it('accepts very large but realistic dimensions', () => {
		const outcome = calculateFoundation({
			foundationType: 'slab',
			geometry: {
				lengthMm: 100_000,
				widthMm: 80_000,
				thicknessMm: 300,
			},
			reservePercent: 5,
			reinforcement: {
				enabled: false,
				diameterMm: 12,
				spacingMm: 200,
				layers: 1,
				edgeCoverMm: 0,
				wastePercent: 0,
			},
		})
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}
		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(2_400, 6)
	})

	it('is deterministic across repeated calculations', () => {
		const input = createDefaultStripInput()
		const a = calculateFoundation(input)
		const b = calculateFoundation(input)
		expect(a).toEqual(b)
	})

	it('keeps presentation rounding separate from raw results', () => {
		const outcome = calculateFoundation(createDefaultStripInput())
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		const raw = outcome.result.finalConcreteVolumeM3
		const displayed = roundVolumeM3ForDisplay(raw)
		expect(raw).toBeCloseTo(23.76, 9)
		expect(displayed).toBe(23.76)
		// Mutating display must not change stored raw on a second calculate.
		const again = calculateFoundation(createDefaultStripInput())
		expect(again.ok && again.result.finalConcreteVolumeM3).toBe(raw)
	})
})

describe('comma decimal normalization (UI units layer)', () => {
	it('normalizes comma to dot and parses user decimals', () => {
		expect(normalizeDecimalInput('4,5')).toBe('4.5')
		expect(parseUserDecimalNumber('4,5')).toEqual({ ok: true, value: 4.5 })
		expect(parseUserDecimalNumber('36')).toEqual({ ok: true, value: 36 })
		expect(parseUserDecimalNumber('4,')).toEqual({
			ok: false,
			code: 'INVALID_FORMAT',
		})
	})
})
