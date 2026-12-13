#!/usr/bin/env python3
"""Capture an 800x500 JPEG thumbnail of a live demo URL.
Usage: python3 tools/thumb.py <url> thumbnails/<slug>.jpg
Needs: pip install playwright pillow  (uses system Chrome/Chromium if found)
Each file is kept between about 20 and 60 KB.
"""
import io, os, shutil, sys
from playwright.sync_api import sync_playwright
from PIL import Image

def save_jpeg(im, out):
    best = None
    for q in (92, 86, 80, 74, 68, 62, 56, 50, 44):
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
        n = buf.tell()
        if best is None or abs(n - 40000) < abs(best[0] - 40000):
            best = (n, q, buf.getvalue())
        if 20000 <= n <= 60000:
            open(out, "wb").write(buf.getvalue())
            print("saved", out, n, "bytes", "q", q)
            return
    open(out, "wb").write(best[2])
    print("saved", out, best[0], "bytes", "q", best[1])

def capture(pairs):
    exe = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    args = ["--disable-dev-shm-usage", "--disable-gpu", "--no-sandbox"]
    with sync_playwright() as p:
        opts = {"args": args}
        if exe:
            opts["executable_path"] = exe
        b = p.chromium.launch(**opts)
        pg = b.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
        for url, out in pairs:
            pg.goto(url, wait_until="networkidle", timeout=60000)
            try:
                pg.wait_for_selector("h1", timeout=20000)
            except Exception:
                pass
            pg.wait_for_timeout(1500)
            for label in ("No thanks", "Not now", "Close"):
                try:
                    pg.get_by_text(label, exact=True).first.click(timeout=800)
                    pg.wait_for_timeout(400)
                    break
                except Exception:
                    pass
            try:
                pg.wait_for_function(
                    "() => [...document.images].some(i => i.naturalWidth > 200)",
                    timeout=12000,
                )
            except Exception:
                pass
            pg.wait_for_timeout(400)
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((800, 500), Image.LANCZOS)
            os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
            save_jpeg(im, out)
        b.close()

if __name__ == "__main__":
    capture([(sys.argv[1], sys.argv[2])])
