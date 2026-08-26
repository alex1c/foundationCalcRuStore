/**
 * Foundation presenter — domain result → PresentedResult.
 * No domain formulas; presentation rounding only.
 */
import type {
	FoundationCalculationErrorCode,
	FoundationCalculationResult,
	ReinforcementBreakdown,
	TraceStep,
} from '@/domain/foundation'
import {
	roundLengthMForDisplay,
	roundMassKgForDisplay,
	roundVolumeM3ForDisplay,
} from '@/domain/foundation'
import { formatNumber, t } from '@/i18n'
import type {
	PresentedExplanationStep,
	PresentedResult,
	PresentedResultLine,
	PresentedResultSection,
} from '@/presentation/presented-result'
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

function formatVolume(m3: number): string {
	return formatNumber(roundVolumeM3ForDisplay(m3), {
		maximumFractionDigits: 2,
		minimumFractionDigits: 0,
	})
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

/** Builds the shared PresentedResult shell from foundation domain output. */
export function presentFoundationResult(
	result: FoundationCalculationResult,
): PresentedResult {
	const strings = t().calculator
	const finalLabel = formatVolume(result.finalConcreteVolumeM3)
	const baseLabel = formatVolume(result.baseConcreteVolumeM3)
	const reserveVolLabel = formatVolume(result.reserveConcreteVolumeM3)
	const reservePercentLabel = formatNumber(result.reservePercent, {
		maximumFractionDigits: 1,
	})

	const lines: PresentedResultLine[] = [
		{
			id: 'base',
			text: interpolate(strings.result.baseConcrete, { value: baseLabel }),
		},
		{
			id: 'reserve-delta',
			text: interpolate(strings.result.reserveDelta, {
				percent: reservePercentLabel,
				value: reserveVolLabel,
			}),
		},
		{
			id: 'final',
			text: interpolate(strings.result.finalConcrete, { value: finalLabel }),
		},
	]

	const sections: PresentedResultSection[] = []

	if (result.reinforcement) {
		sections.push(buildReinforcementSection(result.reinforcement, strings))
	}

	sections.push({
		id: 'formwork',
		title: strings.result.formworkTitle,
		lines: [
			{
				id: 'formwork-area',
				text: interpolate(strings.result.formworkLine, {
					value: formatArea(result.formworkAreaM2),
				}),
			},
			{
				id: 'formwork-note',
				text: strings.result.formworkNote,
			},
		],
	})

	sections.push({
		id: 'reserve-badge',
		title: strings.result.reserveTitle,
		lines: [
			{
				id: 'reserve-percent',
				text: interpolate(strings.result.reservePercentLine, {
					percent: reservePercentLabel,
				}),
			},
		],
	})

	const userWarnings = mapUserFacingWarnings(result.warnings, strings)

	return {
		resultKey: `foundation-${result.foundationType}-${result.finalConcreteVolumeMm3}-${result.formworkAreaMm2}`,
		heroHeading: strings.result.heroHeading,
		heroValue: finalLabel,
		heroUnit: strings.result.heroUnit,
		lines,
		sections,
		explanationSteps: result.trace.map((step) => presentTraceStep(step)),
		phaseNote: strings.explanation.phaseNote,
		warnings: userWarnings,
	}
}

function buildReinforcementSection(
	rebar: ReinforcementBreakdown,
	strings: ReturnType<typeof t>['calculator'],
): PresentedResultSection {
	const lines: PresentedResultLine[] = rebar.items.map((item) => ({
		id: `rebar-${item.diameterMm}`,
		text: interpolate(strings.result.rebarByDiameter, {
			diameter: formatNumber(item.diameterMm, { maximumFractionDigits: 0 }),
			length: formatLengthM(item.lengthM),
			mass: formatMass(item.massKg),
		}),
	}))

	lines.push({
		id: 'rebar-total-mass',
		text: interpolate(strings.result.rebarTotalMass, {
			value: formatMass(rebar.totalMassKg),
		}),
	})

	return {
		id: 'reinforcement',
		title: strings.result.rebarTitle,
		lines,
	}
}

function mapUserFacingWarnings(
	warnings: string[],
	strings: ReturnType<typeof t>['calculator'],
): string[] {
	const mapped: string[] = []

	for (const warning of warnings) {
		if (warning.startsWith('FORMWORK:')) {
			continue
		}
		if (warning.includes('CIRCULAR_TIES_NOT_IMPLEMENTED')) {
			mapped.push(strings.warnings.circularTies)
			continue
		}
		mapped.push(warning)
	}

	return mapped
}

/**
 * Localizes known domain trace steps using step.id + values.
 * Falls back to domain English title/detail if unknown.
 */
function presentTraceStep(step: TraceStep): PresentedExplanationStep {
	const trace = t().calculator.trace
	const values = step.values ?? {}

	const volumeM3 =
		typeof values.baseConcreteVolumeM3 === 'number'
			? formatVolume(values.baseConcreteVolumeM3)
			: typeof values.finalConcreteVolumeM3 === 'number'
				? formatVolume(values.finalConcreteVolumeM3)
				: typeof values.reserveConcreteVolumeM3 === 'number'
					? formatVolume(values.reserveConcreteVolumeM3)
					: null

	switch (step.id) {
		case 'strip-length':
			return {
				title: trace.stripLengthTitle,
				body: interpolate(trace.stripLengthBody, {
					m: formatMmAsMeters(Number(values.totalLengthMm)),
				}),
			}
		case 'strip-section':
			return {
				title: trace.sectionTitle,
				body: interpolate(trace.sectionBody, {
					w: formatMmAsMeters(Number(values.widthMm ?? values.stripWidthMm)),
					h: formatMmAsMeters(Number(values.heightMm)),
				}),
			}
		case 'strip-outer':
			return {
				title: trace.stripOuterTitle,
				body: interpolate(trace.stripOuterBody, {
					l: formatMmAsMeters(Number(values.outerLengthMm)),
					w: formatMmAsMeters(Number(values.outerWidthMm)),
				}),
			}
		case 'strip-centreline':
			return {
				title: trace.stripCentrelineTitle,
				body: interpolate(trace.stripCentrelineBody, {
					m: formatMmAsMeters(Number(values.centrelineLengthMm)),
				}),
			}
		case 'strip-base-volume':
		case 'slab-base-volume':
		case 'column-base-volume':
			return {
				title: trace.baseVolumeTitle,
				body: interpolate(trace.baseVolumeBody, {
					v: formatVolume(Number(values.baseVolumeMm3) / 1_000_000_000),
				}),
			}
		case 'slab-plan':
			return {
				title: trace.slabPlanTitle,
				body: interpolate(trace.slabPlanBody, {
					l: formatMmAsMeters(Number(values.lengthMm)),
					w: formatMmAsMeters(Number(values.widthMm)),
				}),
			}
		case 'slab-thickness':
			return {
				title: trace.thicknessTitle,
				body: interpolate(trace.thicknessBody, {
					t: formatNumber(Number(values.thicknessMm), {
						maximumFractionDigits: 0,
					}),
				}),
			}
		case 'column-shape':
			return {
				title: trace.columnShapeTitle,
				body: step.detail,
			}
		case 'column-quantity':
			return {
				title: trace.columnQuantityTitle,
				body: String(values.quantity ?? step.detail),
			}
		case 'reserve':
			return {
				title: interpolate(trace.reserveTitle, {
					percent: String(values.reservePercent ?? ''),
				}),
				body: interpolate(trace.reserveBody, {
					v:
						volumeM3 ??
						formatVolume(Number(values.reserveConcreteVolumeM3 ?? 0)),
				}),
			}
		case 'final-concrete':
			return {
				title: trace.finalTitle,
				body: interpolate(trace.finalBody, {
					v:
						typeof values.finalConcreteVolumeM3 === 'number'
							? formatVolume(values.finalConcreteVolumeM3)
							: step.detail,
				}),
			}
		default:
			return { title: step.title, body: step.detail }
	}
}

function formatMmAsMeters(mm: number): string {
	if (!Number.isFinite(mm)) {
		return '—'
	}
	return formatNumber(mm / 1000, { maximumFractionDigits: 3 })
}
