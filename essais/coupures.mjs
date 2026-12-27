// La vraie partie de la télé et neuf téléphones, par les vrais relais : téléphone coupé en pleine nuit, page tuée puis rouverte,
// téléphone changé, télé éteinte à chaque moment puis rallumée, et tout ce qui passe sur les relais relu par un curieux.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const Regles = createRequire(import.meta.url)("../jeu/regles.js");
const SOURCE = readFileSync(new URL("../lib/salle.js", import.meta.url), "utf8");
const pause = ms => new Promise(r => setTimeout(r, ms));
const attendre = async (f, quoi, s = 15) => { const d = performance.now(); while (!f()) { if (performance.now() - d > s * 1000) throw new Error("jamais : " + quoi); await pause(15); } return Math.round(performance.now() - d); };
function appareil() {
  const a = { coupe: false };
  class Prise {
    constructor(url, p) {
      this.readyState = 0;
      if (a.coupe) return;
      const w = this.w = new WebSocket(url, p);
      w.binaryType = "arraybuffer";
      w.onopen = () => { if (!a.coupe) { this.readyState = 1; this.onopen?.(); } };
      w.onmessage = m => { if (!a.coupe && !this.morte) this.onmessage?.(m); };
      w.onclose = () => { if (!a.coupe && !this.morte) this.onclose?.(); };
    }
    send(b) { if (!a.coupe && !this.morte) this.w.send(b); }
    close() { this.morte = true; this.w?.close(); }
  }
  a.Salle = new Function("WebSocket", "document", SOURCE + ";return Salle")(Prise, { visibilityState: "visible", addEventListener() {}, removeEventListener() {} });
  return a;
}
const base = "faimdeloup-essai/", N = 9;
let garde = null, tv = null, j = null, salle = null;
function allumer(code, etat) {
  tv = appareil();
  let envoi = null;
  j = Regles.creer({ etat, change(secret) { garde = JSON.stringify(j.etat); if (!secret) envoi ??= setTimeout(() => { envoi = null; salle.publier(j.vue()); }, 60); } });
  const mien = j;
  salle = tv.Salle.ouvrir({ base, code, surDemande: (id, a) => mien.demander(id, a), surSigne: (id, la) => mien.signe(id, la), surLien: ok => ok && salle.publier(mien.vue()) });
}
allumer("", null);
const code = salle.code, vus = [];
const curieux = appareil().Salle.brancher([base + code + "/#"], (s, t) => vus.push([s, t]), () => {});
const tel = (i, id = "essai" + "abcdefghi"[i] + "x9") => { const a = appareil(); a.id = id; a.lien = a.Salle.rejoindre({ base, code, id, surEtat: e => { a.etat = e; } }); a.dire = x => a.lien.demander({ n: a.etat?.n, ...x }); return a; };
const tels = Array.from({ length: N }, (_, i) => tel(i));
for (const [i, t] of tels.entries()) await t.lien.demander({ type: "entrer", nom: "J" + i, habit: i });
await attendre(() => tels.every(t => t.etat?.joueurs.length === N), "neuf habitants");
await tels[0].dire({ type: "lancer" });
await attendre(() => tels.every(t => t.etat?.phase === "cartes"), "les cartes");
const S = () => j.etat, role = r => S().joueurs.findIndex(x => x.role === r);
let d = performance.now();
const cartes = await Promise.all(tels.map(t => t.dire({ type: "moi" })));
assert.deepEqual(cartes.map(c => c.role), S().joueurs.map(x => x.role));
console.log(`ok   ${N} téléphones, chacun sa carte, tous ensemble : ${Math.round(performance.now() - d)} ms`);
await Promise.all(tels.map(t => t.dire({ type: "pret" })));
await attendre(() => tels.every(t => t.etat?.phase === "choix"), "la nuit");

const loup = role("loup"), voy = role("voyante"), cible = S().joueurs.findIndex(x => !["loup", "voyante"].includes(x.role));
tels[voy].coupe = true;
const perdu = tels[voy].dire({ type: "choix", p: loup }).catch(() => null);
await pause(5000);
assert.equal(S().choix[voy], undefined);
tels[voy].coupe = false;
d = performance.now();
assert.ok(await perdu);
assert.equal(S().choix[voy], loup);
console.log(`ok   réseau coupé 5 s juste avant le choix de la voyante : arrivé ${Math.round(performance.now() - d)} ms après le retour`);

