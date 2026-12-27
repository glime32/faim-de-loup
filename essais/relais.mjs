// Un téléphone qui s'en va, avec deux faux relais dont un en retard : il doit rester parti. Sans réseau, quelques secondes.
//   node essais/relais.mjs [salle.js]
import { readFileSync } from "node:fs";
const SOURCE = readFileSync(process.argv[2] || new URL("../lib/salle.js", import.meta.url), "utf8");
const pause = ms => new Promise(r => setTimeout(r, ms));
const relais = {};
function prise(retards) {
  return class {
    constructor(url) {
      this.readyState = 0;
      this.r = relais[url] ??= { retard: retards[Object.keys(relais).length % 2], garde: new Map(), prises: new Set() };
      setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 5);
    }
    rendre(b) { setTimeout(() => this.onmessage?.({ data: new Uint8Array(b).buffer }), this.r.retard); }
    send(b) {
      const type = b[0] >> 4, k = 1 + b.subarray(1).findIndex(x => !(x & 128)) + 1;
      if (type === 1) return this.rendre([0x20, 2, 0, 0]);
      if (type === 8) { this.sujets = []; for (let i = k + 2; i < b.length;) { const l = (b[i] << 8) | b[i + 1]; this.sujets.push(new TextDecoder().decode(b.subarray(i + 2, i + 2 + l))); i += l + 3; } this.r.prises.add(this); return; }
      if (type !== 3) return;
      const l = (b[k] << 8) | b[k + 1], sujet = new TextDecoder().decode(b.subarray(k + 2, k + 2 + l)), copie = [...b];
      for (const p of this.r.prises) if (p.sujets.some(s => s === sujet || (s.endsWith("+") && sujet.startsWith(s.slice(0, -1))))) p.rendre(copie);
    }
    close() { this.r.prises.delete(this); }
  };
}
const appareil = retards => new Function("WebSocket", "document", SOURCE + ";return Salle")(prise(retards), { visibilityState: "visible", addEventListener() {}, removeEventListener() {} });

let faux = 0;
await Promise.all(Array.from({ length: 40 }, async (_, k) => {
  await pause(k * 7);
  const signes = [], retards = [60, 260], id = "essai" + String(k).padStart(3, "2").replace(/[01]/g, "z");
  const tv = appareil(retards).ouvrir({ base: `essai${k}/`, code: "", surDemande: async () => ({ bien: 1 }), surSigne: (_, la) => signes.push(la) });
  await pause(600);
  const tel = appareil(retards).rejoindre({ base: `essai${k}/`, code: tv.code, id, surEtat() {} });
  await pause(40 + k * 16); // partir à tous les moments d'un échange
  tel.quitter();
  await pause(1200);
  if (signes.at(-1)) faux++;
  tv.fermer();
}));
console.log(faux ? `RATÉ  ${faux} départs sur 40 : le téléphone parti semble encore là` : "ok   40 départs, à tous les moments d'un échange : le téléphone reste parti");
process.exit(faux ? 1 : 0);
