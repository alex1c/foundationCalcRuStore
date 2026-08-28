"""
Prepare RuStore release artifacts from the approved icon master.

Source of truth: assets/icon_gpt.png (do not redraw).
"""
from __future__ import annotations

import hashlib
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / 'assets' / 'icon_gpt.png'
OUT_DIR = ROOT / 'release-artifacts' / 'rustore'
ICON_512 = OUT_DIR / 'icon-512.png'


def sha256_file(path: Path) -> str:
	digest = hashlib.sha256()
	with path.open('rb') as handle:
		for chunk in iter(lambda: handle.read(1024 * 1024), b''):
			digest.update(chunk)
	return digest.hexdigest()


def average_hash(path: Path, size: int = 16) -> int:
	"""Simple average hash for visual sameness checks."""
	image = Image.open(path).convert('L').resize((size, size), Image.Resampling.LANCZOS)
	pixels = list(image.getdata())
	avg = sum(pixels) / len(pixels)
	bits = 0
	for index, value in enumerate(pixels):
		if value >= avg:
			bits |= 1 << index
	return bits


def hamming(a: int, b: int) -> int:
	return (a ^ b).bit_count()


def main() -> int:
	if not MASTER.exists():
		print(f'Missing master icon: {MASTER}', file=sys.stderr)
		return 1

	OUT_DIR.mkdir(parents=True, exist_ok=True)

	master = Image.open(MASTER).convert('RGBA')
	master_512 = master.resize((512, 512), Image.Resampling.LANCZOS)
	master_512.save(ICON_512, format='PNG', optimize=True)

	report = {
		'master': str(MASTER.relative_to(ROOT)),
		'master_sha256': sha256_file(MASTER),
		'master_size': master.size,
		'rustore_icon': str(ICON_512.relative_to(ROOT)),
		'rustore_icon_sha256': sha256_file(ICON_512),
	}

	for label, path in [
		('expo_icon', ROOT / 'assets' / 'icon.png'),
		('adaptive_foreground', ROOT / 'assets' / 'android-icon-foreground.png'),
	]:
		if path.exists():
			report[f'{label}_ahash_hamming_vs_master'] = hamming(
				average_hash(MASTER),
				average_hash(path),
			)

	(OUT_DIR / 'icon-manifest.json').write_text(
		json.dumps(report, indent=2, ensure_ascii=False) + '\n',
		encoding='utf-8',
	)

	shutil.copyfile(
		ROOT / 'docs' / 'privacy.html',
		OUT_DIR / 'privacy-url.txt',
	)
	# privacy-url.txt should be URL only for console paste
	(OUT_DIR / 'privacy-url.txt').write_text(
		'https://alex1c.github.io/foundationCalcRuStore/privacy.html\n',
		encoding='utf-8',
	)

	print(json.dumps(report, indent=2, ensure_ascii=False))
	return 0


if __name__ == '__main__':
	raise SystemExit(main())
