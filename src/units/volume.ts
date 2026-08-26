/**
 * Volume and area unit helpers for foundation domain math.
 * Canonical internal units: mm³ (volume) and mm² (area).
 */

/** Cubic millimeters — volume canonical unit. */
export type CubicMillimeters = number & { readonly __brand: 'CubicMillimeters' }

/** Converts cubic millimeters to cubic metres without presentation rounding. */
export function cubicMillimetersToCubicMeters(volumeMm3: number): number {
	return volumeMm3 / 1_000_000_000
}

/** Converts square millimeters to square metres without presentation rounding. */
export function squareMillimetersToSquareMeters(areaMm2: number): number {
	return areaMm2 / 1_000_000
}

/** Rectangular prism volume in cubic millimeters. */
export function rectangularVolumeMm3(
	lengthMm: number,
	widthMm: number,
	heightMm: number,
): number {
	return lengthMm * widthMm * heightMm
}
