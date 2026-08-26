import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, radii, spacing, typography } from '@/theme'

interface PrimaryButtonProps {
	label: string
	onPress: () => void
	disabled?: boolean
}

/** Full-width primary CTA used by calculator screens. */
export function PrimaryButton({
	label,
	onPress,
	disabled = false,
}: PrimaryButtonProps) {
	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				pressed && !disabled && styles.pressed,
				disabled && styles.disabled,
			]}
		>
			<Text style={styles.label}>{label}</Text>
		</Pressable>
	)
}

const styles = StyleSheet.create({
	button: {
		alignItems: 'center',
		backgroundColor: colors.accent,
		borderRadius: radii.md,
		justifyContent: 'center',
		minHeight: 48,
		marginTop: spacing.md,
		paddingHorizontal: spacing.lg,
		paddingVertical: spacing.md,
	},
	pressed: {
		backgroundColor: colors.accentPressed,
	},
	disabled: {
		opacity: 0.5,
	},
	label: {
		...typography.subtitle,
		color: '#FFFFFF',
	},
})
