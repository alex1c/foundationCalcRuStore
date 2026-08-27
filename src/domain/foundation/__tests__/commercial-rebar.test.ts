/**
 * Commercial rebar bar-equivalent unit tests (pure domain math).
 */

import {
	DEFAULT_COMMERCIAL_BAR_LENGTH_M,
	buildCommercialRebarBreakdown,
	computeCommercialBarEquivalent,
	theoreticalMassPerMeterKg,
} from '../index'

describe('computeCommercialBarEquivalent', () => {
	it('ceils length into commercial bar equivalents', () => {
		const result = computeCommercialBarEquivalent({
			diameterMm: 12,
			calculatedLengthM: 25,
			commercialBarLengthM: 12,
		})

		expect(result.barEquivalentCount).toBe(3)
		expect(result.commercialLengthM).toBe(36)
		expect(result.equivalentExcessLengthM).toBe(11)
		expect(result.commercialBarLengthM).toBe(12)
		expect(result.calculatedMassKg).toBeCloseTo(
			25 * theoreticalMassPerMeterKg(12),
			9,
		)
		expect(result.commercialEquivalentMassKg).toBeCloseTo(
			36 * theoreticalMassPerMeterKg(12),
			9,
		)
	})

	it('returns zero bars for zero calculated length', () => {
		const result = computeCommercialBarEquivalent({
			diameterMm: 10,
			calculatedLengthM: 0,
			commercialBarLengthM: DEFAULT_COMMERCIAL_BAR_LENGTH_M,
		})
		expect(result.barEquivalentCount).toBe(0)
		expect(result.commercialLengthM).toBe(0)
		expect(result.equivalentExcessLengthM).toBe(0)
	})

	it('uses exact ceil when length divides evenly', () => {
		const result = computeCommercialBarEquivalent({
			diameterMm: 8,
			calculatedLengthM: 24,
			commercialBarLengthM: 12,
		})
		expect(result.barEquivalentCount).toBe(2)
		expect(result.equivalentExcessLengthM).toBe(0)
	})

	it('supports 6 m and 11.7 m presets', () => {
		const six = computeCommercialBarEquivalent({
			diameterMm: 12,
			calculatedLengthM: 13,
			commercialBarLengthM: 6,
		})
		expect(six.barEquivalentCount).toBe(3)
		expect(six.commercialLengthM).toBe(18)

		const long = computeCommercialBarEquivalent({
			diameterMm: 12,
			calculatedLengthM: 12,
			commercialBarLengthM: 11.7,
		})
		expect(long.barEquivalentCount).toBe(2)
		expect(long.commercialLengthM).toBeCloseTo(23.4, 9)
	})

	it('rejects non-positive commercial length', () => {
		expect(() =>
			computeCommercialBarEquivalent({
				diameterMm: 12,
				calculatedLengthM: 10,
				commercialBarLengthM: 0,
			}),
		).toThrow('INVALID_COMMERCIAL_REBAR_INPUT')
	})
})

describe('buildCommercialRebarBreakdown', () => {
	it('does not merge different diameters', () => {
		const breakdown = buildCommercialRebarBreakdown(
			[
				{ diameterMm: 12, lengthM: 13, massKg: 13 * theoreticalMassPerMeterKg(12) },
				{ diameterMm: 8, lengthM: 5, massKg: 5 * theoreticalMassPerMeterKg(8) },
			],
			12,
		)

		expect(breakdown.items).toHaveLength(2)
		expect(breakdown.items[0].diameterMm).toBe(12)
		expect(breakdown.items[0].barEquivalentCount).toBe(2)
		expect(breakdown.items[1].diameterMm).toBe(8)
		expect(breakdown.items[1].barEquivalentCount).toBe(1)
		expect(breakdown.totalCalculatedMassKg).toBeCloseTo(
			breakdown.items[0].calculatedMassKg +
				breakdown.items[1].calculatedMassKg,
			9,
		)
		expect(breakdown.totalCommercialEquivalentMassKg).toBeCloseTo(
			breakdown.items[0].commercialEquivalentMassKg +
				breakdown.items[1].commercialEquivalentMassKg,
			9,
		)
	})
})
