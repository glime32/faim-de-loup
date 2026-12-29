"use strict";
const BASE = "faimdeloup-q4t8/";
const PAGE = "glime32.github.io/faim-de-loup";
const surTizen = typeof tizen !== "undefined";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const garde = {
  lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

let v = null, demande = false, envoi = null, relie = false;
const ancien = garde.lire("fl-partie"), reprise = ancien && ancien.etat?.v === 1 && Date.now() - ancien.t < 6 * 3600e3 ? ancien : null;
const enCours = e => !["salon", "fin"].includes(e.phase);

// Une partie coupée net reprend en pause, avec au moins dix secondes devant elle.
if (reprise && enCours(reprise.etat)) {
  const e = reprise.etat;
  if (e.fin) { e.pause = Math.max(10000, e.fin - reprise.t); e.fin = null; }
}
if (reprise) for (const j of reprise.etat.joueurs) j.ici = false;

const partie = Regles.creer({
  etat: reprise?.etat,
  change(secret) {
    // Gardé avant même de répondre au téléphone : rien ne se perd si la télé s'éteint.
    garde.ecrire("fl-partie", { t: Date.now(), code: salle.code, etat: partie.etat });
    if (secret || demande) return;
    demande = true;
    queueMicrotask(() => {
      demande = false;
      afficher(partie.vue());
      envoi ??= setTimeout(() => { envoi = null; salle.publier(partie.vue()); }, 60);
    });
  },
  bruit: (b, p) => setTimeout(() => { if (v && ["choix", "decision"].includes(v.phase) && !v.pause) Decor.hanter(v, b, p); }, 600 + Math.random() * 3000),
});
const salle = Salle.ouvrir({
  base: BASE,
  code: reprise?.code || "",
  surDemande: (id, a) => partie.demander(id, a),
  surSigne: (id, la) => partie.signe(id, la),
  surLien: ok => { relie = ok; document.body.classList.toggle("sans-reseau", !ok && !!v); if (ok) salle.publier(partie.vue()); },
});
const commander = a => { const r = partie.commander(a); if (r.erreur) erreur(r.erreur); return r; };

/* l'écran d'accueil et la fin */
const ROLES = { voyante: "Voyante", sorciere: "Sorcière", chasseur: "Chasseur", allumeur: "Allumeur", amoureux: "Amoureux" };
const UN = { loup: "loup", voyante: "voyante", sorciere: "sorcière", chasseur: "chasseur", allumeur: "allumeur", villageois: "villageois" };
function boutons(boite, l, actif, action) {
  if (!boite.children.length) for (const [id, nom] of l) {
    const b = document.createElement("button");
    b.textContent = nom;
    b.dataset.f = "";
    b.dataset.v = id;
    b.onclick = () => { Son.effet("touche"); action(id); };
    boite.append(b);
  }
  for (const b of boite.children) b.setAttribute("aria-pressed", actif(b.dataset.v));
}
let faute = "";
function erreur(t) { faute = t; if (v?.phase === "salon") salon(); else fenetre.ouvrir(`<h2>${esc(t)}</h2>`, [["Bien", fermer], ["Changer les réglages", () => { fermer(); commander({ type: "salon" }); }]]); }
function salon() {
  const n = v.joueurs.length, absents = v.joueurs.filter(j => !j.ici), r = v.reglages;
  boutons($("votes"), [["direct", "En direct"], ["levee", "À main levée"]], id => r.vote === id, id => commander({ type: "regler", cle: "vote", v: id }));
  boutons($("roles"), Object.entries(ROLES), id => r[id], id => commander({ type: "regler", cle: id, v: !partie.etat.reglages[id] }));
  const m = Math.max(Regles.MIN, n), trop = Object.keys(ROLES).filter(k => r[k] && m < Regles.DES[k]);
  $("village").textContent = `À ${m} : ${Decor.liste(v.village.map(([k, x]) => k === "loup" || k === "villageois" ? `${x} ${UN[k]}${x > 1 && k === "loup" ? "s" : ""}` : UN[k]).concat(r.amoureux && m >= Regles.DES.amoureux ? ["un couple d'amoureux"] : []))}.${trop.length ? ` ${trop.map(k => ROLES[k]).join(", ")} : à partir de ${Math.min(...trop.map(k => Regles.DES[k]))}.` : ""}`;
  if (faute && !absents.length && n >= Regles.MIN) faute = "";
  $("combien").textContent = faute || (absents.length ? `${absents[0].nom} ne répond plus` : n < Regles.MIN ? `${n ? `${n} habitant${n > 1 ? "s" : ""}, i` : "I"}l en faut ${Regles.MIN}` : `${n} habitants`);
  const eteint = $("lancer").disabled;
  $("lancer").disabled = n < Regles.MIN;
  if (!fenetre.ouverte && (!document.activeElement.closest?.("#salon") || (eteint && !$("lancer").disabled && !navigue))) premier();
}
const GAGNE = { village: "Le village a gagné", loups: "Les loups ont gagné", amoureux: "L'amour a gagné", personne: "Il ne reste personne", arret: "La nuit s'arrête là" };
function fin() {
  const b = v.bilan, noms = l => Decor.liste(l.map(p => v.joueurs[p].nom)), mieux = Math.max(0, ...b.flair);
  $("fin-titre").textContent = GAGNE[v.gagnant];
  document.body.dataset.gagnant = v.gagnant;
  const bon = b.paris.flatMap((x, p) => x && x === v.gagnant ? [p] : []), l = [];
  if (b.lies.length) l.push(`Les amoureux : ${noms(b.lies[0])}`);
  if (mieux > 1) l.push(`Le meilleur flair : ${noms(b.flair.flatMap((x, p) => x === mieux ? [p] : []))}`);
  if (bon.length) l.push(`${bon.length > 1 ? "Les fantômes qui avaient" : "Le fantôme qui avait"} vu juste : ${noms(bon)}`);
  $("bilan").innerHTML = l.map(x => `<li>${esc(x)}</li>`).join("");
}

/* le temps */
let ecrit = "", tics = -1, alerte = -1;
const AIDES = { debat: "OK : pause   ▲ une minute de plus   ► voter", vote: "◄ ► puis OK, ou sur le téléphone de " };
function battre() {
  partie.tic();
  if (!v) return;
  const ms = v.pause ?? (v.fin ? v.fin - Date.now() : null), s = ms === null ? null : Math.max(0, Math.ceil(ms / 1000)), ph = v.phase;
  const t = s === null || !["debat", "vote", "tir"].includes(ph) ? "" : ph === "debat" ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s);
  if (t !== ecrit) $("chiffre").textContent = ecrit = t;
  if (v.pause) return;
  if (t && s <= 5 && s > 0 && tics !== s) Son.effet("tic");
  tics = t ? s : -1;
  if (ph === "debat" && s === 30 && alerte !== v.n) { alerte = v.n; Son.dire("trente"); }
}
setInterval(battre, 200);

