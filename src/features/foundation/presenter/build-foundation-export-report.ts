/**
 * Builds ExportReport from already-computed foundation domain + presented models.
 * No domain recalculation — Share/PDF consume this DTO only.
 * Human-facing copy via i18n; no internal IDs or developer jargon.
 */
import type {
	CommercialRebarBreakdown,
	FoundationCalculationResult,
	FoundationPricingResult,
} from '@/domain/foundation'
import {
	roundLengthMForDisplay,
	roundMassKgForDisplay,
} from '@/domain/foundation'
import type { ExportReport } from '@/export'
import { formatNumber, t } from '@/i18n'
import type { PresentedResult } from '@/presentation/presented-result'

const RUSTORE_APP_URL =
	'https://www.rustore.ru/catalog/app/com.calculatorplatform.foundation'

export interface BuildFoundationExportReportInput {
	result: FoundationCalculationResult
	presented: PresentedResult
	/** Human-readable geometry / input summary lines (already localized). */
	formSummaryLabels: string[]
	commercial: CommercialRebarBreakdown | null
	pricing: FoundationPricingResult | null
	/** Optional saved calculation / project name. */
	calculationName?: string
}

function interpolate(
	template: string,
	values: Record<string, string | number>,
): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) =>
		String(values[key] ?? ''),
	)
}

function formatLengthM(m: number): string {
	return formatNumber(roundLengthMForDisplay(m), {
		maximumFractionDigits: 2,
		minimumFractionDigits: 0,
	})
}

function formatMass(kg: number): string {
	return formatNumber(roundMassKgForDisplay(kg), {
		maximumFractionDigits: 1,
		minimumFractionDigits: 0,
	})
}

function formatArea(m2: number): string {
	return formatNumber(m2, {
		maximumFractionDigits: 2,
		minimumFractionDigits: 0,
	})
}

function foundationTypeLabel(
	type: FoundationCalculationResult['foundationType'],
): string {
	const strings = t().calculator
	if (type === 'strip') {
		return strings.typeStrip
	}
	if (type === 'slab') {
		return strings.typeSlab
	}
	return strings.typeColumn
}

/**
 * Maps foundation domain + presented result → shared ExportReport.
 */
export function buildFoundationExportReport(
	input: BuildFoundationExportReportInput,
): ExportReport {
	const { result, presented, formSummaryLabels, commercial, pricing } = input
	const share = t().calculator.share
	const calc = t().calculator
	const sections: ExportReport['sections'] = []

	const inputLines: string[] = []
	if (input.calculationName && input.calculationName.trim().length > 0) {
		inputLines.push(input.calculationName.trim())
	}
	inputLines.push(foundationTypeLabel(result.foundationType))
	inputLines.push(...formSummaryLabels)
	sections.push({
		heading: share.sections.inputs,
		lines: inputLines,
	})

	const resultLines: string[] = [
		`${presented.heroHeading}: ${presented.heroValue} ${presented.heroUnit}`.trim(),
		...presented.lines.map((line) => line.text),
	]

	if (result.reinforcement) {
		resultLines.push(calc.result.rebarTitle)
		for (const item of result.reinforcement.items) {
			resultLines.push(
				interpolate(calc.result.rebarByDiameter, {
					diameter: formatNumber(item.diameterMm, {
						maximumFractionDigits: 0,
					}),
					length: formatLengthM(item.lengthM),
					mass: formatMass(item.massKg),
				}),
			)
			const equiv = commercial?.items.find(
				(row) => row.diameterMm === item.diameterMm,
			)
			if (equiv) {
				resultLines.push(
					interpolate(calc.result.rebarBarEquivalent, {
						count: formatNumber(equiv.barEquivalentCount, {
							maximumFractionDigits: 0,
						}),
						barLength: formatLengthM(equiv.commercialBarLengthM),
					}),
				)
			}
		}
		resultLines.push(
			interpolate(calc.result.rebarTotalMass, {
				value: formatMass(result.reinforcement.totalMassKg),
			}),
		)
	}

	resultLines.push(
		interpolate(calc.result.formworkLine, {
			value: formatArea(result.formworkAreaM2),
		}),
	)

	sections.push({
		heading: share.sections.result,
		lines: resultLines,
	})

	if (commercial && commercial.items.length > 0) {
		const purchaseLines: string[] = [
			`${calc.commercialBar.label}: ${formatLengthM(commercial.commercialBarLengthM)} ${calc.scheme.unitM}`,
		]

		for (const item of commercial.items) {
			purchaseLines.push(
				interpolate(calc.result.purchaseBarLine, {
					diameter: formatNumber(item.diameterMm, {
						maximumFractionDigits: 0,
					}),
				}),
			)
			purchaseLines.push(
				interpolate(calc.result.purchaseCalculated, {
					length: formatLengthM(item.calculatedLengthM),
					mass: formatMass(item.calculatedMassKg),
				}),
			)
			purchaseLines.push(
				interpolate(calc.result.purchaseEquivalent, {
					count: formatNumber(item.barEquivalentCount, {
						maximumFractionDigits: 0,
					}),
					barLength: formatLengthM(item.commercialBarLengthM),
					commercialLength: formatLengthM(item.commercialLengthM),
				}),
			)
			purchaseLines.push(
				interpolate(calc.result.purchaseEquivalentMass, {
					mass: formatMass(item.commercialEquivalentMassKg),
				}),
			)
			purchaseLines.push(
				interpolate(calc.result.purchaseExcess, {
					excess: formatLengthM(item.equivalentExcessLengthM),
				}),
			)
		}

		purchaseLines.push(calc.result.purchaseDisclaimer)
		sections.push({
			heading: share.sections.purchase,
			lines: purchaseLines,
		})
	}

	if (pricing && (pricing.lines.length > 0 || pricing.missing.length > 0)) {
		const pricingLines: string[] = []
		for (const section of presented.sections ?? []) {
			if (section.id === 'pricing') {
				pricingLines.push(...section.lines.map((line) => line.text))
			}
		}
		if (pricingLines.length === 0) {
			pricingLines.push(calc.result.pricingTitle)
		}
		sections.push({
			heading: share.sections.pricing,
			lines: pricingLines,
		})
	}

	if (presented.explanationSteps.length > 0) {
		sections.push({
			heading: share.sections.explanation,
			lines: presented.explanationSteps.map(
				(step) => `${step.title}: ${step.body}`,
			),
		})
	}

	if (presented.phaseNote) {
		sections.push({
			lines: [presented.phaseNote],
		})
	}

	return {
		title: share.reportTitle,
		sections,
		footerNote: share.footer,
		footerLink: {
			label: share.appLinkLabel,
			url: RUSTORE_APP_URL,
		},
	}
}
