/**
 * Pure AppSettings normalization (no SQLite / Expo imports).
 */

import {
	DEFAULT_APP_SETTINGS,
	type AppSettings,
	type CommercialBarLengthPreset,
} from './types'

/** Single JSON blob key for all app settings in the settings table. */
export const APP_SETTINGS_KEY = 'appSettings'

const PRESETS: readonly CommercialBarLengthPreset[] = [
	'6',
	'11.7',
	'12',
	'custom',
]

/**
 * Normalizes a partial / legacy settings object into a full AppSettings.
 * Missing fields fall back to DEFAULT_APP_SETTINGS.
 */
export function normalizeAppSettings(raw: unknown): AppSettings {
	const base = { ...DEFAULT_APP_SETTINGS }
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return base
	}

	const record = raw as Record<string, unknown>

	const commercialBarLengthM =
		typeof record.commercialBarLengthM === 'number' &&
		Number.isFinite(record.commercialBarLengthM) &&
		record.commercialBarLengthM > 0
			? record.commercialBarLengthM
			: base.commercialBarLengthM

	const presetRaw = record.commercialBarLengthPreset
	const commercialBarLengthPreset = PRESETS.includes(
		presetRaw as CommercialBarLengthPreset,
	)
		? (presetRaw as CommercialBarLengthPreset)
		: base.commercialBarLengthPreset

	const commercialBarLengthCustomM =
		typeof record.commercialBarLengthCustomM === 'string'
			? record.commercialBarLengthCustomM
			: base.commercialBarLengthCustomM

	return {
		commercialBarLengthM,
		commercialBarLengthPreset,
		commercialBarLengthCustomM,
		rememberedConcretePricePerM3: nullableDraft(
			record.rememberedConcretePricePerM3,
		),
		rememberedGeneralRebarPricePerKg: nullableDraft(
			record.rememberedGeneralRebarPricePerKg,
		),
		rememberedFormworkPricePerM2: nullableDraft(
			record.rememberedFormworkPricePerM2,
		),
	}
}

function nullableDraft(value: unknown): string | null {
	if (value === null || value === undefined) {
		return null
	}
	if (typeof value !== 'string') {
		return null
	}
	return value.trim().length === 0 ? null : value
}
