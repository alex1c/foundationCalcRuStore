import { rectangularVolumeMm3 } from '@/units/volume'
import type {
	ColumnGeometry,
	SlabGeometry,
	StripGeometry,
	TraceStep,
} from './types'

const PI = Math.PI

export interface ConcreteVolumeResult {
	baseVolumeMm3: number
	/** Effective strip path length used (strip only); null otherwise. */
	stripPathLengthMm: number | null
	trace: TraceStep[]
}

/**
 * Strip concrete volume.
 *
 * total-length: V = L × W × H
 * rectangular-outer: centreline length Lc = 2 × ((L − B) + (W − B)),
 *   V = Lc × B × H
 * which is equivalent to outer−inner when B < L/2 and B < W/2.
 */
export function calculateStripConcrete(
	geometry: StripGeometry,
): ConcreteVolumeResult {
	if (geometry.mode === 'total-length') {
		const { totalLengthMm, widthMm, heightMm } = geometry
		const baseVolumeMm3 = rectangularVolumeMm3(
			totalLengthMm,
			widthMm,
			heightMm,
		)

		return {
			baseVolumeMm3,
			stripPathLengthMm: totalLengthMm,
			trace: [
				{
					id: 'strip-length',
					title: 'Total strip length',
					detail: `${totalLengthMm} mm`,
					values: { totalLengthMm },
				},
				{
					id: 'strip-section',
					title: 'Cross-section',
					detail: `${widthMm} × ${heightMm} mm`,
					values: { widthMm, heightMm },
				},
				{
					id: 'strip-base-volume',
					title: 'Base concrete',
					detail: `L × W × H = ${baseVolumeMm3} mm³`,
					values: { baseVolumeMm3 },
				},
			],
		}
	}

	const { outerLengthMm, outerWidthMm, stripWidthMm, heightMm } = geometry
	/*
	 * Centreline of each strip side sits half a strip-width inside the outer face.
	 * Lc = 2 × ((L − B) + (W − B)) = 2 × (L + W − 2B)
	 */
	const centrelineLengthMm =
		2 * (outerLengthMm + outerWidthMm - 2 * stripWidthMm)
	const baseVolumeMm3 = rectangularVolumeMm3(
		centrelineLengthMm,
		stripWidthMm,
		heightMm,
	)

	return {
		baseVolumeMm3,
		stripPathLengthMm: centrelineLengthMm,
		trace: [
			{
				id: 'strip-outer',
				title: 'Outer rectangle',
				detail: `${outerLengthMm} × ${outerWidthMm} mm`,
				values: { outerLengthMm, outerWidthMm },
			},
			{
				id: 'strip-width',
				title: 'Strip width',
				detail: `${stripWidthMm} mm`,
				values: { stripWidthMm },
			},
			{
				id: 'strip-centreline',
				title: 'Centreline strip length',
				detail:
					`2 × ((L − B) + (W − B)) = ${centrelineLengthMm} mm ` +
					'(corners counted once)',
				values: { centrelineLengthMm },
			},
			{
				id: 'strip-section',
				title: 'Cross-section',
				detail: `${stripWidthMm} × ${heightMm} mm`,
				values: { stripWidthMm, heightMm },
			},
			{
				id: 'strip-base-volume',
				title: 'Base concrete',
				detail: `Lc × B × H = ${baseVolumeMm3} mm³`,
				values: { baseVolumeMm3 },
			},
		],
	}
}

/** Slab concrete: L × W × thickness. */
export function calculateSlabConcrete(geometry: SlabGeometry): ConcreteVolumeResult {
	const { lengthMm, widthMm, thicknessMm } = geometry
	const baseVolumeMm3 = rectangularVolumeMm3(lengthMm, widthMm, thicknessMm)

	return {
		baseVolumeMm3,
		stripPathLengthMm: null,
		trace: [
			{
				id: 'slab-plan',
				title: 'Slab plan',
				detail: `${lengthMm} × ${widthMm} mm`,
				values: { lengthMm, widthMm },
			},
			{
				id: 'slab-thickness',
				title: 'Thickness',
				detail: `${thicknessMm} mm`,
				values: { thicknessMm },
			},
			{
				id: 'slab-base-volume',
				title: 'Base concrete',
				detail: `L × W × T = ${baseVolumeMm3} mm³`,
				values: { baseVolumeMm3 },
			},
		],
	}
}

/** Column concrete: one-column volume × quantity (rect or circular). */
export function calculateColumnConcrete(
	geometry: ColumnGeometry,
): ConcreteVolumeResult {
	if (geometry.shape === 'rectangular') {
		const { widthMm, lengthMm, heightMm, quantity } = geometry
		const oneMm3 = rectangularVolumeMm3(lengthMm, widthMm, heightMm)
		const baseVolumeMm3 = oneMm3 * quantity

		return {
			baseVolumeMm3,
			stripPathLengthMm: null,
			trace: [
				{
					id: 'column-shape',
					title: 'Rectangular column',
					detail: `${lengthMm} × ${widthMm} × ${heightMm} mm`,
					values: { lengthMm, widthMm, heightMm },
				},
				{
					id: 'column-one',
					title: 'Volume of one column',
					detail: `${oneMm3} mm³`,
					values: { oneMm3 },
				},
				{
					id: 'column-quantity',
					title: 'Quantity',
					detail: `${quantity}`,
					values: { quantity },
				},
				{
					id: 'column-base-volume',
					title: 'Base concrete',
					detail: `one × quantity = ${baseVolumeMm3} mm³`,
					values: { baseVolumeMm3 },
				},
			],
		}
	}

	const { diameterMm, heightMm, quantity } = geometry
	const radiusMm = diameterMm / 2
	const oneMm3 = PI * radiusMm * radiusMm * heightMm
	const baseVolumeMm3 = oneMm3 * quantity

	return {
		baseVolumeMm3,
		stripPathLengthMm: null,
		trace: [
			{
				id: 'column-shape',
				title: 'Circular column',
				detail: `Ø${diameterMm} × ${heightMm} mm`,
				values: { diameterMm, heightMm },
			},
			{
				id: 'column-one',
				title: 'Volume of one column',
				detail: `π × r² × H = ${oneMm3} mm³`,
				values: { oneMm3, radiusMm },
			},
			{
				id: 'column-quantity',
				title: 'Quantity',
				detail: `${quantity}`,
				values: { quantity },
			},
			{
				id: 'column-base-volume',
				title: 'Base concrete',
				detail: `one × quantity = ${baseVolumeMm3} mm³`,
				values: { baseVolumeMm3 },
			},
		],
	}
}
