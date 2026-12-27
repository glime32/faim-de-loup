// Les règles, cas par cas, puis des parties entières au hasard.   node essais/regles.mjs [parties]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const Regles = createRequire(import.meta.url)("../jeu/regles.js");

export const des = graine => () => { graine |= 0; graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// une table : horloge à la main, rôles imposés si on veut
export function table(n, { roles, lies, graine = 1, vote = "direct", reglages = {}, etat = null } = {}) {
  let t = 1e6;
  const bruits = [];
  const j = Regles.creer({ hasard: des(graine), heure: () => t, bruit: (b, p) => bruits.push([b, p]), etat });
  const T = {
    j, S: j.etat, bruits,
    passe(ms) { t += ms; j.tic(); },
    fin() { t = Math.max(t, j.etat.fin); j.tic(); },
    fait: (p, a) => j.demander("tel" + p, { n: j.etat.n, ...a }),
    vivants: () => j.etat.joueurs.flatMap((x, p) => x.vivant ? [p] : []),
    jusqua(...phases) { for (let k = 0; !phases.includes(j.etat.phase); k++) { assert.ok(k < 60 && j.etat.fin, `bloqué en ${j.etat.phase}`); T.fin(); } },
  };
  if (etat) return T;
  for (let p = 0; p < n; p++) { j.demander("tel" + p, { type: "entrer", nom: "J" + p, habit: p }); }
  for (const [cle, v] of Object.entries({ vote, ...reglages })) T.fait(0, { type: "regler", cle, v });
  T.fait(0, { type: "lancer" });
  assert.equal(j.etat.phase, "cartes");
  if (roles) j.etat.joueurs.forEach((x, p) => Object.assign(x, { role: roles[p], soin: roles[p] === "sorciere", poison: roles[p] === "sorciere", huile: roles[p] === "allumeur" }));
  if (lies !== undefined) { for (const x of j.etat.joueurs) x.lie = null; if (lies) { j.etat.joueurs[lies[0]].lie = lies[1]; j.etat.joueurs[lies[1]].lie = lies[0]; } }
  return T;
}
const R7 = ["loup", "loup", "voyante", "sorciere", "chasseur", "allumeur", "villageois", "villageois"];
const nuit2 = T => { T.jusqua("vote"); T.fin(); T.jusqua("choix"); assert.equal(T.S.tour, 2); };
const essais = {
  "entrée : prénoms, personnages, village plein, réglages réservés à l'hôte"() {
    const j = Regles.creer({ heure: () => 5 });
    assert.equal(j.demander("a", { type: "entrer", nom: "  <b>Léa\u0007 ", habit: 3 }).p, 0);
    assert.equal(j.etat.joueurs[0].nom, "bLéa");
    assert.equal(j.demander("b", { type: "entrer", nom: "BLÉA", habit: 3 }).erreur, "Ce prénom est déjà pris.");
    assert.equal(j.demander("b", { type: "entrer", nom: "", habit: 3 }).erreur, "Il faut un prénom.");
    j.demander("b", { type: "entrer", nom: "Tom", habit: 3 });
    assert.equal(j.etat.joueurs[1].habit, 4);
    assert.ok(j.demander("b", { type: "regler", n: 0, cle: "vote", v: "levee" }).refus);
    j.demander("a", { type: "regler", n: 0, cle: "vote", v: "levee" });
    j.demander("a", { type: "regler", n: 0, cle: "__proto__", v: true });
    j.demander("a", { type: "regler", n: 0, cle: "vote", v: "x" });
    assert.equal(j.etat.reglages.vote, "levee");
    assert.match(j.demander("a", { type: "lancer", n: 0 }).erreur, /au moins 5/);
    for (let k = 2; k < 12; k++) j.demander("x" + k, { type: "entrer", nom: "N" + k, habit: 99 });
    assert.match(j.demander("trop", { type: "entrer", nom: "Trop" }).erreur, /plein/);
    assert.equal(new Set(j.etat.joueurs.map(x => x.habit)).size, 12);
    j.signe("x5", false);
    assert.match(j.demander("a", { type: "lancer", n: 0 }).erreur, /N5 ne répond plus/);
    j.demander("a", { type: "exclure", n: 0, p: 5 });
    assert.equal(j.etat.joueurs.length, 11);
    assert.ok(j.demander("x5", { type: "moi" }).inconnu);
  },
  "la première nuit ne tue personne, et la sorcière parie comme les autres"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("choix");
    T.fait(0, { type: "choix", p: 6 }); T.fait(1, { type: "choix", p: 6 }); T.fait(3, { type: "choix", p: 0 });
    T.fin();
    assert.equal(T.S.proie, null);
    assert.deepEqual(T.fait(3, { type: "option", o: 2 }).flacons, { soin: false, poison: false });
    T.fin();
    assert.equal(T.S.phase, "aube");
    assert.equal(T.S.morts.length, 0);
    assert.ok(T.S.joueurs[3].poison);
  },
  "les loups : majorité, tirage à égalité, jamais un loup"() {
    const T = table(8, { roles: R7, lies: null });
    nuit2(T);
    assert.ok(T.fait(0, { type: "choix", p: 1 }).refus);
    assert.ok(T.fait(0, { type: "choix", p: 0 }).refus);
    T.fait(0, { type: "choix", p: 6 }); T.fait(1, { type: "choix", p: 7 });
    assert.deepEqual(T.fait(0, { type: "moi" }).meute, [{ p: 1, c: 7 }]);
    assert.equal(T.fait(6, { type: "moi" }).meute, null);
    T.fin();
    assert.ok([6, 7].includes(T.S.proie));
    T.fin();
    assert.equal(T.S.morts.length, 1);
  },
  "voyante : la carte dès l'étape 2"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("choix");
    T.fait(2, { type: "choix", p: 1 });
    T.fin();
    assert.deepEqual(T.fait(2, { type: "moi" }).vus, { 1: "loup" });
    assert.deepEqual(T.fait(5, { type: "moi" }).vus, {});
  },
  "allumeur : une seule fois, la télé montre l'ombre sans dire chez qui, lui seul le sait"() {
    let T = table(8, { roles: R7, lies: null });
    T.jusqua("choix"); T.fin();
    T.fait(5, { type: "option", o: 1 }); T.fin(); // aucune maison touchée : rien ne s'allume, rien n'est dépensé
    assert.deepEqual([T.j.vue().ombre, T.S.joueurs[5].huile], [null, true]);
    T.jusqua("vote"); T.fin(); T.jusqua("choix");
    T.fait(5, { type: "choix", p: 1 }); T.fin();
    T.fait(5, { type: "option", o: 1 });
    assert.equal(T.j.vue().ombre, null); // pas avant le matin
    const avant = T.S.fin; T.fin();
    assert.equal(T.S.phase, "aube");
    assert.equal(T.j.vue().ombre, "loup");
    assert.equal(T.S.fin - avant, 7000 + 9000 + 3500);
    assert.deepEqual(T.fait(5, { type: "moi" }).eclaire, { p: 1, loup: true });
    for (const p of [0, 1, 2, 7]) { const m = T.fait(p, { type: "moi" }); assert.deepEqual([m.eclaire, m.huile], [null, null]); }
    assert.ok(!/eclaire|huile/.test(JSON.stringify(T.j.vue())));
    T.jusqua("vote"); assert.equal(T.j.vue().ombre, null); T.fin(); T.jusqua("choix");
    T.fait(5, { type: "choix", p: 6 }); T.fin(); T.fait(5, { type: "option", o: 1 }); T.fin();
    assert.equal(T.j.vue().ombre, null); // plus d'huile : il parie comme les autres
    assert.equal(T.S.options[5], 1);
    T = table(8, { roles: R7, lies: null });
    nuit2(T);
    T.fait(5, { type: "choix", p: 6 }); for (const l of [0, 1]) T.fait(l, { type: "choix", p: 5 });
    T.fin(); T.fait(5, { type: "option", o: 1 }); T.fin(); // il meurt la nuit même : l'ombre se voit quand même
    assert.deepEqual([T.j.vue().ombre, T.S.morts], ["humain", [{ p: 5, cause: "nuit" }]]);
  },
  "sorcière : se sauve, un flacon par nuit, un seul usage, rien de gâché"() {
    const T = table(8, { roles: R7, lies: null });
    nuit2(T);
    for (const l of [0, 1]) T.fait(l, { type: "choix", p: 3 });
    T.fait(3, { type: "choix", p: 0 });
    T.fin();
    assert.equal(T.fait(3, { type: "moi" }).proie, 3);
    assert.equal(T.fait(2, { type: "moi" }).proie, null);
    T.fait(3, { type: "option", o: 1 });
    T.fin();
    assert.equal(T.S.morts.length, 0);
    assert.deepEqual([T.S.joueurs[3].soin, T.S.joueurs[3].poison], [false, true]);
    T.jusqua("vote"); T.fin(); T.jusqua("choix");
    for (const l of [0, 1]) T.fait(l, { type: "choix", p: 6 });
    T.fait(3, { type: "choix", p: 6 });
    T.fin();
    T.fait(3, { type: "option", o: 1 }); // plus de soin : rien ne se passe, rien n'est dépensé
    T.fait(3, { type: "option", o: 2 });
    T.fin();
    assert.deepEqual(T.S.morts, [{ p: 6, cause: "nuit" }]); // visé deux fois, mort une fois
    assert.equal(T.S.joueurs[3].poison, false);
  },
  "le poison passe même si l'attaque vise quelqu'un d'autre"() {
    const T = table(8, { roles: R7, lies: null });
    nuit2(T);
    T.fait(0, { type: "choix", p: 6 }); T.fait(3, { type: "choix", p: 0 });
    T.fin(); T.fait(3, { type: "option", o: 2 }); T.fin();
    assert.deepEqual(T.S.morts.map(m => m.p), [6, 0]);
  },
  "chasseur mort la nuit : il tire, son amoureux part avec lui, la cible aussi"() {
    const T = table(8, { roles: R7, lies: [4, 6] });
    nuit2(T);
    T.fait(0, { type: "choix", p: 4 }); T.fin(); T.fin();
    assert.deepEqual(T.S.morts, [{ p: 4, cause: "nuit" }, { p: 6, cause: "amour" }]);
    T.fin();
    assert.equal(T.S.phase, "tir");
    assert.ok(T.fait(3, { type: "tir", p: 0 }).refus);
    assert.ok(T.fait(4, { type: "tir", p: 6 }).refus);
    T.fait(4, { type: "tir", p: 0 });
    assert.equal(T.S.phase, "depart");
    assert.deepEqual(T.S.morts, [{ p: 0, cause: "tir" }]);
    T.fin();
    assert.equal(T.S.phase, "debat");
  },
  "chasseur sans réponse : le coup ne part pas"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("vote");
    for (const p of [0, 1, 2, 3]) T.fait(p, { type: "vote", p: 4 });
    T.fin(); assert.equal(T.S.phase, "verdict"); T.fin();
    assert.equal(T.S.phase, "tir"); T.fin();
    assert.equal(T.S.phase, "depart"); assert.equal(T.S.morts.length, 0); T.fin();
    assert.equal(T.S.phase, "choix");
  },
  "vote en direct : on change d'avis, égalité et silence ne chassent personne"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("vote");
    assert.ok(T.fait(6, { type: "vote", p: 6 }).refus);
    T.fait(6, { type: "vote", p: 0 }); T.fait(7, { type: "vote", p: 1 }); T.fait(7, { type: "vote", p: 2 });
    assert.deepEqual(T.j.vue().votes, { 6: 0, 7: 2 });
    T.fin();
    assert.equal(T.S.elu, null); assert.equal(T.S.phase, "verdict");
    T.jusqua("vote"); T.fin();
    assert.equal(T.S.elu, null);
    T.jusqua("vote"); T.fait(6, { type: "vote", p: 0 }); T.fin();
    assert.equal(T.S.elu, 0);
  },
  "vote à main levée : pas de minuteur, l'hôte note, les téléphones ne votent pas"() {
    const T = table(8, { roles: R7, lies: null, vote: "levee" });
    T.jusqua("vote");
    assert.equal(T.S.fin, null);
    assert.ok(T.fait(6, { type: "vote", p: 0 }).refus);
    assert.ok(T.fait(6, { type: "main", p: 0 }).refus);
    T.fait(0, { type: "main", p: 1 });
    assert.equal(T.S.elu, 1);
    assert.equal(T.S.phase, "verdict");
  },
  "débat : 3 minutes, plus court si tous sont prêts, une minute de plus, pause"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("debat");
    const f = T.S.fin;
    T.fait(0, { type: "minute" }); assert.equal(T.S.fin, f + 60000);
    T.fait(0, { type: "pause" }); assert.equal(T.S.pause, 240000); T.passe(1e7); assert.equal(T.S.phase, "debat");
    T.fait(0, { type: "pause" }); assert.equal(T.S.pause, null);
    for (let p = 0; p < 7; p++) T.fait(p, { type: "pret" });
    T.fait(3, { type: "pret", v: false }); T.fait(7, { type: "pret" });
    assert.equal(T.S.phase, "debat");
    T.fait(3, { type: "pret" });
    assert.equal(T.S.phase, "vote");
  },
  "fantômes : ils voient tout, un pari, un bruit par nuit ; les vivants non"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("vote");
    for (const p of [0, 1, 2]) T.fait(p, { type: "vote", p: 6 });
    T.fin(); T.jusqua("choix");
    const f = T.fait(6, { type: "moi" });
    assert.deepEqual(f.cartes, R7);
    assert.equal(T.fait(7, { type: "moi" }).cartes, null);
    assert.ok(T.fait(6, { type: "choix", p: 0 }).refus);
    assert.ok(T.fait(7, { type: "bruit", b: 1 }).refus);
    T.fait(6, { type: "bruit", b: 1 });
    assert.ok(T.fait(6, { type: "bruit", b: 2 }).refus);
    assert.deepEqual(T.bruits, [[1, 6]]);
    T.fait(6, { type: "pari", c: "loups" });
    assert.ok(T.fait(6, { type: "pari", c: "village" }).refus);
    assert.ok(T.fait(7, { type: "pari", c: "loups" }).refus);
    assert.equal(JSON.stringify(T.j.vue()).includes("loups\""), false); // le pari reste secret jusqu'à la fin
  },
  "victoires : village, loups, amoureux, plus personne"() {
    let T = table(5, { roles: ["loup", "voyante", "sorciere", "villageois", "villageois"], lies: null });
    T.jusqua("vote"); T.fait(1, { type: "vote", p: 0 }); T.fin(); T.fin();
    assert.equal(T.j.vue().gagnant, "village");
    T = table(5, { roles: ["loup", "voyante", "sorciere", "villageois", "villageois"], lies: null });
    T.jusqua("vote"); T.fait(1, { type: "vote", p: 2 }); T.fin(); T.jusqua("choix"); T.fait(0, { type: "choix", p: 1 }); T.jusqua("vote"); T.fait(0, { type: "vote", p: 3 }); T.fin(); T.fin();
    assert.equal(T.j.vue().gagnant, "loups");
    T = table(5, { roles: ["loup", "villageois", "villageois", "villageois", "villageois"], lies: [0, 1] });
    T.jusqua("vote"); T.fait(1, { type: "vote", p: 2 }); T.fin(); T.jusqua("choix"); T.fait(0, { type: "choix", p: 3 }); T.jusqua("vote"); T.fait(0, { type: "vote", p: 4 }); T.fin(); T.fin();
    assert.equal(T.j.vue().gagnant, "amoureux");
    T = table(5, { roles: ["loup", "chasseur", "villageois", "villageois", "villageois"], lies: [0, 1] });
    for (const p of [2, 3]) T.S.joueurs[p].vivant = false;
    T.jusqua("vote"); T.fait(4, { type: "vote", p: 1 }); T.fin(); T.fin(); T.fait(1, { type: "tir", p: 4 }); T.fin();
    assert.equal(T.j.vue().gagnant, "personne");
  },
  "téléphone perdu : on garde sa place ; téléphone neuf : seulement si l'ancien ne répond plus"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("choix");
    assert.equal(T.j.demander("neuf", { type: "entrer", nom: "J2" }).erreur, "Ce prénom est déjà pris.");
    T.j.signe("tel2", false);
    assert.equal(T.S.joueurs[2].vivant, true);
    assert.equal(T.fait(2, { type: "moi" }).role, "voyante");
    assert.equal(T.j.demander("neuf", { type: "entrer", nom: "j2" }).role, "voyante");
    assert.equal(T.j.vue().retour.p, 2);
    assert.ok(T.fait(2, { type: "moi" }).inconnu);
    const tard = T.j.demander("tard", { type: "entrer", nom: "Tard" });
    assert.deepEqual([tard.joue, tard.role, tard.cartes], [false, null, null]);
    assert.equal(T.j.demander("tard", { type: "bruit", n: T.S.n, b: 1 }).refus, true);
  },
  "joueur retiré en pleine partie : il sort au prochain matin, sans tirer"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("debat");
    T.fait(0, { type: "exclure", p: 4 });
    T.jusqua("vote"); T.fin();
    assert.deepEqual(T.S.morts, [{ p: 4, cause: "part" }]);
    T.fin();
    assert.equal(T.S.phase, "choix");
  },
  "une demande en retard ne change rien"() {
    const T = table(8, { roles: R7, lies: null });
    T.jusqua("choix");
    const n = T.S.n;
    T.fin();
    assert.ok(T.j.demander("tel0", { type: "choix", n, p: 6 }).tard);
    assert.deepEqual(T.S.choix, {});
    for (const a of [{ type: "choix", p: "6" }, { type: "choix", p: 1.5 }, { type: "choix", p: {} }, { type: "option", o: 9 }, { type: "nimporte" }, { type: "bruit", b: -1 }, { type: "constructor" }]) assert.ok(T.fait(6, a).refus, JSON.stringify(a));
  },
};

