/**
 * Writes UTF-8 text into the Expo cache directory for share/save flows.
 * Avoids requesting broad external-storage permissions.
 */
import {
	cacheDirectory,
	EncodingType,
	writeAsStringAsync,
} from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'

/** Writes a cache file and returns its file:// URI. */
export async function writeCacheFile(
	fileName: string,
	contents: string,
): Promise<string> {
	if (!cacheDirectory) {
		throw new Error('cache_unavailable')
	}
	const uri = `${cacheDirectory}${fileName}`
	await writeAsStringAsync(uri, contents, {
		encoding: EncodingType.UTF8,
	})
	return uri
}

/** Opens the system share sheet for a local file URI. */
export async function shareLocalFile(
	uri: string,
	options: { mimeType: string; dialogTitle: string },
): Promise<'shared' | 'unavailable' | 'failed'> {
	try {
		const available = await Sharing.isAvailableAsync()
		if (!available) {
			return 'unavailable'
		}
		await Sharing.shareAsync(uri, {
			mimeType: options.mimeType,
			dialogTitle: options.dialogTitle,
		})
		return 'shared'
	} catch {
		return 'failed'
	}
}
