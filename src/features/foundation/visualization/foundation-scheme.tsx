/**
 * Foundation visualizations — React Native Views only (no SVG dependency).
 * Schematics help users verify inputs; not CAD-accurate.
 */
import { StyleSheet, Text, View, type DimensionValue } from 'react-native'
import { formatNumber, t } from '@/i18n'
import type { FoundationSchemeDraft } from '@/features/foundation/visualization/scheme-draft'
import { colors, radii, spacing, typography } from '@/theme'

interface FoundationSchemeProps {
	draft: FoundationSchemeDraft
}

/** Live foundation scheme for the selected type / draft inputs. */
export function FoundationScheme({ draft }: FoundationSchemeProps) {
	if (draft.foundationType === 'strip') {
		return <StripScheme draft={draft} />
	}
	if (draft.foundationType === 'slab') {
		return <SlabScheme draft={draft} />
	}
	return <ColumnScheme draft={draft} />
}

function StripScheme({
	draft,
}: {
	draft: Extract<FoundationSchemeDraft, { foundationType: 'strip' }>
}) {
	const strings = t().calculator.scheme
	const widthLabel = formatMm(draft.stripWidthMm)
	const heightLabel = formatMm(draft.stripHeightMm)

	if (draft.mode === 'total-length') {
		const lengthLabel =
			draft.totalLengthM !== null
				? formatNumber(draft.totalLengthM, { maximumFractionDigits: 2 })
				: '—'

		/*
		 * Lightweight pseudo-3D strip block: top face + front face + side cue.
		 * Communicates length × width × height without CAD precision.
		 */
		return (
			<View style={styles.canvas} accessibilityLabel={strings.stripTotalA11y}>
				<Text style={styles.caption}>
					{strings.totalLengthLabel}: {lengthLabel} {strings.unitM}
				</Text>
				<View style={styles.stripIsoWrap}>
					<View style={styles.stripIsoTop} />
					<View style={styles.stripIsoBody}>
						<View style={styles.stripIsoFront} />
						<View style={styles.stripIsoSide} />
					</View>
				</View>
				<Text style={styles.caption}>
					{widthLabel} × {heightLabel} {strings.unitMm}
				</Text>
				<Text style={styles.tiny}>{strings.sectionCue}</Text>
			</View>
		)
	}

	const outerL = draft.outerLengthM
	const outerW = draft.outerWidthM
	const aspect =
		outerL !== null && outerW !== null && outerL > 0 && outerW > 0
			? outerL / outerW
			: 1.25
	const frameWidth = 220
	const frameHeight = Math.max(100, Math.min(160, frameWidth / aspect))
	const inset = draft.stripWidthMm !== null ? Math.max(10, Math.min(28, 18)) : 16

	return (
		<View style={styles.canvas} accessibilityLabel={strings.stripOuterA11y}>
			<View style={[styles.outerFrame, { width: frameWidth, height: frameHeight }]}>
				<View
					style={[
						styles.innerVoid,
						{ top: inset, right: inset, bottom: inset, left: inset },
					]}
				/>
			</View>
			<Text style={styles.caption}>
				{formatM(outerL)} × {formatM(outerW)} {strings.unitM}
			</Text>
			<Text style={styles.caption}>
				{strings.stripWidthLabel}: {widthLabel} {strings.unitMm}
			</Text>
			<Text style={styles.caption}>
				{strings.heightLabel}: {heightLabel} {strings.unitMm}
			</Text>
		</View>
	)
}

function SlabScheme({
	draft,
}: {
	draft: Extract<FoundationSchemeDraft, { foundationType: 'slab' }>
}) {
	const strings = t().calculator.scheme
	const aspect =
		draft.lengthM !== null &&
		draft.widthM !== null &&
		draft.lengthM > 0 &&
		draft.widthM > 0
			? draft.lengthM / draft.widthM
			: 1.25
	const frameWidth = 220
	const frameHeight = Math.max(90, Math.min(150, frameWidth / aspect))
	const gridLines = buildLightGrid(draft.spacingMm)

	return (
		<View style={styles.canvas} accessibilityLabel={strings.slabA11y}>
			<View style={[styles.slabFrame, { width: frameWidth, height: frameHeight }]}>
				{draft.showGrid
					? gridLines.map((ratio) => (
							<View
								key={`v-${ratio}`}
								style={[
									styles.gridLineV,
									{ left: `${ratio * 100}%` as DimensionValue },
								]}
							/>
						))
					: null}
				{draft.showGrid
					? gridLines.map((ratio) => (
							<View
								key={`h-${ratio}`}
								style={[
									styles.gridLineH,
									{ top: `${ratio * 100}%` as DimensionValue },
								]}
							/>
						))
					: null}
			</View>
			<Text style={styles.caption}>
				{formatM(draft.lengthM)} × {formatM(draft.widthM)} {strings.unitM}
			</Text>
			<Text style={styles.caption}>
				{strings.thicknessLabel}: {formatMm(draft.thicknessMm)} {strings.unitMm}
			</Text>
		</View>
	)
}

