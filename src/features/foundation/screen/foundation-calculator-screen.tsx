import { useCallback, useEffect, useMemo, useState } from 'react'
import {
	Alert,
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
	buildCommercialRebarBreakdown,
	calculateFoundation,
	calculateFoundationPricing,
	type CommercialRebarBreakdown,
	type FoundationCalculationResult,
	type FoundationPricingResult,
	type FoundationTypeId,
} from '@/domain/foundation'
import {
	buildCalculationCompletedParams,
	hasPricingInput,
	mapCommercialBarLength,
	mapFoundationType,
} from '@/features/foundation/analytics/foundation-analytics-params'
import {
	createDefaultForm,
	parseFoundationForm,
	parseFoundationPricingDraft,
	resolveCommercialBarLengthM,
	type CommercialBarLengthPresetId,
	type FormFieldErrors,
	type FoundationFormFieldKey,
	type FoundationFormValues,
	type ReservePresetId,
	type SlabLayersId,
	type StripModeId,
	type ColumnShapeId,
} from '@/features/foundation/input/parse-foundation-form'
import {
	createId,
	getCalculationById,
	getSettings,
	insertCalculation,
	updateCalculation,
	type PricingSnapshot,
} from '@/features/foundation/persistence'
import { buildFoundationExportReport } from '@/features/foundation/presenter/build-foundation-export-report'
import { buildFoundationFormSummaryLabels } from '@/features/foundation/presenter/build-foundation-form-summary'
import {
	mapDomainError,
	mapFieldError,
	presentFoundationResult,
} from '@/features/foundation/presenter/present-foundation-result'
import { setLastFoundationType } from '@/features/foundation/session'
import { FoundationScheme } from '@/features/foundation/visualization/foundation-scheme'
import {
	buildSchemeDraft,
	isFoundationTypeId,
} from '@/features/foundation/visualization/scheme-draft'
import { t } from '@/i18n'
import type { ExportReport } from '@/export'
import type { PresentedResult } from '@/presentation/presented-result'
import { getAnalyticsService } from '@/services/analytics'
import {
	enterSensitiveAdWorkflow,
	exitSensitiveAdWorkflow,
	onCalculationCompletedForAds,
} from '@/services/ads/interstitial-coordinator'
import { ResultBanner } from '@/services/ads/result-banner'
import { CollapsibleSectionCard } from '@/ui/cards/collapsible-section-card'
import { SectionCard } from '@/ui/cards/section-card'
import { DimensionField } from '@/ui/inputs/dimension-field'
import { NamePromptModal } from '@/ui/overlays/name-prompt-modal'
import { CalculationResult } from '@/ui/result/calculation-result'
import { PrimaryButton } from '@/ui/result/primary-button'
import { SecondaryButton } from '@/ui/result/secondary-button'
import { ShareExportSheet } from '@/ui/result/share-export-sheet'
import { ChipRow } from '@/ui/selectors/chip-row'
import { colors, spacing, typography } from '@/theme'

/**
 * Production calculator screen for one foundation type.
 * Flow: scheme → geometry → reinforcement (collapsed) → bar length →
 * prices (collapsed) → reserve → calculate → result actions.
 * Keyed body remounts when type changes so form state resets without setState-in-effect.
 */
export function FoundationCalculatorScreen() {
	const params = useLocalSearchParams<{
		type?: string | string[]
		savedId?: string | string[]
	}>()
	const rawType = Array.isArray(params.type) ? params.type[0] : params.type
	const rawSavedId = Array.isArray(params.savedId)
		? params.savedId[0]
		: params.savedId
	const foundationType: FoundationTypeId = isFoundationTypeId(rawType ?? '')
		? (rawType as FoundationTypeId)
		: 'strip'

	return (
		<FoundationCalculatorBody
			key={`${foundationType}:${rawSavedId ?? 'new'}`}
			foundationType={foundationType}
			savedId={rawSavedId}
		/>
	)
}

interface FoundationCalculatorBodyProps {
	foundationType: FoundationTypeId
	savedId?: string
}

