import { useCallback, useEffect, useState } from 'react'
import {
	KeyboardAvoidingView,
	Platform,
	StyleSheet,
	Text,
	View,
} from 'react-native'
import { ScreenContainer } from '@/components/screen-container'
import {
	calculateFoundation,
	type FoundationTypeId,
} from '@/domain/foundation'
import type { ExportReport } from '@/export'
import {
	DEFAULT_FOUNDATION_FORM,
	parseFoundationForm,
	type FormFieldErrors,
	type FoundationFormValues,
} from '@/features/foundation/input/parse-foundation-form'
import {
	buildFoundationExportReport,
	mapDomainError,
	mapFieldError,
	presentFoundationResult,
} from '@/features/foundation/presenter/present-foundation-result'
import { t } from '@/i18n'
import type { PresentedResult } from '@/presentation/presented-result'
import { ResultBanner } from '@/services/ads/result-banner'
import { getAnalyticsService } from '@/services/analytics'
import { SectionCard } from '@/ui/cards/section-card'
import { DimensionField } from '@/ui/inputs/dimension-field'
import { CalculationResult } from '@/ui/result/calculation-result'
import { PrimaryButton } from '@/ui/result/primary-button'
import { ShareExportButton } from '@/ui/result/share-export-button'
import { ShareExportSheet } from '@/ui/result/share-export-sheet'
import { VisualizationSlot } from '@/ui/result/visualization-slot'
import { ChipRow } from '@/ui/selectors/chip-row'
import { colors, spacing, typography } from '@/theme'

/**
 * Minimal Phase-1 development screen.
 * Exercises normalize → validate → calculate → present without full UI polish.
 */
