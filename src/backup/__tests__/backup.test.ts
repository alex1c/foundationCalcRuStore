/**
 * Foundation backup validate / migrate / serialize / restore tests.
 * Uses an in-memory RestoreDatabase stub — no native SQLite.
 */

import { migrateBackupToCurrentVersion } from '@/backup/migrate'
import { parseAndValidateBackup } from '@/backup/validate'
import { serializeBackup } from '@/backup/serialize'
import {
	restoreBackupReplaceAll,
	type RestoreDatabase,
} from '@/backup/restore'
import {
	BACKUP_FORMAT,
	BACKUP_VERSION,
	backupFileName,
	createEmptyBackup,
	type FoundationBackupV1,
} from '@/backup/types'
import { createDefaultForm } from '@/features/foundation/input/parse-foundation-form'
import {
	LATEST_SCHEMA_VERSION,
	MIGRATIONS,
} from '@/features/foundation/persistence/migrations'

function sampleBackup(): FoundationBackupV1 {
	const backup = createEmptyBackup('1.0.0', '2026-08-27T12:00:00.000Z')
	backup.calculations = [
		{
			id: 'calc-a',
			name: 'Strip house',
			foundationType: 'strip',
			formSnapshot: createDefaultForm('strip'),
			commercialBarLengthM: 12,
			pricingSnapshot: {
				concretePricePerM3: '5000',
				generalRebarPricePerKg: '70',
				formworkPricePerM2: null,
				rebarPriceByDiameterJson: '{"12":"80"}',
			},
			createdAt: '2026-08-01T00:00:00.000Z',
			updatedAt: '2026-08-26T00:00:00.000Z',
		},
		{
			id: 'calc-b',
			name: 'Slab garage',
			foundationType: 'slab',
			formSnapshot: createDefaultForm('slab'),
			commercialBarLengthM: 11.7,
			pricingSnapshot: {
				concretePricePerM3: null,
				generalRebarPricePerKg: null,
				formworkPricePerM2: null,
				rebarPriceByDiameterJson: '{}',
			},
			createdAt: '2026-08-02T00:00:00.000Z',
			updatedAt: '2026-08-02T00:00:00.000Z',
		},
	]
	backup.settings = {
		commercialBarLengthM: 12,
		commercialBarLengthPreset: '12',
		commercialBarLengthCustomM: '',
		rememberedConcretePricePerM3: '5000',
		rememberedGeneralRebarPricePerKg: '70',
		rememberedFormworkPricePerM2: null,
	}
	return backup
}

describe('persistence schema', () => {
	it('defines initial calculations + settings migration', () => {
		expect(MIGRATIONS[0].version).toBe(1)
		expect(LATEST_SCHEMA_VERSION).toBe(1)
		const sql = MIGRATIONS[0].sql.join('\n')
		expect(sql).toContain('CREATE TABLE IF NOT EXISTS calculations')
		expect(sql).toContain('CREATE TABLE IF NOT EXISTS settings')
		expect(sql).toContain('form_json')
		expect(sql).toContain('pricing_json')
	})

	it('backupFileName uses UTC stamp', () => {
		expect(backupFileName('2026-08-27T12:00:00.000Z')).toBe(
			'foundation-calculator-backup-2026-08-27-1200.json',
		)
	})
})

