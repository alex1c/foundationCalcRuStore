/**
 * One-shot helper to rewrite Android identity strings with UTF-8 Cyrillic.
 * Run: node scripts/fix-android-identity-strings.cjs
 */
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const appName = 'Калькулятор фундамента'

const stringsPath = path.join(
	root,
	'android/app/src/main/res/values/strings.xml',
)
fs.writeFileSync(
	stringsPath,
	`<resources>
  <string name="app_name">${appName}</string>
  <string name="expo_system_ui_user_interface_style" translatable="false">light</string>
  <string name="expo_splash_screen_resize_mode" translatable="false">contain</string>
  <string name="expo_splash_screen_status_bar_translucent" translatable="false">false</string>
</resources>
`,
	'utf8',
)

const settingsPath = path.join(root, 'android/settings.gradle')
let settings = fs.readFileSync(settingsPath, 'utf8')
settings = settings.replace(
	/rootProject\.name = '.*'/,
	`rootProject.name = '${appName}'`,
)
fs.writeFileSync(settingsPath, settings, 'utf8')

console.log('Android identity strings updated')