export function FoundationCalculatorScreen() {
	const strings = t()
	const [form, setForm] = useState<FoundationFormValues>(DEFAULT_FOUNDATION_FORM)
	const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({})
	const [domainError, setDomainError] = useState<string | null>(null)
	const [presented, setPresented] = useState<PresentedResult | null>(null)
	const [exportReport, setExportReport] = useState<ExportReport | null>(null)
	const [explanationExpanded, setExplanationExpanded] = useState(false)
	const [shareVisible, setShareVisible] = useState(false)

	useEffect(() => {
		const analytics = getAnalyticsService()
		analytics.screen('calculator')
		analytics.track('calculator_opened')
	}, [])

	const updateForm = useCallback((patch: Partial<FoundationFormValues>) => {
		setForm((current) => ({ ...current, ...patch }))
		setPresented(null)
		setExportReport(null)
		setDomainError(null)
	}, [])

	const handleTypeSelect = useCallback(
		(id: string) => {
			updateForm({ foundationType: id as FoundationTypeId })
		},
		[updateForm],
	)

	const handleCalculate = useCallback(() => {
		const parsed = parseFoundationForm(form)
		if (!parsed.ok) {
			setFieldErrors(parsed.errors)
			setPresented(null)
			setExportReport(null)
			getAnalyticsService().track('calculation_failed', {
				error_category: 'validation',
			})
			return
		}

		setFieldErrors({})
		const outcome = calculateFoundation(parsed.input)
		if (!outcome.ok) {
			setDomainError(mapDomainError(outcome.error.code))
			setPresented(null)
			setExportReport(null)
			getAnalyticsService().track('calculation_failed', {
				error_category: 'calculation',
			})
			return
		}

		const nextPresented = presentFoundationResult(outcome.result)
		setDomainError(null)
		setPresented(nextPresented)
		setExportReport(
			buildFoundationExportReport(outcome.result, nextPresented),
		)
		setExplanationExpanded(false)
		getAnalyticsService().track('calculation_completed')
	}, [form])

	const fieldError = (key: keyof FormFieldErrors) =>
		fieldErrors[key] ? mapFieldError(fieldErrors[key]!) : undefined

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			style={styles.flex}
		>
			<ScreenContainer scroll>
				<Text style={styles.title}>{strings.app.title}</Text>
				<Text style={styles.subtitle}>{strings.app.subtitle}</Text>
				<Text style={styles.intro}>{strings.calculator.intro}</Text>
				<Text style={styles.phaseBadge}>
					{strings.calculator.phaseBadge}
				</Text>

				<SectionCard title={strings.calculator.sections.inputs}>
					<Text style={styles.chipLabel}>
						{strings.calculator.typeLabel}
					</Text>
					<ChipRow
						options={[
							{ id: 'strip', label: strings.calculator.typeStrip },
							{ id: 'slab', label: strings.calculator.typeSlab },
							{ id: 'column', label: strings.calculator.typeColumn },
						]}
						selectedId={form.foundationType}
						onSelect={handleTypeSelect}
					/>

					<View style={styles.row}>
						{form.foundationType === 'strip' ? (
							<>
								<DimensionField
									label={strings.calculator.fields.totalLengthM}
									unit="m"
									value={form.totalLengthM}
									errorMessage={fieldError('totalLengthM')}
									onChangeText={(totalLengthM) =>
										updateForm({ totalLengthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.stripWidthM}
									unit="m"
									value={form.stripWidthM}
									errorMessage={fieldError('stripWidthM')}
									onChangeText={(stripWidthM) =>
										updateForm({ stripWidthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.stripHeightM}
									unit="m"
									value={form.stripHeightM}
									errorMessage={fieldError('stripHeightM')}
									onChangeText={(stripHeightM) =>
										updateForm({ stripHeightM })
									}
								/>
							</>
						) : null}

						{form.foundationType === 'slab' ? (
							<>
								<DimensionField
									label={strings.calculator.fields.slabLengthM}
									unit="m"
									value={form.slabLengthM}
									errorMessage={fieldError('slabLengthM')}
									onChangeText={(slabLengthM) =>
										updateForm({ slabLengthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.slabWidthM}
									unit="m"
									value={form.slabWidthM}
									errorMessage={fieldError('slabWidthM')}
									onChangeText={(slabWidthM) =>
										updateForm({ slabWidthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.slabThicknessM}
									unit="m"
									value={form.slabThicknessM}
									errorMessage={fieldError('slabThicknessM')}
									onChangeText={(slabThicknessM) =>
										updateForm({ slabThicknessM })
									}
								/>
							</>
						) : null}

						{form.foundationType === 'column' ? (
							<>
								<DimensionField
									label={strings.calculator.fields.columnWidthM}
									unit="m"
									value={form.columnWidthM}
									errorMessage={fieldError('columnWidthM')}
									onChangeText={(columnWidthM) =>
										updateForm({ columnWidthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.columnLengthM}
									unit="m"
									value={form.columnLengthM}
									errorMessage={fieldError('columnLengthM')}
									onChangeText={(columnLengthM) =>
										updateForm({ columnLengthM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.columnHeightM}
									unit="m"
									value={form.columnHeightM}
									errorMessage={fieldError('columnHeightM')}
									onChangeText={(columnHeightM) =>
										updateForm({ columnHeightM })
									}
								/>
								<DimensionField
									label={strings.calculator.fields.columnQuantity}
									unit=""
									value={form.columnQuantity}
									errorMessage={fieldError('columnQuantity')}
									onChangeText={(columnQuantity) =>
										updateForm({ columnQuantity })
									}
								/>
							</>
						) : null}

						<DimensionField
							label={strings.calculator.fields.reservePercent}
							unit="%"
							value={form.reservePercent}
							errorMessage={fieldError('reservePercent')}
							onChangeText={(reservePercent) =>
								updateForm({ reservePercent })
							}
							returnKeyType="done"
							onSubmitEditing={handleCalculate}
						/>
					</View>
				</SectionCard>

				<PrimaryButton
					label={strings.calculator.calculate}
					onPress={handleCalculate}
				/>

				{domainError ? (
					<Text accessibilityRole="alert" style={styles.error}>
						{domainError}
					</Text>
				) : null}

				{presented ? (
					<CalculationResult
						result={presented}
						explanationExpanded={explanationExpanded}
						onToggleExplanation={() => {
							const next = !explanationExpanded
							setExplanationExpanded(next)
							if (next) {
								getAnalyticsService().track('explanation_opened')
							}
						}}
						visualization={
							<VisualizationSlot>
								<Text style={styles.vizText}>
									{strings.calculator.visualizationPlaceholder}
								</Text>
							</VisualizationSlot>
						}
						footer={
							<>
								<ShareExportButton
									onPress={() => {
										if (!exportReport) {
											return
										}
										getAnalyticsService().track('result_shared', {
											channel: 'sheet',
										})
										setShareVisible(true)
									}}
								/>
								<ResultBanner
									visible
									mode="calculator"
									resultKey={presented.resultKey}
									placement="result_banner"
								/>
								<ResultBanner
									visible
									mode="calculator"
									resultKey={presented.resultKey}
									placement="footer_banner"
									style={styles.footerBanner}
								/>
							</>
						}
					/>
				) : null}
			</ScreenContainer>

			<ShareExportSheet
				visible={shareVisible}
				report={exportReport}
				onClose={() => setShareVisible(false)}
			/>
		</KeyboardAvoidingView>
	)
}

const styles = StyleSheet.create({
	flex: {
		flex: 1,
	},
	title: {
		...typography.title,
		color: colors.textPrimary,
	},
	subtitle: {
		...typography.body,
		color: colors.textSecondary,
		marginTop: spacing.xs,
	},
	intro: {
		...typography.body,
		color: colors.textSecondary,
		marginTop: spacing.md,
	},
	phaseBadge: {
		...typography.caption,
		color: colors.warning,
		marginBottom: spacing.md,
		marginTop: spacing.sm,
	},
	chipLabel: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.xs,
	},
	row: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.md,
		marginTop: spacing.sm,
	},
	error: {
		...typography.body,
		color: colors.error,
		marginTop: spacing.md,
	},
	vizText: {
		...typography.caption,
		color: colors.textSecondary,
	},
	footerBanner: {
		marginBottom: spacing.lg,
		marginTop: spacing.sm,
	},
})
