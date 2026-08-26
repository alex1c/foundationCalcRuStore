import type { FoundationTypeId } from '@/domain/foundation'

/**
 * Session-scoped last foundation type.
 * Avoids adding AsyncStorage just for this preference.
 */
let lastFoundationType: FoundationTypeId | null = null

export function getLastFoundationType(): FoundationTypeId | null {
	return lastFoundationType
}

export function setLastFoundationType(type: FoundationTypeId): void {
	lastFoundationType = type
}
