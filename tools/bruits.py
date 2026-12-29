#!/usr/bin/env python3
"""Coupe et égalise les bruits de tele/bruits/ à partir des enregistrements d'origine.   python3 tools/bruits.py DOSSIER_DES_ORIGINAUX [BRUIT…]
Les originaux sont tous en CC0 ; chacun s'écrit SITE-NUMÉRO.mp3. Écrit aussi tele/bruits/SOURCES.md."""
import subprocess
import sys
from pathlib import Path

import numpy as np

HZ, R = 44100, Path(__file__).resolve().parent.parent
BSB = "Joseph Sardin, BigSoundBank"
# bruit : original, début, fin, fondu de sortie, force voulue en dB, ce qu'on entend, auteur, page
BRUITS = {
    "porte": ("bsb-3205", .12, 2.95, .35, -17, "Une porte qui grince", BSB, "creaking-door-2-s3205.html"),
    "pas": ("bsb-0165", .30, 3.85, .15, -19, "Des pas d'homme sur un plancher, assourdis", BSB, "man-footsteps-on-the-wooden-floor-s0165.html"),
    "hurlement": ("fs-500646", 29.20, 34.90, 2.0, -17, "Un loup seul, dans le parc de Wrangell-St. Elias, en Alaska", "betchkal", "s/500646/"),
    "coups": ("bsb-0374", 5.46, 6.77, .25, -16, "Trois coups à une porte", BSB, "knock-on-a-light-door-s0374.html"),
    "verre": ("bsb-0771", 1.95, 2.75, .30, -17, "Du verre qui se brise", BSB, "broken-glass-s0771.html"),
    "souffle": ("bsb-1405", 1.93, 4.60, .90, -18, "Un homme qui soupire", BSB, "sigh-by-the-mouth-s1405.html"),
    "vent": ("bsb-0155", 20.0, 36.0, 0, -22, "Le vent dans une cheminée éteinte", BSB, "whistling-of-the-wind-2-s0155.html"),
    "cloche": ("bsb-3446", .06, 6.80, 3.0, -17, "Le clocher de La Loupe, en Eure-et-Loir, à une heure", BSB, "bell-1-o-clock-s3446.html"),
    "volets": ("fs-735344", 5.38, 7.50, .20, -17, "Des volets de bois qui s'ouvrent, en Espagne", "Vrymaa", "s/735344/"),
    "ferme": ("fs-735344", 15.12, 16.10, .30, -17, "Les mêmes volets qui claquent", "Vrymaa", "s/735344/"),
    "tir": ("bsb-0397", 1.015, 3.15, 1.0, -13, "Un coup de Winchester", BSB, "shot-of-winchester-magnum-xtr-s0397.html"),
    "craque": ("bsb-1300", .165, .75, .20, -16, "Une branche cassée à la main", BSB, "broken-twigs-2-s1300.html"),
    "revele": ("fs-143568", 8.90, 11.10, 1.0, -15, "Cinq loups qui hurlent ensemble", "ondrosik", "s/143568/"),
    "papier": ("bsb-0362", .02, 1.72, .25, -21, "La page d'un grimoire", BSB, "great-page-that-turns-1-s0362.html"),
    "voix": ("bsb-3236", .28, .78, .06, -22, "Un crayon sur le papier", BSB, "pencil-signature-1-s3236.html"),
    "arrivee": ("bsb-0292", .03, 2.60, 1.4, -21, "Une clochette", BSB, "small-bell-1-s0292.html"),
    "touche": ("bsb-1489", .001, .16, .08, -24, "Deux baguettes de bois", BSB, "drumsticks-2-s1489.html"),
    "tic": ("bsb-1567", 3.17, 3.62, .15, -20, "Une horloge comtoise", BSB, "grandfather-clock-ticking-s1567.html"),
}
BOUCLE = 1.5  # le vent : sa fin se fond dans son début, et déborde de 0,2 s pour cacher les bords du mp3


def lire(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(HZ), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)


def filtrer(x, gain):
    n = 1 << (len(x) + HZ).bit_length()
    return np.fft.irfft(np.fft.rfft(x, n) * gain(np.maximum(np.fft.rfftfreq(n, 1 / HZ), 1)))[:len(x)]


def force(x):
    """La force entendue des 300 ms les plus fortes, en dB : graves retirés, aigus relevés, comme l'oreille."""
    y = filtrer(x, lambda f: (1 + .585 * f**2 / (f**2 + 1500**2)) / np.sqrt(1 + (60 / f) ** 4)) ** 2
    n = min(len(y), int(.3 * HZ))
    s = np.r_[0, np.cumsum(y)]
    return 10 * np.log10((s[n:] - s[:-n]).max() / n + 1e-12)


def faire(nom, originaux, out):
    origine, debut, fin, fondu, voulu, *_ = BRUITS[nom]
    x = lire(Path(originaux) / f"{origine}.mp3")
    x = filtrer(x, lambda f: 1 / np.sqrt(1 + (40 / f) ** 6))
    if nom == "pas":  # au-dessus de nos têtes : le plafond mange les aigus
        x = filtrer(x, lambda f: 1 / np.sqrt(1 + (f / 1100) ** 4))
    if nom == "vent":
        n, r = int((fin - debut) * HZ), int(BOUCLE * HZ)
        x = x[int(debut * HZ):][:n + r]
        a = np.linspace(0, np.pi / 2, r)
        x[:r] = x[:r] * np.sin(a) + x[n:n + r] * np.cos(a)
        x = np.r_[x[:n], x[:int(.2 * HZ)]]
    else:
        x = x[int(debut * HZ):int(fin * HZ)]
        e, s = min(int((.04 if nom == "revele" else .004) * HZ), len(x) // 20), int(fondu * HZ)
        x[:e] *= np.linspace(0, 1, e)
        x[-s:] *= np.cos(np.linspace(0, np.pi / 2, s)) ** 2
    # Un bruit sec est presque tout en pointe : on arrondit la pointe (8 dB au plus) pour que le reste s'entende.
    g = min(10 ** ((voulu - force(x)) / 20), 2.5 * .84 / abs(x).max())
    x = .84 * np.tanh(x * g / .84) if abs(x).max() * g > .6 else x * g
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(HZ), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-b:a", "96k", out], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{nom:10} {len(x) / HZ:5.2f} s  force {force(x):5.1f} dB  sommet {20 * np.log10(abs(x).max()):5.1f} dB  bords {abs(x[:20]).max():.3f} {abs(x[-20:]).max():.3f}  {out.stat().st_size // 1024} Ko")


if __name__ == "__main__":
    (R / "tele/bruits").mkdir(exist_ok=True)
    for nom in sys.argv[2:] or BRUITS:
        faire(nom, sys.argv[1], R / f"tele/bruits/{nom}.mp3")
    lien = lambda o, p: ("https://bigsoundbank.com/" if o.startswith("bsb") else "https://freesound.org/") + p
    (R / "tele/bruits/SOURCES.md").write_text("# D'où viennent les bruits\n\nDe vrais enregistrements, tous donnés au domaine public par leurs auteurs ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr)). Coupés et égalisés par `tools/bruits.py`.\n\n| Fichier | Ce qu'on entend | Auteur | Page |\n| --- | --- | --- | --- |\n"
        + "".join(f"| `{n}.mp3` | {t} | {a} | {lien(o, p)} |\n" for n, (o, _, _, _, _, t, a, p) in BRUITS.items()))
