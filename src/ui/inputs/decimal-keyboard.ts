import { Platform } from 'react-native'
import {
	getDecimalTextInputPropsForPlatform,
	type DecimalTextInputProps,
} from '@/ui/inputs/decimal-text-input-props'

export type { DecimalTextInputProps, DecimalInputPlatform } from '@/ui/inputs/decimal-text-input-props'
export { getDecimalTextInputPropsForPlatform } from '@/ui/inputs/decimal-text-input-props'

export function getDecimalTextInputProps(): DecimalTextInputProps {
	return getDecimalTextInputPropsForPlatform(Platform.OS)
}
