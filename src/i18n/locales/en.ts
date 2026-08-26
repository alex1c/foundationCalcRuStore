import type { TranslationTree } from '../types'

/** English catalog — structurally ready. */
export const en: TranslationTree = {
	app: {
		title: 'Foundation Calculator',
		subtitle: 'ForestMusic',
	},
	calculator: {
		phaseBadge:
			'Phase 1: calculation engine. Full input UI comes in later phases.',
		intro:
			'Estimate concrete, reinforcement, and formwork. Not a structural design.',
		calculate: 'Calculate',
		typeLabel: 'Foundation type',
		typeStrip: 'Strip',
		typeSlab: 'Slab',
		typeColumn: 'Column',
		visualizationPlaceholder:
			'Foundation diagram will appear in a later UI phase.',
		sections: {
			inputs: 'Inputs',
			reinforcement: 'Reinforcement (defaults)',
		},
		fields: {
			totalLengthM: 'Strip length, m',
			stripWidthM: 'Strip width, m',
			stripHeightM: 'Strip height, m',
			slabLengthM: 'Slab length, m',
			slabWidthM: 'Slab width, m',
			slabThicknessM: 'Slab thickness, m',
			columnWidthM: 'Column width, m',
			columnLengthM: 'Column length, m',
			columnHeightM: 'Column height, m',
			columnQuantity: 'Column quantity',
			reservePercent: 'Concrete reserve, %',
		},
		result: {
			heroHeading: 'Concrete with reserve',
			heroUnit: 'm³',
			baseConcrete: 'Base volume: {value} m³',
			reserveLine: 'Reserve {percent}%: {value} m³',
			formworkLine: 'Formwork (estimate): {value} m²',
			rebarMassLine: 'Reinforcement: ≈{value} kg',
			rebarLengthLine: 'Rebar length: {value} m',
		},
		explanation: {
			toggleLabel: 'How we calculated',
			toggleHintCollapsed: 'Show explanation',
			toggleHintExpanded: 'Hide explanation',
			phaseNote:
				'Material estimate from geometry. Does not verify bearing capacity or design reinforcement.',
		},
		share: {
			button: 'Share',
			sheetTitle: 'Share result',
			textAction: 'Text',
			textActionHint: 'Short result for messengers',
			pdfAction: 'PDF',
			pdfActionHint: 'Report for print or file',
			cancel: 'Cancel',
			reportTitle: 'Foundation calculation',
			footer: 'Calculated in Foundation Calculator.',
			sections: {
				inputs: 'Inputs',
				result: 'Result',
				explanation: 'Explanation',
			},
			status: {
				generatingPdf: 'Preparing PDF…',
			},
			errors: {
				generic: 'Could not share. Try again.',
				unavailable: 'Sharing is unavailable on this device.',
				pdfFailed: 'Could not create PDF.',
			},
		},
		errors: {
			field: {
				empty: 'Fill in this field',
				invalidFormat: 'Enter a number, e.g. 4 or 4.5',
				notPositive: 'Value must be greater than zero',
				negative: 'Negative values are not supported',
				tooLarge: 'Value is too large',
				notFinite: 'Invalid number',
			},
			domain: {
				invalidDimension: 'Check dimensions',
				invalidQuantity: 'Check column quantity',
				invalidReserve: 'Reserve must be from 0 to 100%',
				invalidReinforcement: 'Check reinforcement parameters',
				impossibleCover: 'Cover does not fit the section',
				stripWidthExceedsOuter: 'Strip width is too large for the outline',
				notFinite: 'Invalid calculation',
				generic: 'Could not calculate',
			},
		},
	},
}