await tels[cible].dire({ type: "choix", p: loup });
tels[cible].lien.quitter();
await attendre(() => !S().joueurs[cible].ici, "le départ");
assert.ok(S().joueurs[cible].vivant);
d = performance.now();
tels[cible] = tel(cible, tels[cible].id);
const moi = await tels[cible].dire({ type: "moi" });
assert.deepEqual([moi.role, moi.choix], [S().joueurs[cible].role, loup]);
console.log(`ok   page fermée puis rouverte : même carte, même choix, ${Math.round(performance.now() - d)} ms`);

tels[cible].lien.quitter();
await attendre(() => !S().joueurs[cible].ici, "le départ");
tels[cible] = tel(cible, "neufneuf22");
const neuf = await tels[cible].lien.demander({ type: "entrer", nom: "j" + cible });
assert.equal(neuf.p, cible);
await attendre(() => tels[0].etat?.retour?.p === cible, "l'annonce du retour");
console.log("ok   téléphone changé en cours de partie : même place, et la télé l'annonce à tous");
assert.match((await tel(8, "tricheur22").lien.demander({ type: "entrer", nom: "J" + loup })).erreur, /déjà pris/);
console.log("ok   prendre le prénom de quelqu'un de présent : refusé");

// la télé s'éteint sans prévenir à chaque moment de la partie
const vusPhases = new Set();
for (let k = 0; k < 40 && S().phase !== "fin"; k++) {
  const ph = S().phase, avant = garde, vivants = S().joueurs.filter(x => x.vivant).length;
  if (!vusPhases.has(ph)) {
    vusPhases.add(ph);
    tv.coupe = true;
    const e = JSON.parse(avant);
    if (e.fin) { e.pause = Math.max(10000, e.fin - Date.now()); e.fin = null; }
    allumer(code, e);
    d = performance.now();
    await attendre(() => tels.filter((_, i) => i !== cible).every(t => t.etat && t.etat.n === S().n && t.etat.pause === S().pause), "la télé revenue en " + ph, 25);
    assert.equal(S().phase, ph);
    assert.equal(S().joueurs.filter(x => x.vivant).length, vivants);
    const c = await tels[1].dire({ type: "moi" });
    assert.equal(c.role, S().joueurs[1].role);
    console.log(`ok   télé éteinte puis rallumée en « ${ph} » : tout le monde retrouve sa place, ${Math.round(performance.now() - d)} ms`);
    if (S().pause) j.commander({ type: "pause" });
  }
  const v = S().joueurs.flatMap((x, p) => x.vivant ? [p] : []);
  if (ph === "vote") for (const p of v) await j.demander(S().joueurs[p].id, { type: "vote", n: S().n, p: v.find(q => q !== p) });
  if (ph === "choix") for (const p of v) await j.demander(S().joueurs[p].id, { type: "choix", n: S().n, p: v.find(q => q !== p && S().joueurs[q].role !== "loup") });
  S().fin = 1;
  j.tic();
}
console.log("ok   partie finie : " + S().gagnant + ", moments essayés : " + [...vusPhases].join(", "));

const publics = vus.filter(([s]) => s.endsWith("/etat")).map(([, t]) => t), ids = S().joueurs.map(x => x.id);
for (const t of publics) {
  if (!t) continue;
  const e = JSON.parse(t);
  assert.ok(!ids.some(i => t.includes(i)) && !/"(role|lie|soin|poison|vus|proie|choix|options|huile|eclaire|flacons)":/.test(t), "un secret passe : " + t.slice(0, 200));
  if (e.joueurs && e.phase !== "fin") for (const x of e.joueurs) assert.ok(x.carte === null || !x.vivant, "la carte d'un vivant est publique");
}
console.log(`ok   ${publics.length} états publics relus : ni carte d'un vivant, ni choix, ni identifiant`);
process.exit(0);
