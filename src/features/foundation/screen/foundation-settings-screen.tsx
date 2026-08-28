/**
 * App settings: default commercial bar length, remembered prices, backup/restore.
 */
import { useCallback, useEffect, useState } from 'react'
import {
	ActivityIndicator,
	Alert,
	Linking,
	Pressable,
	StyleSheet,
	Text,
	View,
} from 'react-native'
import { useRouter } from 'expo-router'
import Constants from 'expo-constants'
import * as DocumentPicker from 'expo-document-picker'
import {
	backupFileName,
	backupPreviewCounts,
	buildBackupFromDb,
	migrateBackupToCurrentVersion,
	restoreBackupReplaceAll,
	serializeBackup,
} from '@/backup'
import { appConfig, FOUNDATION_VERSION } from '@/config/app-config'
import { ScreenContainer } from '@/components/screen-container'
import {
	getSettings,
	saveSettings,
	type AppSettings,
	type CommercialBarLengthPreset,
} from '@/features/foundation/persistence'
import { t } from '@/i18n'
import { getAnalyticsService } from '@/services/analytics'
import {
	enterSensitiveAdWorkflow,
	exitSensitiveAdWorkflow,
} from '@/services/ads/interstitial-coordinator'
import { shareLocalFile, writeCacheFile } from '@/services/files'
import { SectionCard } from '@/ui/cards/section-card'
import { DimensionField } from '@/ui/inputs/dimension-field'
import { PrimaryButton } from '@/ui/result/primary-button'
import { SecondaryButton } from '@/ui/result/secondary-button'
import { ChipRow } from '@/ui/selectors/chip-row'
import { colors, spacing, typography } from '@/theme'

function interpolate(
	template: string,
	values: Record<string, string | number>,
): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) =>
		String(values[key] ?? ''),
	)
}

function formatRuDate(iso: string): string {
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) {
		return iso
	}
	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	})
}

function resolveBarLengthM(
	preset: CommercialBarLengthPreset,
	customM: string,
): number {
	if (preset !== 'custom') {
		return Number(preset)
	}
	const normalized = customM.trim().replace(',', '.')
	const value = Number(normalized)
	return Number.isFinite(value) && value > 0 ? value : 12
}

