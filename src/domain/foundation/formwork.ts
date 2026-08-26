import type {
	ColumnGeometry,
	SlabGeometry,
	StripGeometry,
	TraceStep,
} from './types'

const PI = Math.PI

export interface FormworkResult {
	areaMm2: number
	trace: TraceStep[]
	assumptions: string[]
}

/**
 * Formwork area estimates — material estimator assumptions, not site truth.
 *
 * Strip (total-length): both long vertical faces along the path → 2 × L × H.
 *   End faces are omitted (shared/continuous path assumption).
 *
 * Strip (rectangular-outer): inner + outer vertical faces →
 *   (P_outer + P_inner) × H.
 *
 * Slab: perimeter × thickness (vertical edge formwork only).
 *
 * Columns: lateral surface × quantity (bottom/top omitted).
 */
export function calculateStripFormwork(geometry: StripGeometry): FormworkResult {
	if (geometry.mode === 'total-length') {
		const { totalLengthMm, heightMm } = geometry
		const areaMm2 = 2 * totalLengthMm * heightMm
		const assumptions = [
			'Both vertical faces along total strip length are counted.',
			'End faces are omitted (continuous / shared ends assumption).',
			'Bottom formwork is not included.',
		]

		return {
			areaMm2,
			assumptions,
			trace: [
				{
					id: 'formwork-strip',
					title: 'Strip formwork',
					detail: `2 × L × H = ${areaMm2} mm²`,
					values: { areaMm2, totalLengthMm, heightMm },
				},
			],
		}
	}

	const { outerLengthMm, outerWidthMm, stripWidthMm, heightMm } = geometry
	const outerPerimeterMm = 2 * (outerLengthMm + outerWidthMm)
	const innerLengthMm = outerLengthMm - 2 * stripWidthMm
	const innerWidthMm = outerWidthMm - 2 * stripWidthMm
	const innerPerimeterMm = 2 * (innerLengthMm + innerWidthMm)
	const areaMm2 = (outerPerimeterMm + innerPerimeterMm) * heightMm
	const assumptions = [
		'Outer and inner vertical faces of the rectangular strip loop are counted.',
		'Bottom formwork is not included.',
	]

	return {
		areaMm2,
		assumptions,
		trace: [
			{
				id: 'formwork-strip-outer',
				title: 'Outer perimeter',
				detail: `${outerPerimeterMm} mm`,
				values: { outerPerimeterMm },
			},
			{
				id: 'formwork-strip-inner',
				title: 'Inner perimeter',
				detail: `${innerPerimeterMm} mm`,
				values: { innerPerimeterMm },
			},
			{
				id: 'formwork-strip',
				title: 'Strip formwork',
				detail: `(P_outer + P_inner) × H = ${areaMm2} mm²`,
				values: { areaMm2, heightMm },
			},
		],
	}
}

export function calculateSlabFormwork(geometry: SlabGeometry): FormworkResult {
	const { lengthMm, widthMm, thicknessMm } = geometry
	const perimeterMm = 2 * (lengthMm + widthMm)
	const areaMm2 = perimeterMm * thicknessMm
	const assumptions = [
		'Only vertical edge formwork around the slab perimeter is counted.',
		'Bottom soffit formwork is not included.',
	]

	return {
		areaMm2,
		assumptions,
		trace: [
			{
				id: 'formwork-slab',
				title: 'Slab edge formwork',
				detail: `perimeter × thickness = ${areaMm2} mm²`,
				values: { areaMm2, perimeterMm, thicknessMm },
			},
		],
	}
}

export function calculateColumnFormwork(geometry: ColumnGeometry): FormworkResult {
	if (geometry.shape === 'rectangular') {
		const { widthMm, lengthMm, heightMm, quantity } = geometry
		const perimeterMm = 2 * (lengthMm + widthMm)
		const areaMm2 = perimeterMm * heightMm * quantity
		const assumptions = [
			'Lateral faces only: perimeter × height × quantity.',
			'Top and bottom faces are omitted.',
		]

		return {
			areaMm2,
			assumptions,
			trace: [
				{
					id: 'formwork-column',
					title: 'Rectangular column formwork',
					detail: `P × H × N = ${areaMm2} mm²`,
					values: { areaMm2, perimeterMm, heightMm, quantity },
				},
			],
		}
	}

	const { diameterMm, heightMm, quantity } = geometry
	const perimeterMm = PI * diameterMm
	const areaMm2 = perimeterMm * heightMm * quantity
	const assumptions = [
		'Lateral cylinder surface: π × D × H × quantity.',
		'Top and bottom faces are omitted.',
	]

	return {
		areaMm2,
		assumptions,
		trace: [
			{
				id: 'formwork-column',
				title: 'Circular column formwork',
				detail: `π × D × H × N = ${areaMm2} mm²`,
				values: { areaMm2, perimeterMm, heightMm, quantity },
			},
		],
	}
}
