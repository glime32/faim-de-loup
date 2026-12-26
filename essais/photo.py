"""Photo d'une page : python photo.py LARGEUR HAUTEUR SORTIE.png PAGE[?suite] …"""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
    l = sys.argv[1:]
    while l:
        (w, h, out, url), l = l[:4], l[4:]
        page = nav.new_page(viewport={"width": int(w), "height": int(h)})
        page.on("pageerror", lambda e: print("ERREUR", e))
        f, _, q = url.partition("?")
        page.goto(Path(f).resolve().as_uri() + ("?" + q if q else "")); page.evaluate("document.fonts.ready"); page.wait_for_timeout(300)
        page.screenshot(path=out); page.close()
