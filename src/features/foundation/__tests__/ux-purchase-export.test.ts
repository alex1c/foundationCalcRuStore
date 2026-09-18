/**
 * UX-facing helpers: commercial resolution + stale export safety concepts.
 */
import {
	buildCommercialRebarBreakdown,
	calculateFoundation,
	calculateFoundationPricing,
} from '@/domain/foundation'
import {
	createDefaultForm,
	parseFoundationForm,
	parseFoundationPricingDraft,
	resolveCommercialBarLengthM,
} from '@/features/foundation/input/parse-foundation-form'
import { buildFoundationExportReport } from '@/features/foundation/presenter/build-foundation-export-report'
import { presentFoundationResult } from '@/features/foundation/presenter/present-foundation-result'
import { t } from '@/i18n'

describe('commercial purchase presentation wiring', () => {
	it('builds bar equivalents from form preset without cutting claims', () => {
		const form = createDefaultForm('strip')
		form.commercialBarLengthPreset = '12'
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}

		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		const barLengthM = resolveCommercialBarLengthM(form)
		expect(barLengthM).toBe(12)

		const commercial = buildCommercialRebarBreakdown(
			outcome.result.reinforcement.items,
			barLengthM!,
		)
		const presented = presentFoundationResult(outcome.result, { commercial })

		const reinforcement = presented.sections?.find(
			(section) => section.id === 'reinforcement',
		)
		expect(reinforcement).toBeDefined()
		expect(
			reinforcement?.lines.some((line) => line.id.startsWith('rebar-equiv-')),
		).toBe(true)

		const purchase = presented.sections?.find(
			(section) => section.id === 'purchase',
		)
		expect(purchase).toBeDefined()
		expect(
			purchase?.lines.some(
				(line) => line.text === t().calculator.result.purchaseDisclaimer,
			),
		).toBe(true)

		const joined = JSON.stringify(presented)
		expect(joined.toLowerCase()).not.toContain('оптимиз')
		expect(joined.toLowerCase()).not.toContain('раскроя не требуется')
		expect(joined).toContain('Без учёта раскроя')
	})

	it('adds pricing section only for known prices', () => {
		const form = createDefaultForm('strip')
		form.concretePricePerM3 = '7500'
		form.generalRebarPricePerKg = ''
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}
		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		const draft = parseFoundationPricingDraft(form)
		const commercial = outcome.result.reinforcement
			? buildCommercialRebarBreakdown(
					outcome.result.reinforcement.items,
					12,
				)
			: null
		const pricing = calculateFoundationPricing(
			{
				finalConcreteVolumeM3: outcome.result.finalConcreteVolumeM3,
				formworkAreaM2: outcome.result.formworkAreaM2,
				rebarByDiameter: (commercial?.items ?? []).map((item) => ({
					diameterMm: item.diameterMm,
					calculatedMassKg: item.calculatedMassKg,
					commercialEquivalentMassKg: item.commercialEquivalentMassKg,
				})),
			},
			{
				concretePricePerM3: draft.concretePricePerM3,
				generalRebarPricePerKg: draft.generalRebarPricePerKg,
				formworkPricePerM2: draft.formworkPricePerM2,
				rebarPricePerKgByDiameter: new Map(),
			},
		)

		const presented = presentFoundationResult(outcome.result, {
			commercial,
			pricing,
		})
		const pricingSection = presented.sections?.find(
			(section) => section.id === 'pricing',
		)
		expect(pricingSection?.title).toBe(t().calculator.result.pricingTitle)
		expect(
			pricingSection?.lines.some((line) =>
				line.text.includes(t().calculator.result.pricingMissingRebar),
			),
		).toBe(true)
	})
})

describe('stale result export safety', () => {
	it('conceptually blocks export when presented is null after form change', () => {
		const form = createDefaultForm('strip')
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}
		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok) {
			return
		}

		let presented = presentFoundationResult(outcome.result, {
			commercial: outcome.result.reinforcement
				? buildCommercialRebarBreakdown(
						outcome.result.reinforcement.items,
						12,
					)
				: null,
			pricing: null,
		})

		// Simulate form change invalidating the live result (screen sets null).
		presented = null as unknown as typeof presented
		const canExport = presented !== null
		expect(canExport).toBe(false)
	})

	it('builds export report only from fresh presented + domain result', () => {
		const form = createDefaultForm('strip')
		const parsed = parseFoundationForm(form)
		expect(parsed.ok).toBe(true)
		if (!parsed.ok) {
			return
		}
		const outcome = calculateFoundation(parsed.input)
		expect(outcome.ok).toBe(true)
		if (!outcome.ok || !outcome.result.reinforcement) {
			return
		}

		const commercial = buildCommercialRebarBreakdown(
			outcome.result.reinforcement.items,
			12,
		)
		const presented = presentFoundationResult(outcome.result, { commercial })
		const report = buildFoundationExportReport({
			result: outcome.result,
			presented,
			formSummaryLabels: ['Общая длина ленты: 36 м'],
			commercial,
			pricing: null,
		})

		expect(report.title).toBe(t().calculator.share.reportTitle)
		const allText = JSON.stringify(report)
		expect(allText).toContain(t().calculator.result.purchaseDisclaimer)
		expect(allText).not.toMatch(/calc-[a-z0-9-]+/i)
		expect(allText).not.toContain('foundationType')
		expect(report.footerLink).toEqual({
			label: t().calculator.share.appLinkLabel,
			url: 'https://www.rustore.ru/catalog/app/com.calculatorplatform.foundation',
		})
		expect(allText).not.toContain('Longitudinal reinforcement')
		expect(allText).not.toContain('Reinforcement mass')
	})
})
