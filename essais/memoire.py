"""Douze parties de suite sur la page de la télé, sans la fermer : la mémoire et le nombre d'éléments ne doivent pas grimper.   python essais/memoire.py - [PARTIES]"""
import functools, http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(Path(__file__).resolve().parent.parent)))
threading.Thread(target=web.serve_forever, daemon=True).start()
PARTIE = """async n => { const au = l => l[Math.floor(Math.random() * l.length)], S = partie.etat; let pas = 0;
  if (!S.joueurs.length) for (let i = 0; i < n; i++) partie.demander('essai' + i, { type: 'entrer', nom: 'J' + i, habit: i });
  partie.commander({ type: 'lancer' });
  while (S.phase !== 'fin' && pas++ < 300) { const viv = S.joueurs.flatMap((j, p) => j.vivant ? [p] : []);
    S.joueurs.forEach((j, p) => { const type = { choix: j.vivant ? 'choix' : 'bruit', vote: 'vote', tir: 'tir', decision: 'option' }[S.phase]; if (type && S.phase !== 'fin') partie.demander('essai' + p, { type, n: S.n, p: au(viv), o: 1, b: 2 }); });
    await new Promise(ok => setTimeout(ok, 45)); if (S.phase !== 'fin') { S.fin = 1; partie.tic(); } await new Promise(ok => setTimeout(ok, 45)); }
  return S.gagnant; }"""
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--mute-audio", "--js-flags=--expose-gc", "--enable-precise-memory-info"]); page = nav.new_page(viewport={"width": 1920, "height": 1080})
    page.on("pageerror", lambda e: print("ERREUR", e, flush=True))
    page.goto(f"http://127.0.0.1:{web.server_port}/tele/index.html"); page.wait_for_function("() => typeof v !== 'undefined' && v"); page.wait_for_timeout(3000)
    for k in range(int(sys.argv[2]) if len(sys.argv) > 2 else 12):
        g = page.evaluate(PARTIE, 10)
        if k % 4 == 3 or k == 0:
            page.wait_for_timeout(3000); page.evaluate("gc()")
            print(f"partie {k + 1:2} ({g}) : {page.evaluate('performance.memory.usedJSHeapSize') / 1e6:.1f} Mo, {page.evaluate('document.querySelectorAll(`*`).length')} éléments, {page.evaluate('document.getAnimations().length')} animations, {page.evaluate('Decor.prevus')} minuteurs", flush=True)
    nav.close()
