/**
 * Builds a versioned backup document from current SQLite data.
 */

import {
	createEmptyBackup,
	type FoundationBackupV1,
} from '@/backup/types'
import {
	getSettings,
	listCalculations,
} from '@/features/foundation/persistence'
import { backupPreviewCounts, serializeBackup } from './serialize'

/** App version stamped into backups (matches Expo config). */
const APP_VERSION = '1.0.1'

/**
 * Reads calculations + settings from the local DB into a FoundationBackupV1.
 */
export async function buildBackupFromDb(
	createdAt = new Date().toISOString(),
): Promise<FoundationBackupV1> {
	const [calculations, settings] = await Promise.all([
		listCalculations(),
		getSettings(),
	])

	const backup = createEmptyBackup(APP_VERSION, createdAt)
	backup.calculations = calculations
	backup.settings = settings
	return backup
}

export { backupPreviewCounts, serializeBackup }
export type { BackupPreviewCounts } from './serialize'
