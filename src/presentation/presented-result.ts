/**
 * Shared presentation contract for ForestMusic calculator result UI.
 *
 * Domain formulas do NOT live here.
 * Flow: domain result → calculator presenter → PresentedResult → shared UI.
 */
export interface PresentedExplanationStep {
	title: string
	body: string
}

export interface PresentedResultLine {
	id: string
	text: string
}

export interface PresentedResultSection {
	id: string
	title?: string
	lines: PresentedResultLine[]
}

export interface PresentedResult {
	/** Stable key for remounting result card when values change. */
	resultKey: string
	heroHeading: string
	heroValue: string
	heroUnit: string
	/** Flat breakdown lines (preferred for simple calculators). */
	lines: PresentedResultLine[]
	/** Optional grouped sections. */
	sections?: PresentedResultSection[]
	explanationSteps: PresentedExplanationStep[]
	/** Honesty / estimate note shown under explanation. */
	phaseNote?: string
	warnings?: string[]
}
