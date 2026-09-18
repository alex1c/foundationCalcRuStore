import { calculateFoundation } from '@/domain/foundation'
import {
	createDefaultForm,
	parseFoundationForm,
} from '@/features/foundation/input/parse-foundation-form'
import { presentFoundationResult } from '@/features/foundation/presenter/present-foundation-result'
import { setLocale } from '@/i18n'

describe('foundation UX integration', () => {
	beforeAll(() => {
		setLocale('ru')
	})

	it('defaults strip total-length matches accepted concrete fixture', () => {
		const parsed = parseFoundationForm(createDefaultForm('strip'))
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(21.6, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(23.76, 9)

		const presented = presentFoundationResult(outcome.result)
		expect(presented.heroHeading).toContain('бетона')
		expect(presented.heroValue).toContain('23')
		expect(presented.lines.some((line) => line.id === 'base')).toBe(true)
		expect(presented.lines.some((line) => line.id === 'reserve-delta')).toBe(
			true,
		)
		expect(
			presented.sections?.some((section) => section.id === 'reinforcement'),
		).toBe(true)
		expect(
			presented.sections?.some((section) => section.id === 'formwork'),
		).toBe(true)
		expect(presented.explanationSteps.length).toBeGreaterThan(3)
	})

	it('slab 10×8×300 mm with 10% reserve matches smoke fixture', () => {
		const form = createDefaultForm('slab')
		form.slabThicknessMm = '300'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(24, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(26.4, 9)
	})

	it('rectangular columns 12×400×400×1500 match smoke fixture', () => {
		const parsed = parseFoundationForm(createDefaultForm('column'))
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		expect(outcome.result.baseConcreteVolumeM3).toBeCloseTo(2.88, 9)
		expect(outcome.result.finalConcreteVolumeM3).toBeCloseTo(3.168, 9)
	})

	it('presents circular-ties warning calmly without fake tie fields', () => {
		const form = createDefaultForm('column')
		form.columnShape = 'circular'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		const presented = presentFoundationResult(outcome.result)
		expect(
			presented.warnings?.some((warning) =>
				warning.toLowerCase().includes('хомут'),
			),
		).toBe(true)
		// Formwork assumptions must not flood the warning list.
		expect(
			presented.warnings?.every((warning) => !warning.startsWith('FORMWORK:')),
		).toBe(true)
	})

	it('localizes and rounds every explanation step for all foundation types', () => {
		for (const type of ['strip', 'slab', 'column'] as const) {
			const parsed = parseFoundationForm(createDefaultForm(type))
			expect(parsed.ok).toBe(true)
			if (!parsed.ok) {
				continue
			}

			const outcome = calculateFoundation(parsed.input)
			expect(outcome.ok).toBe(true)
			if (!outcome.ok) {
				continue
			}

			const explanation = presentFoundationResult(outcome.result)
				.explanationSteps.map((step) => `${step.title}: ${step.body}`)
				.join('\n')
			expect(explanation).not.toMatch(/[A-Za-z]{3,}/)
			expect(explanation).not.toMatch(/[.,]\d{6,}/)
		}
	})

	it('reset defaults restore a valid strip calculation', () => {
		const dirty = createDefaultForm('strip')
		dirty.totalLengthM = '99'
		dirty.stripWidthMm = '999'
		const reset = createDefaultForm('strip')
		expect(reset.totalLengthM).toBe('36')
		expect(reset.stripWidthMm).toBe('400')

		const parsed = parseFoundationForm(reset)
		expect(parsed.ok).toBe(true)
	})
})
