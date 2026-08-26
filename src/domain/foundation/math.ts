import { INTEGER_EPSILON } from './defaults'

/** Returns true when a numeric input is usable in calculation. */
export function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Rounds a non-negative length to the nearest whole millimeter.
 * Keeps domain math on integer mm where practical.
 */
export function roundToMillimeters(value: number): number {
	return Math.round(value)
}

/**
 * Applies waste percent to a length: length × (1 + waste/100).
 * Waste must already be validated as finite and ≥ 0.
 */
export function applyWastePercent(lengthMm: number, wastePercent: number): number {
	return lengthMm * (1 + wastePercent / 100)
}

/**
 * Bar / stirrup count along a span with bars at both ends of the usable span:
 * count = floor(usableSpan / spacing) + 1
 *
 * Values within INTEGER_EPSILON of an integer floor boundary are treated as exact
 * so 4000/200 does not become 19.999 → 19.
 */
export function countBarsAlongSpan(usableSpanMm: number, spacingMm: number): number {
	if (usableSpanMm < 0 || spacingMm <= 0) {
		return 0
	}

	if (usableSpanMm === 0) {
		return 1
	}

	const ratio = usableSpanMm / spacingMm
	const nearest = Math.round(ratio)
	const exactRatio =
		Math.abs(ratio - nearest) < INTEGER_EPSILON ? nearest : Math.floor(ratio)

	return exactRatio + 1
}

/**
 * Presentation-only volume rounding (3 decimal places in m³).
 * Must never be fed back into domain math.
 */
export function roundVolumeM3ForDisplay(volumeM3: number): number {
	return Math.round(volumeM3 * 1000) / 1000
}

/**
 * Presentation-only mass rounding (1 decimal place in kg).
 * Must never be fed back into domain math.
 */
export function roundMassKgForDisplay(massKg: number): number {
	return Math.round(massKg * 10) / 10
}

/**
 * Presentation-only length rounding (2 decimal places in metres).
 * Must never be fed back into domain math.
 */
export function roundLengthMForDisplay(lengthM: number): number {
	return Math.round(lengthM * 100) / 100
}
