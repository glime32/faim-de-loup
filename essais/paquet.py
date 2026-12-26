"""Le paquet, déballé comme sur la télé : tout s'y trouve, rien ne manque, la partie démarre.   python essais/paquet.py construit/FaimDeLoup.wgt SORTIE.png"""
import functools, http.server, os, sys, tempfile, threading, zipfile
from playwright.sync_api import sync_playwright
D = tempfile.mkdtemp(); zipfile.ZipFile(sys.argv[1]).extractall(D)
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=D))
threading.Thread(target=web.serve_forever, daemon=True).start()
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--mute-audio"]); page = nav.new_page(viewport={"width": 1920, "height": 1080}); soucis = []
    page.on("pageerror", lambda e: soucis.append(str(e)))
    page.on("response", lambda r: r.status >= 400 and "webapis" not in r.url and "/voix/" not in r.url and soucis.append(r.url))
    page.goto(f"http://127.0.0.1:{web.server_port}/index.html"); page.wait_for_function("() => typeof relie !== 'undefined' && relie && v", timeout=15000)
    page.evaluate("for (let i = 0; i < 7; i++) partie.demander('essai' + i, { type: 'entrer', nom: 'J' + i, habit: i + 4 })")
    page.evaluate("partie.commander({ type: 'lancer' }), partie.demander('tard', { type: 'entrer', nom: 'Tard' }), 1")
    page.wait_for_timeout(2500); page.screenshot(path=sys.argv[2])
    # la télé s'éteint en pleine partie : la fenêtre de reprise, puis la suite
    n = page.evaluate("v.n"); page.reload(); page.wait_for_selector("#fenetre-boutons button"); page.wait_for_timeout(600); page.screenshot(path=sys.argv[2].replace(".png", "-reprise.png"))
    page.keyboard.press("Enter"); page.wait_for_timeout(500)
    if page.evaluate("[v.n, v.pause, v.joueurs.length].join()") != f"{n},,8": soucis.append("reprise ratée : " + page.evaluate("[v.n, v.pause, v.joueurs.length].join()"))
    # une pause après une chute ne la rejoue pas, et la marionnette retournée ne change pas de côté
    page.evaluate("() => { const s = () => { partie.etat.fin = 1; partie.tic(); }; while (v.phase !== 'vote' && partie.etat.phase !== 'vote') s(); for (let p = 0; p < 7; p++) partie.demander('essai' + p, { type: 'vote', n: partie.etat.n, p: p === 6 ? 0 : 6 }); s(); }")
    page.wait_for_timeout(7600); avant = page.evaluate("document.querySelectorAll('.m')[6].style.cssText"); page.screenshot(path=sys.argv[2].replace(".png", "-verdict.png"))
    page.evaluate("partie.signe('essai2', false), partie.signe('essai2', true)"); page.wait_for_timeout(200)
    if page.evaluate("document.querySelectorAll('.m')[6].style.cssText") != avant: soucis.append("la marionnette a changé de côté")
    page.wait_for_timeout(4400); page.keyboard.press("Enter"); page.wait_for_timeout(300); page.keyboard.press("Enter"); page.wait_for_timeout(300)
    if not page.evaluate("document.querySelectorAll('.m')[6].classList.contains('parti')") or page.evaluate("document.getAnimations().filter(a => a.playState === 'running' && a.effect.target.className === 'tige' && !(a instanceof CSSTransition)).length"): soucis.append("la chute se rejoue après une pause")
    page.keyboard.press("Escape"); page.wait_for_timeout(300); page.keyboard.press("ArrowRight"); page.keyboard.press("Enter"); page.wait_for_timeout(400)
    if page.evaluate("v.phase + v.gagnant") != "finarret": soucis.append("arrêt raté")
    page.wait_for_timeout(1500); page.screenshot(path=sys.argv[2].replace(".png", "-fin.png"))
    print("paquet :", soucis or "tout y est, reprise et arrêt à la télécommande marchent"); nav.close()
