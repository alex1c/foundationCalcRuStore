import { StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { colors, radii, spacing, typography } from '@/theme'

interface SectionCardProps {
	title?: string
	children: React.ReactNode
	style?: ViewStyle
}

/** Light surface card for grouping form sections. */
export function SectionCard({ title, children, style }: SectionCardProps) {
	return (
		<View style={[styles.card, style]}>
			{title ? <Text style={styles.title}>{title}</Text> : null}
			{children}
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
		padding: spacing.md,
	},
	title: {
		...typography.subtitle,
		color: colors.textPrimary,
		marginBottom: spacing.sm,
	},
})
