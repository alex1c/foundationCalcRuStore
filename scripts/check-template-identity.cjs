/**
 * Fails when obvious ForestMusic template identity placeholders remain.
 *
 * Real calculator apps should change package/slug/display name before release.
 * Stub product names are allowed only while FOUNDATION_STUB=1 (default in template CI).
 *
 * Usage:
 *   node scripts/check-template-identity.cjs
 *   FOUNDATION_RELEASE_CHECK=1 node scripts/check-template-identity.cjs
 */
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const releaseCheck = process.env.FOUNDATION_RELEASE_CHECK === '1'

const forbiddenAlways = [
	'com.calculatorplatform.wallpaper',
	'com.calculatorplatform.tile',
	'wallpaper-calculator',
	'wallpaperAppRustore',
	'ceramicTilesAppRuStore',
]

const forbiddenOnRelease = [
	'com.calculatorplatform.template',
	'forestmusic-calculator-template',
	'Тестовый калькулятор',
	'REPLACE_ME',
	'your-dev-appmetrica-key',
]

function read(rel) {
	return fs.readFileSync(path.join(root, rel), 'utf8')
}

const targets = [
	'app.config.ts',
	'app.json',
	'src/config/app-config.ts',
	'package.json',
]

const releaseTargets = [
	...targets,
	'src/i18n/locales/ru.ts',
	'src/i18n/locales/en.ts',
	'docs/APP_IDENTITY_CHECKLIST.md',
	'docs/PRIVACY_POLICY_RU.md',
	'docs/PRIVACY_POLICY_EN.md',
	'docs/RUSTORE_LISTING.md',
	'docs/RUSTORE_RELEASE.md',
]

let failed = false

for (const file of releaseCheck ? releaseTargets : targets) {
	const text = read(file)
	// The product config intentionally exports the deny-list itself. Do not
	// mistake those guard constants for unresolved product configuration.
	const releaseText =
		file === 'src/config/app-config.ts'
			? text.replace(
					/export const TEMPLATE_IDENTITY_PLACEHOLDERS = \[[\s\S]*?\] as const/,
					'',
				)
			: text
	for (const needle of forbiddenAlways) {
		if (text.includes(needle)) {
			console.error(`[identity] ${file} still contains source-app id: ${needle}`)
			failed = true
		}
	}
	if (releaseCheck) {
		for (const needle of forbiddenOnRelease) {
			if (releaseText.includes(needle)) {
				console.error(
					`[identity] release check: ${file} still contains template placeholder: ${needle}`,
				)
				failed = true
			}
		}
	}
}

if (failed) {
	process.exit(1)
}

console.log(
	releaseCheck
		? '[identity] release identity check passed'
		: '[identity] template identity check passed (placeholders allowed until FOUNDATION_RELEASE_CHECK=1)',
)
