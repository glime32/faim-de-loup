// Les marionnettes de papier, pour la télé et les téléphones. Tout est découpé ici, aucune image à charger.
const Papier = (() => {
  const CLAIR = "#f3dfa8", NOIR = "#000";
  const COULEURS = ["#e8402f", "#ff9a2e", "#3fa0ff", "#ffd23c", "#ff8fb0", "#35c08a", "#f1e9d6", "#7fdcf0", "#b4dd3a", "#b8763e", "#a9b4bd", "#c2285c"];
  const NOMS = ["Le bonnet", "Le haut-de-forme", "Le chignon", "Le béret", "La mèche", "Les épis", "La casquette", "Le melon", "Le chapeau de paille", "La toque", "Les nattes", "Le bicorne"];
  const CHAPEAUX = [
    '<path d="M-40-262C-34-318 22-322 40-262z"/><circle cx="-2" cy="-314" r="11"/>',
    '<path d="M-66-262h128l-12-12h-22l-6-54h-50l-6 54h-22z"/>',
    '<circle cx="-24" cy="-286" r="21"/><path d="M-42-240c-6-44 60-56 72-18z"/>',
    '<path d="M-48-262c-14-34 74-52 92-14 4 12-8 16-20 14z"/><path d="M-4-296l4-18h8l-2 18z"/>',
    '<path d="M-54-210c-10-88 100-92 92-26l-22-14-34 6z"/>',
    '<path d="M-44-258l34-92 14 34 18-20 20 78z"/>',
    '<path d="M-40-258v-18l80-6v22z"/><path d="M36-270l34 10-32 4z"/>',
    '<path d="M-39-262c2-54 76-54 78 0z"/><path d="M-60-266h120l-8 13h-104z"/>',
    '<path d="M-88-250q88-34 176 0l-10 9q-78-22-156 0z"/><path d="M-36-262c4-44 68-44 72 0z"/>',
    '<path d="M-32-260l-4-38h72l-4 38z"/><path d="M-42-294c-22-34 16-54 30-34 8-24 42-18 40 4 28-2 26 34 10 34z"/>',
    '<path d="M-43-232c-8-60 88-66 85-14l-24-18-36 6z"/><path d="M-40-240l-20 34 12 20-12 24 8 22 16-8 2-22-6-18 16-34z"/>',
    '<path d="M-70-246c8-62 132-62 140 0-38-22-102-22-140 0z"/><path d="M-6-298l8-20 8 20z"/>',
  ];
  const LOUP = {
    queue: [[-215, 50], [-195, 0], [-150, -40], [-138, -14], [-164, 6], [-188, 32]],
    corps: [[-152, -34], [-115, -50], [-60, -42], [-10, -46], [28, -68], [40, -60], [52, -80], [66, -74], [84, -92], [108, -62], [114, -10], [102, 16], [80, 30], [42, 24], [-20, 12], [-62, 6], [-106, 32], [-142, 26], [-158, -4]],
    tete: [[52, -46], [58, -82], [78, -96], [95, -97], [99, -138], [113, -104], [128, -134], [135, -98], [152, -87], [192, -71], [201, -62], [194, -53], [156, -50], [130, -32], [112, 4], [76, -8]],
    machoire: [[134, -50], [156, -48], [186, -37], [180, -28], [140, -24], [122, -30]],
    avant: [[74, -14], [112, -14], [109, 45], [117, 85], [139, 95], [137, 103], [99, 103], [91, 60]],
    arriere: [[-156, -18], [-98, -22], [-97, 30], [-119, 50], [-111, 92], [-91, 98], [-91, 103], [-131, 103], [-139, 60], [-152, 30]],
  };
  const poly = (l, f = NOIR) => `<polygon points="${l.map(p => p.join(",")).join(" ")}" fill="${f}" stroke="${f}" stroke-width="3" stroke-linejoin="round"/>`;
  const rivet = (x, y, r = 4, c = CLAIR) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

  // Les cartes, comme des trous dans le papier : la lumière passe au travers.
  const EMBLEMES = {
    villageois: '<path d="M-34 38V-6L0-38 34-6V38H12V12H-12V38z"/>',
    voyante: '<path fill-rule="evenodd" d="M-46 0Q0-46 46 0 0 46-46 0zM0-19a19 19 0 1 0 0 38 19 19 0 1 0 0-38z"/><circle r="9"/>',
    sorciere: '<path fill-rule="evenodd" d="M-11-42h22v8H7v20C34-8 38 40 22 40h-44C-38 40-34-8-7-14v-20h-4zM-20 14C-26 32-20 32-16 32h32c4 0 10 0 4-18z"/>',
    chasseur: '<path d="M44-40l6 6L4 12l4 8-12 6-6-4-22 22-16-16z"/><path d="M-2 14l12 12-5 5-11-11z"/>',
    allumeur: '<path fill-rule="evenodd" d="M-5-52H5V-44H-5zM-28-30L-9-44H9L28-30zM-24-26H24L15 14H-15zM0-20C11-7 9 7 0 9-9 7-11-7 0-20z"/><path d="M-17 18H17V25H5V52H-5V25H-17z"/>',
    coeur: '<path d="M0 38C-70-14-26-54 0-24 26-54 70-14 0 38z"/>',
    loup: `<g transform="translate(-112 62) scale(.9)">${[LOUP.tete, LOUP.machoire].map(l => `<polygon points="${l.map(p => p.join(",")).join(" ")}"/>`).join("")}</g>`,
  };
  const embleme = (r, c = CLAIR) => `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="${c}">${EMBLEMES[r] || ""}</g></svg>`;

  // Une marionnette tient dans ce cadre, la base à zéro ; elle regarde à droite.
  const CADRE = [-130, -365, 260, 375];
  const svg = (dedans, [x, y, l, h] = CADRE) => `<svg viewBox="${x} ${y} ${l} ${h}" aria-hidden="true">${dedans}</svg>`;
  const manteau = (h, f) => { const l = 56 + (h * 13) % 17; return `<path fill="${f}" d="M-34-196C-${l} -120 -${l + 6} -40 -${l + 4} 10H${l + 2}C${l + 2} -50 ${l - 10} -130 32-196z"/>`; };
  const echarpe = h => {
    const c = COULEURS[h], raye = h > 6 ? '<path d="M-31-160l24-4M-36-138l28-4M-41-115l32-4" stroke="#000" stroke-width="8"/>' : "";
    return `<path d="M-34-196h66l6 26c-26 14-52 14-78 0z" fill="${c}"/><path d="M-26-184l-18 92 20-6 14 6 4-88z" fill="${c}"/>${raye}`;
  };
  const tete = (h, f, o) => `<g fill="${f}"><circle cx="0" cy="-236" r="39"/><path d="M34-250l24 20-22 8z"/>${CHAPEAUX[h]}</g>${rivet(17, -240, 5, o)}`;
  const face = (h, f = NOIR, o = CLAIR) => svg(manteau(h, f) + echarpe(h) + tete(h, f, o));
  const bras = (f = NOIR, o = CLAIR) => svg(`<path fill="${f}" d="M-14-190L14-190L24-104L40-92L30-80L8-88z"/>${rivet(0, -176, 4, o)}`, [-30, -200, 80, 130]);
  // De dos : la carte se voit. Un loup, lui, montre sa vraie tête.
  const dos = (h, role) => role === "loup"
    ? svg(manteau(h, NOIR) + echarpe(h) + `<g transform="translate(-86 -196) scale(1.02)">${poly(LOUP.tete)}<g transform="rotate(16 134 -44)">${poly(LOUP.machoire)}</g><path d="M158-52l6 13 6-12zM174-54l5 12 6-10z" fill="${CLAIR}"/><polygon points="134,-82 154,-77 139,-71" fill="#ff5a2e"/></g>`)
    : svg(manteau(h, NOIR) + `<path d="M-34-196h66l6 26c-26 14-52 14-78 0z" fill="${COULEURS[h]}"/><circle cx="0" cy="-236" r="39"/>${CHAPEAUX[h]}<g fill="${CLAIR}" transform="translate(0 -92)">${EMBLEMES[role] || ""}</g>`);
  const buste = (h, f = NOIR, o = CLAIR) => svg(manteau(h, f) + echarpe(h) + tete(h, f, o), [-90, -355, 180, 215]);
  // L'ombre à la fenêtre : la même pour tous les loups, la même pour tous les humains. Rien ne doit dire qui c'est.
  const ombre = loup => svg(manteau(0, NOIR) + '<path d="M-20-214H20V-180H-20z"/>' + (loup
    ? `<g transform="translate(-86 -196) scale(1.02)">${poly(LOUP.tete)}<g transform="rotate(10 134 -44)">${poly(LOUP.machoire)}</g></g>`
    : '<circle cx="0" cy="-236" r="39"/><circle cx="-40" cy="-234" r="10"/><circle cx="40" cy="-234" r="10"/>'));
  // La nuit, sur les téléphones, personne n'a de couleur : un écran ne doit rien dire de loin.
  const gris = h => svg(`<g fill="#59616a"><path d="M-34-196c-20 40-26 60-28 80H58c-2-30-10-50-26-80z"/><circle cx="0" cy="-236" r="39"/><path d="M34-250l24 20-22 8z"/>${CHAPEAUX[h]}</g>`, [-90, -355, 180, 215]);

  // Ceux qui racontent, sur leurs affiches. Mêmes noms que VOIX, dans jeu/phrases.js.
  const CONTEURS = {
    croquemort: `<path d="M-66-262h128l-12-12h-22l-6-62h-50l-6 62h-22z"/><path fill="${CLAIR}" d="M-35-284h70l1 9h-72zM4-192h26l-8 62zM-22-150l5-8 5 8-5 8z"/>`,
    vieux: `<path d="M-41-250C-40-312 8-330 40-258z"/><path d="M-6-304C-60-326-92-280-82-226l12-2C-72-262-56-282-24-280z"/><circle cx="-76" cy="-218" r="12"/><path fill="${CLAIR}" d="M-8-208C-16-172-8-134 6-112 22-132 34-166 34-208 22-196 6-196-8-208z"/>`,
    comedien: `<path d="M-84-250q86-34 164-6l-8 10q-78-20-150 6z"/><path d="M-38-260c2-46 70-46 74 0z"/><path d="M-14-292C-40-346-106-352-128-300-96-316-60-300-34-266z"/><path stroke="${CLAIR}" stroke-width="5" stroke-linejoin="round" d="M-62-190l14-18 10 9 10-12 10 10 12-12 10 10 12-10 10 12 12-8 12 19-12 18-12-8-10 12-12-10-12 11-10-11-12 11-10-11-10 8z"/>`,
    patron: `<path d="M-40-232c-14-26 0-46 14-44-6 10-6 24-2 34z"/><path d="M22-166L78-112l-8 16L14-128zM68-142h38v58H68z"/><path d="M104-130h18v34h-18z" fill="none" stroke="#000" stroke-width="7"/><circle cx="76" cy="-146" r="10"/><circle cx="90" cy="-150" r="11"/><circle cx="102" cy="-144" r="9"/><path fill="${CLAIR}" d="M2-214c4-11 16-13 23-6 5-3 10-2 13 1-3 10-12 13-20 8-6 5-13 4-16-3zM-28-140H24C36-96 42-46 42 10H-38C-38-50-34-96-28-140zM-22-190h9l5 52h-9zM74-124h5v30h-5zM86-124h5v30h-5z"/><path d="M-16-78h40l2 34h-44z"/>`,
  };
  const conteur = id => svg(`<path d="M-34-196C-64-120-72-40-70 10H70C70-50 56-130 32-196z"/><circle cx="0" cy="-236" r="39"/><path d="M34-250l24 20-22 8z"/>${CONTEURS[id]}${rivet(17, -240, 5)}`, [-130, -352, 260, 274]);

  return { CLAIR, COULEURS, NOMS, LOUP, CADRE, poly, rivet, embleme, face, bras, dos, ombre, buste, gris, conteur, svg };
})();
