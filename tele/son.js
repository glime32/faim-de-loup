// La voix du narrateur et les bruits du village. Les bruits sont fabriqués une fois au démarrage, les voix lues d'avance.
// Sans son, ou sans fichier de voix, le jeu continue : le texte s'affiche toujours.
const Son = (() => {
  let c, sortie = null, effets = null, parole = null, vent = null;
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function note(t, f, d, v, { type = "sine", vers = f, a = .004, bas = 0 } = {}) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (vers !== f) o.frequency.exponentialRampToValueAtTime(vers, t + a + d);
    env(g, t, v, a, d);
    if (bas) { const l = c.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = bas; o.connect(l).connect(g); } else o.connect(g);
    g.connect(c.destination);
    o.start(t); o.stop(t + a + d + .02);
    return o;
  }
  const blanc = Float32Array.from({ length: 44100 }, () => Math.random() * 2 - 1);
  function souffle(t, d, v, type, f, { a = .002, vers = f, q = .8 } = {}) {
    const b = c.createBuffer(1, blanc.length, c.sampleRate), s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain();
    b.copyToChannel(blanc, 0);
    s.buffer = b; s.loop = true;
    l.type = type; l.Q.value = q;
    l.frequency.setValueAtTime(f, t);
    l.frequency.linearRampToValueAtTime(vers, t + a + d);
    env(g, t, v, a, d);
    s.connect(l).connect(g).connect(c.destination);
    s.start(t, Math.random()); s.stop(t + a + d + .02);
  }
  // Un loup : une voix qui monte, tient en tremblant, et retombe.
  function loup(t, f, v) {
    for (const [k, w] of [[1, 1], [2, .34], [3, .12]]) {
      const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      o.frequency.setValueAtTime(f * .55 * k, t);
      o.frequency.exponentialRampToValueAtTime(f * k, t + .55);
      o.frequency.setValueAtTime(f * k, t + 1.7);
      o.frequency.exponentialRampToValueAtTime(f * .62 * k, t + 2.7);
      l.frequency.value = 5.2; lg.gain.value = f * k * .012;
      l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(v * w, t + .5);
      g.gain.setValueAtTime(v * w, t + 1.7);
      g.gain.exponentialRampToValueAtTime(.0001, t + 2.8);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 2.85); l.start(t); l.stop(t + 2.85);
    }
  }
  const RECETTES = {
    hurlement: [3.6, () => { loup(0, 520, .34); loup(.7, 415, .1); }],
    porte: [1.5, () => { for (let i = 0; i < 26; i++) note(i * .045 + Math.sin(i) * .008, 300 + i * 9 + (i % 3) * 40, .035, .28 + .26 * (i % 2), { type: "sawtooth", bas: 1500 }); souffle(1.25, .16, .6, "lowpass", 500); }],
    pas: [2.4, () => { for (let i = 0; i < 5; i++) { note(i * .46, 92, .12, .7, { vers: 48 }); souffle(i * .46, .06, .25, "lowpass", 900); } }],
    coups: [1.6, () => { for (const t of [0, .42, .84]) { note(t, 150, .13, .9, { vers: 70 }); souffle(t, .04, .5, "bandpass", 900); } }],
    verre: [1.2, () => { souffle(0, .05, .6, "highpass", 3500); for (let i = 0; i < 14; i++) note(.02 + i * i * .004, 2200 + (i * 977) % 3400, .16, .13); }],
    souffle: [3, () => souffle(0, 1.7, 2, "bandpass", 300, { a: 1.1, vers: 900, q: 3 })],
    cloche: [3, () => { for (const [k, v, d] of [[1, .5, 2.6], [2, .26, 1.8], [2.76, .2, 1.2], [5.4, .08, .5]]) note(0, 262 * k, d, v); }],
    craque: [.5, () => { for (const [t, v] of [[0, .9], [.05, .5], [.12, .7]]) { souffle(t, .03, v, "bandpass", 1900); note(t, 220, .05, v * .5, { vers: 90 }); } }],
    papier: [.35, () => { souffle(0, .1, .22, "highpass", 2600); souffle(.12, .14, .16, "highpass", 1800); }],
    revele: [1.8, () => { note(0, 58, 1.5, .7, { vers: 40 }); for (const f of [110, 116.5, 155.6]) note(.02, f, 1.4, .16, { type: "sawtooth", bas: 800, a: .03 }); }],
    voix: [.14, () => { souffle(0, .03, .3, "bandpass", 2200); note(0, 330, .07, .3, { vers: 250 }); }],
    tir: [1.6, () => { souffle(0, .5, 1, "lowpass", 2600, { vers: 200 }); note(0, 130, .5, .9, { vers: 32 }); souffle(.35, .9, .12, "lowpass", 700); }],
    tic: [.12, () => { souffle(0, .015, .5, "bandpass", 2400); note(0, 900, .04, .16); }],
    arrivee: [.5, () => { souffle(0, .05, .2, "bandpass", 1500); note(.03, 294, .16, .3, { type: "triangle" }); note(.13, 392, .24, .3, { type: "triangle" }); }],
    touche: [.08, () => note(0, 220, .05, .25, { type: "triangle" })],
  };
  const faits = {};
  async function preparer() {
    for (const [n, [d, recette]] of Object.entries(RECETTES)) {
      c = new OfflineAudioContext(1, Math.ceil(d * 44100), 44100);
      recette();
      faits[n] = await c.startRendering();
      await new Promise(ok => setTimeout(ok, 40));
    }
    c = new OfflineAudioContext(1, 6 * 44100, 44100);
    for (let i = 0; i < 2; i++) souffle(i * 3, 1.6, .5, "bandpass", 260 + i * 90, { a: 1.35, vers: 420 - i * 60, q: 1.6 });
    faits.vent = await c.startRendering();
    sortie = new AudioContext({ latencyHint: "interactive" });
    effets = sortie.createGain(); effets.gain.value = .55; effets.connect(sortie.destination);
    parole = sortie.createGain(); parole.connect(sortie.destination);
    vent = sortie.createGain(); vent.gain.value = 0; vent.connect(sortie.destination);
    const s = sortie.createBufferSource();
    s.buffer = faits.vent; s.loop = true;
    s.connect(vent); s.start();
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
  function souffler() { if (vent) { const t = sortie.currentTime; vent.gain.cancelScheduledValues(t); vent.gain.setTargetAtTime(dehors ? (performance.now() < fin ? .1 : .28) : 0, t, .6); } }

  /* la voix */
  const lues = new Map(), manque = new Set(), rangs = {};
  const lire = nom => new Promise((ok, non) => { // « fetch » refuse les fichiers d'une appli de télé
    const x = new XMLHttpRequest();
    x.open("GET", `voix/${nom}.mp3`);
    x.responseType = "arraybuffer";
    x.onload = () => x.response?.byteLength && x.status < 400 ? ok(x.response) : non();
    x.onerror = non;
    x.send();
  });
  async function voix(nom) {
    if (manque.has(nom) || !sortie) return null;
    if (!lues.has(nom)) lues.set(nom, lire(nom).then(b => sortie.decodeAudioData(b)).catch(() => { manque.add(nom); return null; }));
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
  async function dire(cle) {
    if (!PHRASES[cle]) return;
    const n = prochaine(cle), texte = PHRASES[cle][n], demande = performance.now(), ici = instant;
    rangs[cle] = (n + 1) % PHRASES[cle].length;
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
  return { preparer, effet, dire, moment, geler, faits, couper() { try { source?.stop(); } catch {} fin = 0; } };
})();
