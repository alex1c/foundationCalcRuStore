import { useCallback, useEffect, useMemo, useState } from 'react'
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ScreenContainer } from '@/components/screen-container'
import {
	calculateFoundation,
	type FoundationTypeId,
} from '@/domain/foundation'
import {
	createDefaultForm,
	parseFoundationForm,
	type FormFieldErrors,
	type FoundationFormFieldKey,
	type FoundationFormValues,
	type ReservePresetId,
	type SlabLayersId,
	type StripModeId,
	type ColumnShapeId,
} from '@/features/foundation/input/parse-foundation-form'
import {
	mapDomainError,
	mapFieldError,
	presentFoundationResult,
} from '@/features/foundation/presenter/present-foundation-result'
import { setLastFoundationType } from '@/features/foundation/session'
import { FoundationScheme } from '@/features/foundation/visualization/foundation-scheme'
import { buildSchemeDraft, isFoundationTypeId } from '@/features/foundation/visualization/scheme-draft'
import { t } from '@/i18n'
import type { PresentedResult } from '@/presentation/presented-result'
import { getAnalyticsService } from '@/services/analytics'
import { SectionCard } from '@/ui/cards/section-card'
import { DimensionField } from '@/ui/inputs/dimension-field'
import { CalculationResult } from '@/ui/result/calculation-result'
import { PrimaryButton } from '@/ui/result/primary-button'
import { SecondaryButton } from '@/ui/result/secondary-button'
import { ChipRow } from '@/ui/selectors/chip-row'
import { colors, spacing, typography } from '@/theme'

/**
 * Production calculator screen for one foundation type.
 * Flow: scheme → geometry → reinforcement → reserve → calculate → result.
 * Keyed body remounts when type changes so form state resets without setState-in-effect.
 */
export function FoundationCalculatorScreen() {
	const params = useLocalSearchParams<{ type?: string | string[] }>()
	const rawType = Array.isArray(params.type) ? params.type[0] : params.type
	const foundationType: FoundationTypeId = isFoundationTypeId(rawType ?? '')
		? (rawType as FoundationTypeId)
		: 'strip'

	return (
		<FoundationCalculatorBody
			key={foundationType}
			foundationType={foundationType}
		/>
	)
}

interface FoundationCalculatorBodyProps {
	foundationType: FoundationTypeId
}