/** Settings screen for defaults + backup tools. */
export function FoundationSettingsScreen() {
	const strings = t()
	const router = useRouter()
	const [settings, setSettings] = useState<AppSettings | null>(null)
	const [busy, setBusy] = useState<string | null>(null)
	const [savedFlash, setSavedFlash] = useState(false)

	useEffect(() => {
		getAnalyticsService().screen('settings')
		void (async () => {
			const loaded = await getSettings()
			setSettings(loaded)
		})()
	}, [])

	const update = useCallback((patch: Partial<AppSettings>) => {
		setSettings((current) => (current ? { ...current, ...patch } : current))
		setSavedFlash(false)
	}, [])

	const handleSave = useCallback(async () => {
		if (!settings) {
			return
		}
		const next: AppSettings = {
			...settings,
			commercialBarLengthM: resolveBarLengthM(
				settings.commercialBarLengthPreset,
				settings.commercialBarLengthCustomM,
			),
			rememberedConcretePricePerM3:
				settings.rememberedConcretePricePerM3?.trim() || null,
			rememberedGeneralRebarPricePerKg:
				settings.rememberedGeneralRebarPricePerKg?.trim() || null,
			rememberedFormworkPricePerM2:
				settings.rememberedFormworkPricePerM2?.trim() || null,
		}
		await saveSettings(next)
		setSettings(next)
		setSavedFlash(true)
	}, [settings])

	const handleExport = useCallback(async () => {
		if (busy) {
			return
		}
		enterSensitiveAdWorkflow()
		setBusy(strings.settings.backupExportBusy)
		try {
			const backup = await buildBackupFromDb()
			const json = serializeBackup(backup)
			const name = backupFileName(backup.createdAt)
			const uri = await writeCacheFile(name, json)
			const shared = await shareLocalFile(uri, {
				mimeType: 'application/json',
				dialogTitle: strings.settings.backupExport,
			})
			if (shared === 'shared') {
				getAnalyticsService().track('backup_exported')
			}
			if (shared === 'failed' || shared === 'unavailable') {
				Alert.alert(
					strings.settings.backupTitle,
					strings.settings.errors.exportFailed,
				)
			}
		} catch {
			Alert.alert(
				strings.settings.backupTitle,
				strings.settings.errors.exportFailed,
			)
		} finally {
			setBusy(null)
			exitSensitiveAdWorkflow()
		}
	}, [busy, strings.settings])

	const handleRestore = useCallback(async () => {
		if (busy) {
			return
		}
		enterSensitiveAdWorkflow()
		let awaitingConfirmation = false
		try {
			const picked = await DocumentPicker.getDocumentAsync({
				type: ['application/json', 'public.json', '*/*'],
				copyToCacheDirectory: true,
				multiple: false,
			})
			if (picked.canceled || !picked.assets?.[0]) {
				return
			}

			getAnalyticsService().track('backup_restore_started')
			setBusy(strings.settings.backupRestoreBusy)
			const response = await fetch(picked.assets[0].uri)
			const raw = await response.text()

			let parsed: unknown
			try {
				parsed = JSON.parse(raw)
			} catch {
				getAnalyticsService().track('backup_restore_failed')
				Alert.alert(
					strings.settings.backupTitle,
					strings.settings.errors.unsupported,
				)
				return
			}

			const migrated = migrateBackupToCurrentVersion(parsed)
			if (!migrated.ok) {
				getAnalyticsService().track('backup_restore_failed')
				Alert.alert(
					strings.settings.backupTitle,
					strings.settings.errors.unsupported,
				)
				return
			}

			const preview = backupPreviewCounts(migrated.backup)
			setBusy(null)
			awaitingConfirmation = true

			Alert.alert(
				strings.settings.backupPreviewTitle,
				[
					interpolate(strings.settings.backupPreviewBody, {
						count: preview.calculationCount,
						date: formatRuDate(preview.createdAt),
					}),
					'',
					strings.settings.backupReplaceWarning,
				].join('\n'),
				[
					{
						text: strings.calculator.save.cancel,
						style: 'cancel',
						onPress: () => {
							exitSensitiveAdWorkflow()
						},
					},
					{
						text: strings.settings.backupConfirm,
						style: 'destructive',
						onPress: () => {
							void (async () => {
								setBusy(strings.settings.backupRestoreBusy)
								try {
									await restoreBackupReplaceAll(migrated.backup)
									const reloaded = await getSettings()
									setSettings(reloaded)
									getAnalyticsService().track('backup_restore_completed')
									Alert.alert(
										strings.settings.backupTitle,
										strings.settings.backupRestoreSuccess,
									)
								} catch {
									getAnalyticsService().track('backup_restore_failed')
									Alert.alert(
										strings.settings.backupTitle,
										strings.settings.errors.restoreFailed,
									)
								} finally {
									setBusy(null)
									exitSensitiveAdWorkflow()
								}
							})()
						},
					},
				],
			)
		} catch {
			getAnalyticsService().track('backup_restore_failed')
			Alert.alert(
				strings.settings.backupTitle,
				strings.settings.errors.unsupported,
			)
			setBusy(null)
		} finally {
			if (!awaitingConfirmation) {
				exitSensitiveAdWorkflow()
			}
		}
	}, [busy, strings])

	const appVersion =
		Constants.expoConfig?.version ?? FOUNDATION_VERSION

	const openPrivacyPolicy = useCallback(() => {
		const url = appConfig.privacyPolicyUrl.trim()
		if (!url) {
			Alert.alert(
				strings.settings.aboutTitle,
				strings.settings.privacyPolicyPending,
			)
			return
		}
		void Linking.openURL(url)
	}, [strings.settings.aboutTitle, strings.settings.privacyPolicyPending])

	const openSupport = useCallback(() => {
		const email = appConfig.supportEmail.trim()
		if (!email) {
			Alert.alert(strings.settings.aboutTitle, strings.settings.supportPending)
			return
		}
		void Linking.openURL(`mailto:${email}`)
	}, [strings.settings.aboutTitle, strings.settings.supportPending])

	if (!settings) {
		return (
			<ScreenContainer>
				<ActivityIndicator color={colors.accent} />
			</ScreenContainer>
		)
	}

	return (
		<ScreenContainer scroll>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={strings.settings.back}
				onPress={() => router.back()}
				style={styles.back}
			>
				<Text style={styles.backText}>← {strings.settings.back}</Text>
			</Pressable>

			<Text style={styles.title}>{strings.settings.title}</Text>

			<SectionCard title={strings.settings.commercialBarTitle}>
				<ChipRow
					options={[
						{ id: '6', label: strings.calculator.commercialBar.preset6 },
						{ id: '11.7', label: strings.calculator.commercialBar.preset117 },
						{ id: '12', label: strings.calculator.commercialBar.preset12 },
						{
							id: 'custom',
							label: strings.calculator.commercialBar.custom,
						},
					]}
					selectedId={settings.commercialBarLengthPreset}
					onSelect={(id: CommercialBarLengthPreset) =>
						update({ commercialBarLengthPreset: id })
					}
				/>
				{settings.commercialBarLengthPreset === 'custom' ? (
					<DimensionField
						label={strings.calculator.commercialBar.customLabel}
						unit="м"
						value={settings.commercialBarLengthCustomM}
						onChangeText={(commercialBarLengthCustomM) =>
							update({ commercialBarLengthCustomM })
						}
					/>
				) : null}
			</SectionCard>

			<SectionCard title={strings.settings.pricesTitle}>
				<View style={styles.row}>
					<DimensionField
						label={strings.settings.concretePrice}
						unit="₽"
						value={settings.rememberedConcretePricePerM3 ?? ''}
						onChangeText={(value) =>
							update({ rememberedConcretePricePerM3: value })
						}
					/>
					<DimensionField
						label={strings.settings.rebarPrice}
						unit="₽"
						value={settings.rememberedGeneralRebarPricePerKg ?? ''}
						onChangeText={(value) =>
							update({ rememberedGeneralRebarPricePerKg: value })
						}
					/>
					<DimensionField
						label={strings.settings.formworkPrice}
						unit="₽"
						value={settings.rememberedFormworkPricePerM2 ?? ''}
						onChangeText={(value) =>
							update({ rememberedFormworkPricePerM2: value })
						}
					/>
				</View>
			</SectionCard>

			<PrimaryButton
				label={strings.settings.save}
				onPress={() => {
					void handleSave()
				}}
			/>
			{savedFlash ? (
				<Text style={styles.flash}>{strings.settings.saved}</Text>
			) : null}

			<SectionCard title={strings.settings.backupTitle}>
				<SecondaryButton
					label={strings.settings.backupExport}
					onPress={() => {
						void handleExport()
					}}
				/>
				<SecondaryButton
					label={strings.settings.backupRestore}
					onPress={() => {
						void handleRestore()
					}}
				/>
				{busy ? (
					<View style={styles.busyRow}>
						<ActivityIndicator color={colors.accent} />
						<Text style={styles.busyLabel}>{busy}</Text>
					</View>
				) : null}
			</SectionCard>

			<SectionCard title={strings.settings.aboutTitle}>
				<Text style={styles.aboutLine}>
					{strings.settings.versionLabel}: {appVersion}
				</Text>
				<Text style={styles.aboutLine}>
					{strings.settings.support}: {appConfig.supportEmail}
				</Text>
				<Text style={styles.aboutDisclaimer}>{strings.settings.disclaimer}</Text>
				<SecondaryButton
					label={strings.settings.privacyPolicy}
					onPress={openPrivacyPolicy}
				/>
				<SecondaryButton
					label={strings.settings.support}
					onPress={openSupport}
				/>
			</SectionCard>
		</ScreenContainer>
	)
}

const styles = StyleSheet.create({
	back: {
		alignSelf: 'flex-start',
		justifyContent: 'center',
		marginBottom: spacing.sm,
		minHeight: 44,
	},
	backText: {
		...typography.caption,
		color: colors.accent,
		fontWeight: '600',
	},
	title: {
		...typography.title,
		color: colors.textPrimary,
		marginBottom: spacing.md,
	},
	row: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.md,
	},
	flash: {
		...typography.caption,
		color: colors.accent,
		marginTop: spacing.xs,
	},
	busyRow: {
		alignItems: 'center',
		flexDirection: 'row',
		gap: spacing.sm,
		marginTop: spacing.sm,
	},
	busyLabel: {
		...typography.caption,
		color: colors.textSecondary,
	},
	aboutLine: {
		...typography.body,
		color: colors.textPrimary,
		marginBottom: spacing.sm,
	},
	aboutDisclaimer: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.md,
	},
})
