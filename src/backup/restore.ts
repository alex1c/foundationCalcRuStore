/**
 * Atomic REPLACE ALL restore of a validated foundation backup.
 * Clears user tables inside a transaction, then inserts.
 * On error the transaction rolls back — DB is not left empty.
 */

import type { FoundationBackupV1, SavedCalculation } from '@/backup/types'
import { APP_SETTINGS_KEY } from '@/features/foundation/persistence/normalize-settings'

/** Minimal DB surface used by restore (injectable for tests). */
export interface RestoreDatabase {
	withTransactionAsync(fn: () => Promise<void>): Promise<void>
	execAsync(sql: string): Promise<void>
	runAsync(sql: string, params?: unknown[]): Promise<unknown>
}

/**
 * Replaces all saved calculations and settings with the backup contents.
 * Caller must validate beforehand. Failures throw after transaction rollback.
 */
export async function restoreBackupReplaceAll(
	backup: FoundationBackupV1,
	db?: RestoreDatabase,
): Promise<void> {
	// Lazy-load SQLite only for production path so unit tests stay node-pure.
	const database: RestoreDatabase =
		db ??
		((await (
			await import('@/features/foundation/persistence/database')
		).getDatabase()) as unknown as RestoreDatabase)

	await database.withTransactionAsync(async () => {
		await database.execAsync('DELETE FROM calculations;')
		await database.execAsync('DELETE FROM settings;')

		for (const calculation of backup.calculations) {
			await insertCalculationRow(database, calculation)
		}

		await database.runAsync(
			`INSERT INTO settings (key, value) VALUES (?, ?);`,
			[APP_SETTINGS_KEY, JSON.stringify(backup.settings)],
		)
	})
}

async function insertCalculationRow(
	db: RestoreDatabase,
	calculation: SavedCalculation,
): Promise<void> {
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