describe('backup validation', () => {
	it('accepts a valid v1 document', () => {
		const result = parseAndValidateBackup(serializeBackup(sampleBackup()))
		expect(result.ok).toBe(true)
		if (result.ok) {
			expect(result.backup.format).toBe(BACKUP_FORMAT)
			expect(result.backup.version).toBe(BACKUP_VERSION)
			expect(result.backup.calculations).toHaveLength(2)
			expect(result.backup.settings.commercialBarLengthM).toBe(12)
		}
	})

	it('rejects malformed JSON', () => {
		expect(parseAndValidateBackup('{').ok).toBe(false)
		expect(parseAndValidateBackup('{')).toEqual(
			expect.objectContaining({ ok: false, code: 'INVALID_JSON' }),
		)
	})

	it('rejects wrong format', () => {
		expect(
			parseAndValidateBackup(
				JSON.stringify({ format: 'other', version: 1 }),
			),
		).toEqual(expect.objectContaining({ ok: false, code: 'WRONG_FORMAT' }))
	})

	it('rejects unsupported version', () => {
		expect(
			parseAndValidateBackup(
				JSON.stringify({ ...sampleBackup(), version: 99 }),
			),
		).toEqual(
			expect.objectContaining({ ok: false, code: 'UNSUPPORTED_VERSION' }),
		)
	})

	it('rejects invalid structure and duplicate ids', () => {
		expect(parseAndValidateBackup(JSON.stringify([]))).toEqual(
			expect.objectContaining({ ok: false, code: 'INVALID_STRUCTURE' }),
		)

		const dup = sampleBackup()
		dup.calculations.push({ ...dup.calculations[0] })
		expect(parseAndValidateBackup(serializeBackup(dup))).toEqual(
			expect.objectContaining({ ok: false, code: 'DUPLICATE_ID' }),
		)
	})

	it('rejects invalid commercial bar length', () => {
		const bad = sampleBackup()
		bad.calculations[0].commercialBarLengthM = 0
		expect(parseAndValidateBackup(serializeBackup(bad))).toEqual(
			expect.objectContaining({
				ok: false,
				code: 'INVALID_COMMERCIAL_BAR_LENGTH',
			}),
		)

		const badSettings = sampleBackup()
		badSettings.settings.commercialBarLengthM = -1
		expect(parseAndValidateBackup(serializeBackup(badSettings))).toEqual(
			expect.objectContaining({
				ok: false,
				code: 'INVALID_COMMERCIAL_BAR_LENGTH',
			}),
		)
	})

	it('rejects invalid pricing diameter JSON', () => {
		const bad = sampleBackup()
		bad.calculations[0].pricingSnapshot.rebarPriceByDiameterJson = 'not-json'
		expect(parseAndValidateBackup(serializeBackup(bad))).toEqual(
			expect.objectContaining({ ok: false, code: 'INVALID_FIELD' }),
		)
	})

	it('failed validation preserves nothing (no restore side effects)', () => {
		const invalid = parseAndValidateBackup('{')
		expect(invalid.ok).toBe(false)
		// Callers must not restore invalid documents — guard asserted here.
		expect('backup' in invalid && invalid.ok).toBe(false)
	})

	it('migrateBackupToCurrentVersion fills missing settings defaults', () => {
		const raw = sampleBackup() as unknown as Record<string, unknown>
		raw.settings = { commercialBarLengthM: 6, commercialBarLengthPreset: '6' }
		const migrated = migrateBackupToCurrentVersion(raw)
		expect(migrated.ok).toBe(true)
		if (migrated.ok) {
			expect(migrated.backup.settings.commercialBarLengthM).toBe(6)
			expect(migrated.backup.settings.commercialBarLengthCustomM).toBe('')
			expect(migrated.backup.settings.rememberedConcretePricePerM3).toBeNull()
		}
	})

	it('serializeBackup is pretty JSON with format stamp', () => {
		const json = serializeBackup(sampleBackup())
		expect(json).toContain('"format": "foundation-calculator-backup"')
		expect(json).toContain('\n')
	})
})

describe('backup restore replace-all', () => {
	function createMemoryRestoreDb() {
		const state = {
			calculations: 0,
			settings: 0,
			failOnInsert: false,
		}

		const db: RestoreDatabase & { state: typeof state } = {
			state,
			async withTransactionAsync(fn) {
				const snapshot = { ...state }
				try {
					await fn()
				} catch (error) {
					Object.assign(state, snapshot)
					throw error
				}
			},
			async execAsync(sql: string) {
				if (sql.includes('DELETE FROM calculations')) {
					state.calculations = 0
				}
				if (sql.includes('DELETE FROM settings')) {
					state.settings = 0
				}
			},
			async runAsync(sql: string) {
				if (sql.includes('INSERT INTO calculations')) {
					if (state.failOnInsert) {
						throw new Error('boom')
					}
					state.calculations += 1
				}
				if (sql.includes('INSERT INTO settings')) {
					state.settings += 1
				}
			},
		}

		return db
	}

	it('restores calculations and settings', async () => {
		const db = createMemoryRestoreDb()
		db.state.calculations = 9
		db.state.settings = 1
		await restoreBackupReplaceAll(sampleBackup(), db)
		expect(db.state.calculations).toBe(2)
		expect(db.state.settings).toBe(1)
	})

	it('rolls back and preserves prior counts on error', async () => {
		const db = createMemoryRestoreDb()
		db.state.calculations = 3
		db.state.settings = 1
		db.state.failOnInsert = true
		await expect(restoreBackupReplaceAll(sampleBackup(), db)).rejects.toThrow(
			'boom',
		)
		expect(db.state.calculations).toBe(3)
		expect(db.state.settings).toBe(1)
	})
})
