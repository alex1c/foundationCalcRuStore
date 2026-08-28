/**
 * Pure interstitial eligibility policy — unit-testable, no SDK imports.
 *
 * V1 product rules:
 * - Never on the first successful calculation of a session.
 * - At least 3 successful calculations before eligibility.
 * - 5-minute cooldown between shows.
 * - At most one interstitial per app session.
 * - Never during sensitive workflows (save, share, backup, etc.).
 * - Skip when ad is not loaded (no queueing).
 */

/** Minimum successful calculations before interstitial may appear. */
export const INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS = 3

/** Cooldown between interstitial presentations (ms). */
export const INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000

export type InterstitialEligibilityReason =
	| 'eligible'
	| 'first_calculation'
	| 'below_threshold'
	| 'cooldown_active'
	| 'session_cap'
	| 'sensitive_workflow'
	| 'not_loaded'

export interface InterstitialSessionSnapshot {
	successfulCalculationCount: number
	interstitialsShownThisSession: number
	lastInterstitialShownAtMs: number | null
}

export interface InterstitialEligibilityInput extends InterstitialSessionSnapshot {
	sensitiveWorkflowActive: boolean
	interstitialLoaded: boolean
	nowMs: number
}

export interface InterstitialEligibilityResult {
	eligible: boolean
	reason: InterstitialEligibilityReason
}

/**
 * Evaluates whether an interstitial may be shown after a completed calculation.
 * Result must already be visible — this function does not delay UI.
 */
export function evaluateInterstitialEligibility(
	input: InterstitialEligibilityInput,
): InterstitialEligibilityResult {
	if (input.sensitiveWorkflowActive) {
		return { eligible: false, reason: 'sensitive_workflow' }
	}

	if (input.successfulCalculationCount < 1) {
		return { eligible: false, reason: 'first_calculation' }
	}

	if (input.successfulCalculationCount < INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS) {
		return { eligible: false, reason: 'below_threshold' }
	}

	if (input.interstitialsShownThisSession >= 1) {
		return { eligible: false, reason: 'session_cap' }
	}

	if (
		input.lastInterstitialShownAtMs !== null &&
		input.nowMs - input.lastInterstitialShownAtMs < INTERSTITIAL_COOLDOWN_MS
	) {
		return { eligible: false, reason: 'cooldown_active' }
	}

	if (!input.interstitialLoaded) {
		return { eligible: false, reason: 'not_loaded' }
	}

	return { eligible: true, reason: 'eligible' }
}
