import {
	AppMetricaAnalyticsService,
	assertNoRawDimensionParams,
	createAnalyticsService,
	hasConfiguredAppMetricaKey,
	NoopAnalyticsService,
	PLACEHOLDER_API_KEY,
	RecordingAnalyticsService,
	SafeAnalyticsService,
	setAnalyticsService,
	type AnalyticsService,
} from '@/services/analytics'
import {
	initializeAppServices,
	resetAppServicesInitializationForTests,
} from '@/services'

describe('analytics property safety', () => {
	it('rejects dimension-like analytics keys in the safety helper', () => {
		expect(() =>
			assertNoRawDimensionParams({ error_category: 'validation' }),
		).not.toThrow()
		expect(() => assertNoRawDimensionParams({ room_length: 4 })).toThrow(
			/Unsafe/,
		)
		expect(() => assertNoRawDimensionParams({ wall_height_mm: 2700 })).toThrow(
			/Unsafe/,
		)
	})
})

describe('SafeAnalyticsService', () => {
	it('swallows provider failures so product flows continue', () => {
		const exploding: AnalyticsService = {
			initialize: () => {
				throw new Error('activate failed')
			},
			track: () => {
				throw new Error('track failed')
			},
			screen: () => {
				throw new Error('screen failed')
			},
			setEnabled: () => {
				throw new Error('setEnabled failed')
			},
		}

		const safe = new SafeAnalyticsService(exploding)
		expect(() => safe.initialize()).not.toThrow()
		expect(() => safe.track('app_open')).not.toThrow()
		expect(() => safe.screen('calculator')).not.toThrow()
		expect(() => safe.setEnabled(false)).not.toThrow()
	})
})

describe('product event instrumentation contract', () => {
	beforeEach(() => {
		resetAppServicesInitializationForTests()
	})

	afterEach(() => {
		setAnalyticsService(createAnalyticsService())
		resetAppServicesInitializationForTests()
	})

	it('initializes once and records the baseline taxonomy', () => {
		const recording = new RecordingAnalyticsService()
		setAnalyticsService(new SafeAnalyticsService(recording))
		initializeAppServices()
		initializeAppServices()

		expect(recording.getInitializeCount()).toBe(1)
		expect(recording.trackedNames()).toEqual(['app_open'])

		recording.screen('calculator')
		recording.track('calculator_opened')
		recording.track('calculation_completed', {
			foundation_type: 'strip',
			reserve_bucket: '10',
			reinforcement: false,
			has_pricing: false,
			commercial_bar_length: '12',
			source: 'calculator',
		})
		recording.track('calculation_failed', { error_category: 'validation' })
		recording.track('explanation_opened')
		recording.track('result_shared', { channel: 'text' })
		recording.track('report_exported', { format: 'pdf' })

		for (const call of recording.calls) {
			if (call.kind === 'track') {
				assertNoRawDimensionParams(
					call.params as Record<string, unknown> | undefined,
				)
			}
		}

		expect(recording.trackedNames()).toEqual(
			expect.arrayContaining([
				'app_open',
				'calculator_opened',
				'calculation_completed',
				'calculation_failed',
				'explanation_opened',
				'result_shared',
				'report_exported',
			]),
		)
		expect(recording.trackedNames()).not.toContain('share_completed')
		expect(recording.calls.filter((call) => call.kind === 'screen')).toEqual([
			{ kind: 'screen', name: 'calculator' },
		])
	})
})

describe('createAnalyticsService', () => {
	it('uses noop under Jest so tests never hit the native SDK', () => {
		const service = createAnalyticsService()
		expect(() => service.initialize()).not.toThrow()
		expect(() => service.track('app_open')).not.toThrow()
	})

	it('treats placeholder API keys as unconfigured', () => {
		expect(hasConfiguredAppMetricaKey('')).toBe(false)
		expect(hasConfiguredAppMetricaKey(PLACEHOLDER_API_KEY)).toBe(false)
		expect(hasConfiguredAppMetricaKey('real-key-from-console')).toBe(true)
	})
})

describe('AppMetricaAnalyticsService', () => {
	it('activates once and reports events through an injected SDK bridge', () => {
		const activate = jest.fn()
		const reportEvent = jest.fn()
		const setDataSendingEnabled = jest.fn()

		const service = new AppMetricaAnalyticsService('test-api-key', () => ({
			activate,
			reportEvent,
			setDataSendingEnabled,
		}))

		service.initialize()
		service.initialize()
		service.track('calculation_completed', {
			foundation_type: 'strip',
			reserve_bucket: '0',
			reinforcement: false,
			has_pricing: false,
			commercial_bar_length: '12',
			source: 'calculator',
		})
		service.screen('calculator')
		service.setEnabled(false)

		expect(activate).toHaveBeenCalledTimes(1)
		expect(activate).toHaveBeenCalledWith(
			expect.objectContaining({
				apiKey: 'test-api-key',
				locationTracking: false,
				advIdentifiersTracking: false,
			}),
		)
		expect(reportEvent).toHaveBeenCalledWith(
			'calculation_completed',
			expect.objectContaining({
				foundation_type: 'strip',
				source: 'calculator',
			}),
		)
		expect(reportEvent).toHaveBeenCalledWith('screen_view', {
			screen: 'calculator',
		})
		expect(setDataSendingEnabled).toHaveBeenCalledWith(false)
		expect(service.isActivated()).toBe(true)
	})

	it('stays usable when the native module loader returns null', () => {
		const service = new AppMetricaAnalyticsService('test-api-key', () => null)
		expect(() => {
			service.initialize()
			service.track('app_open')
			service.screen('calculator')
		}).not.toThrow()
		expect(service.isActivated()).toBe(false)
	})
})

describe('NoopAnalyticsService', () => {
	it('never throws for the full API surface', () => {
		const noop = new NoopAnalyticsService()
		expect(() => {
			noop.initialize()
			noop.track('app_open')
			noop.screen('calculator')
			noop.setEnabled(false)
		}).not.toThrow()
	})
})
