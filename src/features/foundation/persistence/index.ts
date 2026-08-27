/**
 * Public persistence API for Foundation Calculator.
 */

export { createId } from './id'
export {
	BACKUP_FORMAT,
	BACKUP_VERSION,
	DEFAULT_APP_SETTINGS,
	backupFileName,
	createEmptyBackup,
	type AppSettings,
	type CommercialBarLengthPreset,
	type FoundationBackup,
	type FoundationBackupV1,
	type PricingSnapshot,
	type SavedCalculation,
} from './types'
export {
	LATEST_SCHEMA_VERSION,
	MIGRATIONS,
	migrateDatabase,
	type SchemaMigration,
	type SqlExecutor,
} from './migrations'
export { getDatabase, resetDatabaseSingleton } from './database'
export {
	deleteCalculation,
	getCalculationById,
	insertCalculation,
	listCalculations,
	replaceAllCalculations,
	updateCalculation,
} from './calculations-repository'
export { getSettings, saveSettings } from './settings-repository'
export {
	APP_SETTINGS_KEY,
	normalizeAppSettings,
} from './normalize-settings'
