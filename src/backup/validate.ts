/**
 * Backup validation — never trust a .json extension alone.
 */

import {
	BACKUP_FORMAT,
	BACKUP_VERSION,
	type AppSettings,
	type CommercialBarLengthPreset,
	type FoundationBackupV1,
	type PricingSnapshot,
	type SavedCalculation,
} from '@/backup/types'
import type { FoundationFormValues } from '@/features/foundation/input/parse-foundation-form'
import type { FoundationTypeId } from '@/domain/foundation'

export type BackupValidationErrorCode =
	| 'INVALID_JSON'
	| 'WRONG_FORMAT'
	| 'UNSUPPORTED_VERSION'
	| 'INVALID_STRUCTURE'
	| 'INVALID_FIELD'
	| 'DUPLICATE_ID'
	| 'INVALID_COMMERCIAL_BAR_LENGTH'

export type BackupValidationResult =
	| { ok: true; backup: FoundationBackupV1 }
	| { ok: false; code: BackupValidationErrorCode; detail?: string }

const FOUNDATION_TYPES: readonly FoundationTypeId[] = [
	'strip',
	'slab',
	'column',
]

const BAR_PRESETS: readonly CommercialBarLengthPreset[] = [
	'6',
	'11.7',
	'12',
	'custom',
]

/** Required string keys on FoundationFormValues (excluding enums handled separately). */
const FORM_STRING_KEYS: readonly (keyof FoundationFormValues)[] = [
	'totalLengthM',
	'outerLengthM',
	'outerWidthM',
	'stripWidthMm',
	'stripHeightMm',
	'slabLengthM',
	'slabWidthM',
	'slabThicknessMm',
	'columnWidthMm',
	'columnLengthMm',
	'columnDiameterMm',
	'columnHeightMm',
	'columnQuantity',
	'reserveCustomPercent',
	'stripLongDiameterMm',
	'stripLongBarCount',
	'stripStirrupDiameterMm',
	'stripStirrupSpacingMm',
	'stripCoverMm',
	'slabDiameterMm',
	'slabSpacingMm',
	'slabEdgeCoverMm',
	'columnLongDiameterMm',
	'columnLongBars',
	'columnTieDiameterMm',
	'columnTieSpacingMm',
	'columnCoverMm',
	'commercialBarLengthCustomM',
	'concretePricePerM3',
	'generalRebarPricePerKg',
	'formworkPricePerM2',
]

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0
}

