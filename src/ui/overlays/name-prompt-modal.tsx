/**
 * Compact modal for naming a saved calculation (save / rename).
 * Cross-platform substitute for Alert.prompt (Android lacks it).
 *
 * Remount via `key={initialValue}` / visibility from parent so draft
 * resets without setState-in-effect.
 */
import { useState } from 'react'
import {
	Modal,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	View,
} from 'react-native'
import { colors, radii, spacing, typography } from '@/theme'

export interface NamePromptModalProps {
	visible: boolean
	title: string
	label: string
	initialValue: string
	confirmLabel: string
	cancelLabel: string
	onCancel: () => void
	onConfirm: (name: string) => void
}

/** Controlled draft body — remounts when `resetKey` changes. */
function NamePromptBody({
	title,
	label,
	initialValue,
	confirmLabel,
	cancelLabel,
	onCancel,
	onConfirm,
}: Omit<NamePromptModalProps, 'visible'>) {
	const [value, setValue] = useState(initialValue)
	const trimmed = value.trim()
	const canConfirm = trimmed.length > 0

	return (
		<View style={styles.card}>
			<Text accessibilityRole="header" style={styles.title}>
				{title}
			</Text>
			<Text style={styles.label}>{label}</Text>
			<TextInput
				accessibilityLabel={label}
				autoFocus
				style={styles.input}
				value={value}
				onChangeText={setValue}
				placeholder={label}
				placeholderTextColor={colors.textSecondary}
			/>
			<View style={styles.actions}>
				<Pressable
					accessibilityRole="button"
					onPress={onCancel}
					style={({ pressed }) => [
						styles.button,
						pressed && styles.pressed,
					]}
				>
					<Text style={styles.cancelLabel}>{cancelLabel}</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					disabled={!canConfirm}
					onPress={() => {
						if (canConfirm) {
							onConfirm(trimmed)
						}
					}}
					style={({ pressed }) => [
						styles.button,
						pressed && styles.pressed,
						!canConfirm && styles.disabled,
					]}
				>
					<Text style={styles.confirmLabel}>{confirmLabel}</Text>
				</Pressable>
			</View>
		</View>
	)
}

/** Modal text prompt for save/rename flows. */
export function NamePromptModal({
	visible,
	title,
	label,
	initialValue,
	confirmLabel,
	cancelLabel,
	onCancel,
	onConfirm,
}: NamePromptModalProps) {
	return (
		<Modal
			animationType="fade"
			transparent
			visible={visible}
			onRequestClose={onCancel}
		>
			<View style={styles.backdrop}>
				{visible ? (
					<NamePromptBody
						key={`${initialValue}-${title}`}
						title={title}
						label={label}
						initialValue={initialValue}
						confirmLabel={confirmLabel}
						cancelLabel={cancelLabel}
						onCancel={onCancel}
						onConfirm={onConfirm}
					/>
				) : null}
			</View>
		</Modal>
	)
}

const styles = StyleSheet.create({
	backdrop: {
		backgroundColor: 'rgba(26, 29, 38, 0.45)',
		flex: 1,
		justifyContent: 'center',
		paddingHorizontal: spacing.lg,
	},
	card: {
		backgroundColor: colors.surface,
		borderRadius: radii.lg,
		padding: spacing.lg,
	},
	title: {
		...typography.subtitle,
		color: colors.textPrimary,
		marginBottom: spacing.sm,
	},
	label: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.xs,
	},
	input: {
		...typography.body,
		borderColor: colors.border,
		borderRadius: radii.md,
		borderWidth: 1,
		color: colors.textPrimary,
		minHeight: 44,
		paddingHorizontal: spacing.md,
		paddingVertical: spacing.sm,
	},
	actions: {
		flexDirection: 'row',
		justifyContent: 'flex-end',
		gap: spacing.md,
		marginTop: spacing.md,
	},
	button: {
		minHeight: 44,
		justifyContent: 'center',
		paddingHorizontal: spacing.sm,
	},
	cancelLabel: {
		...typography.body,
		color: colors.textSecondary,
	},
	confirmLabel: {
		...typography.body,
		color: colors.accent,
		fontWeight: '700',
	},
	pressed: {
		opacity: 0.75,
	},
	disabled: {
		opacity: 0.4,
	},
})
