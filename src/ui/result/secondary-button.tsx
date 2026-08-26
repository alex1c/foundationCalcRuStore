import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, radii, spacing, typography } from '@/theme'

interface SecondaryButtonProps {
	label: string
	onPress: () => void
}

/** Quiet secondary action — must not compete with the primary Calculate CTA. */
export function SecondaryButton({ label, onPress }: SecondaryButtonProps) {
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			style={({ pressed }) => [styles.button, pressed && styles.pressed]}
		>
			<Text style={styles.label}>{label}</Text>
		</Pressable>
	)
}

const styles = StyleSheet.create({
	button: {
		alignItems: 'center',
		borderColor: colors.border,
		borderRadius: radii.md,
		borderWidth: 1,
		justifyContent: 'center',
		minHeight: 44,
		marginTop: spacing.sm,
		paddingHorizontal: spacing.lg,
		paddingVertical: spacing.sm,
	},
	pressed: {
		opacity: 0.75,
	},
	label: {
		...typography.caption,
		color: colors.textSecondary,
		fontWeight: '600',
	},
})
