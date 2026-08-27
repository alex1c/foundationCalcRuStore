/**
 * Optional material pricing from known foundation quantities.
 * Unknown prices are omitted — never treated as zero.
 */

export interface FoundationPricingInput {
	/** RUB per m³ of final concrete (including reserve). */
	concretePricePerM3: number | null
	/**
	 * RUB per kg — applied per diameter when map has entry,
	 * otherwise falls back to generalRebarPricePerKg.
	 */
	rebarPricePerKgByDiameter: ReadonlyMap<number, number>
	/** Fallback RUB/kg when a diameter has no specific price. */
	generalRebarPricePerKg: number | null
	/** RUB per m² of estimated formwork area. */
	formworkPricePerM2: number | null
}

export interface PricedLine {
	id: string
	/** Human key for presentation (e.g. concrete, rebar-12). */
	kind: 'concrete' | 'rebar-calculated' | 'rebar-commercial' | 'formwork'
	diameterMm?: number
	quantity: number
	unitPrice: number
	totalRub: number
}

export interface FoundationPricingResult {
	lines: PricedLine[]
	/** Sum of priced lines that use calculated (theoretical) rebar mass. */
	calculatedMaterialsTotalRub: number | null
	/**
	 * Preferred purchasing-oriented total when commercial rebar is priced;
	 * otherwise same as calculatedMaterialsTotalRub when only calculated lines exist.
	 */
	purchaseOrientedTotalRub: number | null
	missing: ('concrete' | 'rebar' | 'formwork')[]
}

export interface FoundationPricingQuantities {
	finalConcreteVolumeM3: number
	formworkAreaM2: number
	rebarByDiameter: readonly {
		diameterMm: number
		calculatedMassKg: number
		commercialEquivalentMassKg: number
	}[]
}

/**
 * Prices only materials with explicit unit prices.
 * Prefer purchase-oriented rebar mass when commercial equivalents exist.
 */
export function calculateFoundationPricing(
	quantities: FoundationPricingQuantities,
	pricing: FoundationPricingInput,
): FoundationPricingResult {
	const lines: PricedLine[] = []
	const missing: FoundationPricingResult['missing'] = []

	if (
		pricing.concretePricePerM3 !== null &&
		Number.isFinite(pricing.concretePricePerM3) &&
		pricing.concretePricePerM3 >= 0
	) {
		const totalRub =
			quantities.finalConcreteVolumeM3 * pricing.concretePricePerM3
		lines.push({
			id: 'concrete',
			kind: 'concrete',
			quantity: quantities.finalConcreteVolumeM3,
			unitPrice: pricing.concretePricePerM3,
			totalRub,
		})
	} else {
		missing.push('concrete')
	}

	let anyRebarPriced = false
	for (const item of quantities.rebarByDiameter) {
		const unit =
			pricing.rebarPricePerKgByDiameter.get(item.diameterMm) ??
			pricing.generalRebarPricePerKg
		if (unit === null || !Number.isFinite(unit) || unit < 0) {
			continue
		}
		anyRebarPriced = true
		lines.push({
			id: `rebar-calc-${item.diameterMm}`,
			kind: 'rebar-calculated',
			diameterMm: item.diameterMm,
			quantity: item.calculatedMassKg,
			unitPrice: unit,
			totalRub: item.calculatedMassKg * unit,
		})
		lines.push({
			id: `rebar-commercial-${item.diameterMm}`,
			kind: 'rebar-commercial',
			diameterMm: item.diameterMm,
			quantity: item.commercialEquivalentMassKg,
			unitPrice: unit,
			totalRub: item.commercialEquivalentMassKg * unit,
		})
	}
	if (!anyRebarPriced && quantities.rebarByDiameter.length > 0) {
		missing.push('rebar')
	}

	if (
		pricing.formworkPricePerM2 !== null &&
		Number.isFinite(pricing.formworkPricePerM2) &&
		pricing.formworkPricePerM2 >= 0
	) {
		lines.push({
			id: 'formwork',
			kind: 'formwork',
			quantity: quantities.formworkAreaM2,
			unitPrice: pricing.formworkPricePerM2,
			totalRub: quantities.formworkAreaM2 * pricing.formworkPricePerM2,
		})
	} else {
		missing.push('formwork')
	}

	const calculatedMaterialsTotalRub = sumKinds(lines, [
		'concrete',
		'rebar-calculated',
		'formwork',
	])
	const purchaseOrientedTotalRub = sumKinds(lines, [
		'concrete',
		'rebar-commercial',
		'formwork',
	])

	return {
		lines,
		calculatedMaterialsTotalRub,
		purchaseOrientedTotalRub,
		missing,
	}
}

function sumKinds(
	lines: PricedLine[],
	kinds: readonly PricedLine['kind'][],
): number | null {
	const filtered = lines.filter((line) => kinds.includes(line.kind))
	if (filtered.length === 0) {
		return null
	}
	return filtered.reduce((sum, line) => sum + line.totalRub, 0)
}