function ColumnScheme({
	draft,
}: {
	draft: Extract<FoundationSchemeDraft, { foundationType: 'column' }>
}) {
	const strings = t().calculator.scheme
	const qty =
		draft.quantity !== null
			? formatNumber(draft.quantity, { maximumFractionDigits: 0 })
			: '—'

	return (
		<View style={styles.canvas} accessibilityLabel={strings.columnA11y}>
			<View style={styles.columnRow}>
				{draft.shape === 'circular' ? (
					<View style={styles.columnCircle} />
				) : (
					<View style={styles.columnRect} />
				)}
				<View style={styles.columnMeta}>
					{draft.shape === 'circular' ? (
						<Text style={styles.caption}>
							Ø{formatMm(draft.diameterMm)} {strings.unitMm}
						</Text>
					) : (
						<Text style={styles.caption}>
							{formatMm(draft.lengthMm)} × {formatMm(draft.widthMm)}{' '}
							{strings.unitMm}
						</Text>
					)}
					<Text style={styles.caption}>
						{strings.heightLabel}: {formatMm(draft.heightMm)} {strings.unitMm}
					</Text>
					<Text style={styles.captionEmphasis}>
						× {qty} {strings.pieces}
					</Text>
				</View>
			</View>
		</View>
	)
}

function formatM(value: number | null): string {
	if (value === null) {
		return '—'
	}
	return formatNumber(value, { maximumFractionDigits: 2 })
}

function formatMm(value: number | null): string {
	if (value === null) {
		return '—'
	}
	return formatNumber(value, { maximumFractionDigits: 0 })
}

/** Up to 5 light grid ratios for a readable schematic (not CAD). */
function buildLightGrid(spacingMm: number | null): number[] {
	if (spacingMm === null || spacingMm <= 0) {
		return [0.25, 0.5, 0.75]
	}
	return [0.2, 0.4, 0.6, 0.8]
}

const styles = StyleSheet.create({
	canvas: {
		alignItems: 'center',
		backgroundColor: colors.background,
		borderColor: colors.border,
		borderRadius: radii.md,
		borderWidth: 1,
		gap: spacing.sm,
		padding: spacing.md,
	},
	caption: {
		...typography.caption,
		color: colors.textSecondary,
		textAlign: 'center',
	},
	captionEmphasis: {
		...typography.subtitle,
		color: colors.textPrimary,
		marginTop: spacing.xs,
	},
	tiny: {
		...typography.caption,
		color: colors.textSecondary,
		fontSize: 11,
	},
	stripIsoWrap: {
		alignItems: 'center',
		marginVertical: spacing.xs,
		width: '100%',
	},
	stripIsoTop: {
		alignSelf: 'center',
		backgroundColor: colors.accent,
		borderTopLeftRadius: 6,
		borderTopRightRadius: 6,
		height: 18,
		opacity: 0.55,
		transform: [{ perspective: 400 }, { rotateX: '55deg' }],
		width: '78%',
	},
	stripIsoBody: {
		alignSelf: 'center',
		flexDirection: 'row',
		marginTop: -4,
		width: '82%',
	},
	stripIsoFront: {
		backgroundColor: colors.accent,
		borderBottomLeftRadius: 4,
		flex: 1,
		height: 44,
		opacity: 0.9,
	},
	stripIsoSide: {
		backgroundColor: colors.accentPressed,
		borderBottomRightRadius: 4,
		height: 44,
		opacity: 0.65,
		width: 18,
	},
	outerFrame: {
		backgroundColor: colors.accent,
		borderRadius: 4,
		opacity: 0.9,
		position: 'relative',
	},
	innerVoid: {
		backgroundColor: colors.background,
		borderRadius: 2,
		position: 'absolute',
	},
	slabFrame: {
		backgroundColor: colors.chip,
		borderColor: colors.accent,
		borderRadius: 4,
		borderWidth: 2,
		overflow: 'hidden',
		position: 'relative',
	},
	gridLineV: {
		backgroundColor: colors.accent,
		bottom: 0,
		opacity: 0.25,
		position: 'absolute',
		top: 0,
		width: 1,
	},
	gridLineH: {
		backgroundColor: colors.accent,
		left: 0,
		opacity: 0.25,
		position: 'absolute',
		right: 0,
		height: 1,
	},
	columnRow: {
		alignItems: 'center',
		flexDirection: 'row',
		gap: spacing.lg,
	},
	columnRect: {
		backgroundColor: colors.accent,
		borderRadius: 4,
		height: 72,
		opacity: 0.9,
		width: 56,
	},
	columnCircle: {
		backgroundColor: colors.accent,
		borderRadius: 36,
		height: 72,
		opacity: 0.9,
		width: 72,
	},
	columnMeta: {
		flexShrink: 1,
	},
})
