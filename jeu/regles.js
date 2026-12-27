// Les règles, sans écran ni réseau. La télé fait avancer la partie avec tic() et demander(), et garde « etat » tel quel :
// il suffit de le lui rendre pour reprendre au même endroit.
const Regles = (() => {
  const MIN = 5, MAX = 12, BRUITS = 6, HABITS = 12;
  const DES = { voyante: 5, sorciere: 5, chasseur: 7, allumeur: 8, amoureux: 8 }; // à partir de combien de joueurs
  const POUVOIRS = ["voyante", "sorciere", "chasseur", "allumeur"];
  const DUREE = { cartes: 45000, choix: 30000, decision: 20000, debat: 180000, vote: 25000, tir: 20000 };
  const PAR_MORT = 8000, OMBRE = 9000;

  const loups = n => n >= 12 ? 3 : n >= 7 ? 2 : 1;
  function village(n, reglages) {
    const l = Array(loups(n)).fill("loup").concat(POUVOIRS.filter(r => reglages[r] && n >= DES[r]));
    return l.concat(Array(Math.max(0, n - l.length)).fill("villageois"));
  }

  const neuf = () => ({
    v: 1, phase: "salon", n: 0, tour: 0, fin: null, pause: null, joueurs: [],
    reglages: { vote: "direct", voyante: true, sorciere: true, chasseur: true, allumeur: true, amoureux: true },
    choix: {}, options: {}, votes: {}, proie: null, ombre: null, morts: [], elu: null, tireur: null, apres: "", gagnant: "",
  });

  const habitant = ({ id, nom, habit, ici }) => ({ id, nom, habit, ici, joue: false, vivant: false, role: null });

  function creer({ etat = null, hasard = Math.random, heure = Date.now, change = () => {}, bruit = () => {} } = {}) {
    const S = etat || neuf();
    const au = l => l[Math.floor(hasard() * l.length)];
    const vivants = () => S.joueurs.flatMap((j, p) => j.vivant ? [p] : []);
    const enJeu = () => !["salon", "fin"].includes(S.phase);
    const hote = () => S.joueurs.findIndex(j => j.ici);

    function aller(phase, duree) {
      S.phase = phase;
      S.n++;
      S.pause = null;
      S.fin = duree ? heure() + duree : null;
      for (const j of S.joueurs) j.pret = false;
      change();
    }

    function lancer() {
      const absent = S.joueurs.find(j => !j.ici);
      if (absent) return { erreur: `${absent.nom} ne répond plus. Attends son retour, ou joue sans.` };
      if (S.joueurs.length < MIN) return { erreur: `Il faut être au moins ${MIN}.` };
      const roles = village(S.joueurs.length, S.reglages);
      S.joueurs = S.joueurs.map(j => {
        const role = roles.splice(Math.floor(hasard() * roles.length), 1)[0];
        return { ...habitant(j), joue: true, vivant: true, role, lie: null, soin: role === "sorciere", poison: role === "sorciere", huile: role === "allumeur", eclaire: null, vus: {}, pari: null, hante: 0, flair: 0, part: false, pret: false };
      });
      if (S.reglages.amoureux && S.joueurs.length >= DES.amoureux) {
        const a = au(vivants()), b = au(vivants().filter(p => p !== a));
        S.joueurs[a].lie = b;
        S.joueurs[b].lie = a;
      }
      Object.assign(S, { tour: 0, choix: {}, options: {}, votes: {}, proie: null, ombre: null, morts: [], elu: null, tireur: null, gagnant: "" });
      aller("cartes", DUREE.cartes);
      return {};
    }

    function nuit() {
      S.tour++;
      Object.assign(S, { choix: {}, options: {}, votes: {}, proie: null, ombre: null, morts: [], elu: null });
      aller("choix", DUREE.choix);
    }

    function finChoix() {
      const voix = {};
      for (const p of vivants()) {
        const c = S.choix[p], j = S.joueurs[p];
        if (c === undefined) continue;
        if (j.role === "loup") voix[c] = (voix[c] || 0) + 1;
        if (j.role === "voyante") j.vus[c] = S.joueurs[c].role;
        if ((["villageois", "chasseur"].includes(j.role) || (j.role === "allumeur" && !j.huile)) && S.joueurs[c].role === "loup") j.flair++;
      }
      const plus = Math.max(...Object.values(voix)), l = Object.keys(voix).filter(p => voix[p] === plus);
      S.proie = S.tour > 1 && l.length ? Number(au(l)) : null; // personne ne meurt la première nuit
      aller("decision", DUREE.decision);
    }

    // Ce que la sorcière peut faire cette nuit. Sans rien à faire, elle parie comme les autres.
    const flacons = p => {
      const j = S.joueurs[p];
      return { soin: j.soin && S.proie !== null, poison: j.poison && S.tour > 1 && S.choix[p] !== undefined };
    };
    // L'allumeur ne sert qu'une fois : tant qu'il a de l'huile, et s'il a touché une maison.
    const lanterne = p => S.joueurs[p].role === "allumeur" && S.joueurs[p].huile && S.choix[p] !== undefined;

    function finDecision() {
      const l = [];
      let proie = S.proie;
      for (const p of vivants()) {
        const j = S.joueurs[p];
        const f = flacons(p), feu = lanterne(p), o = S.options[p];
        if (!f.soin && !f.poison && !feu) continue; // celui-là parie sur le vote de demain
        delete S.options[p];
        if (o === 1 && f.soin) { j.soin = false; proie = null; }
        if (o === 2 && f.poison) { j.poison = false; l.push(S.choix[p]); }
        if (o === 1 && feu) {
          j.huile = false;
          j.eclaire = { p: S.choix[p], loup: S.joueurs[S.choix[p]].role === "loup" };
          S.ombre = j.eclaire.loup ? "loup" : "humain"; // la télé montre l'ombre, jamais la maison
        }
      }
      if (proie !== null) l.unshift(proie);
      S.apres = "debat";
      tuer(l, "nuit");
      aller("aube", 7000 + (S.ombre ? OMBRE : 0) + (S.morts.length ? S.morts.length * PAR_MORT : 3500));
    }

    function tuer(liste, cause) {
      S.morts = [];
      const file = liste.map(p => [p, cause]);
      for (const p of vivants()) if (S.joueurs[p].part) file.push([p, "part"]);
      while (file.length) {
        const [p, c] = file.shift(), j = S.joueurs[p];
        if (!j.vivant) continue;
        j.vivant = false;
        S.morts.push({ p, cause: c });
        if (j.role === "chasseur" && c !== "part") S.tireur = p;
        if (j.lie !== null) file.push([j.lie, "amour"]);
      }
    }

    function gagnant() {
      const v = vivants(), l = v.filter(p => S.joueurs[p].role === "loup");
      if (!v.length) return "personne";
      if (v.length === 2 && S.joueurs[v[0]].lie === v[1]) return "amoureux";
      if (!l.length) return "village";
      return l.length * 2 >= v.length ? "loups" : "";
    }

    function apresMorts() {
      if (S.tireur !== null && vivants().length) return aller("tir", DUREE.tir);
      S.tireur = null;
      const g = gagnant();
      if (g) { S.gagnant = g; return aller("fin"); }
      if (S.apres === "debat") aller("debat", DUREE.debat); else nuit();
    }

    function tirer(cible) {
      S.tireur = null;
      tuer(cible === null ? [] : [cible], "tir");
      aller("depart", S.morts.length ? 2500 + S.morts.length * PAR_MORT : 5000);
    }

    function verdict(elu) {
      const o = elu === null ? 2 : S.joueurs[elu].role === "loup" ? 0 : 1;
      for (const [p, x] of Object.entries(S.options)) if (x === o) S.joueurs[p].flair++;
      S.elu = elu;
      S.apres = "nuit";
      tuer(elu === null ? [] : [elu], "vote");
      aller("verdict", S.morts.length ? 4500 + S.morts.length * PAR_MORT : 7000);
    }
    function finVote() {
      const voix = {};
      for (const c of Object.values(S.votes)) voix[c] = (voix[c] || 0) + 1;
      const plus = Math.max(0, ...Object.values(voix)), l = Object.keys(voix).filter(p => voix[p] === plus);
      verdict(l.length === 1 ? Number(l[0]) : null);
    }

    function suivant() {
      switch (S.phase) {
        case "cartes": return nuit();
        case "choix": return finChoix();
        case "decision": return finDecision();
        case "aube": case "depart": case "verdict": return apresMorts();
        case "tir": return tirer(null);
        case "debat": return aller("vote", S.reglages.vote === "direct" ? DUREE.vote : 0);
        case "vote": if (S.reglages.vote === "direct") finVote();
      }
    }

    /* ce que chacun peut demander */
    const vise = (p, de = -1) => Number.isInteger(p) && !!S.joueurs[p]?.vivant && p !== de;
    const visable = (p, c) => vise(c, p) && !(S.joueurs[p].role === "loup" && S.joueurs[c].role === "loup");

    function entrer(id, a) {
      const nom = String(a.nom ?? "").replace(/[\p{C}<>&]/gu, "").replace(/\s+/g, " ").trim().slice(0, 10);
      if (!nom) return { erreur: "Il faut un prénom." };
      const pareil = (x, y) => x.localeCompare(y, "fr", { sensitivity: "base" }) === 0;
      let p = S.joueurs.findIndex(j => j.id === id);
      const autre = S.joueurs.findIndex(j => j.id !== id && pareil(j.nom, nom));
      if (autre >= 0) {
        // Un autre téléphone au même prénom : il reprend la place seulement si l'ancien ne répond plus. La télé le dit à tous.
        if (S.joueurs[autre].ici || p >= 0) return { erreur: "Ce prénom est déjà pris." };
        S.joueurs[autre].id = id;
        S.joueurs[autre].ici = true;
        S.retour = { p: autre, quand: heure() };
        change();
        return prive(autre);
      }
      if (p >= 0 && enJeu()) return prive(p);
      if (p < 0 && S.joueurs.length >= MAX) return { erreur: `Le village est plein : ${MAX} habitants.` };
      const pris = new Set(S.joueurs.filter((_, i) => i !== p).map(j => j.habit));
      let habit = Number.isInteger(a.habit) && a.habit >= 0 && a.habit < HABITS ? a.habit : 0;
      while (pris.has(habit)) habit = (habit + 1) % HABITS;
      if (p < 0) p = S.joueurs.push(habitant({ id, ici: true })) - 1;
      Object.assign(S.joueurs[p], { nom, habit });
      change();
      return prive(p);
    }

    function agir(p, a) {
      const j = S.joueurs[p];
      if (a.type === "moi") return prive(p);
      if (a.n !== S.n) return { ...prive(p), tard: true };
      const refus = { ...prive(p), refus: true };
      switch (a.type) {
        case "pret":
          if (!j.vivant || !["cartes", "debat"].includes(S.phase)) return refus;
          j.pret = a.v !== false;
          if (vivants().every(q => S.joueurs[q].pret)) suivant(); else change();
          break;
        case "choix":
          if (S.phase !== "choix" || !j.vivant || !visable(p, a.p)) return refus;
          S.choix[p] = a.p;
          change(true);
          break;
        case "option":
          if (S.phase !== "decision" || !j.vivant || ![0, 1, 2].includes(a.o)) return refus;
          S.options[p] = a.o;
          change(true);
          break;
        case "vote":
          if (S.phase !== "vote" || S.reglages.vote !== "direct" || !j.vivant || !(a.p === null || vise(a.p, p))) return refus;
          if (a.p === null) delete S.votes[p]; else S.votes[p] = a.p;
          change();
          break;
        case "tir":
          if (S.phase !== "tir" || S.tireur !== p || !vise(a.p)) return refus;
          tirer(a.p);
          break;
        case "pari":
          if (!enJeu() || !j.joue || j.vivant || j.pari || !["village", "loups", "amoureux"].includes(a.c)) return refus;
          j.pari = a.c;
          change(true);
          break;
        case "bruit":
          if (!["choix", "decision"].includes(S.phase) || !j.joue || j.vivant || j.hante === S.tour || !(a.b >= 0 && a.b < BRUITS && a.b % 1 === 0)) return refus;
          j.hante = S.tour;
          change(true);
          bruit(a.b, p);
          break;
        default:
          if (p !== hote()) return refus;
          return { ...commander(a), ...prive(p) };
      }
      return prive(p);
    }

    function auSalon() {
      S.joueurs = S.joueurs.map(habitant);
      Object.assign(S, { morts: [], elu: null, votes: {}, gagnant: "" });
      aller("salon");
    }

    // L'hôte sur son téléphone, ou la télécommande.
    function commander(a) {
      switch (a.type) {
        case "regler":
          if (enJeu() || !(a.cle in S.reglages)) return {};
          if (a.cle === "vote" ? !["direct", "levee"].includes(a.v) : typeof a.v !== "boolean") return {};
          S.reglages[a.cle] = a.v;
          change();
          return {};
        case "lancer": return enJeu() ? {} : lancer();
        case "salon": if (S.phase === "fin") auSalon(); return {};
        case "voter": if (S.phase === "debat") suivant(); return {};
        case "minute": if (S.phase === "debat") { if (S.pause) S.pause += 60000; else S.fin += 60000; change(); } return {};
        case "main": if (S.phase === "vote" && S.reglages.vote === "levee" && (a.p === null || vise(a.p))) verdict(a.p); return {};
        case "pause":
          if (S.pause !== null) { S.fin = heure() + S.pause; S.pause = null; change(); }
          else if (S.fin) { S.pause = Math.max(1000, S.fin - heure()); S.fin = null; change(); }
          return {};
        case "exclure":
          if (!S.joueurs[a.p]) return {};
          if (enJeu() && S.joueurs[a.p].joue) S.joueurs[a.p].part = true; // sort au prochain matin ou au prochain vote
          else { if (S.phase === "fin") auSalon(); S.joueurs.splice(a.p, 1); }
          change();
          return {};
        case "arreter": if (enJeu()) { S.gagnant = "arret"; S.tireur = null; aller("fin"); } return {};
      }
      return {};
    }

    /* ce que tout le monde peut voir, et ce que voit un seul téléphone */
    const montree = p => S.phase === "fin" || (S.joueurs[p].joue && !S.joueurs[p].vivant);
    function vue() {
      const fin = S.phase === "fin", l = S.joueurs, dit = l.length && enJeu() ? l.filter(j => j.joue).map(j => j.role) : village(Math.max(MIN, l.length), S.reglages);
      return {
        v: 1, phase: S.phase, n: S.n, nuit: S.tour, fin: S.fin, pause: S.pause, reglages: S.reglages, hote: hote(), retour: S.retour || null,
        joueurs: l.map((j, p) => ({ nom: j.nom, habit: j.habit, ici: j.ici, joue: j.joue, vivant: j.vivant, pret: S.phase === "debat" && !!j.pret, carte: j.joue && montree(p) ? j.role : null })),
        village: ["loup", ...POUVOIRS, "villageois"].map(r => [r, dit.filter(x => x === r).length]).filter(x => x[1]),
        amoureux: S.reglages.amoureux && l.length >= DES.amoureux,
        votes: ["vote", "verdict"].includes(S.phase) && S.reglages.vote === "direct" ? S.votes : {},
        ombre: S.phase === "aube" ? S.ombre : null, morts: S.morts, elu: S.elu, tireur: S.phase === "tir" ? S.tireur : null, gagnant: S.gagnant,
        bilan: fin ? { lies: l.flatMap((j, p) => j.lie > p ? [[p, j.lie]] : []), flair: l.map(j => j.flair || 0), paris: l.map(j => j.pari || null) } : null,
      };
    }
    function prive(p) {
      const j = S.joueurs[p], nuit = ["choix", "decision"].includes(S.phase), meute = j.role === "loup" && enJeu();
      const f = nuit && S.phase === "decision" && j.vivant && j.role === "sorciere" ? flacons(p) : null;
      return {
        p, n: S.n, joue: !!j.joue, vivant: !!j.vivant, role: j.role, lie: j.lie ?? null, pret: !!j.pret,
        meute: meute ? S.joueurs.flatMap((x, q) => q !== p && x.role === "loup" ? [{ p: q, c: S.phase === "choix" ? S.choix[q] ?? null : null }] : []) : null,
        proie: S.phase === "decision" && j.vivant && (meute || f?.soin) ? S.proie : null,
        flacons: f, potions: j.role === "sorciere" ? [j.soin, j.poison] : null,
        vus: j.vus || {}, huile: j.role === "allumeur" ? j.huile : null, eclaire: j.eclaire ?? null,
        choix: S.choix[p] ?? null, option: S.options[p] ?? null, vote: S.votes[p] ?? null,
        cartes: j.joue && !j.vivant && enJeu() ? S.joueurs.map(x => x.role) : null, lies: j.joue && !j.vivant && enJeu() ? S.joueurs.map(x => x.lie ?? null) : null,
        pari: j.pari || null, hante: !!j.hante && j.hante === S.tour,
      };
    }

    return {
      etat: S, vue, commander,
      demander(id, a) {
        if (a.type === "entrer") return entrer(id, a);
        const p = S.joueurs.findIndex(j => j.id === id);
        return p < 0 ? { inconnu: true } : agir(p, a);
      },
      signe(id, ici) {
        const j = S.joueurs.find(x => x.id === id);
        if (j && j.ici !== ici) { j.ici = ici; change(); }
      },
      tic() { if (S.fin && heure() >= S.fin) suivant(); },
    };
  }

  return { creer, village, loups, MIN, MAX, BRUITS, HABITS, DES, POUVOIRS, DUREE };
})();
if (typeof module !== "undefined") module.exports = Regles;
