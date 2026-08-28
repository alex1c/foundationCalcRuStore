"""
Release smoke automation for Foundation Calculator (production release APK).

Uses adb UI dump + tap by content-desc. Saves screenshots to
release-artifacts/rustore/screenshots/smoke/.
"""
from __future__ import annotations

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ADB = Path(r'C:\Users\alex1\AppData\Local\Android\Sdk\platform-tools\adb.exe')
PACKAGE = 'com.calculatorplatform.foundation'
OUT = Path(__file__).resolve().parents[1] / 'release-artifacts' / 'rustore' / 'screenshots' / 'smoke'
DUMP = Path('/sdcard/window_dump.xml')


def adb(*args: str) -> str:
	result = subprocess.run(
		[ADB, *args],
		capture_output=True,
		text=True,
		check=False,
	)
	return (result.stdout or '') + (result.stderr or '')


def screenshot(name: str) -> Path:
	OUT.mkdir(parents=True, exist_ok=True)
	path = OUT / f'{name}.png'
	subprocess.run([ADB, 'exec-out', 'screencap', '-p'], stdout=path.open('wb'), check=True)
	return path


def dump_ui() -> ET.Element:
	adb('shell', 'uiautomator', 'dump', '/sdcard/window_dump.xml')
	time.sleep(0.4)
	xml_text = adb('shell', 'cat', '/sdcard/window_dump.xml')
	start = xml_text.find('<?xml')
	if start == -1:
		start = xml_text.find('<hierarchy')
	if start == -1:
		raise RuntimeError(f'UI dump failed: {xml_text[:200]!r}')
	return ET.fromstring(xml_text[start:])


def find_bounds(root: ET.Element, pattern: str) -> tuple[int, int] | None:
	regex = re.compile(pattern, re.I)
	for node in root.iter('node'):
		text = (node.attrib.get('text') or '') + (node.attrib.get('content-desc') or '')
		if regex.search(text):
			bounds = node.attrib.get('bounds', '')
			match = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', bounds)
			if not match:
				continue
			x1, y1, x2, y2 = map(int, match.groups())
			return ((x1 + x2) // 2, (y1 + y2) // 2)
	return None


def tap(x: int, y: int) -> None:
	adb('shell', 'input', 'tap', str(x), str(y))


def type_text(value: str) -> None:
	for ch in value:
		if ch == '.':
			adb('shell', 'input', 'text', '%s')
		elif ch == ' ':
			adb('shell', 'input', 'keyevent', '62')
		else:
			adb('shell', 'input', 'text', ch)


def launch() -> None:
	adb('shell', 'am', 'force-stop', PACKAGE)
	adb(
		'shell',
		'monkey',
		'-p',
		PACKAGE,
		'-c',
		'android.intent.category.LAUNCHER',
		'1',
	)
	time.sleep(3)


def main() -> int:
	if not ADB.exists():
		print('adb not found', file=sys.stderr)
		return 1

	launch()
	screenshot('01-launch')
	root = dump_ui()

	strip = find_bounds(root, r'Ленточный фундамент')
	if strip:
		tap(*strip)
		time.sleep(2)

	screenshot('02-strip-input')
	root = dump_ui()

	# Tap total length field and enter 36
	length = find_bounds(root, r'Общая длина ленты|total length')
	if length:
		tap(*length)
		time.sleep(0.5)
		type_text('36')

	for label, value in [
		(r'Ширина ленты', '400'),
		(r'Высота', '1500'),
	]:
		root = dump_ui()
		field = find_bounds(root, label)
		if field:
			tap(*field)
			time.sleep(0.3)
			type_text(value)

	# Reserve 10%
	root = dump_ui()
	reserve = find_bounds(root, r'10%')
	if reserve:
		tap(*reserve)

	root = dump_ui()
	calc = find_bounds(root, r'Рассчитать|Calculate')
	if calc:
		tap(*calc)
		time.sleep(2)

	screenshot('03-strip-result')
	root = dump_ui()
	text_blob = ' '.join(
		(node.attrib.get('text') or '') + (node.attrib.get('content-desc') or '')
		for node in root.iter('node')
	)
	ok_volume = '23.76' in text_blob or '23,76' in text_blob
	print(f'volume_fixture_ok={ok_volume}')
	print(f'ui_text_sample={text_blob[:500]}')

	# History navigation
	root = dump_ui()
	back = find_bounds(root, r'Назад|Back')
	if back:
		tap(*back)
		time.sleep(1)
	root = dump_ui()
	history = find_bounds(root, r'Расчёты|History')
	if history:
		tap(*history)
		time.sleep(2)
	screenshot('04-history')

	print('smoke_complete')
	return 0 if ok_volume else 2


if __name__ == '__main__':
	raise SystemExit(main())
