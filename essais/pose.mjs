// Vérifie l'appli juste posée sur la télé, par son inspecteur : une fausse partie à huit, sans téléphone, environ 80 secondes.
//   aerotizen --tv ADRESSE inspect FaimDeLoup.FaimDeLoup --port 9222     (dans un autre terminal)
//   node essais/pose.mjs [PORT]
const port = process.argv[2] || 9222;
const pause = s => new Promise(r => setTimeout(r, s * 1000));
let rates = 0, n = 0;
const dire = (quoi, bon, plus = "") => { if (!bon) rates++; console.log(bon ? "ok  " : "RATÉ", quoi, plus); };
const pages = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json());
const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl);
await new Promise((ok, non) => { ws.onopen = ok; ws.onerror = non; });
const attentes = new Map(), erreurs = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.method === "Runtime.exceptionThrown") erreurs.push(d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text);
  attentes.get(d.id)?.(d); attentes.delete(d.id);
};
const appel = (method, params = {}) => new Promise(ok => { attentes.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const lire = async js => { const d = await appel("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true }); if (d.result?.exceptionDetails) throw new Error(js.slice(0, 80) + " : " + (d.result.exceptionDetails.exception?.description || d.result.exceptionDetails.text)); return d.result?.result?.value; };
const images = (nom, s) => lire(`new Promise(ok => { let k = 0, pire = 0, a = performance.now(); const d = a; (function f() { const x = performance.now(); pire = Math.max(pire, x - a); a = x; k++; x - d < ${s * 1000} ? requestAnimationFrame(f) : ok([Math.round(k / ${s}), Math.round(pire)]); })(); })`)
  .then(([i, p]) => dire(nom, i >= 40, `${i} images/s, pire trou ${p} ms`));
await appel("Runtime.enable");
for (let i = 0; !(await lire("typeof v !== 'undefined' && !!v && relie")); i++) { if (i > 60) { dire("la télé rejoint les relais", false); process.exit(1); } await pause(.5); }
dire("la télé rejoint les relais", true, "salle " + await lire("salle.code"));
if (await lire("partie.etat.joueurs.length > 0")) { console.log("Des joueurs sont déjà là : essai refusé, rien n'a été touché."); process.exit(2); }
console.log("    ", await lire("navigator.userAgent"));
const droite = async ou => { const z = await lire("[visualViewport.scale, visualViewport.width, scrollX, scrollY].join(' ')"); dire(ou + " : la page ne rétrécit pas", z === "1 1920 0 0", z); };
await pause(4);
dire("les bruits sont prêts", await lire("Object.values(Son.faits).filter(Boolean).length") === 18);
const suite = "partie.etat.fin = 1; partie.tic();";
await lire("for (let i = 0; i < 8; i++) partie.demander('essai' + i, { type: 'entrer', nom: ['Léa','Tom','Inès','Karim','Zoé','Hugo','Sacha','Noé'][i], habit: i }), 1");
await images("huit marionnettes arrivent", 2.5);
await droite("accueil");
await lire("partie.commander({ type: 'lancer' }), 1"); await images("les cartes", 4);
await lire(suite + "1"); await images("la nuit, le loup hurle", 9); await droite("nuit");
await lire(suite + "partie.etat.fin"); await images("fin de nuit", 5);
await lire(suite + "1"); await images("le jour se lève", 4);
await lire(suite + "1"); await images("débat", 5);
await lire(suite + "for (let p = 0; p < 8; p++) partie.demander('essai' + p, { type: 'vote', n: partie.etat.n, p: p === 1 ? 0 : 1 }), 1"); await images("les voix s'empilent", 4);
await lire(suite + "1"); await images("verdict : on se retourne, on tombe", 12); await droite("verdict");
await lire("partie.commander({ type: 'arreter' }), 1"); await images("fin de partie", 6);
dire("aucune erreur", !erreurs.length, erreurs.slice(0, 3).join(" | "));
await lire("localStorage.removeItem('fl-partie'), void location.reload()");
console.log(rates ? `${rates} point(s) raté(s)` : "Tout est bon.");
process.exit(rates ? 1 : 0);
