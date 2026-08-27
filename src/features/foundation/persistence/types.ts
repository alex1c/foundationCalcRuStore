/**
 * Persistence + versioned backup types for Foundation Calculator.
 * Snapshots store form drafts (strings) so calculations remain reproducible.
 */

import type { FoundationFormValues } from '@/features/foundation/input/parse-foundation-form'
import type { FoundationTypeId } from '@/domain/foundation'

/** Backup document identity — must match on restore. */
export const BACKUP_FORMAT = 'foundation-calculator-backup' as const
export const BACKUP_VERSION = 1 as const

/** Commercial bar length UI preset (metres as string labels). */
export type CommercialBarLengthPreset = '6' | '11.7' | '12' | 'custom'

/**
 * Price drafts captured with a saved calculation.
 * Values stay as editable form strings (or null when blank).
 */
export interface PricingSnapshot {
	concretePricePerM3: string | null
	generalRebarPricePerKg: string | null
	formworkPricePerM2: string | null
	/** JSON string of diameter(mm) → price draft map (may be "{}"). */
	rebarPriceByDiameterJson: string
}

/**
 * Reproducible saved calculation snapshot.
 * formSnapshot holds all FoundationFormValues string fields as JSON.
 */
export interface SavedCalculation {
	id: string
	name: string
	foundationType: FoundationTypeId
	formSnapshot: FoundationFormValues
	commercialBarLengthM: number
	pricingSnapshot: PricingSnapshot
	createdAt: string
	updatedAt: string
}

/**
 * App-level defaults remembered across sessions.
 * Price fields are draft strings (empty → null when persisted in memory).
 */
export interface AppSettings {
	/** Resolved commercial bar length in metres (default 12). */
	commercialBarLengthM: number
	commercialBarLengthPreset: CommercialBarLengthPreset
	/** Custom length draft when preset is 'custom'. */
	commercialBarLengthCustomM: string
	rememberedConcretePricePerM3: string | null
	rememberedGeneralRebarPricePerKg: string | null
	rememberedFormworkPricePerM2: string | null
}

/** Default settings applied when the settings table is empty. */
export const DEFAULT_APP_SETTINGS: AppSettings = {
	commercialBarLengthM: 12,
	commercialBarLengthPreset: '12',
	commercialBarLengthCustomM: '',
	rememberedConcretePricePerM3: null,
	rememberedGeneralRebarPricePerKg: null,
	rememberedFormworkPricePerM2: null,
}

/** Versioned full-restore JSON document (V1). */
export interface FoundationBackupV1 {
	format: typeof BACKUP_FORMAT
	version: typeof BACKUP_VERSION
	createdAt: string
	appVersion: string
	calculations: SavedCalculation[]
	settings: AppSettings
}

/** Any supported backup after migration to the current schema. */
export type FoundationBackup = FoundationBackupV1

/** Builds an empty V1 backup shell. */
export function createEmptyBackup(
	appVersion: string,
	createdAt: string,
): FoundationBackupV1 {
	return {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		createdAt,
		appVersion,
		calculations: [],
		settings: { ...DEFAULT_APP_SETTINGS },
	}
}

/**
 * Suggested share/save file name:
 * foundation-calculator-backup-YYYY-MM-DD-HHmm.json
 */
export function backupFileName(dateIso: string): string {
	const date = new Date(dateIso)
	if (Number.isNaN(date.getTime())) {
		return 'foundation-calculator-backup-unknown.json'
	}
	// UTC stamp keeps filenames deterministic across devices.
	const stamp = date
		.toISOString()
		.slice(0, 16)
		.replace('T', '-')
		.replace(':', '')
	return `foundation-calculator-backup-${stamp}.json`
}
