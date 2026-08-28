import type { ConfigContext, ExpoConfig } from 'expo/config'

/**
 * Expo app config — Continuous Native Generation entry.
 *
 * Created from ForestMusic Calculator Foundation 1.0.0.
 * See docs/APP_IDENTITY_CHECKLIST.md:
 * launcher icon ≠ adaptive icon ≠ splash ≠ RuStore store icon.
 *
 * Production / RuStore:
 *   APP_VARIANT=production
 *   npm run prebuild:android:production
 */
export default ({ config }: ConfigContext): ExpoConfig => {
	const isProduction = process.env.APP_VARIANT === 'production'

	const plugins: NonNullable<ExpoConfig['plugins']> = [
		'expo-router',
		'expo-sqlite',
		[
			'expo-splash-screen',
			{
				backgroundColor: '#F4F7F5',
				image: './assets/splash-icon.png',
				imageWidth: 200,
				resizeMode: 'contain',
			},
		],
		'expo-sharing',
	]

	/*
	 * expo-dev-client injects the floating "Tools" Dev Menu in debug builds.
	 * Production APP_VARIANT omits the plugin and react-native.config.js
	 * disables expo-dev-* autolinking so RuStore builds never show Tools.
	 */
	if (!isProduction) {
		plugins.splice(1, 0, 'expo-dev-client')
	}

	return {
		...config,
		name: 'Калькулятор фундамента',
		slug: 'foundation-calculator',
		version: '1.0.0',
		orientation: 'portrait',
		icon: './assets/icon.png',
		userInterfaceStyle: 'light',
		scheme: 'foundation-calculator',
		experiments: {
			typedRoutes: true,
		},
		ios: {
			supportsTablet: true,
			bundleIdentifier: 'com.calculatorplatform.foundation',
		},
		android: {
			package: 'com.calculatorplatform.foundation',
			versionCode: 1,
			adaptiveIcon: {
				backgroundColor: '#FFFFFF',
				foregroundImage: './assets/android-icon-foreground.png',
				backgroundImage: './assets/android-icon-background.png',
			},
			predictiveBackGestureEnabled: false,
			/*
			 * Expo CNG + debug overlays inject SYSTEM_ALERT_WINDOW.
			 * Block it in production so RuStore AAB does not declare it.
			 */
			...(isProduction
				? {
						blockedPermissions: [
							'android.permission.SYSTEM_ALERT_WINDOW',
							'android.permission.READ_EXTERNAL_STORAGE',
							'android.permission.WRITE_EXTERNAL_STORAGE',
						],
					}
				: {}),
		},
		plugins,
		extra: {
			appVariant: isProduction ? 'production' : 'development',
			foundationVersion: '1.0.0',
		},
	}
}
