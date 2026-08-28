import { createDefaultForm } from '@/features/foundation/input/parse-foundation-form'
import {
	assertNoRawDimensionParams,
} from '@/services/analytics'
import {
	buildCalculationCompletedParams,
	hasPricingInput,
	mapCommercialBarLength,
	mapFoundationType,
	mapReserveBucket,
	mapStripMode,
} from '../foundation-analytics-params'

describe('foundation analytics params', () => {
	it('maps categorical form values without raw dimensions', () => {
		const form = createDefaultForm('strip')
		form.stripMode = 'rectangular-outer'
		form.reservePreset = '10'
		form.commercialBarLengthPreset = '11.7'
		form.concretePricePerM3 = '5000'

		const params = buildCalculationCompletedParams(
			form,
			{
				foundationType: 'strip',
				normalizedInput: {} as never,
				baseConcreteVolumeMm3: 1,
				baseConcreteVolumeM3: 1,
				reservePercent: 10,
				reserveConcreteVolumeMm3: 0.1,
				reserveConcreteVolumeM3: 0.1,
				finalConcreteVolumeMm3: 1.1,
				finalConcreteVolumeM3: 1.1,
				formworkAreaMm2: 0,
				formworkAreaM2: 0,
				reinforcement: null,
				warnings: [],
				trace: [],
			},
			'calculator',
		)

		expect(mapFoundationType(form.foundationType)).toBe('strip')
		expect(mapStripMode(form.stripMode)).toBe('rectangular_outer')
		expect(mapReserveBucket(form.reservePreset)).toBe('10')
		expect(mapCommercialBarLength(form.commercialBarLengthPreset)).toBe('11.7')
		expect(hasPricingInput(form)).toBe(true)
		expect(params).toEqual(
			expect.objectContaining({
				foundation_type: 'strip',
				strip_mode: 'rectangular_outer',
				reserve_bucket: '10',
				reinforcement: false,
				has_pricing: true,
				commercial_bar_length: '11.7',
				source: 'calculator',
			}),
		)
		expect(() => assertNoRawDimensionParams(params)).not.toThrow()
	})
})
