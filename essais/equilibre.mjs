// Combien de parties les loups gagnent, avec le vrai moteur et des joueurs simulés.   node essais/equilibre.mjs [parties] [réglage=0…]
// Votes au hasard, sauf si la voyante a vu un loup (crue 7 fois sur 10) ou si l'allumeur a éclairé un loup (cru 1 fois sur 2).
// L'allumeur se sert de sa lanterne dès la première nuit.
import { table, des } from "./regles.mjs";
const N = Number(process.argv[2]) || 400, reglages = Object.fromEntries(process.argv.slice(3).map(x => [x.split("=")[0], x.endsWith("1")]));
for (let n = 5; n <= 12; n++) {
  const g = {}; let jours = 0;
  for (let k = 0; k < N; k++) {
    const r = des(k * 31 + n), au = l => l[Math.floor(r() * l.length)], T = table(n, { graine: k * 97 + n, reglages });
    const S = T.S, J = S.joueurs, qui = role => T.vivants().filter(p => J[p].role === role);
    while (S.phase !== "fin") {
      const v = T.vivants();
      if (S.phase === "choix") for (const p of v) {
        const neufs = v.filter(q => q !== p && !(q in J[p].vus) && !(J[p].role === "loup" && J[q].role === "loup") && !(J[p].role === "loup" && J[p].lie === q));
        if (neufs.length) T.fait(p, { type: "choix", p: au(neufs) });
      }
      if (S.phase === "decision") for (const p of qui("sorciere")) { const f = T.fait(p, { type: "moi" }).flacons; if (f.soin && r() < .5) T.fait(p, { type: "option", o: 1 }); else if (f.poison && S.tour > 2) T.fait(p, { type: "option", o: 2 }); }
      if (S.phase === "decision") for (const p of qui("allumeur")) T.fait(p, { type: "option", o: 1 });
      if (S.phase === "vote") {
        let c = null;
        for (const p of qui("voyante")) { const vu = v.filter(q => J[p].vus[q] === "loup"); if (vu.length && r() < .7) c = au(vu); }
        for (const p of qui("allumeur")) if (c === null && J[p].eclaire?.loup && J[J[p].eclaire.p].vivant && r() < .5) c = J[p].eclaire.p;
        if (c === null) c = au(v);
        T.fait(v.find(p => p !== c), { type: "vote", p: c });
      }
      if (S.phase === "tir") T.fait(S.tireur, { type: "tir", p: au(v) });
      T.fin();
    }
    g[S.gagnant] = (g[S.gagnant] || 0) + 1; jours += S.tour;
  }
  const pc = x => `${Math.round((g[x] || 0) / N * 100)} %`.padStart(5);
  console.log(`${String(n).padStart(2)} joueurs : loups ${pc("loups")}, village ${pc("village")}, amoureux ${pc("amoureux")}, ${(jours / N).toFixed(1)} jours`);
}
