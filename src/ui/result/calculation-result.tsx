import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { PresentedResult } from '@/presentation/presented-result'
import { ExplanationSection } from '@/ui/explanation/explanation-section'
import { colors, radii, spacing, typography } from '@/theme'

interface CalculationResultProps {
	result: PresentedResult
	explanationExpanded: boolean
	onToggleExplanation: () => void
	/** Optional calculator-specific visualization (grid, sketch, …). */
	visualization?: ReactNode
	/** Optional footer content (share buttons, ad slot, …). */
	footer?: ReactNode
}

/**
 * Shared result shell — hero, breakdown lines, optional viz, explanation.
 * Does not know domain formulas.
 */
export function CalculationResult({
	result,
	explanationExpanded,
	onToggleExplanation,
	visualization,
	footer,
}: CalculationResultProps) {
	return (
		<View
			key={result.resultKey}
			accessibilityLiveRegion="polite"
			style={styles.container}
		>
			<Text style={styles.heading}>{result.heroHeading}</Text>
			<View style={styles.heroRow}>
				<Text
					accessibilityLabel={`${result.heroHeading} ${result.heroValue} ${result.heroUnit}`}
					style={styles.heroValue}
				>
					{result.heroValue}
				</Text>
				<Text style={styles.heroUnit}>{result.heroUnit}</Text>
			</View>

			{result.lines.map((line) => (
				<Text key={line.id} style={styles.meta}>
					{line.text}
				</Text>
			))}

			{result.sections?.map((section) => (
				<View key={section.id} style={styles.section}>
					{section.title ? (
						<Text style={styles.sectionTitle}>{section.title}</Text>
					) : null}
					{section.lines.map((line) => (
						<Text key={line.id} style={styles.meta}>
							{line.text}
						</Text>
					))}
				</View>
			))}

			{result.warnings?.map((warning) => (
				<Text key={warning} style={styles.warning}>
					{warning}
				</Text>
			))}

			{visualization ? <View style={styles.viz}>{visualization}</View> : null}

			<ExplanationSection
				expanded={explanationExpanded}
				onToggle={onToggleExplanation}
				steps={result.explanationSteps}
				phaseNote={result.phaseNote}
			/>

			{footer}
		</View>
	)
}

const styles = StyleSheet.create({
	container: {
		backgroundColor: colors.surface,
		borderColor: colors.border,
		borderRadius: radii.lg,
		borderWidth: 1,
		marginTop: spacing.lg,
		padding: spacing.lg,
	},
	heading: {
		...typography.subtitle,
		color: colors.textSecondary,
	},
	heroRow: {
		alignItems: 'baseline',
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.sm,
		marginBottom: spacing.sm,
		marginTop: spacing.xs,
	},
	heroValue: {
		...typography.title,
		color: colors.success,
		fontSize: 40,
		lineHeight: 48,
	},
	heroUnit: {
		...typography.subtitle,
		color: colors.textPrimary,
		flexShrink: 1,
	},
	meta: {
		...typography.body,
		color: colors.textSecondary,
		marginTop: spacing.xs,
	},
	section: {
		marginTop: spacing.sm,
	},
	sectionTitle: {
		...typography.caption,
		color: colors.textPrimary,
		fontWeight: '600',
		marginBottom: spacing.xs,
	},
	warning: {
		...typography.caption,
		color: colors.warning,
		marginTop: spacing.sm,
	},
	viz: {
		marginTop: spacing.md,
	},
})
