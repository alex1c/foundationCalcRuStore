import type { RefObject } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import {
	filterDecimalInputText,
	filterIntegerInputText,
} from '@/units/decimal-input-text'
import { getDecimalTextInputProps } from '@/ui/inputs/decimal-keyboard'
import { colors, radii, spacing, typography } from '@/theme'

export type DimensionInputMode = 'decimal' | 'integer'

interface DimensionFieldProps {
	label: string
	unit: string
	value: string
	errorMessage?: string
	inputMode?: DimensionInputMode
	inputRef?: RefObject<TextInput | null>
	onChangeText: (value: string) => void
	onSubmitEditing?: () => void
	returnKeyType?: 'next' | 'done' | 'go'
}

/**
 * Labeled numeric input with unit suffix and inline validation message.
 * Stores raw draft string; parsing happens on submit only.
 * Android accepts locale commas via {@link getDecimalTextInputProps}.
 */
export function DimensionField({
	label,
	unit,
	value,
	errorMessage,
	inputMode = 'decimal',
	inputRef,
	onChangeText,
	onSubmitEditing,
	returnKeyType = 'done',
}: DimensionFieldProps) {
	const hasError = Boolean(errorMessage)
	const decimalInputProps =
		inputMode === 'decimal' ? getDecimalTextInputProps() : null

	const handleChangeText = (raw: string) => {
		const editableText =
			inputMode === 'integer'
				? filterIntegerInputText(raw)
				: filterDecimalInputText(raw)
		onChangeText(editableText)
	}

	return (
		<View style={styles.container}>
			<Text style={styles.label}>{label}</Text>
			<View style={[styles.row, hasError && styles.rowError]}>
				<TextInput
					ref={inputRef}
					accessibilityLabel={label}
					value={value}
					onChangeText={handleChangeText}
					onSubmitEditing={onSubmitEditing}
					returnKeyType={returnKeyType}
					style={styles.input}
					{...(decimalInputProps ?? {
						keyboardType: 'number-pad',
						inputMode: 'numeric',
					})}
				/>
				{unit ? <Text style={styles.unit}>{unit}</Text> : null}
			</View>
			{errorMessage ? (
				<Text accessibilityRole="alert" style={styles.error}>
					{errorMessage}
				</Text>
			) : null}
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		flexGrow: 1,
		flexShrink: 1,
		minWidth: 120,
		marginBottom: spacing.md,
	},
	label: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.xs,
	},
	row: {
		alignItems: 'center',
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderRadius: radii.md,
		borderWidth: 1,
		flexDirection: 'row',
		minHeight: 48,
		paddingHorizontal: spacing.md,
	},
	rowError: {
		borderColor: colors.error,
	},
	input: {
		...typography.body,
		color: colors.textPrimary,
		flex: 1,
		paddingVertical: spacing.sm,
	},
	unit: {
		...typography.caption,
		color: colors.textSecondary,
		marginLeft: spacing.sm,
	},
	error: {
		...typography.caption,
		color: colors.error,
		marginTop: spacing.xs,
	},
})
