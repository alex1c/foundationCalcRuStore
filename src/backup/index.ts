/**
 * Public backup / restore API for Foundation Calculator.
 */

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
	parseAndValidateBackup,
	validateBackupDocument,
	type BackupValidationErrorCode,
	type BackupValidationResult,
} from './validate'
export { migrateBackupToCurrentVersion } from './migrate'
export {
	backupPreviewCounts,
	serializeBackup,
	type BackupPreviewCounts,
} from './serialize'
export { buildBackupFromDb } from './export-backup'
export {
	restoreBackupReplaceAll,
	type RestoreDatabase,
} from './restore'
