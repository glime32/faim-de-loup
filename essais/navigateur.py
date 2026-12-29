"""Une partie entière : la vraie page de la télé, de vraies pages de téléphone, les vrais relais. Sur le PC fixe, sans écran.
  CHROMIUM=… python essais/navigateur.py SORTIE [JOUEURS] [direct|levee] [NUITS]     arrêtée après deux nuits, sauf avis contraire
  PAGE=https://… : les téléphones ouvrent la page en ligne au lieu de celle d'ici.
Prend une photo de chaque moment, vérifie que rien ne déborde, qu'aucune page ne signale d'erreur, et que la nuit
tous les téléphones ont le même écran."""
import functools, http.server, io, json, os, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat

R = Path(__file__).resolve().parent.parent
OUT, N, VOTE = Path(sys.argv[1]), int((sys.argv + ["", "", "8"])[2] or 8) if len(sys.argv) > 2 else 8, sys.argv[3] if len(sys.argv) > 3 else "direct"
NUITS = int(sys.argv[4]) if len(sys.argv) > 4 else 2
OUT.mkdir(parents=True, exist_ok=True)
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=str(R)))
threading.Thread(target=web.serve_forever, daemon=True).start()
ICI = f"http://127.0.0.1:{web.server_port}"
NOMS = ["Léa", "Tom", "Inès", "Karim", "Zoé", "Hugo", "Sacha", "Maximilien", "Noé", "Jade", "Ali", "Élodie"]
soucis = []
def dit(*a): print(*a, flush=True)

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--mute-audio"])
    def suivre(page, qui):
        page.on("pageerror", lambda e: (soucis.append(f"{qui} : {e}"), dit("ERREUR", qui, e)))
        page.on("console", lambda m: m.type == "error" and "ERR_" not in m.text and "404" not in m.text and (soucis.append(f"{qui} : {m.text}"), dit("CONSOLE", qui, m.text)))
    tv = nav.new_context(viewport={"width": 1920, "height": 1080}).new_page()
    suivre(tv, "télé")
    tv.goto(ICI + "/tele/index.html")
    tv.wait_for_function("() => typeof relie !== 'undefined' && relie", timeout=20000)
    code = tv.evaluate("salle.code")
    dit("salle", code)
    k = [0]
    def photo(nom, tels=()):
        k[0] += 1
        tv.screenshot(path=str(OUT / f"{k[0]:02}-{nom}.png"))
        for t in tels: T[t].screenshot(path=str(OUT / f"{k[0]:02}-{nom}-tel{t}.png"))
    tv.context.set_default_timeout(9000)
    T = []
    photo("vide")
    for i in range(N):
        t = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
        t.context.set_default_timeout(9000)
        suivre(t, NOMS[i])
        t.goto(f"{os.environ.get('PAGE') or ICI}/index.html#{code}")
        t.fill("#nom", NOMS[i])
        t.click(f'.habits button >> nth={i}')
        if i == 0: t.screenshot(path=str(OUT / "00-entree.png"))
        t.click('[data-a="entrer"]')
        T.append(t)
    for t in T: t.wait_for_selector(".gens", timeout=20000)
    tv.wait_for_function(f"() => v && v.joueurs.length === {N}", timeout=15000)
    if VOTE == "levee": T[0].click('[data-a="vote-regle"] >> nth=1')
    tv.wait_for_timeout(1800)
    photo("salon", (0, 1))
    S = lambda: tv.evaluate("JSON.parse(JSON.stringify(partie.etat))")
    def attendre(*phases, s=60): tv.wait_for_function(f"() => v && {json.dumps(phases)}.includes(v.phase)", timeout=s * 1000)
    def presser(ms=300): tv.evaluate(f"() => {{ if (partie.etat.fin) partie.etat.fin = Date.now() + {ms}; }}")
    def calme(ms): tv.wait_for_timeout(ms)
    def deborde(page, qui):
        d = page.evaluate("""() => [...document.querySelectorAll('button, p, h1, h2, li, .nom, .voix')].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === 'hidden') return false; let q = e; while (q) { const s = getComputedStyle(q); if (s.opacity === '0' || s.visibility === 'hidden') return false; q = q.parentElement; } return r.left < -2 || r.right > innerWidth + 2 || e.scrollWidth > e.clientWidth + 3 && c.display !== 'inline'; }).map(e => e.tagName + '.' + e.className + ' ' + e.textContent.slice(0, 40)).slice(0, 5)""")
        if d: soucis.append(f"déborde, {qui} : {d}"); dit("DÉBORDE", qui, d)
    deborde(tv, "salon"); deborde(T[0], "salon tel"); deborde(T[1], "salon tel")
    tv.evaluate("document.activeElement.id === 'lancer' || document.getElementById('lancer').focus()")
    tv.keyboard.press("Enter")
    tv.keyboard.press("ArrowRight")
    calme(700)
    photo("conteurs")
    deborde(tv, "conteurs")
    tv.keyboard.press("Enter")
    attendre("cartes")
    calme(3300)
    photo("cartes", (0,))
    e = S()
    dit("rôles", {j["nom"]: j["role"] for j in e["joueurs"]}, "couple", [j["nom"] for j in e["joueurs"] if j["lie"] is not None])
    qui = lambda r: next((i for i, j in enumerate(S()["joueurs"]) if j["role"] == r and j["vivant"]), None)

    def egaux(nom, places):
        """Les écrans de tous les vivants, côte à côte : mêmes boutons aux mêmes places, même lumière, même allure de loin."""
        l, cadres = [], set()
        for i in places:
            l.append(Image.open(io.BytesIO(T[i].screenshot())).convert("L"))
            cadres.add(T[i].evaluate("JSON.stringify([...document.querySelectorAll('#app > *, #app button')].map(b => { const c = b.getBoundingClientRect(); return [c.x, c.y, c.width, c.height].map(Math.round) }))"))
        lum = [ImageStat.Stat(x).mean[0] for x in l]
        loin = [x.resize((26, 56), Image.Resampling.BOX) for x in l]
        pire = max(ImageStat.Stat(ImageChops.difference(a, b)).extrema[0][1] for a in loin for b in loin)
        ok = len(cadres) == 1 and max(lum) - min(lum) < 1
        dit(f"{'ok  ' if ok else 'NON '} {nom} : {len(cadres)} disposition(s), lumière {min(lum):.1f} à {max(lum):.1f} sur 255, écart de loin {pire} sur 255")
        if not ok: soucis.append(f"écrans différents, {nom}")
    def tenir(i, oui):
        b = T[i].locator("[data-secret]").bounding_box()
        T[i].mouse.move(b["x"] + 60, b["y"] + 60)
        T[i].mouse.down() if oui else T[i].mouse.up()
    egaux("carte cachée", range(N))
    for i in range(N): tenir(i, True)
    calme(150)
    egaux("carte tenue", range(N))
    special = [i for i in (qui("loup"), qui("voyante"), qui("sorciere"), qui("allumeur"), qui("villageois")) if i is not None]
    for i in special[:4]: T[i].screenshot(path=str(OUT / f"cartes-{S()['joueurs'][i]['role']}.png"))
    for i in range(N): tenir(i, False)
    calme(200)
    for t in T: t.click('[data-a="pret"]')

    import random
    r = random.Random(4)
    nuit = 0
    while True:
        attendre("choix", "fin")
        if S()["phase"] == "fin": break
        if nuit == NUITS: tv.evaluate("commander({ type: 'arreter' }), 1"); break
        nuit += 1
        for t in T: t.wait_for_function("() => v && m && m.n === v.n", timeout=9000)
        e = S(); viv = [i for i, j in enumerate(e["joueurs"]) if j["vivant"]]; morts = [i for i in range(N) if i not in viv]
        calme(1500)
        if nuit < 3: photo(f"nuit{nuit}-tombe", special[:1] + morts[:1])
        for i in viv:
            j = e["joueurs"][i]; l = [q for q in viv if q != i and not (j["role"] == "loup" and e["joueurs"][q]["role"] == "loup")]
            # l'allumeur éclaire un loup si le vote est en direct, un humain sinon : les deux ombres sont vues
            if j["role"] == "allumeur": l = [q for q in l if (e["joueurs"][q]["role"] == "loup") == (VOTE == "direct")] or l
            T[i].click(f'.grille button[data-v="{r.choice(l)}"]')
        calme(1500 if nuit < 3 else 300)
        if nuit < 3: egaux(f"nuit {nuit}, premier choix", viv); photo(f"nuit{nuit}-loup", special)
        if morts and nuit < 4:
            T[morts[0]].click('[data-a="bruit"] >> nth=0'); T[morts[0]].click('[data-a="pari"] >> nth=1') if T[morts[0]].locator('[data-a="pari"]:not([disabled])').count() > 1 else None
            calme(4200); photo(f"nuit{nuit}-fantome", morts[:1])
        deborde(T[viv[0]], "nuit")
        presser()
        attendre("decision")
        for i in viv: T[i].wait_for_selector(".trois", timeout=9000)
        for i in viv: T[i].click(f'.trois button >> nth={ {"sorciere": 0, "allumeur": 1}.get(e["joueurs"][i]["role"], r.randrange(3)) }')
        calme(700)
        if nuit < 3: egaux(f"nuit {nuit}, second choix", viv); photo(f"nuit{nuit}-decision", special)
        presser()
        attendre("aube")
        e = S()
        if e["ombre"]:
            calme(1500); photo(f"aube{nuit}-volets"); calme(3000); photo(f"aube{nuit}-ombre", [i for i in viv if e["joueurs"][i]["role"] == "allumeur"]); calme(4500)
        calme(2600); photo(f"aube{nuit}")
        if e["morts"]:
            calme(6400); photo(f"aube{nuit}-carte"); calme(3700); photo(f"aube{nuit}-chute")
        presser()
        def tirs():
            attendre("tir", "debat", "choix", "fin", "depart")
            while S()["phase"] in ("tir", "depart"):
                if S()["phase"] == "tir":
                    q = S()["tireur"]; T[q].wait_for_selector(".grille", timeout=9000); calme(600); photo("tir", (q,))
                    T[q].click(f'.grille button:not([disabled]) >> nth=0'); T[q].click('[data-a="tirer"]')
                    attendre("depart"); calme(4800); photo("tir-carte")
                presser(); calme(700)
                attendre("tir", "debat", "choix", "fin")
        tirs()
        if S()["phase"] == "fin": break
        attendre("debat")
        e = S(); viv = [i for i, j in enumerate(e["joueurs"]) if j["vivant"]]
        for i in viv: T[i].wait_for_selector('[data-a="pret"]', timeout=9000)
        for i in viv[: len(viv) // 2]: T[i].click('[data-a="pret"]')
        calme(1200)
        if nuit < 3: photo(f"debat{nuit}", (viv[0], viv[-1])); egaux(f"débat {nuit}", [i for i in viv[1 : len(viv) // 2]]) if len(viv) > 4 else None
        if nuit == 1:
            tv.keyboard.press("Enter"); calme(700); photo("pause"); tv.keyboard.press("Enter"); tv.keyboard.press("Escape"); calme(400); photo("arreter"); tv.keyboard.press("Enter"); calme(400)
            assert S()["pause"] is None
        for i in viv[len(viv) // 2 :]: T[i].click('[data-a="pret"]')
        attendre("vote")
        calme(700)
        if VOTE == "direct":
            cible = r.choice([q for q in viv if e["joueurs"][q]["role"] != "loup"] if nuit == 1 else viv)
            for i in viv:
                T[i].wait_for_selector(".grille", timeout=9000)
                T[i].click(f'.grille button[data-v="{cible if i != cible and r.random() < .7 else r.choice([q for q in viv if q != i])}"]')
                calme(120)
            calme(900)
            if nuit < 3: photo(f"vote{nuit}", (viv[0],))
            presser()
        else:
            if nuit < 3: photo(f"levee{nuit}", (0, viv[-1]))
            for _ in range(2): tv.keyboard.press("ArrowRight")
            calme(400)
            if nuit < 3: photo(f"levee{nuit}-vise")
            tv.keyboard.press("Enter")
        attendre("verdict")
        calme(1500); photo(f"verdict{nuit}") if nuit < 3 else None
        if S()["morts"]: calme(6300); photo(f"verdict{nuit}-carte"); calme(1700)
        presser()
        attendre("tir", "depart", "choix", "fin"); tirs()
    for t in T: t.wait_for_selector(".cartes", timeout=9000)
    calme(2600)
    photo("fin", (0, 1))
    deborde(tv, "fin")
    dit("fin :", tv.evaluate("v.gagnant"), "en", nuit, "nuits")
    nav.close()
dit("aucun souci" if not soucis else f"{len(soucis)} soucis : " + " | ".join(soucis))
