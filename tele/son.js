// La voix du narrateur et les bruits du village. Les bruits sont lus une fois au démarrage, les voix juste avant de servir.
// Sans son, ou sans fichier de voix, le jeu continue : le texte s'affiche toujours.
const Son = (() => {
  let sortie = null, effets = null, parole = null, vent = null;
  // De vrais enregistrements : leurs auteurs sont dans bruits/SOURCES.md.
  const BRUITS = ["touche", "arrivee", "papier", "hurlement", "cloche", "porte", "pas", "coups", "verre", "souffle", "volets", "ferme", "voix", "craque", "revele", "tir", "tic", "vent"];
  const faits = {};
  async function preparer() {
    const choisie = garde.lire("fl-voix");
    if (VOIX[choisie]) conteur = choisie;
    sortie = new AudioContext({ latencyHint: "interactive" });
    effets = sortie.createGain(); effets.gain.value = .8; effets.connect(sortie.destination);
    parole = sortie.createGain(); parole.connect(sortie.destination);
    vent = sortie.createGain(); vent.gain.value = 0; vent.connect(sortie.destination);
    for (const n of BRUITS) {
      faits[n] = await lire(`bruits/${n}`).then(b => sortie.decodeAudioData(b)).catch(() => null);
      await new Promise(ok => setTimeout(ok, 40));
    }
    if (!faits.vent) return;
    const s = sortie.createBufferSource();
    s.buffer = faits.vent; s.loop = true;
    s.loopStart = .1; s.loopEnd = 16.1; // les bords du fichier ne servent pas : la boucle est sans couture
    s.connect(vent); s.start(0, .1);
    souffler();
  }
  function jouer(tampon, ou) {
    if (!sortie || !tampon) return null;
    if (sortie.state === "suspended") sortie.resume();
    const s = sortie.createBufferSource();
    s.buffer = tampon;
    s.connect(ou);
    s.start();
    return s;
  }
  const effet = n => jouer(faits[n], effets);
  // Le vent ne souffle que la nuit, et baisse quand le narrateur parle.
  let dehors = false;
  function souffler() { if (vent) { const t = sortie.currentTime; vent.gain.cancelScheduledValues(t); vent.gain.setTargetAtTime(dehors ? (performance.now() < fin ? .2 : .55) : 0, t, .6); } }

  /* la voix : seules les phrases de celle qui est choisie se chargent */
  const lues = new Map(), manque = new Set(), rangs = {};
  let conteur = Object.keys(VOIX)[0];
  function choisir(id) {
    if (!VOIX[id] || id === conteur) return;
    conteur = id;
    garde.ecrire("fl-voix", id);
    lues.clear();
    manque.clear();
  }
  // Tous disent la même phrase, pour comparer. Passer au suivant coupe celui qui parle.
  function essayer(id) { couper(); choisir(id); dire("nuit", 0); }
  const lire = nom => new Promise((ok, non) => { // « fetch » refuse les fichiers d'une appli de télé
    const x = new XMLHttpRequest();
    x.open("GET", `${nom}.mp3`);
    x.responseType = "arraybuffer";
    x.onload = () => x.response?.byteLength && x.status < 400 ? ok(x.response) : non();
    x.onerror = non;
    x.send();
  });
  async function voix(nom) {
    if (manque.has(nom) || !sortie) return null;
    if (!lues.has(nom)) {
      const de = conteur;
      lues.set(nom, lire(`voix/${de}/${nom}`).then(b => sortie.decodeAudioData(b)).catch(() => { if (de === conteur) manque.add(nom); return null; }));
    }
    return lues.get(nom);
  }
  const prochaine = cle => { const n = PHRASES[cle].length; return rangs[cle] = rangs[cle] ?? Math.floor(Math.random() * n); };
  // Les phrases du moment suivant se préparent pendant celui-ci ; les autres s'oublient.
  const SUITE = {
    salon: ["depart", "cartes"], cartes: ["premiere_nuit", "decision"], choix: ["decision", "aube_premiere", "aube_personne", "aube_un"], decision: ["ombre_loup", "ombre_humain", "aube_premiere", "aube_personne", "aube_un", "aube_plusieurs", "debat", "chasseur"],
    aube: ["debat", "fantome", "chasseur", "amoureux", "fin_loups"], debat: ["trente", "vote", "levee"], vote: ["verdict", "egalite", "etait_loup", "pas_loup"], verdict: ["etait_loup", "pas_loup", "amoureux", "nuit", "chasseur", "fin_village", "fin_loups"],
    tir: ["chasseur_rien", "amoureux"], depart: ["amoureux", "nuit", "debat", "fin_village", "fin_loups"], fin: ["depart", "cartes"],
  };
  let instant = 0;
  function moment(phase) {
    instant++;
    dehors = ["choix", "decision"].includes(phase);
    souffler();
    setTimeout(async () => {
      const noms = (SUITE[phase] || []).map(k => `${k}-${prochaine(k)}`);
      for (const n of lues.keys()) if (!noms.includes(n)) lues.delete(n);
      for (const n of noms) { await voix(n); await new Promise(ok => setTimeout(ok, 120)); }
    }, 2500);
  }

  let fin = 0, source = null, figee = false;
  async function dire(cle, rang = null) {
    if (!PHRASES[cle]) return;
    const n = rang ?? prochaine(cle), texte = PHRASES[cle][n], demande = performance.now(), ici = instant;
    if (rang === null) rangs[cle] = (n + 1) % PHRASES[cle].length;
    const tampon = await voix(`${cle}-${n}`);
    while (performance.now() < fin) await new Promise(ok => setTimeout(ok, 80));
    if (ici !== instant || performance.now() - demande > 5000 || figee) return; // trop tard, le moment est passé
    const duree = tampon ? tampon.duration : 1 + texte.length / 15;
    fin = performance.now() + duree * 1000 + 250;
    source = tampon && jouer(tampon, parole);
    Decor.dire(texte, duree + 1.2);
    souffler();
    setTimeout(souffler, duree * 1000 + 300);
  }
  function geler(oui) { figee = oui; if (sortie) oui ? sortie.suspend() : sortie.resume(); }
  function couper() { instant++; try { source?.stop(); } catch {} fin = 0; }
  return { preparer, effet, dire, moment, geler, faits, choisir, essayer, couper, get conteur() { return conteur; } };
})();
