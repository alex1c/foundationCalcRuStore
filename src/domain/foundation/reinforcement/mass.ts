/**
 * Theoretical reinforcement mass per metre.
 *
 * Steel density ≈ 7850 kg/m³ → mass(kg/m) = (π/4) × (d/1000)² × 7850
 * which simplifies to the standard estimator:
 *
 *   kg/m ≈ d² / 162   (d in mm)
 *
 * Used for material estimates only — not a claim of structural adequacy.
 */

/** Theoretical mass per metre for diameter `d` in millimeters (kg/m). */
export function theoreticalMassPerMeterKg(diameterMm: number): number {
	return (diameterMm * diameterMm) / 162
}

/** Converts reinforcement length in mm to mass in kg for a given diameter. */
export function massFromLengthMm(lengthMm: number, diameterMm: number): number {
	const lengthM = lengthMm / 1000
	return lengthM * theoreticalMassPerMeterKg(diameterMm)
}

/** Converts millimeters of bar length to metres. */
export function lengthMmToMeters(lengthMm: number): number {
	return lengthMm / 1000
}
