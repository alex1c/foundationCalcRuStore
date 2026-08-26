/**
 * Props applied to decimal dimension fields for locale-friendly entry.
 */
import type { TextInputProps } from 'react-native'

export type DecimalTextInputProps = Pick<TextInputProps, 'keyboardType' | 'inputMode'>

export type DecimalInputPlatform = 'android' | 'ios' | 'windows' | 'macos' | 'web'

/**
 * Android must NOT use `inputMode="decimal"` or `keyboardType="decimal-pad"`.
 * Locale commas must reach onChangeText; parse on submit only.
 */
export function getDecimalTextInputPropsForPlatform(
	os: DecimalInputPlatform,
): DecimalTextInputProps {
	if (os === 'android') {
		return {
			keyboardType: 'default',
			inputMode: 'text',
		}
	}

	return {
		inputMode: 'decimal',
		keyboardType: 'decimal-pad',
	}
}
