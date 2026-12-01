// Vérifie la cohérence de data/alexandre.js.
// Usage : node outils/verifier-donnees.mjs
//  - dates valides et dans l'ordre chronologique
//  - lieux existants, sources et fiabilité présentes pour chaque événement
//  - vitesses de marche implicites (km/jour) entre deux étapes : signale les valeurs
//    au-dessus de 40 km/j (une armée antique marche en moyenne 20 à 30 km/j)

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ici, '../data/alexandre.js'), 'utf8'), ctx);
const A = ctx.window.ALEX;

// Jour julien d'une date julienne proleptique av. J.-C.
function jdn(txt) {
  const [yBC, m, d] = txt.split('-').map(Number);
  if (!yBC || m < 1 || m > 12 || d < 1 || d > 31) throw new Error('date invalide ' + txt);
  const y = 1 - yBC; // année astronomique
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
}
const pos = (l) => (Array.isArray(l) ? l : A.lieux[l] && [A.lieux[l][1], A.lieux[l][2]]);
const km = (a, b) => {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

let erreurs = 0, alertes = 0;
const err = (m) => { erreurs++; console.log('ERREUR  ', m); };
const warn = (m) => { alertes++; console.log('VITESSE ', m); };

const E = A.etapes;
const mortJ = jdn(A.mort);
let total = 0;
const parFiab = { j: 0, m: 0, s: 0, e: 0 };
for (let i = 0; i < E.length; i++) {
  const e = E[i];
  let J;
  try { J = jdn(e.d); } catch (x) { err(x.message); continue; }
  if (!pos(e.l)) err(`${e.d} : lieu inconnu ${e.l}`);
  if (e.t) {
    if (!e.s) err(`${e.d} ${e.t} : pas de source`);
    if (!'jmse'.includes(e.f || '?')) err(`${e.d} ${e.t} : fiabilité manquante`);
    else parFiab[e.f]++;
    if (!e.x) err(`${e.d} ${e.t} : pas de texte`);
  }
  if (i > 0) {
    const p = E[i - 1], Jp = jdn(p.d);
    if (J <= Jp) err(`ordre : ${p.d} puis ${e.d}`);
    const a = pos(p.l), b = pos(e.l);
    if (a && b && J > Jp) {
      const dist = km(a, b), jours = J - Jp, v = dist / jours;
      if (J <= mortJ) total += dist;
      if (!(a[0] === b[0] && a[1] === b[1]) && jours > 45 && !e.long) err(`${p.d} ${p.l} → ${e.d} ${e.l} : marche de ${jours} jours (date de départ manquante ?)`);
      if (v > 40 && J <= mortJ && !e.r) warn(`${p.d} ${p.l} → ${e.d} ${e.l} : ${Math.round(dist)} km en ${jours} j = ${Math.round(v)} km/j`);
    }
  }
}

for (const r of A.regions) { try { jdn(r.d); } catch (x) { err('région ' + r.n + ' : ' + x.message); } }
for (const a of A.armee) { try { jdn(a.d); } catch (x) { err('armée : ' + x.message); } }
for (const det of A.detachements) {
  if (typeof det.n !== 'number') err(`détachement ${det.nom} : effectif n manquant`);
  let prev = -Infinity;
  for (const [d, l] of det.pts) {
    const J = jdn(d);
    if (J <= prev) err(`détachement ${det.nom} : ordre ${d}`);
    if (!pos(l)) err(`détachement ${det.nom} : lieu inconnu ${l}`);
    prev = J;
  }
}

const evts = E.filter((e) => e.t);
console.log('\n— Bilan —');
console.log(`${E.length} étapes, dont ${evts.length} événements datés (${evts.filter((e) => e.g).length} majeurs)`);
console.log(`Fiabilité des dates : jour ${parFiab.j} · mois ${parFiab.m} · saison ${parFiab.s} · estimée ${parFiab.e}`);
console.log(`${Object.keys(A.lieux).length} lieux, ${A.regions.length} régions, ${A.detachements.length} détachements`);
console.log(`Distance parcourue (vol d'oiseau entre étapes) : ≈ ${Math.round(total).toLocaleString('fr-CA')} km`);
console.log(`${erreurs} erreur(s), ${alertes} vitesse(s) à vérifier`);
process.exit(erreurs ? 1 : 0);
