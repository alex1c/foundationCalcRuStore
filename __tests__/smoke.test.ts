import { appConfig, FOUNDATION_VERSION } from '@/config/app-config'

describe('project smoke', () => {
	it('loads foundation calculator app configuration', () => {
		expect(appConfig.productId).toBe('foundation-calculator')
		expect(appConfig.androidPackage).toBe(
			'com.calculatorplatform.foundation',
		)
		expect(appConfig.displayName).toBe('Калькулятор фундамента')
		expect(appConfig.defaultLocale).toBe('ru')
		expect(FOUNDATION_VERSION).toBe('1.0.0')
	})
})