let navigue = false;
function afficher(e) {
  const change = !v || v.n !== e.n || v.phase !== e.phase, avant = v;
  v = e;
  document.body.classList.toggle("en-pause", !!v.pause);
  if (avant && !!avant.pause !== !!v.pause) Son.geler(!!v.pause);
  if (avant && v.phase === "salon" && v.joueurs.length > avant.joueurs.length) Son.effet("arrivee");
  if (change && document.body.classList.contains("conte")) conteurs.fermer(); // lancée depuis un téléphone
  if (change) { navigue = false; Son.moment(v.phase); }
  Decor.montrer(v);
  if (v.phase === "salon") salon();
  if (v.phase === "fin" && change) fin();
  if (change || !avant || avant.hote !== v.hote) $("aide").textContent = v.phase === "debat" ? AIDES.debat : v.phase === "vote" && v.reglages.vote === "levee" ? AIDES.vote + (v.joueurs[v.hote]?.nom || "l'hôte") : "";
  if (v.retour && (!avant || avant.retour?.quand !== v.retour.quand) && Date.now() - v.retour.quand < 5000) Decor.dire(`${v.joueurs[v.retour.p].nom} revient, avec un autre téléphone.`, 6);
  if (change && !fenetre.ouverte) premier();
  if (v.phase === "vote" && v.reglages.vote === "levee") main = Decor.main;
}

