#!/usr/bin/env python3
"""Capture an 800x500 JPEG thumbnail of a live demo URL.
Usage: python3 tools/thumb.py <url> thumbnails/<slug>.jpg
Needs: pip install playwright pillow  (uses system Chrome/Chromium if found)"""
import sys, io, shutil
from playwright.sync_api import sync_playwright
from PIL import Image

def capture(pairs):
    exe = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        for url, out in pairs:
            pg.goto(url, wait_until="networkidle", timeout=60000)
            pg.wait_for_timeout(1800)
            # close any newsletter / cookie popup so the thumbnail shows the real page
            for label in ("No thanks", "Not now", "Close"):
                try:
                    pg.get_by_text(label, exact=True).first.click(timeout=800)
                    pg.wait_for_timeout(500)
                    break
                except Exception:
                    pass
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((800, 500), Image.LANCZOS)
            im.save(out, "JPEG", quality=72, optimize=True, progressive=True)
            print("saved", out)
        b.close()

if __name__ == "__main__":
    capture([(sys.argv[1], sys.argv[2])])