const SECRETS = /"(role|lie|soin|poison|vus|proie|choix|options|huile|eclaire|id|flacons)":/;
let ombres = 0;
function partieAuHasard(graine, n, vote) {
  const r = des(graine * 7919 + n), T = table(n, { graine, vote });
  const au = l => l[Math.floor(r() * l.length)];
  let etapes = 0;
  while (T.S.phase !== "fin") {
    assert.ok(++etapes < 400, "partie sans fin");
    const v = T.vivants(), S = T.S;
    for (let p = 0; p < n; p++) {
      const x = r();
      if (S.phase === "fin") break;
      if (S.phase === "choix") T.fait(p, { type: x < .9 ? "choix" : "bruit", p: au(v), b: 1 });
      if (S.phase === "decision") T.fait(p, { type: "option", o: Math.floor(r() * 3) });
      if (S.phase === "vote" && vote === "direct") T.fait(p, { type: "vote", p: au(v) });
      if (S.phase === "tir") T.fait(p, { type: "tir", p: au(v) });
      if (x < .05) { const e = JSON.parse(JSON.stringify(S)); assert.deepEqual(table(0, { etat: e }).j.vue(), T.j.vue()); }
    }
    // la vue publique ne laisse rien passer
    const e = T.j.vue(), brut = JSON.stringify(e);
    assert.ok(!SECRETS.test(brut) && !brut.includes("tel"), brut);
    if (S.phase !== "aube") assert.equal(e.ombre, null); else if (e.ombre) ombres++;
    if (S.phase !== "fin") for (const [p, j] of e.joueurs.entries()) assert.equal(j.carte, S.joueurs[p].vivant ? null : S.joueurs[p].role);
    if (S.phase === "vote" && vote === "levee") T.fait(0, { type: "main", p: r() < .15 ? null : au(v) });
    else if (S.phase !== "fin") T.fin();
  }
  return T.j.vue();
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const [nom, f] of Object.entries(essais)) { f(); console.log("ok   " + nom); }
  const parties = Number(process.argv[2]) || 40, fins = {};
  for (let n = 5; n <= 12; n++) for (let g = 1; g <= parties; g++) { const e = partieAuHasard(g, n, g % 2 ? "direct" : "levee"); fins[e.gagnant] = (fins[e.gagnant] || 0) + 1; }
  assert.deepEqual(partieAuHasard(5, 9, "direct"), partieAuHasard(5, 9, "direct"));
  console.log(`ok   ${parties * 8} parties au hasard de 5 à 12 joueurs, toutes finies, rien de secret dans ce que la télé publie, ${ombres} ombres`, fins);
  assert.ok(ombres > 10);
}
