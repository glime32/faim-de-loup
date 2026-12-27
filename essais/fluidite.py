"""Images par seconde de la vraie page de la télé, partie jouée sans téléphone. Lancé par petit-coeur.sh.
  JOUEURS=8 (variable), COUTS=1 pour éteindre un élément à la fois."""
import functools, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright
R = sys.argv[1]
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Muet, directory=R))
threading.Thread(target=web.serve_forever, daemon=True).start()
COEUR, GROUPE, N = os.environ.get("COEUR"), os.environ.get("GROUPE"), int(os.environ.get("JOUEURS", 8))
hz = []
def ecouter():
    f = open(f"/sys/devices/system/cpu/cpu{COEUR}/cpufreq/scaling_cur_freq")
    while True: f.seek(0); hz.append(int(f.read()) / 1000); time.sleep(.1)
consomme = lambda: int(open("/sys/fs/cgroup" + open(GROUPE).read().strip() + "/cpu.stat").readline().split()[1]) / 1e6 if GROUPE else 0
if COEUR: threading.Thread(target=ecouter, daemon=True).start()
JEU = """n => { for (let i = 0; i < n; i++) partie.demander('essai' + i, { type: 'entrer', nom: ['Léa','Tom','Inès','Karim','Zoé','Hugo','Sacha','Noé','Jade','Ali','Élodie','Max'][i], habit: i }); }"""
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--mute-audio"] + os.environ.get("DRAPEAUX", "").split())
    page = nav.new_page(viewport={"width": 1920, "height": 1080})
    page.on("pageerror", lambda e: print("ERREUR", e, flush=True))
    t0 = time.time()
    page.goto(f"http://127.0.0.1:{web.server_port}/tele/index.html")
    page.wait_for_function("() => typeof v !== 'undefined' && v", timeout=60000)
    print(f"page prête en {time.time() - t0:.1f} s", flush=True)
    page.wait_for_timeout(5000)
    page.evaluate(JEU, N)
    page.wait_for_timeout(2500)
    def mesurer(nom, geste, s, attente=0):
        if geste: page.evaluate("() => { " + geste + " }")
        if attente: page.wait_for_timeout(int(attente * 1000))
        nav.start_tracing(page=page, categories=["viz"])
        c, t, n = consomme(), time.time(), len(hz)
        page.wait_for_timeout(int(s * 1000))
        c, t, f = consomme() - c, time.time() - t, hz[n:]
        l = sorted(x["ts"] for x in json.loads(nav.stop_tracing())["traceEvents"] if x["name"] == "Display::DrawAndSwap")
        trous = [b - a for a, b in zip(l, l[1:])] or [0]
        print(f"  {nom:28} {len(trous) / max(1e-6, (l[-1] - l[0]) / 1e6) if len(l) > 1 else 0:5.1f} images/s   pire trou {max(trous) / 1000:4.0f} ms   {c / t * (sum(f) / len(f) if f else 0):4.0f} MHz utiles", flush=True)
    FIN = "partie.etat.fin = 1; partie.tic();"
    VIV = "const l = partie.etat.joueurs, viv = l.flatMap((j, p) => j.vivant ? [p] : []); "
    if os.environ.get("COUTS"):
        page.evaluate("() => { partie.commander({ type: 'lancer' }); " + FIN + " }")
        page.wait_for_timeout(9000)
        mesurer("nuit, loup parti", "", 3)
        for q in [".nuage", ".village", ".loin", "#gens", ".feu", "#jour"]:
            mesurer("nuit sans " + q, f"document.head.insertAdjacentHTML('beforeend', '<style class=x>{q}{{display:none!important}}</style>')", 3, .5)
            page.evaluate("document.querySelectorAll('.x').forEach(e => e.remove())")
        page.evaluate("() => { " + FIN + FIN + FIN + " }")
        page.wait_for_timeout(4000)
        mesurer("débat", "", 3)
        for q in ["#jour", "#sol", ".bras", "#haut", "#gens"]:
            mesurer("débat sans " + q, f"document.head.insertAdjacentHTML('beforeend', '<style class=x>{q}{{display:none!important}}</style>')", 3, .5)
            page.evaluate("document.querySelectorAll('.x').forEach(e => e.remove())")
        nav.close(); sys.exit()
    print(f"{N} joueurs")
    mesurer("salon", "", 3)
    mesurer("les cartes tombent", "partie.commander({ type: 'lancer' });", 4.5)
    mesurer("la nuit tombe", FIN, 3)
    mesurer("le loup passe, hurle, part", "", 6)
    mesurer("seconde moitié de la nuit", FIN, 5, 5)
    mesurer("le jour se lève", FIN, 3)
    mesurer("débat", FIN, 4, 2)
    mesurer("vote, douze changements", FIN + VIV + "viv.concat(viv).slice(0, 12).forEach((p, k) => setTimeout(() => partie.demander('essai' + p, { type: 'vote', n: partie.etat.n, p: viv.find(q => q !== p && (k + q) % 3 === 0) ?? viv.find(q => q !== p) }), 300 * k));", 4.5)
    mesurer("verdict, on se retourne", VIV + "for (const p of viv) partie.demander('essai' + p, { type: 'vote', n: partie.etat.n, p: p === viv[1] ? viv[0] : viv[1] }); " + FIN, 8)
    mesurer("la marionnette tombe", "", 3, 1.2)
    # une nuit de plus, où l'allumeur éclaire un loup
    page.wait_for_timeout(5000)
    page.evaluate("() => { while (!['choix', 'fin'].includes(partie.etat.phase)) { partie.etat.fin = 1; partie.tic(); } }")
    if N >= 8 and page.evaluate("partie.etat.phase") == "choix":
        page.evaluate("() => { const l = partie.etat.joueurs, a = l.findIndex(j => j.role === 'allumeur'); if (!l[a].vivant) l[a].vivant = true; partie.demander('essai' + a, { type: 'choix', n: partie.etat.n, p: l.findIndex(j => j.vivant && j.role === 'loup') }); " + FIN + " partie.demander('essai' + a, { type: 'option', n: partie.etat.n, o: 1 }); }")
        page.wait_for_timeout(3000)
        mesurer("la fenêtre s'ouvre, l'ombre", FIN, 5)
        mesurer("elle se ferme, le jour se lève", "", 5, 2)
    print(f"  mémoire JavaScript : {page.evaluate('performance.memory.usedJSHeapSize') / 1e6:.1f} Mo", flush=True)
    nav.close()
