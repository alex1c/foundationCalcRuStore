/**
 * Saved calculations list — open, rename, delete, duplicate.
 */
import { useCallback, useState } from 'react'
import {
	Alert,
	FlatList,
	Pressable,
	StyleSheet,
	Text,
	View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { ScreenContainer } from '@/components/screen-container'
import type { FoundationTypeId } from '@/domain/foundation'
import {
	createId,
	deleteCalculation,
	insertCalculation,
	listCalculations,
	updateCalculation,
	type SavedCalculation,
} from '@/features/foundation/persistence'
import { t } from '@/i18n'
import { ResultBanner } from '@/services/ads/result-banner'
import { getAnalyticsService } from '@/services/analytics'
import { mapFoundationType } from '@/features/foundation/analytics/foundation-analytics-params'
import { NamePromptModal } from '@/ui/overlays/name-prompt-modal'
import { colors, radii, spacing, typography } from '@/theme'

function typeLabel(type: FoundationTypeId): string {
	const history = t().history
	if (type === 'strip') {
		return history.typeStrip
	}
	if (type === 'slab') {
		return history.typeSlab
	}
	return history.typeColumn
}

function formatDate(iso: string): string {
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

function interpolate(
	template: string,
	values: Record<string, string>,
): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '')
}

/** History / saved calculations screen. */
export function FoundationHistoryScreen() {
	const strings = t()
	const router = useRouter()
	const [items, setItems] = useState<SavedCalculation[]>([])
	const [renameTarget, setRenameTarget] = useState<SavedCalculation | null>(
		null,
	)

	const reload = useCallback(async () => {
		const rows = await listCalculations()
		setItems(rows)
	}, [])

	useFocusEffect(
		useCallback(() => {
			getAnalyticsService().screen('history')
			getAnalyticsService().track('history_opened')
			void reload()
		}, [reload]),
	)

	const openCalculation = (item: SavedCalculation) => {
		getAnalyticsService().track('saved_calculation_opened', {
			foundation_type: mapFoundationType(item.foundationType),
			source: 'history',
		})
		router.push({
			pathname: '/calculator',
			params: {
				type: item.foundationType,
				savedId: item.id,
			},
		})
	}

	const confirmDelete = (item: SavedCalculation) => {
		Alert.alert(
			strings.history.deleteConfirmTitle,
			interpolate(strings.history.deleteConfirmMessage, { name: item.name }),
			[
				{ text: strings.history.cancel, style: 'cancel' },
				{
					text: strings.history.delete,
					style: 'destructive',
					onPress: () => {
						void (async () => {
							await deleteCalculation(item.id)
							await reload()
						})()
					},
				},
			],
		)
	}

	const duplicate = async (item: SavedCalculation) => {
		const now = new Date().toISOString()
		await insertCalculation({
			...item,
			id: createId(),
			name: `${item.name}${strings.history.duplicateNameSuffix}`,
			createdAt: now,
			updatedAt: now,
		})
		await reload()
	}

	const showActions = (item: SavedCalculation) => {
		Alert.alert(item.name, undefined, [
			{
				text: strings.history.rename,
				onPress: () => setRenameTarget(item),
			},
			{
				text: strings.history.duplicate,
				onPress: () => {
					void duplicate(item)
				},
			},
			{
				text: strings.history.delete,
				style: 'destructive',
				onPress: () => confirmDelete(item),
			},
			{ text: strings.history.cancel, style: 'cancel' },
		])
	}

	return (
		<ScreenContainer>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={strings.history.back}
				onPress={() => router.back()}
				style={styles.back}
			>
				<Text style={styles.backText}>← {strings.history.back}</Text>
			</Pressable>

			<Text style={styles.title}>{strings.history.title}</Text>

			<FlatList
				data={items}
				style={styles.list}
				keyExtractor={(item) => item.id}
				contentContainerStyle={
					items.length === 0 ? styles.emptyContainer : undefined
				}
				ListEmptyComponent={
					<Text style={styles.empty}>{strings.history.empty}</Text>
				}
				renderItem={({ item }) => (
					<Pressable
						accessibilityRole="button"
						onPress={() => openCalculation(item)}
						onLongPress={() => showActions(item)}
						style={({ pressed }) => [
							styles.row,
							pressed && styles.rowPressed,
						]}
					>
						<View style={styles.rowHeader}>
							<Text style={styles.rowTitle}>{item.name}</Text>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={strings.history.rename}
								hitSlop={8}
								onPress={() => showActions(item)}
								style={styles.overflow}
							>
								<Text style={styles.overflowLabel}>⋯</Text>
							</Pressable>
						</View>
						<Text style={styles.rowMeta}>{typeLabel(item.foundationType)}</Text>
						<Text style={styles.rowDate}>{formatDate(item.updatedAt)}</Text>
					</Pressable>
				)}
			/>
			<ResultBanner
				mode="calculator"
				placement="footer_banner"
				resultKey="history"
				visible
			/>

			<NamePromptModal
				visible={renameTarget !== null}
				title={strings.history.renameTitle}
				label={strings.history.renamePlaceholder}
				initialValue={renameTarget?.name ?? ''}
				confirmLabel={strings.history.confirm}
				cancelLabel={strings.history.cancel}
				onCancel={() => setRenameTarget(null)}
				onConfirm={(name) => {
					const target = renameTarget
					setRenameTarget(null)
					if (!target) {
						return
					}
					void (async () => {
						await updateCalculation({
							...target,
							name,
							updatedAt: new Date().toISOString(),
						})
						await reload()
					})()
				}}
			/>
		</ScreenContainer>
	)
}

const styles = StyleSheet.create({
	list: {
		flex: 1,
	},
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
	emptyContainer: {
		flexGrow: 1,
		justifyContent: 'center',
	},
	empty: {
		...typography.body,
		color: colors.textSecondary,
		textAlign: 'center',
	},
	row: {
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderRadius: radii.lg,
		borderWidth: 1,
		marginBottom: spacing.sm,
		padding: spacing.md,
	},
	rowPressed: {
		opacity: 0.9,
	},
	rowHeader: {
		alignItems: 'center',
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: spacing.sm,
	},
	rowTitle: {
		...typography.subtitle,
		color: colors.textPrimary,
		flexShrink: 1,
	},
	overflow: {
		minHeight: 44,
		minWidth: 44,
		alignItems: 'center',
		justifyContent: 'center',
	},
	overflowLabel: {
		...typography.subtitle,
		color: colors.textSecondary,
	},
	rowMeta: {
		...typography.caption,
		color: colors.textSecondary,
		marginTop: spacing.xs,
	},
	rowDate: {
		...typography.caption,
		color: colors.textSecondary,
		marginTop: spacing.xs,
	},
})
