/**
 * Foundation presenter — domain result → PresentedResult.
 * No domain formulas; presentation rounding only.
 * Optional commercial / pricing overlays enrich purchase sections.
 */
import type {
	CommercialRebarBreakdown,
	FoundationCalculationErrorCode,
	FoundationCalculationResult,
	FoundationPricingResult,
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

export interface PresentFoundationOptions {
	/** Commercial bar equivalents for purchase wording (null = omit). */
	commercial?: CommercialRebarBreakdown | null
	/** Optional material pricing result (null = omit section). */
	pricing?: FoundationPricingResult | null
}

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

function formatMoney(rub: number): string {
	return formatNumber(rub, {
		maximumFractionDigits: 0,
		minimumFractionDigits: 0,
	})
}

/** Builds the shared PresentedResult shell from foundation domain output. */
export function presentFoundationResult(
	result: FoundationCalculationResult,
	options: PresentFoundationOptions = {},
): PresentedResult {
	const strings = t().calculator
	const commercial = options.commercial ?? null
	const pricing = options.pricing ?? null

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
		sections.push(
			buildReinforcementSection(result.reinforcement, commercial, strings),
		)
	}

	if (commercial && commercial.items.length > 0) {
		sections.push(buildPurchaseSection(commercial, strings))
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

	if (pricing && (pricing.lines.length > 0 || pricing.missing.length > 0)) {
		sections.push(buildPricingSection(pricing, strings))
	}

	const userWarnings = mapUserFacingWarnings(result.warnings, strings)

	return {
		resultKey: `foundation-${result.foundationType}-${result.finalConcreteVolumeMm3}-${result.formworkAreaMm2}-${commercial?.commercialBarLengthM ?? 'none'}`,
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
	commercial: CommercialRebarBreakdown | null,
	strings: ReturnType<typeof t>['calculator'],
): PresentedResultSection {
	const commercialByDiameter = new Map(
		(commercial?.items ?? []).map((item) => [item.diameterMm, item]),
	)

	const lines: PresentedResultLine[] = []

	for (const item of rebar.items) {
		lines.push({
			id: `rebar-${item.diameterMm}`,
			text: interpolate(strings.result.rebarByDiameter, {
				diameter: formatNumber(item.diameterMm, { maximumFractionDigits: 0 }),
				length: formatLengthM(item.lengthM),
				mass: formatMass(item.massKg),
			}),
		})

		const equiv = commercialByDiameter.get(item.diameterMm)
		if (equiv) {
			lines.push({
				id: `rebar-equiv-${item.diameterMm}`,
				text: interpolate(strings.result.rebarBarEquivalent, {
					count: formatNumber(equiv.barEquivalentCount, {
						maximumFractionDigits: 0,
					}),
					barLength: formatLengthM(equiv.commercialBarLengthM),
				}),
			})
		}
	}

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

/** Detailed purchase equivalents + no-cutting disclaimer. */
function buildPurchaseSection(
	commercial: CommercialRebarBreakdown,
	strings: ReturnType<typeof t>['calculator'],
): PresentedResultSection {
	const lines: PresentedResultLine[] = []

	for (const item of commercial.items) {
		lines.push({
			id: `purchase-head-${item.diameterMm}`,
			text: interpolate(strings.result.purchaseBarLine, {
				diameter: formatNumber(item.diameterMm, { maximumFractionDigits: 0 }),
			}),
		})
		lines.push({
			id: `purchase-calc-${item.diameterMm}`,
			text: interpolate(strings.result.purchaseCalculated, {
				length: formatLengthM(item.calculatedLengthM),
				mass: formatMass(item.calculatedMassKg),
			}),
		})
		lines.push({
			id: `purchase-equiv-${item.diameterMm}`,
			text: interpolate(strings.result.purchaseEquivalent, {
				count: formatNumber(item.barEquivalentCount, {
					maximumFractionDigits: 0,
				}),
				barLength: formatLengthM(item.commercialBarLengthM),
				commercialLength: formatLengthM(item.commercialLengthM),
			}),
		})
		lines.push({
			id: `purchase-mass-${item.diameterMm}`,
			text: interpolate(strings.result.purchaseEquivalentMass, {
				mass: formatMass(item.commercialEquivalentMassKg),
			}),
		})
		lines.push({
			id: `purchase-excess-${item.diameterMm}`,
			text: interpolate(strings.result.purchaseExcess, {
				excess: formatLengthM(item.equivalentExcessLengthM),
			}),
		})
	}

	lines.push({
		id: 'purchase-disclaimer',
		text: strings.result.purchaseDisclaimer,
	})

	return {
		id: 'purchase',
		title: strings.result.purchaseTitle,
		lines,
	}
}

function buildPricingSection(
	pricing: FoundationPricingResult,
	strings: ReturnType<typeof t>['calculator'],
): PresentedResultSection {
	const lines: PresentedResultLine[] = []

	for (const line of pricing.lines) {
		if (line.kind === 'concrete') {
			lines.push({
				id: line.id,
				text: interpolate(strings.result.pricingConcrete, {
					total: formatMoney(line.totalRub),
					qty: formatVolume(line.quantity),
					unit: formatMoney(line.unitPrice),
				}),
			})
			continue
		}

		if (line.kind === 'rebar-calculated') {
			lines.push({
				id: line.id,
				text: interpolate(strings.result.pricingRebarCalculated, {
					diameter: formatNumber(line.diameterMm ?? 0, {
						maximumFractionDigits: 0,
					}),
					total: formatMoney(line.totalRub),
					qty: formatMass(line.quantity),
					unit: formatMoney(line.unitPrice),
				}),
			})
			continue
		}

		if (line.kind === 'rebar-commercial') {
			lines.push({
				id: line.id,
				text: interpolate(strings.result.pricingRebarCommercial, {
					diameter: formatNumber(line.diameterMm ?? 0, {
						maximumFractionDigits: 0,
					}),
					total: formatMoney(line.totalRub),
					qty: formatMass(line.quantity),
					unit: formatMoney(line.unitPrice),
				}),
			})
			continue
		}

		if (line.kind === 'formwork') {
			lines.push({
				id: line.id,
				text: interpolate(strings.result.pricingFormwork, {
					total: formatMoney(line.totalRub),
					qty: formatArea(line.quantity),
					unit: formatMoney(line.unitPrice),
				}),
			})
		}
	}

	if (pricing.purchaseOrientedTotalRub !== null) {
		lines.push({
			id: 'pricing-purchase-total',
			text: interpolate(strings.result.pricingPurchaseTotal, {
				total: formatMoney(pricing.purchaseOrientedTotalRub),
			}),
		})
	}

	for (const missing of pricing.missing) {
		if (missing === 'concrete') {
			lines.push({
				id: 'pricing-missing-concrete',
				text: strings.result.pricingMissingConcrete,
			})
		} else if (missing === 'rebar') {
			lines.push({
				id: 'pricing-missing-rebar',
				text: strings.result.pricingMissingRebar,
			})
		} else if (missing === 'formwork') {
			lines.push({
				id: 'pricing-missing-formwork',
				text: strings.result.pricingMissingFormwork,
			})
		}
	}

	return {
		id: 'pricing',
		title: strings.result.pricingTitle,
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
		case 'strip-width':
			return {
				title: trace.stripWidthTitle,
				body: interpolate(trace.stripWidthBody, {
					w: formatMmAsMeters(Number(values.stripWidthMm)),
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
			if (typeof values.diameterMm === 'number') {
				return {
					title: trace.columnShapeTitle,
					body: interpolate(trace.columnCircleBody, {
						d: formatMmAsMeters(values.diameterMm),
						h: formatMmAsMeters(Number(values.heightMm)),
					}),
				}
			}
			return {
				title: trace.columnShapeTitle,
				body: interpolate(trace.columnRectBody, {
					l: formatMmAsMeters(Number(values.lengthMm)),
					w: formatMmAsMeters(Number(values.widthMm)),
					h: formatMmAsMeters(Number(values.heightMm)),
				}),
			}
		case 'column-one':
			return {
				title: trace.columnOneTitle,
				body: interpolate(trace.columnOneBody, {
					v: formatVolume(Number(values.oneMm3) / 1_000_000_000),
				}),
			}
		case 'column-quantity':
			return {
				title: trace.columnQuantityTitle,
				body: String(values.quantity ?? step.detail),
			}
		case 'formwork-strip':
			return {
				title: trace.formworkTitle,
				body: interpolate(trace.formworkStripBody, {
					area: formatArea(Number(values.areaMm2) / 1_000_000),
				}),
			}
		case 'formwork-strip-outer':
			return {
				title: trace.formworkOuterTitle,
				body: interpolate(trace.formworkOuterBody, {
					value: formatMmAsMeters(Number(values.outerPerimeterMm)),
				}),
			}
		case 'formwork-strip-inner':
			return {
				title: trace.formworkInnerTitle,
				body: interpolate(trace.formworkInnerBody, {
					value: formatMmAsMeters(Number(values.innerPerimeterMm)),
				}),
			}
		case 'formwork-slab':
			return {
				title: trace.formworkTitle,
				body: interpolate(trace.formworkSlabBody, {
					area: formatArea(Number(values.areaMm2) / 1_000_000),
				}),
			}
		case 'formwork-column':
			return {
				title: trace.formworkTitle,
				body: interpolate(trace.formworkColumnBody, {
					area: formatArea(Number(values.areaMm2) / 1_000_000),
				}),
			}
		case 'rebar-strip-long':
			return {
				title: trace.rebarLongTitle,
				body: interpolate(trace.rebarStripLongBody, {
					count: formatNumber(Number(values.longitudinalBarCount), {
						maximumFractionDigits: 0,
					}),
					length: formatMmAsMeters(Number(values.pathLengthMm)),
				}),
			}
		case 'rebar-strip-stirrups':
			return {
				title: trace.rebarTiesTitle,
				body: interpolate(trace.rebarStripTiesBody, {
					count: formatNumber(Number(values.stirrupCount), {
						maximumFractionDigits: 0,
					}),
					perimeter: formatMmAsMeters(Number(values.stirrupPerimeterMm)),
				}),
			}
		case 'rebar-strip-mass':
		case 'rebar-column-mass':
			return {
				title: trace.rebarMassTitle,
				body: interpolate(trace.rebarMassBody, {
					mass: formatMass(Number(values.totalMassKg)),
				}),
			}
		case 'rebar-slab-usable':
			return {
				title: trace.rebarSlabUsableTitle,
				body: interpolate(trace.rebarSlabUsableBody, {
					l: formatMmAsMeters(Number(values.usableLengthMm)),
					w: formatMmAsMeters(Number(values.usableWidthMm)),
				}),
			}
		case 'rebar-slab-counts':
			return {
				title: trace.rebarSlabCountsTitle,
				body: interpolate(trace.rebarSlabCountsBody, {
					alongLength: formatNumber(Number(values.barsAlongLength), {
						maximumFractionDigits: 0,
					}),
					alongWidth: formatNumber(Number(values.barsAlongWidth), {
						maximumFractionDigits: 0,
					}),
				}),
			}
		case 'rebar-slab-layers':
			return {
				title: trace.rebarSlabLayersTitle,
				body: interpolate(trace.rebarSlabLayersBody, {
					layers: formatNumber(Number(values.layers), {
						maximumFractionDigits: 0,
					}),
				}),
			}
		case 'rebar-slab-mass':
			return {
				title: trace.rebarMassTitle,
				body: interpolate(trace.rebarMassBody, {
					mass: formatMass(Number(values.massKg)),
				}),
			}
		case 'rebar-column-long':
			return {
				title: trace.rebarLongTitle,
				body: interpolate(trace.rebarColumnLongBody, {
					bars: formatNumber(Number(values.longitudinalBarsPerColumn), {
						maximumFractionDigits: 0,
					}),
					height: formatMmAsMeters(Number(values.heightMm)),
					quantity: formatNumber(Number(values.quantity), {
						maximumFractionDigits: 0,
					}),
				}),
			}
		case 'rebar-column-ties':
			if (values.circularTiesImplemented === false) {
				return {
					title: trace.rebarTiesTitle,
					body: trace.rebarColumnTiesUnavailable,
				}
			}
			return {
				title: trace.rebarTiesTitle,
				body: interpolate(trace.rebarColumnTiesBody, {
					count: formatNumber(Number(values.tieCountPerColumn), {
						maximumFractionDigits: 0,
					}),
					perimeter: formatMmAsMeters(Number(values.tiePerimeterMm)),
				}),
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
			return { title: trace.genericTitle, body: trace.genericBody }
	}
}

function formatMmAsMeters(mm: number): string {
	if (!Number.isFinite(mm)) {
		return '—'
	}
	return formatNumber(mm / 1000, { maximumFractionDigits: 3 })
}