function isIsoDateString(value: unknown): value is string {
	return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function isPositiveFinite(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isNullableDraft(value: unknown): value is string | null {
	return value === null || typeof value === 'string'
}

/** Parses raw text then validates a backup document. */
export function parseAndValidateBackup(raw: string): BackupValidationResult {
	let parsed: unknown
	try {
		parsed = JSON.parse(raw) as unknown
	} catch {
		return { ok: false, code: 'INVALID_JSON' }
	}
	return validateBackupDocument(parsed)
}

/** Validates an already-parsed JSON value as Foundation backup v1. */
export function validateBackupDocument(value: unknown): BackupValidationResult {
	if (!isRecord(value)) {
		return { ok: false, code: 'INVALID_STRUCTURE', detail: 'root' }
	}

	if (value.format !== BACKUP_FORMAT) {
		return { ok: false, code: 'WRONG_FORMAT' }
	}

	if (typeof value.version !== 'number' || value.version !== BACKUP_VERSION) {
		return { ok: false, code: 'UNSUPPORTED_VERSION' }
	}

	if (!isIsoDateString(value.createdAt) || !isNonEmptyString(value.appVersion)) {
		return { ok: false, code: 'INVALID_STRUCTURE', detail: 'meta' }
	}

	if (!Array.isArray(value.calculations) || !isRecord(value.settings)) {
		return { ok: false, code: 'INVALID_STRUCTURE', detail: 'collections' }
	}

	const settingsResult = validateSettings(value.settings)
	if (!settingsResult.ok) {
		return settingsResult
	}

	const seenIds = new Set<string>()
	const calculations: SavedCalculation[] = []

	for (const rawCalc of value.calculations) {
		const result = validateCalculation(rawCalc, seenIds)
		if (!result.ok) {
			return result
		}
		calculations.push(result.calculation)
	}

	const backup: FoundationBackupV1 = {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		createdAt: value.createdAt,
		appVersion: value.appVersion,
		calculations,
		settings: settingsResult.settings,
	}

	return { ok: true, backup }
}

function validateSettings(
	raw: Record<string, unknown>,
):
	| { ok: true; settings: AppSettings }
	| { ok: false; code: BackupValidationErrorCode; detail?: string } {
	if (!isPositiveFinite(raw.commercialBarLengthM)) {
		return {
			ok: false,
			code: 'INVALID_COMMERCIAL_BAR_LENGTH',
			detail: 'settings.commercialBarLengthM',
		}
	}

	if (!BAR_PRESETS.includes(raw.commercialBarLengthPreset as CommercialBarLengthPreset)) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: 'settings.commercialBarLengthPreset',
		}
	}

	if (typeof raw.commercialBarLengthCustomM !== 'string') {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: 'settings.commercialBarLengthCustomM',
		}
	}

	if (
		!isNullableDraft(raw.rememberedConcretePricePerM3) ||
		!isNullableDraft(raw.rememberedGeneralRebarPricePerKg) ||
		!isNullableDraft(raw.rememberedFormworkPricePerM2)
	) {
		return { ok: false, code: 'INVALID_FIELD', detail: 'settings.prices' }
	}

	return {
		ok: true,
		settings: {
			commercialBarLengthM: raw.commercialBarLengthM,
			commercialBarLengthPreset:
				raw.commercialBarLengthPreset as CommercialBarLengthPreset,
			commercialBarLengthCustomM: raw.commercialBarLengthCustomM,
			rememberedConcretePricePerM3: raw.rememberedConcretePricePerM3,
			rememberedGeneralRebarPricePerKg: raw.rememberedGeneralRebarPricePerKg,
			rememberedFormworkPricePerM2: raw.rememberedFormworkPricePerM2,
		},
	}
}

function validateCalculation(
	raw: unknown,
	seen: Set<string>,
):
	| { ok: true; calculation: SavedCalculation }
	| { ok: false; code: BackupValidationErrorCode; detail?: string } {
	if (!isRecord(raw)) {
		return { ok: false, code: 'INVALID_STRUCTURE', detail: 'calculation' }
	}

	if (!isNonEmptyString(raw.id)) {
		return { ok: false, code: 'INVALID_FIELD', detail: 'calculation.id' }
	}

	if (seen.has(raw.id)) {
		return { ok: false, code: 'DUPLICATE_ID', detail: `calculation:${raw.id}` }
	}
	seen.add(raw.id)

	if (typeof raw.name !== 'string') {
		return { ok: false, code: 'INVALID_FIELD', detail: `calculation.name:${raw.id}` }
	}

	if (!FOUNDATION_TYPES.includes(raw.foundationType as FoundationTypeId)) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `calculation.foundationType:${raw.id}`,
		}
	}

	if (!isPositiveFinite(raw.commercialBarLengthM)) {
		return {
			ok: false,
			code: 'INVALID_COMMERCIAL_BAR_LENGTH',
			detail: `calculation.commercialBarLengthM:${raw.id}`,
		}
	}

	if (!isIsoDateString(raw.createdAt) || !isIsoDateString(raw.updatedAt)) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `calculation.timestamps:${raw.id}`,
		}
	}

	const formResult = validateFormSnapshot(raw.formSnapshot, raw.id)
	if (!formResult.ok) {
		return formResult
	}

	const pricingResult = validatePricingSnapshot(raw.pricingSnapshot, raw.id)
	if (!pricingResult.ok) {
		return pricingResult
	}

	return {
		ok: true,
		calculation: {
			id: raw.id,
			name: raw.name,
			foundationType: raw.foundationType as FoundationTypeId,
			formSnapshot: formResult.form,
			commercialBarLengthM: raw.commercialBarLengthM,
			pricingSnapshot: pricingResult.pricing,
			createdAt: raw.createdAt,
			updatedAt: raw.updatedAt,
		},
	}
}

