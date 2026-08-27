/**
 * Builds concise localized input summary lines for export / share.
 * Presentation only — does not recalculate domain math.
 */
import type { FoundationFormValues } from '@/features/foundation/input/parse-foundation-form'
import { t } from '@/i18n'

/** Human-facing geometry / reserve / bar-length labels from the form draft. */
export function buildFoundationFormSummaryLabels(
	form: FoundationFormValues,
): string[] {
	const calc = t().calculator
	const lines: string[] = []

	if (form.foundationType === 'strip') {
		if (form.stripMode === 'total-length') {
			lines.push(
				`${calc.fields.totalLengthM}: ${form.totalLengthM} ${calc.scheme.unitM}`,
			)
		} else {
			lines.push(
				`${calc.fields.outerLengthM}: ${form.outerLengthM} ${calc.scheme.unitM}`,
			)
			lines.push(
				`${calc.fields.outerWidthM}: ${form.outerWidthM} ${calc.scheme.unitM}`,
			)
		}
		lines.push(
			`${calc.fields.stripWidthMm}: ${form.stripWidthMm} ${calc.scheme.unitMm}`,
		)
		lines.push(
			`${calc.fields.stripHeightMm}: ${form.stripHeightMm} ${calc.scheme.unitMm}`,
		)
	} else if (form.foundationType === 'slab') {
		lines.push(
			`${calc.fields.slabLengthM}: ${form.slabLengthM} ${calc.scheme.unitM}`,
		)
		lines.push(
			`${calc.fields.slabWidthM}: ${form.slabWidthM} ${calc.scheme.unitM}`,
		)
		lines.push(
			`${calc.fields.slabThicknessMm}: ${form.slabThicknessMm} ${calc.scheme.unitMm}`,
		)
	} else {
		if (form.columnShape === 'rectangular') {
			lines.push(
				`${calc.fields.columnWidthMm}: ${form.columnWidthMm} ${calc.scheme.unitMm}`,
			)
			lines.push(
				`${calc.fields.columnLengthMm}: ${form.columnLengthMm} ${calc.scheme.unitMm}`,
			)
		} else {
			lines.push(
				`${calc.fields.columnDiameterMm}: ${form.columnDiameterMm} ${calc.scheme.unitMm}`,
			)
		}
		lines.push(
			`${calc.fields.columnHeightMm}: ${form.columnHeightMm} ${calc.scheme.unitMm}`,
		)
		lines.push(`${calc.fields.columnQuantity}: ${form.columnQuantity}`)
	}

	const reserveLabel =
		form.reservePreset === 'custom'
			? form.reserveCustomPercent
			: form.reservePreset
	lines.push(`${calc.fields.reservePercent}: ${reserveLabel}%`)

	const barLength =
		form.commercialBarLengthPreset === 'custom'
			? form.commercialBarLengthCustomM
			: form.commercialBarLengthPreset
	lines.push(
		`${calc.commercialBar.label}: ${barLength} ${calc.scheme.unitM}`,
	)

	return lines
}
