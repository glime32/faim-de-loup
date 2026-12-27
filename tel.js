"use strict";
const BASE = "faimdeloup-q4t8/";
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const garde = {
  lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const moi = garde.lire("fl-moi") || { id: Salle.uid(), nom: "", habit: Math.floor(Math.random() * 12) };
let code = (/^#([a-z]{4})$/i.exec(location.hash) || [])[1]?.toUpperCase() || garde.lire("fl-salle")?.code || "";
// v : ce que la télé montre à tous. m : ce qu'elle ne dit qu'à ce téléphone.
let tel = null, v = null, m = null, entre = false;
const ui = { erreur: "", attente: false, n: -1, vu: false, vise: undefined, sur: "", envoi: null };

/* entrer, et revenir */
async function entrer() {
  if (!Salle.codeOk(code)) { ui.erreur = "Le code fait quatre lettres, il est sur la télé."; return accueil(); }
  if (!moi.nom) { ui.erreur = "Écris ton prénom."; return accueil(); }
  ui.erreur = "";
  ui.attente = true;
  garde.ecrire("fl-moi", moi);
  accueil();
  tel?.quitter();
  v = m = null;
  tel = Salle.rejoindre({ base: BASE, code, id: moi.id, surEtat, surLien: ok => { reseau(ok); if (ok) suivre(); } });
  await presenter();
}
async function presenter() {
  try {
    const r = await tel.demander({ type: "entrer", nom: moi.nom, habit: moi.habit });
    ui.attente = false;
    if (r.erreur) { ui.erreur = r.erreur; entre = false; return accueil(); }
    entre = true;
    m = r;
    garde.ecrire("fl-salle", { code });
    history.replaceState(null, "", "#" + code);
    rester();
    afficher();
  } catch {
    ui.attente = false;
    if (entre) return;
    ui.erreur = `Aucune télé ne répond avec le code ${code}. Vérifie les lettres, et que la télé montre encore la salle.`;
    accueil();
  }
}
async function rester() { try { if (entre && document.visibilityState === "visible") await navigator.wakeLock.request("screen"); } catch {} }
document.addEventListener("visibilitychange", () => { rester(); cacher(); if (document.visibilityState === "visible") suivre(); });
function reseau(ok) { document.getElementById("reseau").hidden = ok || !entre; }

// La nuit, chaque téléphone interroge la télé au même rythme, quel que soit son rôle.
let demande = false;
async function suivre() {
  if (!entre || !tel || demande) return;
  demande = true;
  const r = await tel.demander({ type: "moi" }).catch(() => null);
  demande = false;
  if (!r) return;
  if (r.inconnu) return v && presenter();
  m = r;
  if (v && m.n < v.n) return suivre();
  afficher();
}
setInterval(() => { if (v && ["choix", "decision"].includes(v.phase) && document.visibilityState === "visible") suivre(); }, 2000);
function surEtat(e) {
  const avant = v;
  v = e;
  if (!entre) return;
  reseau(true);
  if (v && (!m || m.n !== v.n || !avant || avant.joueurs.length !== v.joueurs.length || v.phase === "salon")) suivre();
  afficher();
}

// Le choix a un bord en pointillé tant que la télé ne l'a pas reçu ; sans réseau, il est redit tant que le moment dure.
async function dire(a) {
  const n = v.n, moment = ui.envoi = { n };
  ui.erreur = "";
  while (v && v.n === n && ui.envoi === moment) {
    const r = await tel.demander({ ...a, n }).catch(() => null);
    if (!r) continue;
    if (r.inconnu) return presenter();
    if (r.erreur) ui.erreur = r.erreur;
    if (r.p !== undefined) m = r;
    if (ui.envoi === moment) ui.envoi = null;
    if (r.tard) suivre();
    return afficher();
  }
}

/* les mots */
const NOMS = { loup: "Loup", voyante: "Voyante", sorciere: "Sorcière", chasseur: "Chasseur", allumeur: "Allumeur", villageois: "Villageois", amoureux: "Amoureux" };
const nom = p => v.joueurs[p]?.nom ?? "?";
const liste = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l.at(-1);
const hote = () => v.hote === m.p;
function carte() {
  const meute = (m.meute || []).map(x => nom(x.p)), vus = Object.entries(m.vus);
  // Des textes de même longueur : on ne reconnaît pas une carte à son nombre de lignes.
  const t = {
    loup: () => meute.length ? `Tu es un loup. Ta meute : ${liste(meute)}. La nuit, vous choisissez ensemble une proie. Le jour, vous êtes très tristes pour elle.` : "Tu es le seul loup. La nuit, tu choisis une proie sans demander d'avis. Le jour, tu es très triste pour elle.",
    voyante: () => `Tu es la voyante. Chaque nuit, tu regardes la carte de quelqu'un. ${vus.length ? "Déjà vu : " + vus.map(([p, r]) => `${nom(p)}, ${NOMS[r].toLowerCase()}`).join(" ; ") + "." : "Tu n'as encore rien vu, et ça ne va pas durer."}`,
    sorciere: () => `Tu es la sorcière. Un flacon sauve la proie des loups, l'autre empoisonne. Un seul par nuit. ${m.potions.every(x => x) ? "Il te reste les deux." : m.potions[0] ? "Il te reste de quoi sauver." : m.potions[1] ? "Il te reste le poison." : "Ils sont vides."}`,
    chasseur: () => "Tu es le chasseur. Si tu meurs, tu emportes quelqu'un avec toi. Tu peux déjà réfléchir à qui, ça occupe.",
    allumeur: () => `Tu es l'allumeur. Une seule fois, tu allumes chez quelqu'un. ${m.eclaire ? `C'est fait, chez ${nom(m.eclaire.p)} : ${m.eclaire.loup ? "l'ombre d'un loup" : "une ombre humaine"}. Dis-le, ou mens.` : "La télé montre son ombre à tous, mais toi seul sais chez qui."}`,
    villageois: () => "Tu es un villageois. Pas de pouvoir : tes yeux, ta langue et ton vote. Souvent, ça suffit. Souvent, non.",
  }[m.role]();
  return `${t}\n\n${m.lie === null ? "Ton cœur est libre : personne ne te suivra dans la tombe." : `Ton cœur est à ${nom(m.lie)} : si l'un meurt, l'autre aussi.`}`;
}
const secret = dos => `<button class="secret" data-secret><span class="dos">${dos}</span><span class="texte">${esc(carte())}</span></button>`;

/* les écrans */
function accueil() {
  app.className = "";
  app.dernier = "";
  app.innerHTML = `<h1>Faim de loup</h1>
    <label>Le code sur la télé<input id="code" class="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}"></label>
    <label>Ton prénom<input id="nom" maxlength="10" autocomplete="off" spellcheck="false" enterkeyhint="go" value="${esc(moi.nom)}"></label>
    <div class="groupe"><h2>Ta marionnette</h2><div class="habits">${Papier.NOMS.map((x, i) => `<button data-a="habit" data-v="${i}" aria-pressed="${i === moi.habit}" aria-label="${x}">${Papier.buste(i)}</button>`).join("")}</div></div>
    <p class="erreur" role="alert">${esc(ui.erreur)}</p>
    <div class="bas"><button class="gros" data-a="entrer" ${ui.attente ? "disabled" : ""}>${ui.attente ? "On frappe à la porte" : "Entrer au village"}</button></div>`;
}
const bouton = (a, val, texte, actif, eteint) => `<button data-a="${a}" data-v="${esc(JSON.stringify(val))}" ${actif === undefined ? "" : `aria-pressed="${actif}"`} ${eteint ? "disabled" : ""}>${esc(texte)}</button>`;
const gens = retire => `<ul class="gens">${v.joueurs.map((j, p) => `<li class="${j.ici ? "" : "parti"}"><div>${Papier.buste(j.habit)}</div><span>${esc(j.nom)}</span>${retire && p !== m.p ? `<button data-a="exclure" data-v="${p}" aria-label="Retirer ${esc(j.nom)}">×</button>` : ""}</li>`).join("")}</ul>`;
function salon() {
  const j = v.joueurs[m.p], r = v.reglages, n = v.joueurs.length;
  const changer = `<button class="lien" data-a="changer">${hote() ? "Modifier" : "Changer de prénom ou de marionnette"}</button>`;
  const tete = hote() ? `<div class="hote"><div class="scene">${Papier.buste(j.habit)}</div><div><h2>${esc(j.nom)}, c'est toi l'hôte</h2>${changer}</div></div>` : `<div class="centre"><div class="scene">${Papier.buste(j.habit)}</div><h1>${esc(j.nom)}</h1><p class="gris">Tu es au village. ${esc(nom(v.hote))} ouvre la partie.</p>${changer}</div>`;
  if (!hote()) return tete + gens();
  return `${tete}${gens(true)}
    <div class="groupe"><h2>Le vote</h2><div class="choix">${bouton("vote-regle", "direct", "En direct", r.vote === "direct")}${bouton("vote-regle", "levee", "À main levée", r.vote === "levee")}</div></div>
    <div class="groupe"><h2>Les rôles</h2><div class="choix">${["voyante", "sorciere", "chasseur", "allumeur", "amoureux"].map(k => bouton("role", k, NOMS[k], r[k])).join("")}</div></div>
    <div class="bas"><p class="erreur">${esc(ui.erreur)}</p><button class="gros" data-a="lancer" ${n < 5 ? "disabled" : ""}>${n < 5 ? `Encore ${5 - n} habitant${n < 4 ? "s" : ""}` : "Que la nuit tombe"}</button></div>`;
}
function grille(actif, { points = {}, nuit = false, soi = false } = {}) {
  return `<div class="grille">${v.joueurs.map((j, p) => !j.joue ? "" : `<button data-a="vise" data-v="${p}" aria-pressed="${p === actif}" ${j.vivant && (soi || p !== m.p) ? "" : "disabled"}><i>${nuit ? Papier.gris(j.habit) : Papier.buste(j.habit, "#6b5f42", "#17140d")}</i>${esc(j.nom)}<b>${"<u></u>".repeat(points[p] || 0)}</b></button>`).join("")}</div>`;
}
const chrono = () => `<span data-temps></span>`;
function nuit() {
  const autres = (m.meute || []).map(x => nom(x.p)), tete = `<div class="tete"><span>Nuit ${v.nuit}</span>${chrono()}</div>`;
  if (v.phase === "choix") {
    const mot = {
      loup: `${autres.length ? `Avec ${liste(autres)}. ` : ""}${v.nuit === 1 ? "Première nuit, personne ne mord. Qui te fait envie ?" : "Qui la meute va-t-elle dévorer cette nuit ?"}`,
      voyante: "De qui veux-tu voir la carte cette nuit ?",
      sorciere: v.nuit === 1 || !m.potions?.[1] ? "De qui te méfies-tu le plus, à cette heure ?" : "Qui empoisonner, si tu te sers du flacon ?",
      allumeur: m.huile ? "Chez qui irais-tu allumer la lanterne ?" : "",
    }[m.role] || "Qui soupçonnes-tu le plus, à cette heure ?";
    const points = {};
    for (const x of m.meute || []) if (x.c !== null) points[x.c] = (points[x.c] || 0) + 1;
    return `${tete}<p class="mot">${esc(mot)}</p>${grille(ui.vise ?? m.choix, { points, nuit: true })}`;
  }
  const f = m.flacons, feu = m.huile && m.choix !== null, vu = m.role === "voyante" && m.choix !== null && m.vus[m.choix];
  const pari = ["Un loup", "Quelqu'un d'innocent", "Personne"], agit = f && (f.soin || f.poison);
  const mot = agit ? (f.soin ? `Les loups ont choisi ${m.proie === m.p ? "ta porte" : nom(m.proie)}. Que fais-tu de tes flacons ?` : "Personne à sauver cette nuit. Et le poison ?")
    : feu ? "Allumer la lanterne ? Une seule fois."
    : `${vu ? `${nom(m.choix)} : ${NOMS[vu].toLowerCase()}. ` : m.role === "loup" && m.proie !== null ? `La meute a choisi ${nom(m.proie)}. ` : ""}Demain, qui partira au vote ?`;
  const l = agit ? ["Ne rien faire", f.soin ? `Sauver ${m.proie === m.p ? "ta peau" : nom(m.proie)}` : "Personne à sauver", f.poison ? `Empoisonner ${nom(m.choix)}` : "Pas de poison cette nuit"] : feu ? ["Ne rien faire", `Allumer chez ${nom(m.choix)}`, "Attendre demain"] : pari;
  return `${tete}<p class="mot">${esc(mot)}</p><div class="trois">${l.map((x, i) => bouton("option", i, x, i === (ui.vise ?? m.option))).join("")}</div>`;
}
const BRUITS = ["Une porte grince", "Des pas au grenier", "Un hurlement", "Trois coups", "Du verre brisé", "Un souffle"];
function fantome() {
  const nuit = ["choix", "decision"].includes(v.phase), toutes = v.joueurs.map((j, p) => m.cartes?.[p] ? `${j.nom} : ${NOMS[m.cartes[p]].toLowerCase()}${m.lies[p] !== null ? `, en couple avec ${nom(m.lies[p])}` : ""}${j.vivant ? "" : " (fantôme)"}` : "").filter(Boolean).join("\n");
  return `<div class="tete"><span>${nuit ? "Nuit " + v.nuit : "Fantôme"}</span>${chrono()}</div><h1>Te voilà fantôme</h1>
    <div class="groupe"><h2>Hanter la télé</h2><div class="bruits">${BRUITS.map((x, i) => bouton("bruit", i, x, undefined, !nuit || m.hante)).join("")}</div><p class="gris">${m.hante ? "C'est fait pour cette nuit." : nuit ? "Un bruit par nuit. La télé choisit la seconde." : "Reviens à la tombée de la nuit."}</p></div>
    <div class="groupe"><h2>Qui va gagner ?</h2><div class="choix">${[["village", "Le village"], ["loups", "Les loups"], ...(v.amoureux ? [["amoureux", "Les amoureux"]] : [])].map(([k, x]) => bouton("pari", k, x, m.pari === k, m.pari && m.pari !== k)).join("")}</div><p class="gris">${m.pari ? "Ton pari est pris. Ne le dis à personne." : "Un seul pari, on ne revient pas dessus."}</p></div>
    <button class="secret haute" data-secret style="height:${70 + v.joueurs.length * 23}px"><span class="dos">Toutes les cartes.<br>Maintiens ton doigt, à l'abri des regards.</span><span class="texte">${esc(toutes)}</span></button>`;
}
const regarde = (titre, texte = "") => `<div class="centre"><h1>${titre}</h1><p class="gris">${texte}</p></div>`;
const commandes = () => hote() ? `<div class="commandes">${bouton("pause", 0, v.pause ? "Reprendre" : "Pause")}${bouton("minute", 0, "+ 1 min")}${bouton("voter", 0, "Voter")}${bouton("arreter", 0, ui.sur === "arreter" ? "Sûr ?" : "Arrêter")}</div>` : "";
const GAGNE = { village: "Le village a gagné", loups: "Les loups ont gagné", amoureux: "L'amour a gagné", personne: "Il ne reste personne", arret: "La nuit s'arrête là" };
function fin() {
  const g = v.gagnant, lie = v.bilan.lies.some(l => l.includes(m.p)), role = v.joueurs[m.p]?.carte;
  const bravo = !role || ["personne", "arret"].includes(g) ? "" : (g === "loups" ? role === "loup" : g === "village" ? role !== "loup" : lie) ? "Et toi avec." : "Mais pas toi.";
  return `<div class="centre" style="flex:none;padding:18px 0 0"><h1>${GAGNE[g]}</h1><p class="gris">${bravo}${m.pari && m.pari === g ? " Fantôme, tu avais vu juste." : ""}</p></div>
    <ul class="cartes">${v.joueurs.map((j, p) => j.carte ? `<li><div>${Papier.buste(j.habit)}</div><b>${esc(j.nom)}</b><span class="${j.carte}">${NOMS[j.carte]}${v.bilan.lies.some(l => l.includes(p)) ? ", en couple" : ""}</span></li>` : "").join("")}</ul>
    <div class="bas">${hote() ? `<p class="erreur">${esc(ui.erreur)}</p><button class="gros" data-a="lancer">Rejouer</button><button class="second" data-a="salon">Changer les réglages</button>` : '<p class="gris" style="text-align:center">Reste là, la partie suivante arrive.</p>'}</div>`;
}
function page() {
  if (!v) return regarde("La télé ne répond plus", "Garde cette page ouverte, elle reprendra toute seule.") + '<button class="lien" data-a="partir">Changer de salle</button>';
  if (!m || m.n !== v.n || !v.joueurs[m.p]) return null; // on garde l'écran d'avant, le temps que tout arrive
  const ph = v.phase;
  if (ph === "salon") return salon();
  if (ph === "fin") return fin();
  if (!m.joue) return regarde("La partie est commencée", "Tu entreras à la prochaine. Regarde la télé, c'est instructif.");
  if (["aube", "depart", "verdict"].includes(ph)) return regarde("Regarde la télé");
  if (ph === "tir" && v.tireur === m.p) return `<div class="tete"><span>Dernier geste</span>${chrono()}</div><h2>Qui emportes-tu avec toi ?</h2>${grille(ui.vise)}<div class="bas"><button class="gros" data-a="tirer" ${ui.vise === undefined ? "disabled" : ""}>${ui.vise === undefined ? "Choisis quelqu'un" : `Tirer sur ${esc(nom(ui.vise))}`}</button></div>`;
  if (ph === "tir") return regarde("Le chasseur vise", "Personne ne bouge.");
  const compteur = ph === "vote" && v.reglages.vote === "levee" && hote() ? `<div class="tete"><span>Tu comptes les mains</span></div><h2>Vers qui pointent-elles ?</h2>${grille(ui.vise, { soi: true })}<div class="bas"><button class="gros" data-a="main" ${ui.vise === undefined ? "disabled" : ""}>${ui.vise === undefined ? "Choisis quelqu'un" : `C'est ${esc(nom(ui.vise))}`}</button><button class="second" data-a="personne">Personne, c'est serré</button></div>` : "";
  if (compteur) return compteur;
  if (!m.vivant) return fantome() + (ph === "debat" ? commandes() : "");
  switch (ph) {
    case "cartes": return `<h1>Ta carte</h1><p class="gris">Tourne-toi, cache ton écran, puis regarde.</p>${secret("Maintiens ton doigt ici pour voir ta carte")}<div class="bas"><button class="gros" data-a="pret" ${m.pret || !ui.vu ? "disabled" : ""}>${m.pret ? "On attend les autres" : "C'est vu"}</button></div>`;
    case "choix": case "decision": return nuit();
    case "debat": return `<div class="temps">${chrono()}</div>${secret("Ta carte et ce que tu sais.<br>Maintiens ton doigt pour lire.")}<div class="bas"><button class="${m.pret ? "second" : "gros"}" data-a="pret">${m.pret ? "Finalement, attends" : "Prêt à voter"}</button>${commandes()}</div>`;
    case "vote": return v.reglages.vote === "direct" ? `<div class="tete"><span>Le vote</span>${chrono()}</div><h2>Contre qui votes-tu ?</h2>${grille(ui.vise === undefined ? m.vote : ui.vise)}<p class="gris">La télé le montre tout de suite. Touche encore pour retirer ta voix.</p>` : regarde("À trois, pointe quelqu'un", "La main levée, le doigt droit, et sans trembler.");
  }
}
function afficher() {
  if (!entre) return;
  if (v && m && m.n === v.n && ui.n !== v.n) { Object.assign(ui, { n: v.n, vise: undefined, sur: "", vu: false, erreur: "" }); scrollTo(0, 0); }
  if (!ui.envoi && v?.phase !== "tir" && !(v?.phase === "vote" && v.reglages.vote === "levee")) ui.vise = undefined;
  const html = page();
  if (html !== null && app.dernier !== html && !app.querySelector(".secret.vu")) {
    app.innerHTML = app.dernier = html;
    app.className = v && ["choix", "decision"].includes(v.phase) && m.vivant ? "nuit" : "";
  }
  app.classList.toggle("envoi", !!ui.envoi);
  battre();
}
function battre() {
  const e = app.querySelector("[data-temps]");
  if (!e || !v) return;
  const s = Math.max(0, Math.ceil((v.pause ?? (v.fin ? v.fin - tel.heure() : 0)) / 1000));
  const t = v.pause ? "pause" : v.phase === "debat" ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : v.fin ? s + " s" : "";
  if (e.textContent !== t) e.textContent = t;
}
setInterval(battre, 250);

/* les gestes */
function cacher() { const s = app.querySelector(".secret.vu"); if (s) { s.classList.remove("vu"); afficher(); } }
app.addEventListener("pointerdown", e => {
  const s = e.target.closest("[data-secret]");
  if (!s) return;
  e.preventDefault();
  s.classList.add("vu");
  if (!ui.vu) { ui.vu = true; const b = app.querySelector('[data-a="pret"]'); if (b && !m.pret) b.disabled = false; }
});
for (const x of ["pointerup", "pointercancel", "blur"]) addEventListener(x, cacher);
addEventListener("contextmenu", e => { if (e.target.closest?.("[data-secret]")) e.preventDefault(); });
app.addEventListener("click", e => {
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled) return;
  const a = b.dataset.a, x = b.dataset.v === undefined ? null : JSON.parse(b.dataset.v);
  switch (a) {
    case "habit": moi.habit = x; for (const h of app.querySelectorAll(".habits button")) h.setAttribute("aria-pressed", h === b); return;
    case "entrer": return entrer();
    case "changer": entre = false; ui.erreur = ""; return accueil();
    case "partir": entre = false; tel.quitter(); tel = null; code = ""; return accueil();
    case "vise":
      if (v.phase === "choix") { if ((m.meute || []).some(y => y.p === x)) return; ui.vise = x; dire({ type: "choix", p: x }); }
      else if (v.phase === "vote" && v.reglages.vote === "direct") { const deja = (ui.vise === undefined ? m.vote : ui.vise) === x; ui.vise = deja ? null : x; dire({ type: "vote", p: ui.vise }); }
      else ui.vise = x;
      return afficher();
    case "option": ui.vise = x; dire({ type: "option", o: x }); return afficher();
    case "pret": return dire({ type: "pret", v: !m.pret });
    case "tirer": return dire({ type: "tir", p: ui.vise });
    case "main": return dire({ type: "main", p: ui.vise });
    case "personne": return dire({ type: "main", p: null });
    case "bruit": return dire({ type: "bruit", b: x });
    case "pari": return dire({ type: "pari", c: x });
    case "vote-regle": return dire({ type: "regler", cle: "vote", v: x });
    case "role": return dire({ type: "regler", cle: x, v: !v.reglages[x] });
    case "arreter": if (ui.sur !== a) { ui.sur = a; return afficher(); } return dire({ type: a });
    default: return dire({ type: a, p: x });
  }
});
app.addEventListener("input", e => {
  if (e.target.id === "code") code = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "");
  if (e.target.id === "nom") moi.nom = e.target.value.trim();
});
app.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "INPUT") entrer(); });

if (Salle.codeOk(code) && moi.nom && garde.lire("fl-salle")?.code === code) entrer(); else accueil();
