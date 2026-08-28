import {
	INTERSTITIAL_COOLDOWN_MS,
	INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS,
	evaluateInterstitialEligibility,
} from '@/services/ads/interstitial-policy'

const baseSnapshot = {
	interstitialsShownThisSession: 0,
	lastInterstitialShownAtMs: null as number | null,
}

describe('interstitial eligibility policy', () => {
	it('blocks the first successful calculation of a session', () => {
		const decision = evaluateInterstitialEligibility({
			...baseSnapshot,
			successfulCalculationCount: 1,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs: 0,
		})
		expect(decision.eligible).toBe(false)
		expect(decision.reason).toBe('below_threshold')
	})

	it('blocks the second successful calculation', () => {
		const decision = evaluateInterstitialEligibility({
			...baseSnapshot,
			successfulCalculationCount: 2,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs: 0,
		})
		expect(decision.eligible).toBe(false)
		expect(decision.reason).toBe('below_threshold')
	})

	it('becomes eligible at the configured threshold when loaded', () => {
		const decision = evaluateInterstitialEligibility({
			...baseSnapshot,
			successfulCalculationCount: INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs: 0,
		})
		expect(decision.eligible).toBe(true)
		expect(decision.reason).toBe('eligible')
	})

	it('enforces cooldown between shows', () => {
		const nowMs = INTERSTITIAL_COOLDOWN_MS + 1
		const decision = evaluateInterstitialEligibility({
			successfulCalculationCount: 5,
			interstitialsShownThisSession: 0,
			lastInterstitialShownAtMs: 0,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs,
		})
		expect(decision.eligible).toBe(true)
	})

	it('blocks repeat shows during cooldown', () => {
		const decision = evaluateInterstitialEligibility({
			successfulCalculationCount: 5,
			interstitialsShownThisSession: 1,
			lastInterstitialShownAtMs: 1000,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs: 1000 + INTERSTITIAL_COOLDOWN_MS - 1,
		})
		expect(decision.eligible).toBe(false)
		expect(decision.reason).toBe('session_cap')
	})

	it('skips when the interstitial is not loaded', () => {
		const decision = evaluateInterstitialEligibility({
			...baseSnapshot,
			successfulCalculationCount: INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS,
			sensitiveWorkflowActive: false,
			interstitialLoaded: false,
			nowMs: 0,
		})
		expect(decision.eligible).toBe(false)
		expect(decision.reason).toBe('not_loaded')
	})

	it('blocks during sensitive workflows', () => {
		const decision = evaluateInterstitialEligibility({
			...baseSnapshot,
			successfulCalculationCount: INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS,
			sensitiveWorkflowActive: true,
			interstitialLoaded: true,
			nowMs: 0,
		})
		expect(decision.eligible).toBe(false)
		expect(decision.reason).toBe('sensitive_workflow')
	})

	it('allows another session after cooldown when session cap is reset', () => {
		const decision = evaluateInterstitialEligibility({
			successfulCalculationCount: INTERSTITIAL_MIN_SUCCESSFUL_CALCULATIONS,
			interstitialsShownThisSession: 0,
			lastInterstitialShownAtMs: 0,
			sensitiveWorkflowActive: false,
			interstitialLoaded: true,
			nowMs: INTERSTITIAL_COOLDOWN_MS,
		})
		expect(decision.eligible).toBe(true)
	})
})
