/**
 * Optional material pricing unit tests (pure domain).
 */

import { calculateFoundationPricing } from '../index'

describe('calculateFoundationPricing', () => {
	const quantities = {
		finalConcreteVolumeM3: 10,
		formworkAreaM2: 40,
		rebarByDiameter: [
			{
				diameterMm: 12,
				calculatedMassKg: 100,
				commercialEquivalentMassKg: 120,
			},
			{
				diameterMm: 8,
				calculatedMassKg: 50,
				commercialEquivalentMassKg: 60,
			},
		],
	}

	it('omits unknown prices instead of treating them as zero', () => {
		const result = calculateFoundationPricing(quantities, {
			concretePricePerM3: null,
			generalRebarPricePerKg: null,
			formworkPricePerM2: null,
			rebarPricePerKgByDiameter: new Map(),
		})

		expect(result.lines).toHaveLength(0)
		expect(result.missing).toEqual(['concrete', 'rebar', 'formwork'])
		expect(result.calculatedMaterialsTotalRub).toBeNull()
		expect(result.purchaseOrientedTotalRub).toBeNull()
	})

	it('prices concrete and formwork when provided', () => {
		const result = calculateFoundationPricing(quantities, {
			concretePricePerM3: 5000,
			generalRebarPricePerKg: null,
			formworkPricePerM2: 200,
			rebarPricePerKgByDiameter: new Map(),
		})

		expect(result.missing).toEqual(['rebar'])
		expect(result.lines).toHaveLength(2)
		expect(result.calculatedMaterialsTotalRub).toBe(5000 * 10 + 200 * 40)
		expect(result.purchaseOrientedTotalRub).toBe(5000 * 10 + 200 * 40)
	})

	it('uses per-diameter rebar price with general fallback', () => {
		const result = calculateFoundationPricing(quantities, {
			concretePricePerM3: null,
			generalRebarPricePerKg: 70,
			formworkPricePerM2: null,
			rebarPricePerKgByDiameter: new Map([[12, 80]]),
		})

		const calc12 = result.lines.find((line) => line.id === 'rebar-calc-12')
		const commercial12 = result.lines.find(
			(line) => line.id === 'rebar-commercial-12',
		)
		const calc8 = result.lines.find((line) => line.id === 'rebar-calc-8')
		const commercial8 = result.lines.find(
			(line) => line.id === 'rebar-commercial-8',
		)

		expect(calc12?.unitPrice).toBe(80)
		expect(calc12?.totalRub).toBe(8000)
		expect(commercial12?.totalRub).toBe(9600)
		expect(calc8?.unitPrice).toBe(70)
		expect(calc8?.totalRub).toBe(3500)
		expect(commercial8?.totalRub).toBe(4200)

		expect(result.calculatedMaterialsTotalRub).toBe(8000 + 3500)
		expect(result.purchaseOrientedTotalRub).toBe(9600 + 4200)
		expect(result.missing).toEqual(['concrete', 'formwork'])
	})

	it('prefers purchase-oriented total when commercial rebar is priced', () => {
		const result = calculateFoundationPricing(quantities, {
			concretePricePerM3: 1000,
			generalRebarPricePerKg: 10,
			formworkPricePerM2: 5,
			rebarPricePerKgByDiameter: new Map(),
		})

		expect(result.calculatedMaterialsTotalRub).toBe(
			10 * 1000 + 100 * 10 + 50 * 10 + 40 * 5,
		)
		expect(result.purchaseOrientedTotalRub).toBe(
			10 * 1000 + 120 * 10 + 60 * 10 + 40 * 5,
		)
		expect(result.purchaseOrientedTotalRub).toBeGreaterThan(
			result.calculatedMaterialsTotalRub!,
		)
	})
})
