"""Capture RuStore screenshots from release APK via adb (UTF-8 safe)."""
from __future__ import annotations

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ADB = Path(r'C:\Users\alex1\AppData\Local\Android\Sdk\platform-tools\adb.exe')
PACKAGE = 'com.calculatorplatform.foundation'
OUT = Path(__file__).resolve().parents[1] / 'release-artifacts' / 'rustore' / 'screenshots'


def adb(*args: str) -> bytes:
	return subprocess.check_output([ADB, *args])


def adb_text(*args: str) -> str:
	return adb(*args).decode('utf-8', errors='replace')


def shot(name: str) -> None:
	OUT.mkdir(parents=True, exist_ok=True)
	data = adb('exec-out', 'screencap', '-p')
	(OUT / f'{name}.png').write_bytes(data)


def dump() -> ET.Element:
	adb_text('shell', 'uiautomator', 'dump', '/sdcard/w.xml')
	time.sleep(0.3)
	xml = adb_text('shell', 'cat', '/sdcard/w.xml')
	start = xml.find('<?xml')
	return ET.fromstring(xml[start:])


def tap_center(bounds: str) -> None:
	match = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', bounds)
	if not match:
		return
	x1, y1, x2, y2 = map(int, match.groups())
	subprocess.run(
		[ADB, 'shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2)],
		check=False,
	)


def find_node(root: ET.Element, needle: str) -> ET.Element | None:
	for node in root.iter('node'):
		blob = (node.attrib.get('text') or '') + (node.attrib.get('content-desc') or '')
		if needle in blob:
			return node
	return None


def launch() -> None:
	subprocess.run([ADB, 'shell', 'am', 'force-stop', PACKAGE], check=False)
	subprocess.run(
		[ADB, 'shell', 'monkey', '-p', PACKAGE, '-c', 'android.intent.category.LAUNCHER', '1'],
		check=False,
	)
	time.sleep(3)


def main() -> int:
	launch()
	shot('01-home')
	root = dump()
	strip = find_node(root, 'Ленточный фундамент')
	if strip is not None:
		tap_center(strip.attrib['bounds'])
		time.sleep(2)

	# Prefill strip fixture via focused fields
	root = dump()
	for label, value in [
		('Общая длина ленты', '36'),
		('Ширина ленты', '400'),
		('Высота / глубина', '1500'),
	]:
		field = find_node(root, label)
		if field is None:
			continue
		tap_center(field.attrib['bounds'])
		time.sleep(0.2)
		subprocess.run([ADB, 'shell', 'input', 'keyevent', 'KEYCODE_MOVE_END'], check=False)
		for _ in range(8):
			subprocess.run([ADB, 'shell', 'input', 'keyevent', '67'], check=False)
		subprocess.run([ADB, 'shell', 'input', 'text', value], check=False)
		root = dump()

	for _ in range(3):
		subprocess.run([ADB, 'shell', 'input', 'swipe', '540', '2000', '540', '900', '300'], check=False)
		time.sleep(0.4)

	root = dump()
	reserve = find_node(root, '10%')
	if reserve is not None:
		tap_center(reserve.attrib['bounds'])
		time.sleep(0.3)

	for _ in range(4):
		subprocess.run([ADB, 'shell', 'input', 'swipe', '540', '2100', '540', '700', '250'], check=False)
		time.sleep(0.3)

	root = dump()
	calc = find_node(root, 'Рассчитать')
	if calc is not None:
		tap_center(calc.attrib['bounds'])
		time.sleep(2)

	shot('02-strip-input')
	shot('03-strip-result')

	root = dump()
	texts = [n.attrib.get('text', '') for n in root.iter('node') if n.attrib.get('text')]
	ok = any('23.76' in t or '23,76' in t for t in texts)
	print('volume_ok', ok)
	for t in texts:
		if '23' in t or '21.6' in t or '2.16' in t:
			print(t)

	# Settings about
	subprocess.run([ADB, 'shell', 'input', 'keyevent', '4'], check=False)
	time.sleep(1)
	subprocess.run([ADB, 'shell', 'input', 'keyevent', '4'], check=False)
	time.sleep(1)
	root = dump()
	settings = find_node(root, 'Настройки')
	if settings is not None:
		tap_center(settings.attrib['bounds'])
		time.sleep(2)
		for _ in range(3):
			subprocess.run([ADB, 'shell', 'input', 'swipe', '540', '2000', '540', '800', '300'], check=False)
			time.sleep(0.3)
		shot('08-settings-about')

	return 0 if ok else 2


if __name__ == '__main__':
	raise SystemExit(main())
