/**
 * Shape of the translation catalog for Foundation Calculator.
 */
export interface TranslationTree {
	app: {
		title: string
		subtitle: string
	}
	calculator: {
		phaseBadge: string
		intro: string
		calculate: string
		typeLabel: string
		typeStrip: string
		typeSlab: string
		typeColumn: string
		visualizationPlaceholder: string
		sections: {
			inputs: string
			reinforcement: string
		}
		fields: {
			totalLengthM: string
			stripWidthM: string
			stripHeightM: string
			slabLengthM: string
			slabWidthM: string
			slabThicknessM: string
			columnWidthM: string
			columnLengthM: string
			columnHeightM: string
			columnQuantity: string
			reservePercent: string
		}
		result: {
			heroHeading: string
			heroUnit: string
			baseConcrete: string
			reserveLine: string
			formworkLine: string
			rebarMassLine: string
			rebarLengthLine: string
		}
		explanation: {
			toggleLabel: string
			toggleHintCollapsed: string
			toggleHintExpanded: string
			phaseNote: string
		}
		share: {
			button: string
			sheetTitle: string
			textAction: string
			textActionHint: string
			pdfAction: string
			pdfActionHint: string
			cancel: string
			reportTitle: string
			footer: string
			sections: {
				inputs: string
				result: string
				explanation: string
			}
			status: {
				generatingPdf: string
			}
			errors: {
				generic: string
				unavailable: string
				pdfFailed: string
			}
		}
		errors: {
			field: {
				empty: string
				invalidFormat: string
				notPositive: string
				negative: string
				tooLarge: string
				notFinite: string
			}
			domain: {
				invalidDimension: string
				invalidQuantity: string
				invalidReserve: string
				invalidReinforcement: string
				impossibleCover: string
				stripWidthExceedsOuter: string
				notFinite: string
				generic: string
			}
		}
	}
}
