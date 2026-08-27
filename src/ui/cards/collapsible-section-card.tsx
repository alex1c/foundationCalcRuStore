/**
 * Collapsible section card — one-level expand/collapse for optional blocks
 * such as reinforcement (keeps reserve + Calculate reachable).
 */
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { colors, radii, spacing, typography } from '@/theme'

interface CollapsibleSectionCardProps {
	title: string
	/** When true, body is visible. */
	expanded: boolean
	onToggle: () => void
	children: React.ReactNode
	style?: ViewStyle
	/** Optional accessibility hint when collapsed. */
	collapsedHint?: string
}

/** Single-level collapsible card (no nested accordion). */
export function CollapsibleSectionCard({
	title,
	expanded,
	onToggle,
	children,
	style,
	collapsedHint,
}: CollapsibleSectionCardProps) {
	return (
		<View style={[styles.card, style]}>
			<Pressable
				accessibilityRole="button"
				accessibilityState={{ expanded }}
				accessibilityLabel={title}
				accessibilityHint={expanded ? undefined : collapsedHint}
				onPress={onToggle}
				style={styles.header}
			>
				<Text style={styles.title}>{title}</Text>
				<Text style={styles.chevron}>{expanded ? '▾' : '▸'}</Text>
			</Pressable>
			{expanded ? <View style={styles.body}>{children}</View> : null}
		</View>
	)
}

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderRadius: radii.lg,
		borderWidth: 1,
		marginBottom: spacing.md,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.sm,
	},
	header: {
		alignItems: 'center',
		flexDirection: 'row',
		justifyContent: 'space-between',
		minHeight: 44,
		paddingVertical: spacing.xs,
	},
	title: {
		...typography.subtitle,
		color: colors.textPrimary,
		flexShrink: 1,
	},
	chevron: {
		...typography.subtitle,
		color: colors.textSecondary,
		marginLeft: spacing.sm,
	},
	body: {
		marginTop: spacing.sm,
		paddingBottom: spacing.xs,
	},
})
