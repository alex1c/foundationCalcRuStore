/**
 * Session-scoped interstitial coordinator — bridges product policy and AdService.
 *
 * Keeps sensitive-workflow guards and calculation counters out of UI screens.
 */
import { getAnalyticsService } from '@/services/analytics'
import { getAdService } from './ad-registry'
import {
	evaluateInterstitialEligibility,
	type InterstitialEligibilityReason,
} from './interstitial-policy'

let sensitiveWorkflowDepth = 0

const session: {
	successfulCalculationCount: number
	interstitialsShownThisSession: number
	lastInterstitialShownAtMs: number | null
} = {
	successfulCalculationCount: 0,
	interstitialsShownThisSession: 0,
	lastInterstitialShownAtMs: null,
}

/** Marks a blocking user flow where fullscreen ads must not appear. */
export function enterSensitiveAdWorkflow(): void {
	sensitiveWorkflowDepth += 1
}

/** Releases a sensitive-workflow guard from {@link enterSensitiveAdWorkflow}. */
export function exitSensitiveAdWorkflow(): void {
	sensitiveWorkflowDepth = Math.max(0, sensitiveWorkflowDepth - 1)
}

export function isSensitiveAdWorkflowActive(): boolean {
	return sensitiveWorkflowDepth > 0
}

/** Test-only reset — not used in production UI. */
export function resetInterstitialCoordinatorForTests(): void {
	sensitiveWorkflowDepth = 0
	session.successfulCalculationCount = 0
	session.interstitialsShownThisSession = 0
	session.lastInterstitialShownAtMs = null
}

function trackEligibility(reason: InterstitialEligibilityReason): void {
	if (reason === 'eligible') {
		getAnalyticsService().track('ad_interstitial_eligible')
		return
	}

	if (reason === 'not_loaded') {
		return
	}
}

/**
 * Call after a valid calculation result is already presented.
 * Interstitial is optional and never blocks result delivery.
 */
export async function onCalculationCompletedForAds(): Promise<void> {
	session.successfulCalculationCount += 1

	const ads = getAdService()
	const decision = evaluateInterstitialEligibility({
		successfulCalculationCount: session.successfulCalculationCount,
		interstitialsShownThisSession: session.interstitialsShownThisSession,
		lastInterstitialShownAtMs: session.lastInterstitialShownAtMs,
		sensitiveWorkflowActive: isSensitiveAdWorkflowActive(),
		interstitialLoaded: ads.isInterstitialLoaded(),
		nowMs: Date.now(),
	})

	trackEligibility(decision.reason)

	if (!decision.eligible) {
		// Preload for a future eligible moment — fail-open, no queue.
		void ads.preloadInterstitial()
		return
	}

	const outcome = await ads.showInterstitial()
	if (outcome.shown) {
		session.interstitialsShownThisSession += 1
		session.lastInterstitialShownAtMs = Date.now()
		getAnalyticsService().track('ad_interstitial_shown')
	} else if (outcome.reason === 'error') {
		getAnalyticsService().track('ad_interstitial_failed', {
			error_category: 'show',
		})
	}

	// Do not queue — next opportunity starts fresh preload cycle.
	void ads.preloadInterstitial()
}