function FoundationCalculatorBody({
	foundationType,
}: FoundationCalculatorBodyProps) {
	const strings = t()
	const router = useRouter()

	const [form, setForm] = useState<FoundationFormValues>(() =>
		createDefaultForm(foundationType),
	)
	const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({})
	const [domainError, setDomainError] = useState<string | null>(null)
	const [presented, setPresented] = useState<PresentedResult | null>(null)
	const [explanationExpanded, setExplanationExpanded] = useState(false)

	useEffect(() => {
		setLastFoundationType(foundationType)
		const analytics = getAnalyticsService()
		analytics.screen('calculator')
		analytics.track('calculator_opened')
	}, [foundationType])

	const updateForm = useCallback((patch: Partial<FoundationFormValues>) => {
		setForm((current) => ({ ...current, ...patch }))
		setPresented(null)
		setDomainError(null)
	}, [])

	const fieldError = (key: FoundationFormFieldKey) =>
		fieldErrors[key] ? mapFieldError(fieldErrors[key]!) : undefined

	const title = useMemo(() => {
		if (foundationType === 'strip') {
			return strings.home.stripTitle
		}
		if (foundationType === 'slab') {
			return strings.home.slabTitle
		}
		return strings.home.columnTitle
	}, [foundationType, strings.home])

	const schemeDraft = useMemo(() => buildSchemeDraft(form), [form])

	const handleCalculate = useCallback(() => {
		const parsed = parseFoundationForm(form)
		if (!parsed.ok) {
			setFieldErrors(parsed.errors)
			setPresented(null)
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
			getAnalyticsService().track('calculation_failed', {
				error_category: 'calculation',
			})
			return
		}

		setDomainError(null)
		setPresented(presentFoundationResult(outcome.result))
		setExplanationExpanded(false)
		getAnalyticsService().track('calculation_completed')
	}, [form])

	const handleReset = useCallback(() => {
		setForm(createDefaultForm(foundationType))
		setFieldErrors({})
		setDomainError(null)
		setPresented(null)
		setExplanationExpanded(false)
	}, [foundationType])

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			style={styles.flex}
		>
			<ScreenContainer scroll>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={strings.calculator.back}
					onPress={() => router.back()}
					style={styles.back}
				>
					<Text style={styles.backText}>← {strings.calculator.back}</Text>
				</Pressable>

				<Text style={styles.title}>{title}</Text>

				<SectionCard title={strings.calculator.sections.scheme}>
					<FoundationScheme draft={schemeDraft} />
				</SectionCard>

				<SectionCard title={strings.calculator.sections.geometry}>
					{foundationType === 'strip' ? (
						<StripGeometryFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
					{foundationType === 'slab' ? (
						<SlabGeometryFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
					{foundationType === 'column' ? (
						<ColumnGeometryFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
				</SectionCard>

				<SectionCard title={strings.calculator.sections.reinforcement}>
					{foundationType === 'strip' ? (
						<StripReinforcementFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
					{foundationType === 'slab' ? (
						<SlabReinforcementFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
					{foundationType === 'column' ? (
						<ColumnReinforcementFields
							form={form}
							fieldError={fieldError}
							updateForm={updateForm}
						/>
					) : null}
				</SectionCard>

				<SectionCard title={strings.calculator.sections.reserve}>
					<ChipRow
						options={[
							{ id: '0', label: strings.calculator.reservePresets.p0 },
							{ id: '5', label: strings.calculator.reservePresets.p5 },
							{ id: '10', label: strings.calculator.reservePresets.p10 },
							{ id: '15', label: strings.calculator.reservePresets.p15 },
							{
								id: 'custom',
								label: strings.calculator.reservePresets.custom,
							},
						]}
						selectedId={form.reservePreset}
						onSelect={(id: ReservePresetId) =>
							updateForm({ reservePreset: id })
						}
					/>
					{form.reservePreset === 'custom' ? (
						<DimensionField
							label={strings.calculator.fields.reserveCustom}
							unit="%"
							value={form.reserveCustomPercent}
							errorMessage={fieldError('reserveCustomPercent')}
							onChangeText={(reserveCustomPercent) =>
								updateForm({ reserveCustomPercent })
							}
						/>
					) : null}
				</SectionCard>

				<PrimaryButton
					label={strings.calculator.calculate}
					onPress={handleCalculate}
				/>
				<SecondaryButton
					label={strings.calculator.reset}
					onPress={handleReset}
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
					/>
				) : null}

				<Text style={styles.disclaimer}>{strings.calculator.disclaimer}</Text>
			</ScreenContainer>
		</KeyboardAvoidingView>
	)
}

interface FieldBlockProps {
	form: FoundationFormValues
	fieldError: (key: FoundationFormFieldKey) => string | undefined
	updateForm: (patch: Partial<FoundationFormValues>) => void
}

function StripGeometryFields({ form, fieldError, updateForm }: FieldBlockProps) {
	const strings = t().calculator

	return (
		<>
			<Text style={styles.chipLabel}>{strings.stripModeLabel}</Text>
			<ChipRow
				options={[
					{ id: 'total-length', label: strings.stripModeTotal },
					{ id: 'rectangular-outer', label: strings.stripModeOuter },
				]}
				selectedId={form.stripMode}
				onSelect={(id: StripModeId) => updateForm({ stripMode: id })}
			/>
			{form.stripMode === 'rectangular-outer' ? (
				<Text style={styles.hint}>{strings.stripModeOuterHint}</Text>
			) : null}

			<View style={styles.row}>
				{form.stripMode === 'total-length' ? (
					<DimensionField
						label={strings.fields.totalLengthM}
						unit="м"
						value={form.totalLengthM}
						errorMessage={fieldError('totalLengthM')}
						onChangeText={(totalLengthM) => updateForm({ totalLengthM })}
					/>
				) : (
					<>
						<DimensionField
							label={strings.fields.outerLengthM}
							unit="м"
							value={form.outerLengthM}
							errorMessage={fieldError('outerLengthM')}
							onChangeText={(outerLengthM) => updateForm({ outerLengthM })}
						/>
						<DimensionField
							label={strings.fields.outerWidthM}
							unit="м"
							value={form.outerWidthM}
							errorMessage={fieldError('outerWidthM')}
							onChangeText={(outerWidthM) => updateForm({ outerWidthM })}
						/>
					</>
				)}
				<DimensionField
					label={strings.fields.stripWidthMm}
					unit="мм"
					value={form.stripWidthMm}
					errorMessage={fieldError('stripWidthMm')}
					onChangeText={(stripWidthMm) => updateForm({ stripWidthMm })}
				/>
				<DimensionField
					label={strings.fields.stripHeightMm}
					unit="мм"
					value={form.stripHeightMm}
					errorMessage={fieldError('stripHeightMm')}
					onChangeText={(stripHeightMm) => updateForm({ stripHeightMm })}
				/>
			</View>
		</>
	)
}

function SlabGeometryFields({ form, fieldError, updateForm }: FieldBlockProps) {
	const strings = t().calculator.fields

	return (
		<View style={styles.row}>
			<DimensionField
				label={strings.slabLengthM}
				unit="м"
				value={form.slabLengthM}
				errorMessage={fieldError('slabLengthM')}
				onChangeText={(slabLengthM) => updateForm({ slabLengthM })}
			/>
			<DimensionField
				label={strings.slabWidthM}
				unit="м"
				value={form.slabWidthM}
				errorMessage={fieldError('slabWidthM')}
				onChangeText={(slabWidthM) => updateForm({ slabWidthM })}
			/>
			<DimensionField
				label={strings.slabThicknessMm}
				unit="мм"
				value={form.slabThicknessMm}
				errorMessage={fieldError('slabThicknessMm')}
				onChangeText={(slabThicknessMm) => updateForm({ slabThicknessMm })}
			/>
		</View>
	)
}

function ColumnGeometryFields({ form, fieldError, updateForm }: FieldBlockProps) {
	const strings = t().calculator

	return (
		<>
			<Text style={styles.chipLabel}>{strings.columnShapeLabel}</Text>
			<ChipRow
				options={[
					{ id: 'rectangular', label: strings.columnShapeRect },
					{ id: 'circular', label: strings.columnShapeCircle },
				]}
				selectedId={form.columnShape}
				onSelect={(id: ColumnShapeId) => updateForm({ columnShape: id })}
			/>
			<View style={styles.row}>
				{form.columnShape === 'rectangular' ? (
					<>
						<DimensionField
							label={strings.fields.columnWidthMm}
							unit="мм"
							value={form.columnWidthMm}
							errorMessage={fieldError('columnWidthMm')}
							onChangeText={(columnWidthMm) => updateForm({ columnWidthMm })}
						/>
						<DimensionField
							label={strings.fields.columnLengthMm}
							unit="мм"
							value={form.columnLengthMm}
							errorMessage={fieldError('columnLengthMm')}
							onChangeText={(columnLengthMm) => updateForm({ columnLengthMm })}
						/>
					</>
				) : (
					<DimensionField
						label={strings.fields.columnDiameterMm}
						unit="мм"
						value={form.columnDiameterMm}
						errorMessage={fieldError('columnDiameterMm')}
						onChangeText={(columnDiameterMm) =>
							updateForm({ columnDiameterMm })
						}
					/>
				)}
				<DimensionField
					label={strings.fields.columnHeightMm}
					unit="мм"
					value={form.columnHeightMm}
					errorMessage={fieldError('columnHeightMm')}
					onChangeText={(columnHeightMm) => updateForm({ columnHeightMm })}
				/>
				<DimensionField
					label={strings.fields.columnQuantity}
					unit="шт."
					value={form.columnQuantity}
					inputMode="integer"
					errorMessage={fieldError('columnQuantity')}
					onChangeText={(columnQuantity) => updateForm({ columnQuantity })}
				/>
			</View>
		</>
	)
}

function StripReinforcementFields({
	form,
	fieldError,
	updateForm,
}: FieldBlockProps) {
	const strings = t().calculator

	return (
		<>
			<Text style={styles.groupTitle}>{strings.groups.longitudinal}</Text>
			<View style={styles.row}>
				<DimensionField
					label={strings.fields.stripLongDiameterMm}
					unit="мм"
					value={form.stripLongDiameterMm}
					errorMessage={fieldError('stripLongDiameterMm')}
					onChangeText={(stripLongDiameterMm) =>
						updateForm({ stripLongDiameterMm })
					}
				/>
				<DimensionField
					label={strings.fields.stripLongBarCount}
					unit=""
					value={form.stripLongBarCount}
					inputMode="integer"
					errorMessage={fieldError('stripLongBarCount')}
					onChangeText={(stripLongBarCount) =>
						updateForm({ stripLongBarCount })
					}
				/>
			</View>
			<Text style={styles.hint}>{strings.fields.stripLongBarCountHint}</Text>

			<Text style={styles.groupTitle}>{strings.groups.stirrups}</Text>
			<View style={styles.row}>
				<DimensionField
					label={strings.fields.stripStirrupDiameterMm}
					unit="мм"
					value={form.stripStirrupDiameterMm}
					errorMessage={fieldError('stripStirrupDiameterMm')}
					onChangeText={(stripStirrupDiameterMm) =>
						updateForm({ stripStirrupDiameterMm })
					}
				/>
				<DimensionField
					label={strings.fields.stripStirrupSpacingMm}
					unit="мм"
					value={form.stripStirrupSpacingMm}
					errorMessage={fieldError('stripStirrupSpacingMm')}
					onChangeText={(stripStirrupSpacingMm) =>
						updateForm({ stripStirrupSpacingMm })
					}
				/>
			</View>

			<Text style={styles.groupTitle}>{strings.groups.cover}</Text>
			<DimensionField
				label={strings.fields.stripCoverMm}
				unit="мм"
				value={form.stripCoverMm}
				errorMessage={fieldError('stripCoverMm')}
				onChangeText={(stripCoverMm) => updateForm({ stripCoverMm })}
			/>
		</>
	)
}

function SlabReinforcementFields({
	form,
	fieldError,
	updateForm,
}: FieldBlockProps) {
	const strings = t().calculator

	return (
		<>
			<Text style={styles.groupTitle}>{strings.groups.grid}</Text>
			<View style={styles.row}>
				<DimensionField
					label={strings.fields.slabDiameterMm}
					unit="мм"
					value={form.slabDiameterMm}
					errorMessage={fieldError('slabDiameterMm')}
					onChangeText={(slabDiameterMm) => updateForm({ slabDiameterMm })}
				/>
				<DimensionField
					label={strings.fields.slabSpacingMm}
					unit="мм"
					value={form.slabSpacingMm}
					errorMessage={fieldError('slabSpacingMm')}
					onChangeText={(slabSpacingMm) => updateForm({ slabSpacingMm })}
				/>
			</View>

			<Text style={styles.chipLabel}>{strings.fields.slabLayers}</Text>
			<ChipRow
				options={[
					{ id: '1', label: strings.fields.slabLayersOne },
					{ id: '2', label: strings.fields.slabLayersTwo },
				]}
				selectedId={form.slabLayers}
				onSelect={(id: SlabLayersId) => updateForm({ slabLayers: id })}
			/>

			<DimensionField
				label={strings.fields.slabEdgeCoverMm}
				unit="мм"
				value={form.slabEdgeCoverMm}
				errorMessage={fieldError('slabEdgeCoverMm')}
				onChangeText={(slabEdgeCoverMm) => updateForm({ slabEdgeCoverMm })}
			/>
		</>
	)
}

function ColumnReinforcementFields({
	form,
	fieldError,
	updateForm,
}: FieldBlockProps) {
	const strings = t().calculator

	return (
		<>
			<Text style={styles.groupTitle}>{strings.groups.longitudinal}</Text>
			<View style={styles.row}>
				<DimensionField
					label={strings.fields.columnLongDiameterMm}
					unit="мм"
					value={form.columnLongDiameterMm}
					errorMessage={fieldError('columnLongDiameterMm')}
					onChangeText={(columnLongDiameterMm) =>
						updateForm({ columnLongDiameterMm })
					}
				/>
				<DimensionField
					label={strings.fields.columnLongBars}
					unit=""
					value={form.columnLongBars}
					inputMode="integer"
					errorMessage={fieldError('columnLongBars')}
					onChangeText={(columnLongBars) => updateForm({ columnLongBars })}
				/>
			</View>

			{form.columnShape === 'rectangular' ? (
				<>
					<Text style={styles.groupTitle}>{strings.groups.ties}</Text>
					<View style={styles.row}>
						<DimensionField
							label={strings.fields.columnTieDiameterMm}
							unit="мм"
							value={form.columnTieDiameterMm}
							errorMessage={fieldError('columnTieDiameterMm')}
							onChangeText={(columnTieDiameterMm) =>
								updateForm({ columnTieDiameterMm })
							}
						/>
						<DimensionField
							label={strings.fields.columnTieSpacingMm}
							unit="мм"
							value={form.columnTieSpacingMm}
							errorMessage={fieldError('columnTieSpacingMm')}
							onChangeText={(columnTieSpacingMm) =>
								updateForm({ columnTieSpacingMm })
							}
						/>
					</View>
				</>
			) : (
				<Text style={styles.hint}>{strings.circularTiesNote}</Text>
			)}

			<Text style={styles.groupTitle}>{strings.groups.cover}</Text>
			<DimensionField
				label={strings.fields.columnCoverMm}
				unit="мм"
				value={form.columnCoverMm}
				errorMessage={fieldError('columnCoverMm')}
				onChangeText={(columnCoverMm) => updateForm({ columnCoverMm })}
			/>
		</>
	)
}

const styles = StyleSheet.create({
	flex: {
		flex: 1,
	},
	back: {
		alignSelf: 'flex-start',
		minHeight: 44,
		justifyContent: 'center',
		marginBottom: spacing.sm,
	},
	backText: {
		...typography.caption,
		color: colors.accent,
		fontWeight: '600',
	},
	title: {
		...typography.title,
		color: colors.textPrimary,
		marginBottom: spacing.md,
	},
	chipLabel: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.xs,
	},
	groupTitle: {
		...typography.caption,
		color: colors.textPrimary,
		fontWeight: '700',
		marginBottom: spacing.xs,
		marginTop: spacing.sm,
	},
	hint: {
		...typography.caption,
		color: colors.textSecondary,
		marginBottom: spacing.sm,
	},
	row: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.md,
	},
	error: {
		...typography.body,
		color: colors.error,
		marginTop: spacing.md,
	},
	disclaimer: {
		...typography.caption,
		color: colors.textSecondary,
		marginTop: spacing.lg,
		marginBottom: spacing.md,
	},
})
