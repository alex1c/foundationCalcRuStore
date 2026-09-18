import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { ScreenContainer } from '@/components/screen-container'
import type { FoundationTypeId } from '@/domain/foundation'
import { mapFoundationType } from '@/features/foundation/analytics/foundation-analytics-params'
import {
	getLastFoundationType,
	setLastFoundationType,
} from '@/features/foundation/session'
import { t } from '@/i18n'
import { ResultBanner } from '@/services/ads/result-banner'
import { getAnalyticsService } from '@/services/analytics'
import { colors, radii, spacing, typography } from '@/theme'

interface TypeCardProps {
	title: string
	helper: string
	glyph: string
	highlighted: boolean
	onPress: () => void
}

/** Large tappable foundation-type card for the home screen. */
function TypeCard({
	title,
	helper,
	glyph,
	highlighted,
	onPress,
}: TypeCardProps) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`${title}. ${helper}`}
			onPress={onPress}
			style={({ pressed }) => [
				styles.card,
				highlighted && styles.cardHighlighted,
				pressed && styles.cardPressed,
			]}
		>
			<View style={styles.glyphWrap}>
				<Text style={styles.glyph}>{glyph}</Text>
			</View>
			<View style={styles.cardText}>
				<Text style={styles.cardTitle}>{title}</Text>
				<Text style={styles.cardHelper}>{helper}</Text>
			</View>
		</Pressable>
	)
}

/**
 * Home / foundation-type selection.
 * Opens directly into a useful choice — no onboarding.
 * Compact secondary links to history and settings (not a dominant gear).
 */
export function FoundationHomeScreen() {
	const strings = t()
	const router = useRouter()
	const lastType = getLastFoundationType()

	const openType = (type: FoundationTypeId) => {
		setLastFoundationType(type)
		getAnalyticsService().track('foundation_type_selected', {
			foundation_type: mapFoundationType(type),
		})
		router.push({
			pathname: '/calculator',
			params: { type },
		})
	}

	return (
		<ScreenContainer scroll>
			<HomeScreenEffects />
			<View style={styles.toolbar}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={strings.nav.history}
					onPress={() => router.push('/history')}
					style={styles.toolbarLink}
				>
					<Text style={styles.toolbarLinkText}>{strings.nav.history}</Text>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={strings.nav.settings}
					onPress={() => router.push('/settings')}
					style={styles.toolbarLink}
				>
					<Text style={styles.toolbarLinkText}>{strings.nav.settings}</Text>
				</Pressable>
			</View>

			<Text style={styles.title}>{strings.home.title}</Text>
			<Text style={styles.intro}>{strings.home.intro}</Text>

			<TypeCard
				title={strings.home.stripTitle}
				helper={strings.home.stripHelper}
				glyph="▭"
				highlighted={lastType === 'strip'}
				onPress={() => openType('strip')}
			/>
			<TypeCard
				title={strings.home.slabTitle}
				helper={strings.home.slabHelper}
				glyph="▢"
				highlighted={lastType === 'slab'}
				onPress={() => openType('slab')}
			/>
			<TypeCard
				title={strings.home.columnTitle}
				helper={strings.home.columnHelper}
				glyph="▮"
				highlighted={lastType === 'column'}
				onPress={() => openType('column')}
			/>
			<ResultBanner
				mode="calculator"
				placement="footer_banner"
				resultKey="home"
				visible
			/>
		</ScreenContainer>
	)
}

/** Fires home screen analytics once on mount. */
function HomeScreenEffects() {
	useEffect(() => {
		getAnalyticsService().screen('home')
	}, [])
	return null
}

const styles = StyleSheet.create({
	toolbar: {
		flexDirection: 'row',
		gap: spacing.md,
		justifyContent: 'flex-end',
		marginBottom: spacing.sm,
	},
	toolbarLink: {
		minHeight: 36,
		justifyContent: 'center',
		paddingHorizontal: spacing.xs,
	},
	toolbarLinkText: {
		...typography.caption,
		color: colors.textSecondary,
		fontWeight: '600',
	},
	title: {
		...typography.title,
		color: colors.textPrimary,
	},
	intro: {
		...typography.body,
		color: colors.textSecondary,
		marginBottom: spacing.lg,
		marginTop: spacing.sm,
	},
	card: {
		alignItems: 'center',
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderRadius: radii.lg,
		borderWidth: 1,
		flexDirection: 'row',
		gap: spacing.md,
		marginBottom: spacing.md,
		minHeight: 96,
		padding: spacing.md,
	},
	cardHighlighted: {
		borderColor: colors.accent,
		backgroundColor: colors.chip,
	},
	cardPressed: {
		opacity: 0.9,
	},
	glyphWrap: {
		alignItems: 'center',
		backgroundColor: colors.background,
		borderRadius: radii.md,
		height: 56,
		justifyContent: 'center',
		width: 56,
	},
	glyph: {
		color: colors.accent,
		fontSize: 28,
		fontWeight: '700',
	},
	cardText: {
		flex: 1,
		flexShrink: 1,
	},
	cardTitle: {
		...typography.subtitle,
		color: colors.textPrimary,
	},
	cardHelper: {
		...typography.caption,
		color: colors.textSecondary,
		marginTop: spacing.xs,
	},
})
