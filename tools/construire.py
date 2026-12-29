#!/usr/bin/env python3
"""Fait construit/FaimDeLoup.wgt, le paquet à installer sur la télé.

Le QR Wi-Fi vient de ~/.config/tele-soiree/wifi.json ({"nom": …, "mdp": …}) s'il existe, jamais du dépôt.
"""
import json, re, zipfile
from pathlib import Path

R = Path(__file__).resolve().parent.parent
f = Path.home() / ".config/tele-soiree/wifi.json"
wifi = json.loads(f.read_text()) if f.exists() else None
page = (R / "tele/index.html").read_text("utf8")
if not wifi: page = page.replace('<script src="wifi.local.js"></script>\n', "")
appels = [a for a in re.findall(r'(?:src|href)="([^"$]+)"', page) if a != "wifi.local.js"]
contenu = {a.replace("../", ""): R / "tele" / a for a in appels}
for d in ("polices", "bruits", "voix"):
    for f in sorted((R / "tele" / d).rglob("*.*")): contenu[str(f.relative_to(R / "tele"))] = f
sortie = R / "construit/FaimDeLoup.wgt"
sortie.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(sortie, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("index.html", page.replace('="../', '="'))
    for nom in ("config.xml", "icon.png", "icon_16b9.png"): z.write(R / nom, nom)
    for nom, f in contenu.items(): z.write(f, nom)
    if wifi: z.writestr("wifi.local.js", "window.WIFI_LOCAL = " + json.dumps({"nom": wifi["nom"], "cle": wifi["mdp"]}) + ";\n")
voix = sum(n.startswith("voix/") for n in contenu)
print(sortie, sortie.stat().st_size // 1024, "Ko,", f"{voix} phrases enregistrées," if voix else "aucune voix, texte seulement,", "Wi-Fi", "compris" if wifi else "absent")
