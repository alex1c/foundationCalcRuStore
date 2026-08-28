/**
 * Shape of the translation catalog for Foundation Calculator.
 */
export interface TranslationTree {
	app: {
		title: string
		subtitle: string
	}
	nav: {
		history: string
		settings: string
	}
	home: {
		title: string
		intro: string
		stripTitle: string
		stripHelper: string
		slabTitle: string
		slabHelper: string
		columnTitle: string
		columnHelper: string
	}
	calculator: {
		back: string
		calculate: string
		reset: string
		typeStrip: string
		typeSlab: string
		typeColumn: string
		stripModeLabel: string
		stripModeTotal: string
		stripModeOuter: string
		stripModeOuterHint: string
		columnShapeLabel: string
		columnShapeRect: string
		columnShapeCircle: string
		circularTiesNote: string
		reinforcementCollapseHint: string
		sections: {
			geometry: string
			reinforcement: string
			reserve: string
			scheme: string
			commercialBar: string
			pricing: string
		}
		fields: {
			totalLengthM: string
			outerLengthM: string
			outerWidthM: string
			stripWidthMm: string
			stripHeightMm: string
			slabLengthM: string
			slabWidthM: string
			slabThicknessMm: string
			columnWidthMm: string
			columnLengthMm: string
			columnDiameterMm: string
			columnHeightMm: string
			columnQuantity: string
			reservePercent: string
			reserveCustom: string
			stripLongDiameterMm: string
			stripLongBarCount: string
			stripLongBarCountHint: string
			stripStirrupDiameterMm: string
			stripStirrupSpacingMm: string
			stripCoverMm: string
			slabDiameterMm: string
			slabSpacingMm: string
			slabLayers: string
			slabLayersOne: string
			slabLayersTwo: string
			slabEdgeCoverMm: string
			columnLongDiameterMm: string
			columnLongBars: string
			columnTieDiameterMm: string
			columnTieSpacingMm: string
			columnCoverMm: string
			concretePricePerM3: string
			generalRebarPricePerKg: string
			formworkPricePerM2: string
		}
		groups: {
			longitudinal: string
			stirrups: string
			ties: string
			cover: string
			grid: string
		}
		reservePresets: {
			p0: string
			p5: string
			p10: string
			p15: string
			custom: string
		}
		commercialBar: {
			label: string
			preset6: string
			preset117: string
			preset12: string
			custom: string
			customLabel: string
			hint: string
		}
		pricing: {
			collapseHint: string
			unitRub: string
		}
		scheme: {
			totalLengthLabel: string
			stripWidthLabel: string
			heightLabel: string
			thicknessLabel: string
			sectionCue: string
			unitM: string
			unitMm: string
			pieces: string
			stripTotalA11y: string
			stripOuterA11y: string
			slabA11y: string
			columnA11y: string
		}
		result: {
			heroHeading: string
			heroUnit: string
			baseConcrete: string
			reserveDelta: string
			finalConcrete: string
			rebarTitle: string
			rebarByDiameter: string
			rebarBarEquivalent: string
			rebarTotalMass: string
			formworkTitle: string
			formworkLine: string
			formworkNote: string
			reserveTitle: string
			reservePercentLine: string
			purchaseTitle: string
			purchaseBarLine: string
			purchaseCalculated: string
			purchaseEquivalent: string
			purchaseEquivalentMass: string
			purchaseExcess: string
			purchaseDisclaimer: string
			pricingTitle: string
			pricingConcrete: string
			pricingRebarCalculated: string
			pricingRebarCommercial: string
			pricingFormwork: string
			pricingPurchaseTotal: string
			pricingMissingConcrete: string
			pricingMissingRebar: string
			pricingMissingFormwork: string
		}
		actions: {
			save: string
			share: string
			pdf: string
		}
		save: {
			title: string
			nameLabel: string
			confirm: string
			cancel: string
			success: string
			updateSuccess: string
			blockedStale: string
		}
		trace: {
			stripLengthTitle: string
			stripLengthBody: string
			sectionTitle: string
			sectionBody: string
			stripOuterTitle: string
			stripOuterBody: string
			stripCentrelineTitle: string
			stripCentrelineBody: string
			baseVolumeTitle: string
			baseVolumeBody: string
			slabPlanTitle: string
			slabPlanBody: string
			thicknessTitle: string
			thicknessBody: string
			columnShapeTitle: string
			columnQuantityTitle: string
			reserveTitle: string
			reserveBody: string
			finalTitle: string
			finalBody: string
		}
		explanation: {
			toggleLabel: string
			toggleHintCollapsed: string
			toggleHintExpanded: string
			phaseNote: string
		}
		warnings: {
			circularTies: string
		}
		disclaimer: string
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
				purchase: string
				pricing: string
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
	history: {
		title: string
		empty: string
		back: string
		rename: string
		delete: string
		duplicate: string
		duplicateNameSuffix: string
		cancel: string
		confirm: string
		deleteConfirmTitle: string
		deleteConfirmMessage: string
		renameTitle: string
		renamePlaceholder: string
		typeStrip: string
		typeSlab: string
		typeColumn: string
	}
	settings: {
		title: string
		back: string
		commercialBarTitle: string
		pricesTitle: string
		concretePrice: string
		rebarPrice: string
		formworkPrice: string
		save: string
		saved: string
		backupTitle: string
		backupExport: string
		backupRestore: string
		backupPreviewTitle: string
		backupPreviewBody: string
		backupReplaceWarning: string
		backupConfirm: string
		backupRestoreSuccess: string
		backupExportBusy: string
		backupRestoreBusy: string
		errors: {
			unsupported: string
			exportFailed: string
			restoreFailed: string
		}
		aboutTitle: string
		versionLabel: string
		privacyPolicy: string
		privacyPolicyPending: string
		support: string
		supportPending: string
		disclaimer: string
	}
}
