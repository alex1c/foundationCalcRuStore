/**
 * Pure backup JSON helpers (no native / SQLite imports).
 */

import type { FoundationBackupV1 } from '@/backup/types'

/** Pretty-printed JSON for share/save (human-inspectable). */
export function serializeBackup(backup: FoundationBackupV1): string {
	return `${JSON.stringify(backup, null, 2)}\n`
}

export interface BackupPreviewCounts {
	createdAt: string
	calculationCount: number
}

/** Lightweight counts for restore confirmation UI. */
export function backupPreviewCounts(
	backup: FoundationBackupV1,
): BackupPreviewCounts {
	return {
		createdAt: backup.createdAt,
		calculationCount: backup.calculations.length,
	}
}