function validateFormSnapshot(
	raw: unknown,
	calculationId: string,
):
	| { ok: true; form: FoundationFormValues }
	| { ok: false; code: BackupValidationErrorCode; detail?: string } {
	if (!isRecord(raw)) {
		return {
			ok: false,
			code: 'INVALID_STRUCTURE',
			detail: `formSnapshot:${calculationId}`,
		}
	}

	if (!FOUNDATION_TYPES.includes(raw.foundationType as FoundationTypeId)) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.foundationType:${calculationId}`,
		}
	}

	if (raw.stripMode !== 'total-length' && raw.stripMode !== 'rectangular-outer') {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.stripMode:${calculationId}`,
		}
	}

	if (raw.columnShape !== 'rectangular' && raw.columnShape !== 'circular') {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.columnShape:${calculationId}`,
		}
	}

	if (
		raw.reservePreset !== '0' &&
		raw.reservePreset !== '5' &&
		raw.reservePreset !== '10' &&
		raw.reservePreset !== '15' &&
		raw.reservePreset !== 'custom'
	) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.reservePreset:${calculationId}`,
		}
	}

	if (raw.slabLayers !== '1' && raw.slabLayers !== '2') {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.slabLayers:${calculationId}`,
		}
	}

	if (
		!BAR_PRESETS.includes(
			raw.commercialBarLengthPreset as CommercialBarLengthPreset,
		)
	) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `formSnapshot.commercialBarLengthPreset:${calculationId}`,
		}
	}

	for (const key of FORM_STRING_KEYS) {
		if (typeof raw[key] !== 'string') {
			return {
				ok: false,
				code: 'INVALID_FIELD',
				detail: `formSnapshot.${key}:${calculationId}`,
			}
		}
	}

	return { ok: true, form: raw as unknown as FoundationFormValues }
}

function validatePricingSnapshot(
	raw: unknown,
	calculationId: string,
):
	| { ok: true; pricing: PricingSnapshot }
	| { ok: false; code: BackupValidationErrorCode; detail?: string } {
	if (!isRecord(raw)) {
		return {
			ok: false,
			code: 'INVALID_STRUCTURE',
			detail: `pricingSnapshot:${calculationId}`,
		}
	}

	if (
		!isNullableDraft(raw.concretePricePerM3) ||
		!isNullableDraft(raw.generalRebarPricePerKg) ||
		!isNullableDraft(raw.formworkPricePerM2)
	) {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `pricingSnapshot.prices:${calculationId}`,
		}
	}

	if (typeof raw.rebarPriceByDiameterJson !== 'string') {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `pricingSnapshot.rebarPriceByDiameterJson:${calculationId}`,
		}
	}

	// Must be parseable JSON (object map); reject malformed diameter maps.
	try {
		const parsed = JSON.parse(raw.rebarPriceByDiameterJson) as unknown
		if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
			return {
				ok: false,
				code: 'INVALID_FIELD',
				detail: `pricingSnapshot.rebarPriceByDiameterJson:${calculationId}`,
			}
		}
	} catch {
		return {
			ok: false,
			code: 'INVALID_FIELD',
			detail: `pricingSnapshot.rebarPriceByDiameterJson:${calculationId}`,
		}
	}

	return {
		ok: true,
		pricing: {
			concretePricePerM3: raw.concretePricePerM3,
			generalRebarPricePerKg: raw.generalRebarPricePerKg,
			formworkPricePerM2: raw.formworkPricePerM2,
			rebarPriceByDiameterJson: raw.rebarPriceByDiameterJson,
		},
	}
}
