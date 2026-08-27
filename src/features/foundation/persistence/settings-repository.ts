/**
 * Key-value settings repository with typed AppSettings defaults.
 */

import { getDatabase } from './database'
import {
	APP_SETTINGS_KEY,
	normalizeAppSettings,
} from './normalize-settings'
import { DEFAULT_APP_SETTINGS, type AppSettings } from './types'

/** Loads settings, applying defaults when the row is missing. */
export async function getSettings(): Promise<AppSettings> {
	const db = await getDatabase()
	const row = await db.getFirstAsync<{ value: string }>(
		`SELECT value FROM settings WHERE key = ?;`,
		[APP_SETTINGS_KEY],
	)

	if (!row) {
		return { ...DEFAULT_APP_SETTINGS }
	}

	try {
		return normalizeAppSettings(JSON.parse(row.value) as unknown)
	} catch {
		return { ...DEFAULT_APP_SETTINGS }
	}
}

/** Persists the full settings object (upsert). */
export async function saveSettings(settings: AppSettings): Promise<void> {
	const db = await getDatabase()
	const normalized = normalizeAppSettings(settings)
	await db.runAsync(
		`INSERT INTO settings (key, value) VALUES (?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
		[APP_SETTINGS_KEY, JSON.stringify(normalized)],
	)
}

export {
	APP_SETTINGS_KEY,
	normalizeAppSettings,
} from './normalize-settings'
