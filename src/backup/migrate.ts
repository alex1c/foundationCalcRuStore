/**
 * Backup version migration + V1 normalize hook.
 * Future versions transform here before validation.
 */

import {
	BACKUP_VERSION,
	DEFAULT_APP_SETTINGS,
	type AppSettings,
} from '@/backup/types'
import { normalizeAppSettings } from '@/features/foundation/persistence/normalize-settings'
import {
	validateBackupDocument,
	type BackupValidationResult,
} from './validate'

/**
 * Migrates a parsed backup object to the current app backup version, then validates.
 * V1: fills missing settings defaults and normalizes optional pricing fields.
 */
export function migrateBackupToCurrentVersion(
	raw: unknown,
): BackupValidationResult {
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return { ok: false, code: 'INVALID_STRUCTURE', detail: 'root' }
	}

	const doc = raw as Record<string, unknown>
	const version = doc.version

	if (typeof version !== 'number') {
		return { ok: false, code: 'UNSUPPORTED_VERSION' }
	}

	if (version > BACKUP_VERSION || version < 1) {
		return { ok: false, code: 'UNSUPPORTED_VERSION' }
	}

	// Future: if (version === 1) { doc = upgradeV1ToV2(doc) }
	const migrated = {
		...doc,
		version: BACKUP_VERSION,
		settings: normalizeSettingsForMigrate(doc.settings),
		calculations: Array.isArray(doc.calculations)
			? doc.calculations.map(normalizeCalculationForMigrate)
			: doc.calculations,
	}

	return validateBackupDocument(migrated)
}

function normalizeSettingsForMigrate(raw: unknown): AppSettings {
	if (raw === undefined || raw === null) {
		return { ...DEFAULT_APP_SETTINGS }
	}
	return normalizeAppSettings(raw)
}

/**
 * Soft-normalizes calculation rows before strict validation
 * (fills missing pricing keys with safe empty defaults).
 */
function normalizeCalculationForMigrate(item: unknown): unknown {
	if (typeof item !== 'object' || item === null || Array.isArray(item)) {
		return item
	}

	const record = item as Record<string, unknown>
	const pricing = record.pricingSnapshot

	if (typeof pricing !== 'object' || pricing === null || Array.isArray(pricing)) {
		return {
			...record,
			pricingSnapshot: {
				concretePricePerM3: null,
				generalRebarPricePerKg: null,
				formworkPricePerM2: null,
				rebarPriceByDiameterJson: '{}',
			},
		}
	}

	const priceRecord = pricing as Record<string, unknown>
	return {
		...record,
		pricingSnapshot: {
			concretePricePerM3:
				priceRecord.concretePricePerM3 === undefined
					? null
					: priceRecord.concretePricePerM3,
			generalRebarPricePerKg:
				priceRecord.generalRebarPricePerKg === undefined
					? null
					: priceRecord.generalRebarPricePerKg,
			formworkPricePerM2:
				priceRecord.formworkPricePerM2 === undefined
					? null
					: priceRecord.formworkPricePerM2,
			rebarPriceByDiameterJson:
				typeof priceRecord.rebarPriceByDiameterJson === 'string'
					? priceRecord.rebarPriceByDiameterJson
					: '{}',
		},
	}
}