function FoundationCalculatorBody({
	foundationType,
	savedId,
}: FoundationCalculatorBodyProps) {
	const strings = t()
	const router = useRouter()

	const [form, setForm] = useState<FoundationFormValues>(() =>
		createDefaultForm(foundationType),
	)
	const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({})
	const [domainError, setDomainError] = useState<string | null>(null)
	const [presented, setPresented] = useState<PresentedResult | null>(null)
	const [domainResult, setDomainResult] =
		useState<FoundationCalculationResult | null>(null)
	const [commercial, setCommercial] =
		useState<CommercialRebarBreakdown | null>(null)
	const [pricing, setPricing] = useState<FoundationPricingResult | null>(null)
	const [explanationExpanded, setExplanationExpanded] = useState(false)
	const [reinforcementExpanded, setReinforcementExpanded] = useState(false)
	const [pricingExpanded, setPricingExpanded] = useState(false)
	const [editingSavedId, setEditingSavedId] = useState<string | null>(
		savedId ?? null,
	)
	const [editingName, setEditingName] = useState<string | null>(null)
	const [editingCreatedAt, setEditingCreatedAt] = useState<string | null>(null)
	const [savePromptVisible, setSavePromptVisible] = useState(false)
	const [shareVisible, setShareVisible] = useState(false)
	const [exportReport, setExportReport] = useState<ExportReport | null>(null)
	const [openedFromHistory, setOpenedFromHistory] = useState(Boolean(savedId))

	// Block fullscreen ads while save/share modals are open.
	useEffect(() => {
		if (!savePromptVisible && !shareVisible) {
			return
		}
		enterSensitiveAdWorkflow()
		return () => {
			exitSensitiveAdWorkflow()
		}
	}, [savePromptVisible, shareVisible])

	// Load remembered settings into empty price / bar-length fields once.
	// Skip when opening a saved snapshot — that snapshot is authoritative.
	useEffect(() => {
		if (savedId) {
			return
		}
		let cancelled = false
		void (async () => {
			const settings = await getSettings()
			if (cancelled) {
				return
			}
			setForm((current) => {
				const next = { ...current }
				if (
					current.commercialBarLengthPreset === '12' &&
					current.commercialBarLengthCustomM === '12'
				) {
					next.commercialBarLengthPreset =
						settings.commercialBarLengthPreset
					next.commercialBarLengthCustomM =
						settings.commercialBarLengthCustomM || '12'
				}
				if (!current.concretePricePerM3.trim()) {
					next.concretePricePerM3 =
						settings.rememberedConcretePricePerM3 ?? ''
				}
				if (!current.generalRebarPricePerKg.trim()) {
					next.generalRebarPricePerKg =
						settings.rememberedGeneralRebarPricePerKg ?? ''
				}
				if (!current.formworkPricePerM2.trim()) {
					next.formworkPricePerM2 =
						settings.rememberedFormworkPricePerM2 ?? ''
				}
				return next
			})
		})()
		return () => {
			cancelled = true
		}
	}, [savedId])

	// Open a saved calculation snapshot when savedId is present.
	useEffect(() => {
		if (!savedId) {
			return
		}
		let cancelled = false
		void (async () => {
			const saved = await getCalculationById(savedId)
			if (cancelled || !saved) {
				return
			}
			setForm(saved.formSnapshot)
			setEditingSavedId(saved.id)
			setEditingName(saved.name)
			setEditingCreatedAt(saved.createdAt)
			setPresented(null)
			setDomainResult(null)
			setCommercial(null)
			setPricing(null)
			setOpenedFromHistory(true)
		})()
		return () => {
			cancelled = true
		}
	}, [savedId])

	useEffect(() => {
		setLastFoundationType(foundationType)
		const analytics = getAnalyticsService()
		analytics.screen('calculator')
		analytics.track('calculator_opened')
		analytics.track('foundation_type_selected', {
			foundation_type: mapFoundationType(foundationType),
		})
	}, [foundationType])

	const calculationSource = openedFromHistory ? 'history' : 'calculator'

	const invalidateResult = useCallback(() => {
		setPresented(null)
		setDomainResult(null)
		setCommercial(null)
		setPricing(null)
		setDomainError(null)
		setExportReport(null)
	}, [])

	const updateForm = useCallback(
		(patch: Partial<FoundationFormValues>) => {
			setForm((current) => ({ ...current, ...patch }))
			invalidateResult()
		},
		[invalidateResult],
	)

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

	const defaultSaveName = useMemo(() => {
		const date = new Date().toLocaleDateString('ru-RU')
		return `${title} — ${date}`
	}, [title])

	const handleCalculate = useCallback(() => {
		getAnalyticsService().track('calculation_started')

		const parsed = parseFoundationForm(form)
		if (!parsed.ok) {
			setFieldErrors(parsed.errors)
			invalidateResult()
			getAnalyticsService().track('calculation_failed', {
				error_category: 'validation',
			})
			return
		}

		const barLengthM = resolveCommercialBarLengthM(form)
		if (barLengthM === null) {
			setDomainError(mapFieldError('INVALID_FORMAT'))
			invalidateResult()
			return
		}

		const pricingDraft = parseFoundationPricingDraft(form)
		if (Object.keys(pricingDraft.errors).length > 0) {
			setDomainError(mapFieldError('INVALID_FORMAT'))
			invalidateResult()
			return
		}

		setFieldErrors({})
		const outcome = calculateFoundation(parsed.input)
		if (!outcome.ok) {
			setDomainError(mapDomainError(outcome.error.code))
			invalidateResult()
			getAnalyticsService().track('calculation_failed', {
				error_category: 'calculation',
			})
			return
		}

		const commercialBreakdown = outcome.result.reinforcement
			? buildCommercialRebarBreakdown(
					outcome.result.reinforcement.items,
					barLengthM,
				)
			: null

		const pricingResult = calculateFoundationPricing(
			{
				finalConcreteVolumeM3: outcome.result.finalConcreteVolumeM3,
				formworkAreaM2: outcome.result.formworkAreaM2,
				rebarByDiameter: (commercialBreakdown?.items ?? []).map((item) => ({
					diameterMm: item.diameterMm,
					calculatedMassKg: item.calculatedMassKg,
					commercialEquivalentMassKg: item.commercialEquivalentMassKg,
				})),
			},
			{
				concretePricePerM3: pricingDraft.concretePricePerM3,
				generalRebarPricePerKg: pricingDraft.generalRebarPricePerKg,
				formworkPricePerM2: pricingDraft.formworkPricePerM2,
				rebarPricePerKgByDiameter: new Map(),
			},
		)

		const nextPresented = presentFoundationResult(outcome.result, {
			commercial: commercialBreakdown,
			pricing: pricingResult,
		})

		setDomainError(null)
		setDomainResult(outcome.result)
		setCommercial(commercialBreakdown)
		setPricing(pricingResult)
		setPresented(nextPresented)
		setExplanationExpanded(false)

		const analytics = getAnalyticsService()
		analytics.track(
			'calculation_completed',
			buildCalculationCompletedParams(form, outcome.result, calculationSource),
		)
		if (outcome.result.reinforcement) {
			analytics.track('reinforcement_enabled')
		}
		if (hasPricingInput(form)) {
			analytics.track('pricing_used')
		}
		analytics.track('commercial_rebar_length_used', {
			commercial_bar_length: mapCommercialBarLength(
				form.commercialBarLengthPreset,
			),
		})

		// Result is already set — interstitial is optional and never blocks UI.
		queueMicrotask(() => {
			void onCalculationCompletedForAds()
		})
	}, [calculationSource, form, invalidateResult])

	const handleReset = useCallback(() => {
		setForm(createDefaultForm(foundationType))
		setFieldErrors({})
		invalidateResult()
		setExplanationExpanded(false)
		setEditingSavedId(null)
		setEditingName(null)
		setEditingCreatedAt(null)
		// Re-apply settings defaults after reset.
		void (async () => {
			const settings = await getSettings()
			setForm((current) => ({
				...current,
				commercialBarLengthPreset: settings.commercialBarLengthPreset,
				commercialBarLengthCustomM:
					settings.commercialBarLengthCustomM || '12',
				concretePricePerM3: settings.rememberedConcretePricePerM3 ?? '',
				generalRebarPricePerKg:
					settings.rememberedGeneralRebarPricePerKg ?? '',
				formworkPricePerM2: settings.rememberedFormworkPricePerM2 ?? '',
			}))
		})()
	}, [foundationType, invalidateResult])

	const buildPricingSnapshot = useCallback(
		(): PricingSnapshot => ({
			concretePricePerM3: form.concretePricePerM3.trim() || null,
			generalRebarPricePerKg: form.generalRebarPricePerKg.trim() || null,
			formworkPricePerM2: form.formworkPricePerM2.trim() || null,
			rebarPriceByDiameterJson: '{}',
		}),
		[form],
	)

	const handleSaveConfirm = useCallback(
		async (name: string) => {
			setSavePromptVisible(false)
			if (!presented || !domainResult) {
				Alert.alert(strings.calculator.save.title, strings.calculator.save.blockedStale)
				return
			}

			const barLengthM = resolveCommercialBarLengthM(form)
			if (barLengthM === null) {
				return
			}

			const now = new Date().toISOString()
			if (editingSavedId) {
				await updateCalculation({
					id: editingSavedId,
					name,
					foundationType: form.foundationType,
					formSnapshot: form,
					commercialBarLengthM: barLengthM,
					pricingSnapshot: buildPricingSnapshot(),
					createdAt: editingCreatedAt ?? now,
					updatedAt: now,
				})
				setEditingName(name)
				getAnalyticsService().track('calculation_saved', {
					foundation_type: mapFoundationType(form.foundationType),
					source: calculationSource,
				})
				Alert.alert(strings.calculator.save.title, strings.calculator.save.updateSuccess)
				return
			}

			const id = createId()
			await insertCalculation({
				id,
				name,
				foundationType: form.foundationType,
				formSnapshot: form,
				commercialBarLengthM: barLengthM,
				pricingSnapshot: buildPricingSnapshot(),
				createdAt: now,
				updatedAt: now,
			})
			setEditingSavedId(id)
			setEditingName(name)
			setEditingCreatedAt(now)
			getAnalyticsService().track('calculation_saved', {
				foundation_type: mapFoundationType(form.foundationType),
				source: calculationSource,
			})
			Alert.alert(strings.calculator.save.title, strings.calculator.save.success)
		},
		[
			buildPricingSnapshot,
			calculationSource,
			domainResult,
			editingCreatedAt,
			editingSavedId,
			form,
			presented,
			strings.calculator.save,
		],
	)

	const handleSharePress = useCallback(() => {
		if (!presented || !domainResult) {
			Alert.alert(strings.calculator.save.title, strings.calculator.save.blockedStale)
			return
		}
		const report = buildFoundationExportReport({
			result: domainResult,
			presented,
			formSummaryLabels: buildFoundationFormSummaryLabels(form),
			commercial,
			pricing,
			calculationName: editingName ?? undefined,
		})
		setExportReport(report)
		getAnalyticsService().track('share_opened')
		setShareVisible(true)
	}, [
		commercial,
		domainResult,
		editingName,
		form,
		presented,
		pricing,
		strings.calculator.save,
	])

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
				{editingName ? (
					<Text style={styles.savedName}>{editingName}</Text>
				) : null}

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

				<CollapsibleSectionCard
					title={strings.calculator.sections.reinforcement}
					expanded={reinforcementExpanded}
					onToggle={() => setReinforcementExpanded((value) => !value)}
					collapsedHint={strings.calculator.reinforcementCollapseHint}
				>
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
				</CollapsibleSectionCard>

				<SectionCard title={strings.calculator.sections.commercialBar}>
					<Text style={styles.hint}>{strings.calculator.commercialBar.hint}</Text>
					<ChipRow
						options={[
							{
								id: '6',
								label: strings.calculator.commercialBar.preset6,
							},
							{
								id: '11.7',
								label: strings.calculator.commercialBar.preset117,
							},
							{
								id: '12',
								label: strings.calculator.commercialBar.preset12,
							},
							{
								id: 'custom',
								label: strings.calculator.commercialBar.custom,
							},
						]}
						selectedId={form.commercialBarLengthPreset}
						onSelect={(id: CommercialBarLengthPresetId) =>
							updateForm({ commercialBarLengthPreset: id })
						}
					/>
					{form.commercialBarLengthPreset === 'custom' ? (
						<DimensionField
							label={strings.calculator.commercialBar.customLabel}
							unit="м"
							value={form.commercialBarLengthCustomM}
							onChangeText={(commercialBarLengthCustomM) =>
								updateForm({ commercialBarLengthCustomM })
							}
						/>
					) : null}
				</SectionCard>

				<CollapsibleSectionCard
					title={strings.calculator.sections.pricing}
					expanded={pricingExpanded}
					onToggle={() => setPricingExpanded((value) => !value)}
					collapsedHint={strings.calculator.pricing.collapseHint}
				>
					<View style={styles.row}>
						<DimensionField
							label={strings.calculator.fields.concretePricePerM3}
							unit="₽"
							value={form.concretePricePerM3}
							onChangeText={(concretePricePerM3) =>
								updateForm({ concretePricePerM3 })
							}
						/>
						<DimensionField
							label={strings.calculator.fields.generalRebarPricePerKg}
							unit="₽"
							value={form.generalRebarPricePerKg}
							onChangeText={(generalRebarPricePerKg) =>
								updateForm({ generalRebarPricePerKg })
							}
						/>
						<DimensionField
							label={strings.calculator.fields.formworkPricePerM2}
							unit="₽"
							value={form.formworkPricePerM2}
							onChangeText={(formworkPricePerM2) =>
								updateForm({ formworkPricePerM2 })
							}
						/>
					</View>
				</CollapsibleSectionCard>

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
						footer={
							<View style={styles.actionsRow}>
								<Pressable
									accessibilityRole="button"
									onPress={() => {
										if (!presented) {
											Alert.alert(
												strings.calculator.save.title,
												strings.calculator.save.blockedStale,
											)
											return
										}
										setSavePromptVisible(true)
									}}
									style={({ pressed }) => [
										styles.actionLink,
										pressed && styles.pressed,
									]}
								>
									<Text style={styles.actionLinkText}>
										{strings.calculator.actions.save}
									</Text>
								</Pressable>
								<Text style={styles.actionSep}>|</Text>
								<Pressable
									accessibilityRole="button"
									onPress={handleSharePress}
									style={({ pressed }) => [
										styles.actionLink,
										pressed && styles.pressed,
									]}
								>
									<Text style={styles.actionLinkText}>
										{strings.calculator.actions.share}
									</Text>
								</Pressable>
							</View>
						}
					/>
				) : null}

				{presented ? (
					<ResultBanner
						mode="calculator"
						placement="result_banner"
						resultKey={presented.resultKey}
						visible
					/>
				) : null}

				<Text style={styles.disclaimer}>{strings.calculator.disclaimer}</Text>
			</ScreenContainer>

			<NamePromptModal
				visible={savePromptVisible}
				title={strings.calculator.save.title}
				label={strings.calculator.save.nameLabel}
				initialValue={editingName ?? defaultSaveName}
				confirmLabel={strings.calculator.save.confirm}
				cancelLabel={strings.calculator.save.cancel}
				onCancel={() => setSavePromptVisible(false)}
				onConfirm={(name) => {
					void handleSaveConfirm(name)
				}}
			/>

			<ShareExportSheet
				visible={shareVisible}
				report={exportReport}
				onClose={() => setShareVisible(false)}
			/>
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
		marginBottom: spacing.sm,
	},
	savedName: {
		...typography.caption,
		color: colors.textSecondary,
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
	actionsRow: {
		alignItems: 'center',
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: spacing.sm,
		marginTop: spacing.md,
	},
	actionLink: {
		minHeight: 44,
		justifyContent: 'center',
		paddingHorizontal: spacing.xs,
	},
	actionLinkText: {
		...typography.caption,
		color: colors.accent,
		fontWeight: '600',
	},
	actionSep: {
		...typography.caption,
		color: colors.textSecondary,
	},
	pressed: {
		opacity: 0.75,
	},
})
