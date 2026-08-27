/**
 * Commercial rebar bar-length equivalents for purchasing estimates.
 *
 * Semantics (V1):
 * - barEquivalentCount = ceil(calculatedLengthM / commercialBarLengthM)
 * - This is a length-equivalent only — NOT cutting-optimized purchase advice.
 * - Different diameters are never merged.
 */

import { theoreticalMassPerMeterKg } from '@/domain/foundation/reinforcement/mass'

/** Preset commercial bar lengths offered in the UI (metres). */
export const COMMERCIAL_BAR_LENGTH_PRESETS_M = [6, 11.7, 12] as const

export type CommercialBarLengthPresetM =
	(typeof COMMERCIAL_BAR_LENGTH_PRESETS_M)[number]

export const DEFAULT_COMMERCIAL_BAR_LENGTH_M = 12 as const

export interface CommercialBarEquivalent {
	diameterMm: number
	/** Domain calculated length (m). */
	calculatedLengthM: number
	/** Domain theoretical mass for calculated length (kg). */
	calculatedMassKg: number
	/** Selected commercial bar length (m). */
	commercialBarLengthM: number
	/** ceil(calculated / commercial). */
	barEquivalentCount: number
	/** barEquivalentCount × commercialBarLengthM. */
	commercialLengthM: number
	/** commercialLengthM − calculatedLengthM (≥ 0). */
	equivalentExcessLengthM: number
	/** Mass corresponding to commercialLengthM (kg). */
	commercialEquivalentMassKg: number
}

export interface CommercialRebarBreakdown {
	items: CommercialBarEquivalent[]
	commercialBarLengthM: number
	totalCalculatedMassKg: number
	totalCommercialEquivalentMassKg: number
}

/**
 * Pure bar-equivalent math for one diameter.
 * Requires positive finite lengths.
 */
export function computeCommercialBarEquivalent(input: {
	diameterMm: number
	calculatedLengthM: number
	commercialBarLengthM: number
	/** Optional precomputed mass; otherwise derived from d²/162. */
	calculatedMassKg?: number
}): CommercialBarEquivalent {
	const {
		diameterMm,
		calculatedLengthM,
		commercialBarLengthM,
	} = input

	if (
		!Number.isFinite(diameterMm) ||
		!Number.isFinite(calculatedLengthM) ||
		!Number.isFinite(commercialBarLengthM) ||
		diameterMm <= 0 ||
		calculatedLengthM < 0 ||
		commercialBarLengthM <= 0
	) {
		throw new Error('INVALID_COMMERCIAL_REBAR_INPUT')
	}

	const calculatedMassKg =
		input.calculatedMassKg ??
		calculatedLengthM * theoreticalMassPerMeterKg(diameterMm)

	const barEquivalentCount =
		calculatedLengthM === 0
			? 0
			: Math.ceil(calculatedLengthM / commercialBarLengthM)

	const commercialLengthM = barEquivalentCount * commercialBarLengthM
	const equivalentExcessLengthM = commercialLengthM - calculatedLengthM
	const commercialEquivalentMassKg =
		commercialLengthM * theoreticalMassPerMeterKg(diameterMm)

	return {
		diameterMm,
		calculatedLengthM,
		calculatedMassKg,
		commercialBarLengthM,
		barEquivalentCount,
		commercialLengthM,
		equivalentExcessLengthM,
		commercialEquivalentMassKg,
	}
}

/**
 * Builds per-diameter commercial equivalents from domain reinforcement items.
 */
export function buildCommercialRebarBreakdown(
	items: readonly {
		diameterMm: number
		lengthM: number
		massKg: number
	}[],
	commercialBarLengthM: number,
): CommercialRebarBreakdown {
	const equivalents = items.map((item) =>
		computeCommercialBarEquivalent({
			diameterMm: item.diameterMm,
			calculatedLengthM: item.lengthM,
			calculatedMassKg: item.massKg,
			commercialBarLengthM,
		}),
	)

	return {
		items: equivalents,
		commercialBarLengthM,
		totalCalculatedMassKg: equivalents.reduce(
			(sum, row) => sum + row.calculatedMassKg,
			0,
		),
		totalCommercialEquivalentMassKg: equivalents.reduce(
			(sum, row) => sum + row.commercialEquivalentMassKg,
			0,
		),
	}
}
