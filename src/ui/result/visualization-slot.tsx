import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { colors, radii, spacing } from '@/theme'

interface VisualizationSlotProps {
	/** Calculator-owned visualization; omit or pass null when unused. */
	children?: ReactNode
}

/**
 * Optional visualization slot for calculator-specific drawings.
 * Not a drawing engine — hosts whatever the product feature provides.
 */
export function VisualizationSlot({ children }: VisualizationSlotProps) {
	if (!children) {
		return null
	}

	return <View style={styles.slot}>{children}</View>
}

const styles = StyleSheet.create({
	slot: {
		backgroundColor: colors.background,
		borderColor: colors.border,
		borderRadius: radii.md,
		borderWidth: 1,
		marginTop: spacing.sm,
		overflow: 'hidden',
		padding: spacing.md,
	},
})