/* fenêtres : reprise, Wi-Fi, quitter */
const fenetre = {
  ouverte: false, retour: null, boite: $("fenetre"),
  montrer(boite, retour) {
    this.ouverte = true;
    this.boite = boite;
    this.retour = retour;
    boite.hidden = false;
  },
  ouvrir(html, l, retour) {
    this.montrer($("fenetre"), retour || l[0][1]);
    $("fenetre-corps").innerHTML = html;
    $("fenetre-boutons").innerHTML = "";
    l.forEach(([nom, f]) => { const b = document.createElement("button"); b.textContent = nom; b.dataset.f = ""; b.onclick = f; $("fenetre-boutons").append(b); });
    $("fenetre-boutons").firstChild.focus();
  },
  fermer() { this.ouverte = false; this.boite.hidden = true; $("fenetre-corps").innerHTML = ""; premier(); },
};
const fermer = () => fenetre.fermer();

/* qui raconte : juste avant la première nuit, chacun dit une phrase quand on passe dessus */
const conteurs = {
  avant: "",
  ouvrir() {
    this.avant = Son.conteur;
    document.body.classList.add("conte");
    fenetre.montrer($("conteurs"), () => { this.fermer(); Son.choisir(this.avant); });
    $("affiches").querySelector(`[data-v=${Son.conteur}]`).focus();
  },
  fermer() {
    document.body.classList.remove("conte");
    Son.couper();
    Decor.dire("");
    fermer();
  },
};
for (const [id, nom] of Object.entries(VOIX)) {
  const b = document.createElement("button");
  b.innerHTML = `${Papier.conteur(id)}<span>${nom}</span>`;
  b.dataset.f = "";
  b.dataset.v = id;
  b.onfocus = () => Son.essayer(id);
  b.onclick = () => { conteurs.fermer(); commander({ type: "lancer" }); };
  $("affiches").append(b);
}
function wifi() {
  const w = window.WIFI_LOCAL, e = s => String(s).replace(/([\\;,:"])/g, "\\$1");
  fenetre.ouvrir(`<h2>Le Wi-Fi de la maison</h2><p>Scanne pour te connecter à « ${esc(w.nom)} ». Le jeu marche aussi en 4G.</p><div class="carre">${Salle.qr(`WIFI:T:${w.cle ? "WPA" : "nopass"};S:${e(w.nom)};P:${e(w.cle)};;`)}</div>`, [["Fermer", fermer]]);
}
function retour() {
  if (fenetre.ouverte) return fenetre.retour();
  if (!v || !enCours(v)) return fenetre.ouvrir("<h2>Quitter Faim de loup ?</h2><p>La salle se ferme sur tous les téléphones.</p>", [["Rester", fermer], ["Quitter", quitter]]);
  if (!v.pause && v.fin) commander({ type: "pause" });
  const reprendre = () => { fermer(); if (v.pause) commander({ type: "pause" }); };
  fenetre.ouvrir("<h2>On arrête la partie ?</h2><p>Toutes les cartes seront montrées.</p>", [["Continuer", reprendre], ["Arrêter la partie", () => { fermer(); commander({ type: "arreter" }); }], ["Quitter le jeu", quitter]]);
}
let parti = false;
function quitter() {
  if (parti) return;
  parti = true;
  Son.couper();
  salle.fermer();
  if (surTizen) setTimeout(() => tizen.application.getCurrentApplication().exit(), document.hidden ? 0 : 350);
}
// Le bouton Accueil cache l'appli sans la fermer : on ferme vraiment. La partie est gardée, elle se reprend au lancement suivant.
if (surTizen) document.addEventListener("visibilitychange", () => { if (document.hidden) quitter(); });

/* télécommande */
let main = null;
const visibles = () => [...(fenetre.ouverte ? fenetre.boite : $(v?.phase) || document.createElement("p")).querySelectorAll("[data-f]")].filter(e => !e.disabled && e.offsetParent);
function premier() {
  const e = v && !fenetre.ouverte && { salon: $("lancer").disabled ? $("votes").firstChild : $("lancer"), fin: $("rejouer") }[v.phase];
  if (e) e.focus({ preventScroll: true });
  else if (!fenetre.ouverte) document.activeElement?.blur?.();
}
function bouger(dx, dy) {
  const de = document.activeElement, l = visibles();
  if (!l.includes(de)) return l[0]?.focus();
  const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  const [x, y] = c(de);
  let mieux = null, note = Infinity;
  for (const e of l) {
    if (e === de) continue;
    const [ex, ey, r] = c(e), long = dx ? (ex - x) * dx : (ey - y) * dy, cote = dx ? Math.max(0, r.top - y, y - r.bottom) : Math.max(0, r.left - x, x - r.right);
    if (long < 10 || (dx && cote > 0)) continue;
    if (long + cote * 2 < note) { note = long + cote * 2; mieux = e; }
  }
  mieux?.focus();
}
const FLECHES = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] };
document.addEventListener("keydown", e => {
  const k = e.keyCode, ok = k === 13, pause = [10252, 415, 19].includes(k);
  if (k === 10009 || k === 27) { e.preventDefault(); return retour(); }
  if (FLECHES[k] || (ok && e.repeat)) e.preventDefault(); // OK gardé appuyé ne traverse pas deux écrans
  if (ok && e.repeat) return;
  if (fenetre.ouverte || !v || !enCours(v)) { if (FLECHES[k]) { navigue = true; bouger(...FLECHES[k]); } return; }
  if (v.pause && (ok || pause)) return commander({ type: "pause" });
  if (v.phase === "vote" && v.reglages.vote === "levee") {
    const l = [...Decor.vivants(v), null];
    if (k === 37 || k === 39) { main = l[(l.indexOf(main) + (k === 39 ? 1 : l.length - 1)) % l.length]; Son.effet("touche"); Decor.viser(v, main); }
    if (ok) commander({ type: "main", p: main });
    return;
  }
  if (ok || pause) return commander({ type: "pause" });
  if (v.phase === "debat" && k === 38) return commander({ type: "minute" });
  if (v.phase === "debat" && [39, 10233, 417].includes(k)) commander({ type: "voter" });
});
$("lancer").onclick = $("rejouer").onclick = () => {
  const absent = partie.etat.joueurs.findIndex(j => !j.ici);
  if (absent < 0) return v.phase === "salon" ? conteurs.ouvrir() : commander({ type: "lancer" });
  const nom = esc(partie.etat.joueurs[absent].nom);
  fenetre.ouvrir(`<h2>${nom} ne répond plus</h2><p>Son téléphone est peut-être verrouillé.</p>`, [["Attendre", fermer], [`Jouer sans ${partie.etat.joueurs[absent].nom}`, () => { fermer(); commander({ type: "exclure", p: absent }); }]]);
};
$("changer").onclick = () => commander({ type: "salon" });
$("wifi").onclick = wifi;
$("wifi").hidden = !window.WIFI_LOCAL;

$("qr").innerHTML = Salle.qr(`https://${PAGE}/#${salle.code}`);
$("code").textContent = salle.code;
$("adresse").textContent = PAGE;
if (surTizen) {
  for (const t of ["MediaPlayPause", "MediaPlay", "MediaPause", "MediaTrackNext", "MediaFastForward"]) try { tizen.tvinputdevice.registerKey(t); } catch {}
  try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF, () => {}, () => {}); } catch {}
}
Son.preparer().catch(() => {}).then(() => { Son.moment(partie.etat.phase); if (partie.etat.phase === "salon") setTimeout(() => { if (v?.phase === "salon") Son.dire("accueil"); }, 1500); });
document.fonts.ready.then(() => {
  const c = $("code"), r = document.createRange(); // deux W ne tiennent pas dans l'affiche
  r.selectNodeContents(c);
  c.style.fontSize = Math.min(136, 136 * 390 / r.getBoundingClientRect().width) + "px";
  afficher(partie.vue());
  if (!enCours(partie.etat)) return;
  const reste = partie.etat.joueurs.filter(j => j.vivant).length;
  fenetre.ouvrir(`<h2>Une partie attend</h2><p>Nuit ${Math.max(1, partie.etat.tour)}, ${reste} encore en vie. Chacun retrouve sa carte en rouvrant la page.</p>`,
    [["Reprendre", () => { fermer(); if (v.pause) commander({ type: "pause" }); Son.dire("reprise"); }], ["Nouvelle partie", () => { fermer(); commander({ type: "arreter" }); commander({ type: "salon" }); }]], () => {});
});
