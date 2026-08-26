/**
 * Foundation presenter — maps domain result → PresentedResult + ExportReport.
 * No domain formulas here beyond reading already-computed values.
 */
import type {
	FoundationCalculationErrorCode,
	FoundationCalculationResult,
} from '@/domain/foundation'
import {
	roundLengthMForDisplay,
	roundMassKgForDisplay,
	roundVolumeM3ForDisplay,
} from '@/domain/foundation'
import type { ExportReport } from '@/export'
import { formatNumber, t } from '@/i18n'
import type { PresentedResult } from '@/presentation/presented-result'
import type { ParseDecimalInputErrorCode } from '@/units/parse-decimal-input'

export function mapFieldError(code: ParseDecimalInputErrorCode): string {
	const errors = t().calculator.errors.field
	switch (code) {
		case 'EMPTY':
			return errors.empty
		case 'INVALID_FORMAT':
			return errors.invalidFormat
		case 'NOT_POSITIVE':
			return errors.notPositive
		case 'NEGATIVE':
			return errors.negative
		case 'TOO_LARGE':
			return errors.tooLarge
		case 'NOT_FINITE':
			return errors.notFinite
		default:
			return errors.invalidFormat
	}
}

export function mapDomainError(code: FoundationCalculationErrorCode): string {
	const errors = t().calculator.errors.domain
	switch (code) {
		case 'INVALID_DIMENSION':
			return errors.invalidDimension
		case 'INVALID_QUANTITY':
			return errors.invalidQuantity
		case 'INVALID_RESERVE':
			return errors.invalidReserve
		case 'INVALID_REINFORCEMENT':
			return errors.invalidReinforcement
		case 'IMPOSSIBLE_COVER':
			return errors.impossibleCover
		case 'STRIP_WIDTH_EXCEEDS_OUTER':
			return errors.stripWidthExceedsOuter
		case 'NOT_FINITE':
			return errors.notFinite
		default:
			return errors.generic
	}
}

function interpolate(
	template: string,
	values: Record<string, string | number>,
): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) =>
		String(values[key] ?? ''),
	)
}

/** Builds the shared PresentedResult shell model from foundation domain output. */
export function presentFoundationResult(
	result: FoundationCalculationResult,
): PresentedResult {
	const strings = t().calculator
	const finalLabel = formatNumber(
		roundVolumeM3ForDisplay(result.finalConcreteVolumeM3),
		{ maximumFractionDigits: 3 },
	)
	const baseLabel = formatNumber(
		roundVolumeM3ForDisplay(result.baseConcreteVolumeM3),
		{ maximumFractionDigits: 3 },
	)
	const reserveLabel = formatNumber(
		roundVolumeM3ForDisplay(result.reserveConcreteVolumeM3),
		{ maximumFractionDigits: 3 },
	)
	const formworkLabel = formatNumber(result.formworkAreaM2, {
		maximumFractionDigits: 2,
	})

	const lines = [
		{
			id: 'base',
			text: interpolate(strings.result.baseConcrete, { value: baseLabel }),
		},
		{
			id: 'reserve',
			text: interpolate(strings.result.reserveLine, {
				percent: formatNumber(result.reservePercent, {
					maximumFractionDigits: 1,
				}),
				value: reserveLabel,
			}),
		},
		{
			id: 'formwork',
			text: interpolate(strings.result.formworkLine, {
				value: formworkLabel,
			}),
		},
	]

	if (result.reinforcement) {
		lines.push({
			id: 'rebar-mass',
			text: interpolate(strings.result.rebarMassLine, {
				value: formatNumber(
					roundMassKgForDisplay(result.reinforcement.totalMassKg),
					{ maximumFractionDigits: 1 },
				),
			}),
		})
		lines.push({
			id: 'rebar-length',
			text: interpolate(strings.result.rebarLengthLine, {
				value: formatNumber(
					roundLengthMForDisplay(result.reinforcement.totalLengthM),
					{ maximumFractionDigits: 2 },
				),
			}),
		})
	}

	return {
		resultKey: `foundation-${result.foundationType}-${result.finalConcreteVolumeMm3}`,
		heroHeading: strings.result.heroHeading,
		heroValue: finalLabel,
		heroUnit: strings.result.heroUnit,
		lines,
		explanationSteps: result.trace.map((step) => ({
			title: step.title,
			body: step.detail,
		})),
		phaseNote: strings.explanation.phaseNote,
		warnings: result.warnings,
	}
}

/** Builds ExportReport for Share/PDF from already-presented foundation data. */
export function buildFoundationExportReport(
	result: FoundationCalculationResult,
	presented: PresentedResult,
): ExportReport {
	const share = t().calculator.share

	return {
		title: share.reportTitle,
		sections: [
			{
				heading: share.sections.result,
				lines: [
					`${presented.heroHeading}: ${presented.heroValue} ${presented.heroUnit}`,
					...presented.lines.map((line) => line.text),
				],
			},
			{
				heading: share.sections.explanation,
				lines: presented.explanationSteps.map(
					(step) => `${step.title}: ${step.body}`,
				),
			},
		],
		footerNote: share.footer,
	}
}
