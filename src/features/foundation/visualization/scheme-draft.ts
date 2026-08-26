/**
 * Soft draft snapshot for live foundation sketches.
 * Null dimensions mean "show placeholder" — never crash the visual.
 */
import type { FoundationTypeId } from '@/domain/foundation'
import {
	tryParseDraftNumber,
	type ColumnShapeId,
	type FoundationFormValues,
	type StripModeId,
} from '@/features/foundation/input/parse-foundation-form'

export interface StripSchemeDraft {
	foundationType: 'strip'
	mode: StripModeId
	totalLengthM: number | null
	outerLengthM: number | null
	outerWidthM: number | null
	stripWidthMm: number | null
	stripHeightMm: number | null
}

export interface SlabSchemeDraft {
	foundationType: 'slab'
	lengthM: number | null
	widthM: number | null
	thicknessMm: number | null
	spacingMm: number | null
	showGrid: boolean
}

export interface ColumnSchemeDraft {
	foundationType: 'column'
	shape: ColumnShapeId
	widthMm: number | null
	lengthMm: number | null
	diameterMm: number | null
	heightMm: number | null
	quantity: number | null
}

export type FoundationSchemeDraft =
	| StripSchemeDraft
	| SlabSchemeDraft
	| ColumnSchemeDraft

/** Builds a visualization draft from current form strings. */
export function buildSchemeDraft(
	form: FoundationFormValues,
): FoundationSchemeDraft {
	if (form.foundationType === 'strip') {
		return {
			foundationType: 'strip',
			mode: form.stripMode,
			totalLengthM: tryParseDraftNumber(form.totalLengthM),
			outerLengthM: tryParseDraftNumber(form.outerLengthM),
			outerWidthM: tryParseDraftNumber(form.outerWidthM),
			stripWidthMm: tryParseDraftNumber(form.stripWidthMm),
			stripHeightMm: tryParseDraftNumber(form.stripHeightMm),
		}
	}

	if (form.foundationType === 'slab') {
		return {
			foundationType: 'slab',
			lengthM: tryParseDraftNumber(form.slabLengthM),
			widthM: tryParseDraftNumber(form.slabWidthM),
			thicknessMm: tryParseDraftNumber(form.slabThicknessMm),
			spacingMm: tryParseDraftNumber(form.slabSpacingMm),
			showGrid: true,
		}
	}

	return {
		foundationType: 'column',
		shape: form.columnShape,
		widthMm: tryParseDraftNumber(form.columnWidthMm),
		lengthMm: tryParseDraftNumber(form.columnLengthMm),
		diameterMm: tryParseDraftNumber(form.columnDiameterMm),
		heightMm: tryParseDraftNumber(form.columnHeightMm),
		quantity: tryParseDraftNumber(form.columnQuantity),
	}
}

export function isFoundationTypeId(value: string): value is FoundationTypeId {
	return value === 'strip' || value === 'slab' || value === 'column'
}
