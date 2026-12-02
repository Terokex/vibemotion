#!/usr/bin/env python3
"""Download required Google Fonts (.ttf) into public/fonts/."""
import os
import re
import urllib.request
from pathlib import Path

FONTS_DIR = Path(__file__).resolve().parent.parent / "public" / "fonts"
FONTS_DIR.mkdir(parents=True, exist_ok=True)

# Map local filename -> Google Fonts CSS2 API family query
FONT_SPECS = {
    "Inter-Light.ttf": "Inter:wght@300",
    "Inter-Regular.ttf": "Inter:wght@400",
    "Inter-SemiBold.ttf": "Inter:wght@600",
    "PlayfairDisplay-Italic.ttf": "Playfair+Display:ital,wght@1,400",
    "SpaceMono-Regular.ttf": "Space+Mono:wght@400",
    "BebasNeue-Regular.ttf": "Bebas+Neue:wght@400",
    "DMSerifDisplay-Regular.ttf": "DM+Serif+Display:wght@400",
    "Caveat-Regular.ttf": "Caveat:wght@400",
    "Syne-ExtraBold.ttf": "Syne:wght@800",
    "Fraunces-Italic.ttf": "Fraunces:ital,wght@1,400",
    "ArchivoBlack-Regular.ttf": "Archivo+Black:wght@400",
    "CormorantGaramond-Italic.ttf": "Cormorant+Garamond:ital,wght@1,400",
}

# An empty/generic User-Agent causes Google Fonts CSS2 API to serve genuine .ttf files
HEADERS = {
    "User-Agent": "Mozilla/4.0"
}


def download_font(filename: str, family_query: str) -> bool:
    dest = FONTS_DIR / filename
    if dest.exists() and dest.stat().st_size > 4000:
        print(f"  [ok] {filename} already exists ({dest.stat().st_size} bytes)")
        return True

    css_url = f"https://fonts.googleapis.com/css2?family={family_query}&display=swap"
    req = urllib.request.Request(css_url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        css = resp.read().decode("utf-8")

    # Find TTF URL (prefer latin block or last url)
    urls = re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+\.ttf)\)", css)
    if not urls:
        urls = re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css)
    if not urls:
        print(f"  [FAIL] Could not find font URL for {filename} in CSS:\n{css[:300]}")
        return False

    font_url = urls[-1]
    req_font = urllib.request.Request(font_url, headers=HEADERS)
    with urllib.request.urlopen(req_font, timeout=30) as resp:
        data = resp.read()
    dest.write_bytes(data)
    print(f"  [downloaded] {filename} ({len(data)} bytes) from {font_url}")
    return True


def main() -> int:
    print(f"Downloading fonts to {FONTS_DIR}...")
    ok = True
    for filename, query in FONT_SPECS.items():
        try:
            if not download_font(filename, query):
                ok = False
        except Exception as e:
            print(f"  [ERROR] {filename}: {e}")
            ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
