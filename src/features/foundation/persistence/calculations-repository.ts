/**
 * CRUD for saved foundation calculation snapshots.
 */

import type { FoundationFormValues } from '@/features/foundation/input/parse-foundation-form'
import type { FoundationTypeId } from '@/domain/foundation'
import { getDatabase } from './database'
import type { PricingSnapshot, SavedCalculation } from './types'

/** Raw SQLite row shape for the calculations table. */
interface CalculationRow {
	id: string
	name: string
	foundation_type: string
	form_json: string
	commercial_bar_length_m: number
	pricing_json: string
	created_at: string
	updated_at: string
}

function mapRow(row: CalculationRow): SavedCalculation {
	return {
		id: row.id,
		name: row.name,
		foundationType: row.foundation_type as FoundationTypeId,
		formSnapshot: JSON.parse(row.form_json) as FoundationFormValues,
		commercialBarLengthM: row.commercial_bar_length_m,
		pricingSnapshot: JSON.parse(row.pricing_json) as PricingSnapshot,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	}
}

/** Lists all saved calculations, newest first. */
export async function listCalculations(): Promise<SavedCalculation[]> {
	const db = await getDatabase()
	const rows = await db.getAllAsync<CalculationRow>(
		`SELECT * FROM calculations
		 ORDER BY updated_at DESC, id ASC;`,
	)
	return rows.map(mapRow)
}

/** Loads one calculation by id, or null if missing. */
export async function getCalculationById(
	id: string,
): Promise<SavedCalculation | null> {
	const db = await getDatabase()
	const row = await db.getFirstAsync<CalculationRow>(
		`SELECT * FROM calculations WHERE id = ?;`,
		[id],
	)
	return row ? mapRow(row) : null
}

/** Inserts a new saved calculation (fails if id already exists). */
export async function insertCalculation(
	calculation: SavedCalculation,
): Promise<void> {
	const db = await getDatabase()
	await db.runAsync(
		`INSERT INTO calculations (
			id, name, foundation_type, form_json,
			commercial_bar_length_m, pricing_json, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
		[
			calculation.id,
			calculation.name,
			calculation.foundationType,
			JSON.stringify(calculation.formSnapshot),
			calculation.commercialBarLengthM,
			JSON.stringify(calculation.pricingSnapshot),
			calculation.createdAt,
			calculation.updatedAt,
		],
	)
}

/** Updates an existing calculation by id. */
export async function updateCalculation(
	calculation: SavedCalculation,
): Promise<void> {
	const db = await getDatabase()
	await db.runAsync(
		`UPDATE calculations SET
			name = ?,
			foundation_type = ?,
			form_json = ?,
			commercial_bar_length_m = ?,
			pricing_json = ?,
			updated_at = ?
		 WHERE id = ?;`,
		[
			calculation.name,
			calculation.foundationType,
			JSON.stringify(calculation.formSnapshot),
			calculation.commercialBarLengthM,
			JSON.stringify(calculation.pricingSnapshot),
			calculation.updatedAt,
			calculation.id,
		],
	)
}

/** Deletes a calculation by id. */
export async function deleteCalculation(id: string): Promise<void> {
	const db = await getDatabase()
	await db.runAsync(`DELETE FROM calculations WHERE id = ?;`, [id])
}

/**
 * Replaces all calculations (used by backup restore).
 * Caller should wrap in a transaction with settings replacement.
 */
export async function replaceAllCalculations(
	calculations: readonly SavedCalculation[],
): Promise<void> {
	const db = await getDatabase()
	await db.execAsync('DELETE FROM calculations;')
	for (const calculation of calculations) {
		await insertCalculation(calculation)
	}
}
