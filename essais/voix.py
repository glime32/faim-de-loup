"""Les voix du narrateur : chacune a toutes ses phrases, seule celle qui est choisie se charge, et la télé s'en souvient.   CHROMIUM=… python essais/voix.py"""
import functools, http.server, json, os, re, subprocess, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

R = Path(__file__).resolve().parent.parent
VOIX = re.findall(r'(\w+): "', re.search(r"const VOIX = {(.*?)}", (R / "jeu/phrases.js").read_text("utf8"))[1])
P = json.loads(subprocess.run(["node", "-p", "JSON.stringify(require('./jeu/phrases.js'))"], cwd=R, check=True, capture_output=True, text=True).stdout)
soucis = []
for v in VOIX:
    la, voulues = {f.stem for f in (R / f"tele/voix/{v}").glob("*.mp3")}, {f"{k}-{i}" for k, l in P.items() for i in range(len(l))}
    if la != voulues: soucis.append(f"{v} : {len(voulues - la)} phrases absentes, {len(la - voulues)} en trop")
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(R)))
threading.Thread(target=web.serve_forever, daemon=True).start()
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--mute-audio", "--autoplay-policy=no-user-gesture-required"])
    tv, lus = nav.new_page(viewport={"width": 1920, "height": 1080}), []
    tv.on("pageerror", lambda e: soucis.append(str(e)))
    tv.on("request", lambda r: "/voix/" in r.url and lus.append(r.url.split("/voix/")[1]))
    # tant qu'une phrase n'est pas enregistrée, un bruit la remplace
    tv.route("**/tele/voix/**", lambda r: r.fulfill(path=f) if (f := R / r.request.url.split("/", 3)[3]).exists() else r.fulfill(path=R / "tele/bruits/coups.mp3"))
    def ouvrir():
        lus.clear()
        tv.goto(f"http://127.0.0.1:{web.server_port}/tele/index.html")
        tv.wait_for_function("() => typeof v !== 'undefined' && v && Son.faits.vent", timeout=20000)
        tv.wait_for_timeout(5500)
    def seulement(v, quoi):
        if not lus or any(not l.startswith(v + "/") for l in lus): soucis.append(f"{quoi} : {lus}")
    ouvrir()
    seulement(VOIX[0], "au départ")
    lus.clear()
    # d'une voix à l'autre, vite : la dernière seule parle
    dits = tv.evaluate("""async l => {
        const dits = [], vrai = Decor.dire; Decor.dire = (...a) => { dits.push(Son.conteur); vrai(...a); };
        for (const v of l) Son.essayer(v);
        await new Promise(ok => setTimeout(ok, 1500));
        return dits; }""", VOIX)
    if dits != [VOIX[-1]]: soucis.append(f"en passant vite : {dits}")
    lus.clear(); tv.evaluate("Son.choisir('personne'), Son.dire('vote')"); tv.wait_for_timeout(600)
    seulement(VOIX[-1], "après le choix")
    ouvrir()
    seulement(VOIX[-1], "le lendemain")
    # le menu, à la télécommande
    def touche(k): tv.keyboard.press(k); tv.wait_for_timeout(250)
    def voulu(quoi, js, attendu):
        if (r := tv.evaluate(js)) != attendu: soucis.append(f"{quoi} : {r} au lieu de {attendu}")
    MENU = "[!document.getElementById('conteurs').hidden, document.activeElement.dataset.v || document.activeElement.id, Son.conteur, v.phase].join()"
    entrer = "for (let i = 0; i < 5; i++) partie.demander('e' + i, { type: 'entrer', nom: 'J' + i, habit: i })"
    tv.evaluate(entrer); tv.wait_for_timeout(300)
    touche("Enter"); voulu("ouvert sur la voix gardée", MENU, f"true,{VOIX[-1]},{VOIX[-1]},salon")
    touche("ArrowLeft"); voulu("flèche", MENU, f"true,{VOIX[-2]},{VOIX[-2]},salon")
    voulu("la phrase s'affiche", "document.getElementById('dit').textContent === PHRASES.nuit[0]", True)
    touche("Escape"); voulu("retour", MENU, f"false,lancer,{VOIX[-1]},salon")
    tv.keyboard.down("Enter"); tv.keyboard.down("Enter"); tv.keyboard.up("Enter"); tv.wait_for_timeout(250)
    voulu("OK gardé appuyé", MENU, f"true,{VOIX[-1]},{VOIX[-1]},salon")
    for _ in VOIX: touche("ArrowLeft")
    touche("Enter"); voulu("lancée", MENU, f"false,,{VOIX[0]},cartes")
    tv.wait_for_timeout(700)
    voulu("le narrateur commence", "document.getElementById('dit').textContent", P["depart"][0].replace(" :", "\u00a0:"))
    tv.evaluate("commander({ type: 'arreter' }), commander({ type: 'salon' }), 1"); tv.wait_for_timeout(300)
    touche("Enter"); tv.evaluate("partie.demander('e0', { type: 'lancer', n: partie.etat.n }), 1"); tv.wait_for_timeout(300)
    voulu("lancée d'un téléphone", MENU, f"false,,{VOIX[0]},cartes")
    nav.close()
print("voix :", soucis or f"{len(VOIX)} voix entières, une seule chargée, le choix est gardé")
