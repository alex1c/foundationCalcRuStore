/**
 * SQLite schema migrations for Foundation Calculator local persistence.
 * Schema version starts at 1; upgrades must run before app reads/writes.
 */

export interface SchemaMigration {
	version: number
	/** Human label for logs / debugging. */
	name: string
	sql: string[]
}

/**
 * Migration 1 — saved calculations + key-value settings.
 * form_json / pricing_json store draft snapshots as TEXT JSON.
 */
export const MIGRATIONS: readonly SchemaMigration[] = [
	{
		version: 1,
		name: 'initial_foundation_schema',
		sql: [
			`CREATE TABLE IF NOT EXISTS schema_migrations (
				version INTEGER PRIMARY KEY NOT NULL,
				applied_at TEXT NOT NULL
			);`,
			`CREATE TABLE IF NOT EXISTS calculations (
				id TEXT PRIMARY KEY NOT NULL,
				name TEXT NOT NULL,
				foundation_type TEXT NOT NULL,
				form_json TEXT NOT NULL,
				commercial_bar_length_m REAL NOT NULL,
				pricing_json TEXT NOT NULL,
				created_at TEXT NOT NULL,
				updated_at TEXT NOT NULL
			);`,
			`CREATE INDEX IF NOT EXISTS idx_calculations_updated
				ON calculations(updated_at DESC, id);`,
			`CREATE TABLE IF NOT EXISTS settings (
				key TEXT PRIMARY KEY NOT NULL,
				value TEXT NOT NULL
			);`,
		],
	},
]

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version

/**
 * Minimal DB adapter so migrations can be unit-tested without native SQLite.
 */
export interface SqlExecutor {
	execAsync(sql: string): Promise<void>
	getFirstAsync<T>(sql: string, params?: unknown[]): Promise<T | null>
	runAsync(sql: string, params?: unknown[]): Promise<unknown>
	withTransaction?<T>(fn: () => Promise<T>): Promise<T>
}

/**
 * Applies pending migrations in order. Safe to call on every app start.
 */
export async function migrateDatabase(db: SqlExecutor): Promise<number> {
	await db.execAsync(
		`CREATE TABLE IF NOT EXISTS schema_migrations (
			version INTEGER PRIMARY KEY NOT NULL,
			applied_at TEXT NOT NULL
		);`,
	)

	const row = await db.getFirstAsync<{ version: number }>(
		`SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations;`,
	)
	let current = row?.version ?? 0

	for (const migration of MIGRATIONS) {
		if (migration.version <= current) {
			continue
		}

		const apply = async () => {
			for (const statement of migration.sql) {
				await db.execAsync(statement)
			}

			await db.runAsync(
				`INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?);`,
				[migration.version, new Date().toISOString()],
			)
		}

		if (db.withTransaction) {
			await db.withTransaction(apply)
		} else {
			await apply()
		}

		current = migration.version
	}

	return current
}
