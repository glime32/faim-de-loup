// Le théâtre d'ombres : le ciel, le village, le loup, les marionnettes. Tout est découpé une fois, puis glissé, tourné
// ou estompé par la puce graphique : jamais redessiné pendant qu'il bouge.
const Decor = (() => {
  const $ = id => document.getElementById(id);
  const DOUX = "cubic-bezier(.45,0,.2,1)", CHUTE = "cubic-bezier(.6,0,.95,.6)";
  const SOL = 806;
  const { CLAIR, COULEURS, LOUP, poly, rivet } = Papier;
  const plan = (classe, dedans, y, h, x = 0, l = 1920) => `<svg class="${classe}" viewBox="${x} ${y} ${l} ${h}" style="left:${x}px;top:${y}px;width:${l}px;height:${h}px" aria-hidden="true">${dedans}</svg>`;
  const bouge = (e, etapes, duree, plus = {}) => e.animate(etapes, { duration: duree * 1000, easing: DOUX, fill: "both", ...plus, delay: (plus.delay || 0) * 1000 });

  /* le décor */
  const cercles = (cx, cy, l) => l.map(([r, c]) => r ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>` : `<rect x="-300" y="-700" width="2520" height="2400" fill="${c}"/>`).join("");
  const JOUR = cercles(560, 640, [[0, "#4b130f"], [1180, "#7a2013"], [930, "#a83817"], [700, "#cf5a1c"], [490, "#e98327"], [310, "#f6b04a"], [170, "#ffe09a"]]);
  const NUIT = cercles(1190, 330, [[0, "#0a1626"], [900, "#0f2137"], [690, "#17314b"], [500, "#234763"], [345, "#38657f"], [232, CLAIR]]);
  const foret = (y, f, n, h, g) => { let s = `<path fill="${f}" d="M-60 1080V${y}`; for (let i = 0; i <= n; i++) { const x = i * 2040 / n - 60, k = h * (.65 + .35 * Math.sin(i * 2.7 + g)), b = y + 26 * Math.sin(i * .7 + g); s += `L${x - 1920 / n * .45} ${b}L${x} ${b - k}L${x + 1920 / n * .45} ${b}`; } return s + `V1080z"/>`; };
  const colline = f => `<path fill="${f}" d="M-60 1080V700C300 640 700 640 980 612C1200 590 1420 600 1980 706V1080z"/>`;
  const terre = '<path d="M-60 796q540-14 1020 0t1020 0v284H-60z"/>';
  const nuage = (f, l) => `<path fill="${f}" d="M0 70q${l * .1}-40 ${l * .24}-22 ${l * .1}-58 ${l * .3}-30 ${l * .16}-24 ${l * .26} 22 ${l * .14}-8 ${l * .2} 30z"/>`;

  // Une maison par joueur, toujours les mêmes pour un même nombre.
  const maisons = n => { const pas = Math.min(248, 1800 / n); return Array.from({ length: n }, (_, i) => [960 + (i - (n - 1) / 2) * pas * 1.02 - 34, pas * (.72 + .17 * ((i * 5) % 4) / 3), 170 + (i * 37) % 66, 130 + (i * 53) % 46]); };
  const fenetres = ([x, l, h, t], i, c, v) => {
    const p = i % 2 ? 10 : -12, u = Math.min(1, l / 170);
    const f = (dx, z, w, k) => `<g transform="translate(${x + dx} ${800 - z}) skewX(${-p / 3})"><rect width="${w * u}" height="${k * u}" fill="${v}"/><path d="M${w * u / 2} 0V${k * u}M0 ${k * u / 2}H${w * u}" stroke="${c}" stroke-width="5"/></g>`;
    return f(-l * .32, h * .74, 40, 48) + f(l * .14, h * .74, 40, 48) + f(-13 * u + p, h + t * .42, 28, 32);
  };
  const mur = c => ([x, l, h, t], i) => {
    const p = i % 2 ? 10 : -12, d = 26;
    return `<path fill="${c}" d="M${x - l / 2} 800l${p} ${-h}l${-d} 6L${x + p * 1.6} ${800 - h - t}L${x + l / 2 + p + d} ${804 - h}l${-d} -4L${x + l / 2} 800z"/><path fill="${c}" d="M${x + l * .2} ${800 - h - t * .35}v${-t * .62}h28v${t * .8}z"/>`;
  };
  let bati = 0;
  function batir(n) {
    if (bati === n) return;
    bati = n;
    const m = maisons(n);
    $("jour").innerHTML = plan("ciel", JOUR, -340, 1220, -20, 1960) + plan("loin", foret(660, "#a43f17", 34, 120, 1) + colline("#8f3213"), 480, 350, -50, 2020)
      + plan("village", m.map((x, i) => mur("#6f220f")(x, i) + fenetres(x, i, "#6f220f", "#4a140a")).join("") + terre, 330, 500, -40, 2000);
    $("noir").innerHTML = plan("ciel", NUIT, -280, 1160, -80, 2080) + `<div id="nuages">${plan("nuage", nuage("#0f2137", 620), 0, 90, 0, 620)}${plan("nuage", nuage("#17314b", 460), 0, 90, 0, 460)}</div>`
      + plan("loin", foret(660, "#0a1420", 34, 120, 1), 480, 350, -50, 2020) + `<div id="loup"><div id="loup-pas">${LE_LOUP}</div></div>` + plan("devant", colline("#060c14"), 580, 250, -50, 2020)
      + plan("village", m.map(mur("#04070c")).join("") + terre, 330, 500, -40, 2000)
      + m.map((x, i) => plan("feu", fenetres(x, i, "#04070c", "#ffbd55"), 800 - x[2] - x[3], x[2] + x[3], x[0] - 125, 250)).join("");
    feux = [...$("noir").querySelectorAll(".feu")];
    loup = Object.fromEntries(["queue", "cou", "machoire"].map(k => [k, $("loup").querySelector("." + k)]));
    loup.pattes = [...$("loup").querySelectorAll(".patte")];
    feux.forEach((f, i) => { f.style.transitionDelay = i * .13 + "s"; });
  }
  let feux = [], loup = null;

  /* le loup : sept morceaux et leurs charnières */
  const E = 1.5;
  function membre(classe, lignes, [ox, oy], plus = "", dx = 0, sens = 0) {
    const l = lignes.map(t => t.map(([x, y]) => [x + dx, y])), xs = l.flat().map(p => p[0]), ys = l.flat().map(p => p[1]);
    const x = Math.min(...xs) - 4, y = Math.min(...ys) - 4, w = Math.max(...xs) + 4 - x, h = Math.max(...ys) + 4 - y;
    return `<svg class="${classe}" data-s="${sens}" viewBox="${x} ${y} ${w} ${h}" style="left:${x * E}px;top:${y * E}px;width:${w * E}px;height:${h * E}px;transform-origin:${(ox - x) * E}px ${(oy - y) * E}px" aria-hidden="true">${l.map(t => poly(t)).join("")}${plus}</svg>`;
  }
  const LE_LOUP = membre("patte", [LOUP.arriere], [-128, 0], "", 22, -1) + membre("patte", [LOUP.avant], [96, 0], "", -24, 1) + membre("queue", [LOUP.queue], [-146, -26]) + membre("", [LOUP.corps], [0, 0])
    + membre("patte", [LOUP.arriere], [-128, 0], rivet(-126, 4), 0, 1) + membre("patte", [LOUP.avant], [96, 0], rivet(94, 6), 0, -1)
    + `<div class="cou" style="transform-origin:${84 * E}px ${-44 * E}px">${membre("", [LOUP.tete], [0, 0], `<polygon points="136,-80 152,-76 140,-72" fill="${CLAIR}"/>${rivet(84, -44)}`)}${membre("machoire", [LOUP.machoire], [138, -44])}</div>`;
  const marche = (duree, pas) => {
    const n = Math.round(duree / pas);
    bouge($("loup-pas"), [{ transform: "translateY(0)" }, { transform: "translateY(-11px)" }], pas / 2, { iterations: n * 2, direction: "alternate", easing: "ease-in-out", fill: "none" });
    for (const p of loup.pattes) bouge(p, [{ transform: `rotate(${21 * p.dataset.s}deg)` }, { transform: `rotate(${-21 * p.dataset.s}deg)` }], pas, { iterations: n, direction: "alternate", easing: "ease-in-out", fill: "none" });
  };
  const queue = duree => bouge(loup.queue, [{ transform: "rotate(-14deg)" }, { transform: "rotate(16deg)" }], .6, { iterations: Math.ceil(duree / .6), direction: "alternate", easing: "ease-in-out", fill: "none" });
  function hurler() {
    bouge(loup.cou, [{ transform: "rotate(8deg)" }, { transform: "rotate(-46deg)", offset: .22 }, { transform: "rotate(-50deg)", offset: .85 }, { transform: "rotate(0)" }], 2.6);
    bouge(loup.machoire, [{ transform: "rotate(0)" }, { transform: "rotate(24deg)", offset: .24 }, { transform: "rotate(24deg)", offset: .8 }, { transform: "rotate(0)" }], 2.5);
    Son.effet("hurlement");
  }
  const aller = (de, a, duree, easing) => bouge($("loup"), [{ transform: de }, { transform: a }], duree, { easing });
  // Il entre, s'arrête dans la lune, hurle, et s'en va. Toujours pareil, quoi que fassent les joueurs.
  function passage() {
    queue(8);
    aller("translateX(-360px)", "translateX(1155px)", 2.8, "linear"); marche(2.8, .433);
    tard(2.9, hurler);
    tard(5.8, () => { aller("translateX(1155px)", "translateX(2340px)", 2, "ease-in"); marche(2, .3); });
  }
  function retourDuLoup() {
    queue(6);
    aller("translateX(2340px) scaleX(-1)", "translateX(-420px) scaleX(-1)", 6, "linear"); marche(6, .433);
  }

  /* les marionnettes */
  const M = []; // une par place
  let rangee = { k: 0, cle: "" };
  const elem = (classe, html, ou) => { const e = document.createElement("div"); e.className = classe; e.innerHTML = html; ou.append(e); return e; };
  function disposer(n, ou) {
    const [g, d, max] = { salon: [600, 1880, .78], fin: [60, 1860, .94] }[ou] || [60, 1860, 1.22], pas = Math.min(248, (d - g) / n, ou === "salon" ? 190 : 248), k = Math.min(max, pas / 138);
    return { k, pas, x: i => (g + d) / 2 + (i - (n - 1) / 2) * pas, cle: n + (max < 1.22 ? ou : "") };
  }
  // Ceux qui arrivent en pleine partie attendent en coulisses : la rangée ne bouge pas.
  const rang = v => v.phase === "salon" ? v.joueurs.length : v.joueurs.filter(j => j.joue).length;
  function poser(v, entree) {
    const l = v.joueurs, voulue = disposer(Math.max(1, rang(v)), v.phase);
    if (rangee.cle !== voulue.cle) {
      rangee = voulue;
      $("gens").style.setProperty("--k", rangee.k);
    }
    while (M.length > l.length) { const m = M.pop(); m.e.remove(); m.nom.remove(); }
    l.forEach((j, i) => {
      let m = M[i];
      if (!m || m.habit !== j.habit) {
        m?.e.remove(); m?.nom.remove();
        const e = elem("m bas", `<div class="tige"><div class="corps"><div class="tourne"><div class="avant">${Papier.face(j.habit)}<div class="bras">${Papier.bras()}</div></div><div class="arriere"></div></div></div></div>`, $("gens"));
        m = M[i] = { e, habit: j.habit, tige: e.firstChild, tourne: e.querySelector(".tourne"), dos: e.querySelector(".arriere"), role: "", nom: elem("nom", "<span></span>", $("noms")) };
        e.style.setProperty("--d", 1.1 + (i % 3) * .2 + "s");
        e.offsetWidth;
      }
      m.x = rangee.x(i);
      m.e.style.left = m.x + "px";
      m.e.style.setProperty("--i", i);
      m.nom.style.left = m.x - rangee.pas / 2 + "px";
      m.nom.style.width = rangee.pas + "px";
      m.nom.style.fontSize = Math.min(v.phase === "salon" ? 32 : 40, (rangee.pas - 14) / (j.nom.length * .56)) + "px";
      const s = m.nom.firstChild;
      if (s.textContent !== j.nom) s.textContent = j.nom;
      m.e.classList.toggle("absent", !j.ici);
      m.nom.classList.toggle("absent", !j.ici);
      if (entree || !m.sens) regarder(i, i < rang(v) / 2 ? 1 : -1);
    });
  }
  const regarder = (i, sens) => { M[i].sens = sens; M[i].e.style.setProperty("--s", sens); };
  const lever = (i, degres) => M[i].e.style.setProperty("--b", degres + "deg");
  const montrerCarte = (i, role) => { const m = M[i]; if (m.role !== role) { m.role = role; m.dos.innerHTML = role ? Papier.dos(m.habit, role) : ""; } m.e.classList.toggle("montre", !!role); };
  function retourner(i, role) {
    const t = M[i].tourne, s = M[i].sens;
    bouge(t, [{ transform: `scale(${s}, 1)` }, { transform: `scale(0, 1.04)` }], .22, { easing: "ease-in", fill: "none" }).onfinish = () => {
      if (role !== "loup" && s < 0) regarder(i, 1); // un dessin à l'envers se lit mal
      montrerCarte(i, role);
      const f = M[i].sens;
      bouge(t, [{ transform: "scale(0, 1.04)" }, { transform: `scale(${f * 1.16}, 1.16)`, offset: .6 }, { transform: `scale(${f}, 1)` }], .5, { fill: "none" });
    };
    Son.effet(role === "loup" ? "revele" : "papier");
    M.forEach((m, q) => { if (q !== i) bouge(m.tige, [{ transform: "none" }, { transform: `translateX(${q < i ? -20 : 20}px) rotate(${q < i ? -8 : 8}deg)`, offset: .3 }, { transform: `translateX(${q < i ? -20 : 20}px) rotate(${q < i ? -8 : 8}deg)`, offset: .8 }, { transform: "none" }], 2.2, { fill: "none" }); });
  }
  function tomber(i) {
    Son.effet("craque");
    bouge(M[i].tige, [{ transform: "none" }, { transform: "rotate(-7deg)", offset: .16 }, { transform: "rotate(13deg)", offset: .42 }, { transform: "rotate(17deg)", offset: .55 }, { transform: "translate(40px, 470px) rotate(38deg)" }], 1, { easing: CHUTE });
    tard(.9, () => { M[i].e.classList.add("parti"); M[i].nom.classList.add("mort"); });
  }

  /* les textes */
  let suivi = null;
  function dire(texte, secondes = 0) {
    const d = $("dit");
    clearTimeout(suivi);
    texte = texte.replace(/ ([:;?!])/g, "\u00a0$1");
    if (d.textContent !== texte) {
      d.textContent = texte;
      if (texte) bouge(d, [{ opacity: 0 }, { opacity: 1 }], .3, { easing: "linear" });
    }
    if (secondes) suivi = setTimeout(() => { d.textContent = ""; }, secondes * 1000);
  }
  const haut = (titre = "", note = "") => { $("titre").textContent = titre; $("note").textContent = note; };
  const ETAIT = { loup: "était un loup.", voyante: "était la voyante.", sorciere: "était la sorcière.", chasseur: "était le chasseur.", allumeur: "était l'allumeur.", villageois: "n'avait rien à se reprocher." };
  const CAUSE = { nuit: n => `Cette nuit, c'était le tour de ${n}.`, amour: n => `${n} meurt de chagrin.`, tir: n => `La balle est pour ${n}.`, part: n => `${n} a quitté le village.`, vote: n => `Le village a choisi ${n}.` };
  function depart(v, { p, cause }, t) {
    const j = v.joueurs[p], nom = j.nom;
    tard(t, () => { dire(CAUSE[cause](nom)); if (cause === "amour") Son.dire("amoureux"); lever(p, cause === "vote" ? -128 : 0); });
    tard(t + 2, () => { retourner(p, j.carte); dire(`${nom} ${ETAIT[j.carte]}`); });
    if (cause === "vote") tard(t + 3.2, () => Son.dire(j.carte === "loup" ? "etait_loup" : "pas_loup"));
    tard(t + 6, () => tomber(p));
  }

  /* minuterie : ce qui est prévu pour plus tard s'oublie quand l'écran change, et attend pendant une pause */
  const prevus = new Set();
  let figees = [];
  function tard(s, f) { const m = { f, reste: s * 1000 }; prevus.add(m); armer(m); return m; }
  const armer = m => { m.debut = performance.now(); m.id = setTimeout(() => { prevus.delete(m); m.f(); }, m.reste); };
  function oublier() { for (const m of prevus) clearTimeout(m.id); prevus.clear(); }
  function geler(oui) {
    for (const m of prevus) if (oui) { clearTimeout(m.id); m.reste -= performance.now() - m.debut; } else armer(m);
    // Relancer une animation finie la rejouerait depuis le début : seules celles qui bougeaient s'arrêtent et repartent.
    if (oui) for (const a of figees = $("scene").getAnimations({ subtree: true }).filter(a => a.playState === "running" && !(a instanceof CSSAnimation))) a.pause();
    else for (const a of figees.splice(0)) if (a.playState === "paused") a.play();
  }

  /* les voix, écrites sur de petits papiers empilés au-dessus de celui qu'elles visent */
  const papiers = new Map();
  function votes(v) {
    const pile = {}, h = Math.min(46, 420 / Math.max(6, v.joueurs.length - 1));
    v.joueurs.forEach((j, p) => {
      const c = v.votes[p];
      let e = papiers.get(p);
      if (c === undefined) { if (e) { e.remove(); papiers.delete(p); if (j.vivant) lever(p, 0); } return; }
      const x = M[c].x - rangee.pas / 2 + 5, y = SOL - 352 * rangee.k - h * (pile[c] = (pile[c] || 0) + 1);
      if (!e) {
        e = elem("voix", "", $("voix"));
        e.textContent = j.nom;
        e.style.cssText = `width:${rangee.pas - 10}px;height:${h - 5}px;line-height:${h - 5}px;font-size:${Math.min(h * .72, rangee.pas * .19)}px;background:${COULEURS[j.habit]};transform:translate(${M[p].x - rangee.pas / 2}px,${SOL - 200}px)`;
        papiers.set(p, e);
        e.offsetWidth;
      }
      if (e.cible !== c) { e.cible = c; Son.effet("voix"); }
      e.style.transform = `translate(${x}px,${y}px)`;
      if (j.vivant && c !== p) { regarder(p, c > p ? 1 : -1); lever(p, -84); }
    });
  }
  const ranger = () => { for (const e of papiers.values()) e.remove(); papiers.clear(); };

  // À main levée : une main de papier se promène au-dessus des vivants, la télécommande la pose.
  let main = null;
  function viser(v, p) {
    main = p;
    $("main").hidden = false;
    $("main").style.transform = p === null ? "translate(1700px,300px)" : `translate(${M[p].x}px,${SOL - 352 * rangee.k - 20}px)`;
    $("main").dataset.dit = p === null ? "Personne" : v.joueurs[p].nom;
  }

  function hanter(v, b, p) {
    const e = elem("spectre", Papier.face(v.joueurs[p].habit, "#dde7ec", "#0a1626"), $("spectres")), x = 260 + Math.random() * 1400, s = Math.random() < .5 ? -1 : 1;
    e.style.left = x + "px";
    e.style.top = 700 + "px";
    bouge(e, [{ transform: `translateY(320px) scaleX(${s})`, opacity: 0 }, { transform: `translate(${s * 30}px,20px) scaleX(${s}) rotate(-4deg)`, opacity: .92, offset: .25 }, { transform: `translate(${s * -20}px,-30px) scaleX(${s}) rotate(5deg)`, opacity: .92, offset: .6 }, { transform: `translate(${s * 60}px,-260px) scaleX(${s}) rotate(-3deg)`, opacity: 0 }], 4.2, { easing: "ease-in-out" }).onfinish = () => e.remove();
    Son.effet(["porte", "pas", "hurlement", "coups", "verre", "souffle"][b]);
    if (b === 0 || b === 3) { const f = feux[Math.floor(Math.random() * feux.length)]; bouge(f, [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: .1 }, { opacity: 1 }], 1.4, { easing: "steps(5)", fill: "none" }); }
  }

  // La maison éclairée par l'allumeur : une grande fenêtre sans adresse, pendant que tout le monde est encore couché.
  const OMBRE = 9;
  function fenetre(loup) {
    const e = $("ombre");
    if (!e.children.length) e.innerHTML = `<div class="vitre">${plan("", '<rect width="560" height="660" fill="#e98327"/><circle cx="280" cy="300" r="300" fill="#f6b04a"/><circle cx="280" cy="300" r="205" fill="#ffe09a"/>', 0, 660, 0, 560)}<div class="qui"></div></div>`
      + plan("", '<path d="M0 0H560V660H0zM280 0V84M0 84H560" fill="none" stroke="#000" stroke-width="14"/><path d="M-40-34H600V0H-40zM-40 660H600V694H-40z"/>', -40, 740, -50, 660)
      + ["gauche", "droit"].map(c => `<div class="volet ${c}">${Papier.embleme("coeur")}</div>`).join("");
    const qui = e.querySelector(".qui"), volets = [...e.querySelectorAll(".volet")];
    const ouvrir = (de, a, duree) => volets.forEach(x => bouge(x, [{ transform: `scaleX(${de})` }, { transform: `scaleX(${a})` }], duree));
    qui.innerHTML = Papier.ombre(loup);
    for (const a of [...e.getAnimations({ subtree: true }), ...$("loup").getAnimations()]) a.cancel(); // le loup rentre en coulisses
    e.classList.add("la");
    bouge(e, [{ transform: "translateY(900px)" }, { transform: "none" }], .8);
    bouge(qui, [{ transform: "translateY(660px)" }, { transform: "none" }], 1.1, { delay: 2.1 });
    tard(1, () => { ouvrir(1, -.6, .9); Son.effet("volets"); });
    tard(2.2, () => { Son.effet(loup ? "revele" : "papier"); });
    tard(3.2, () => Son.dire(loup ? "ombre_loup" : "ombre_humain")); // la meute d'abord, puis la voix
    tard(OMBRE - .9, () => { ouvrir(-.6, 1, .35); Son.effet("ferme"); });
    tard(OMBRE - .5, () => bouge(e, [{ transform: "none" }, { transform: "translateY(900px)" }], .5, { easing: "ease-in" }));
    tard(OMBRE, () => e.classList.remove("la"));
  }

  /* une fonction par moment de la partie ; « entree » vaut vrai quand il commence */
  const vivants = v => v.joueurs.flatMap((j, p) => j.vivant ? [p] : []);
  const liste = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l.at(-1);
  const ECRANS = {
    cartes() {
      haut("", "");
      Son.dire("depart");
      tard(6, () => Son.dire("cartes"));
      M.forEach((m, i) => tard(1.6 + i * .16, () => {
        const c = elem("carte", "", m.tige);
        bouge(c, [{ transform: `translateY(${-560 * rangee.k}px) rotate(-14deg)` }, { transform: "translateY(0) rotate(5deg)", offset: .7, opacity: 1 }, { transform: "translateY(0) rotate(0)", offset: .88, opacity: 1 }, { transform: `translateY(${70 * rangee.k}px) scale(.2)`, opacity: 0 }], 1.8).onfinish = () => c.remove();
        Son.effet("papier");
      }));
    },
    choix(v) {
      haut(`Nuit ${v.nuit}`);
      Son.dire(v.nuit === 1 ? "premiere_nuit" : "nuit");
      tard(1.2, passage);
    },
    decision(v) {
      haut(`Nuit ${v.nuit}`);
      Son.dire("decision");
      tard(6, retourDuLoup);
    },
    aube(v) {
      haut();
      const jour = () => {
        $("scene").classList.remove("nuit");
        for (const m of M) m.e.classList.toggle("bas", m.e.classList.contains("parti"));
        Son.dire(v.nuit === 1 ? "aube_premiere" : v.morts.length > 1 ? "aube_plusieurs" : v.morts.length ? "aube_un" : "aube_personne");
        Son.effet("cloche");
      };
      const t = v.ombre ? OMBRE : 0;
      if (t) { fenetre(v.ombre === "loup"); tard(t, jour); } else jour();
      v.morts.forEach((m, i) => depart(v, m, t + 6.4 + i * 8));
    },
    depart(v) {
      haut();
      if (!v.morts.length) return Son.dire("chasseur_rien");
      Son.effet("tir");
      v.morts.forEach((m, i) => depart(v, m, .8 + i * 8));
    },
    tir(v) {
      haut("", `${v.joueurs[v.tireur].nom} vise quelqu'un`);
      Son.dire("chasseur");
    },
    debat(v, entree) {
      if (entree) {
        const premier = v.joueurs.filter(j => j.joue && !j.vivant).length;
        Son.dire("debat");
        if (premier && !dits.has("fantome")) { dits.add("fantome"); tard(9, () => Son.dire("fantome")); }
      }
      const l = vivants(v), prets = l.filter(p => v.joueurs[p].pret);
      haut("", prets.length ? `${prets.length} sur ${l.length} prêts à voter` : "");
      for (const p of l) lever(p, v.joueurs[p].pret ? -128 : 0);
    },
    vote(v, entree) {
      const direct = v.reglages.vote === "direct";
      if (entree) { Son.dire(direct ? "vote" : "levee"); Son.effet("cloche"); }
      haut("", direct ? "" : "Vers qui pointent le plus de mains ?");
      if (direct) return votes(v);
      if (main === null || !v.joueurs[main]?.vivant) viser(v, vivants(v)[0]); else viser(v, main);
    },
    verdict(v) {
      haut();
      votes(v);
      if (v.elu === null) { Son.dire("egalite"); dire("Personne ne part."); tard(3.5, ranger); return; }
      Son.dire("verdict");
      for (const p of vivants(v)) if (p !== v.elu) { regarder(p, v.elu > p ? 1 : -1); lever(p, -84); }
      tard(3.8, ranger);
      v.morts.forEach((m, i) => depart(v, m, 4.2 + i * 8));
    },
    fin(v) {
      haut();
      const g = v.gagnant;
      Son.dire("fin_" + g);
      const gagne = p => g === "loups" ? v.joueurs[p].carte === "loup" : g === "village" ? v.joueurs[p].carte !== "loup" : g === "amoureux" && v.bilan.lies.flat().includes(p);
      v.joueurs.forEach((j, p) => { if (j.joue && gagne(p)) tard(1.5 + p * .1, () => bouge(M[p].tige, [{ transform: "none" }, { transform: "translateY(-46px)" }, { transform: "none" }], .5, { iterations: 6, easing: "ease-out", fill: "none" })); });
      if (g === "loups") tard(2, () => { aller("translateX(-360px)", "translateX(1155px)", 2.8, "linear"); marche(2.8, .433); tard(2.9, hurler); });
    },
  };
  const dits = new Set();

  let vu = null;
  function montrer(v) {
    const entree = !vu || vu.n !== v.n || vu.phase !== v.phase, ph = v.phase, salon = ph === "salon";
    batir(salon ? 7 : Math.max(5, rang(v)));
    poser(v, entree);
    if (vu && !!vu.pause !== !!v.pause) geler(!!v.pause);
    vu = v;
    if (salon) for (const m of M) m.e.classList.remove("bas", "parti");
    if (!entree) { if (["debat", "vote"].includes(ph)) ECRANS[ph](v, false); return; }
    oublier();
    if (ph === "cartes") dits.clear();
    const couches = ["choix", "decision"].includes(ph) || (ph === "aube" && !!v.ombre), nuit = couches || (ph === "fin" && v.gagnant === "loups");
    document.body.dataset.ecran = ph;
    $("scene").classList.toggle("nuit", nuit);
    $("main").hidden = true;
    $("ombre").classList.remove("la");
    if (ph !== "verdict") ranger();
    dire("");
    const soudain = v.morts.map(m => m.p);
    v.joueurs.forEach((j, p) => {
      const m = M[p], la = salon || ph === "fin" ? salon || j.joue : j.joue && (j.vivant || (["aube", "depart", "verdict"].includes(ph) && soudain.includes(p)));
      for (const a of m.tige.getAnimations()) if (!(a instanceof CSSTransition)) a.cancel();
      m.e.classList.toggle("parti", !la);
      m.e.classList.toggle("bas", couches || !la);
      m.nom.classList.toggle("mort", j.joue && !la);
      m.nom.hidden = !salon && !j.joue;
      montrerCarte(p, ph === "fin" ? j.carte : "");
      if (ph !== "verdict") lever(p, 0);
      if (feux[p]) feux[p].classList.toggle("eteint", j.joue && !j.vivant && !soudain.includes(p));
    });
    if (ECRANS[ph]) ECRANS[ph](v, true);
  }

  return { montrer, dire, hanter, viser, vivants, liste, batir, get main() { return main; }, get prevus() { return prevus.size; } };
})();
