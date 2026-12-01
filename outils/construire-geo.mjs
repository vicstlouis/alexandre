// Construit data/geo.js (fond de carte) à partir de Natural Earth (domaine public).
//
// Étapes en amont (mapshaper 0.6.x), à partir de :
//   - world-atlas@2.0.2/land-50m.json            (terres, Natural Earth 1:50m)
//   - ne_10m_rivers_lake_centerlines.geojson     (fleuves, Natural Earth 1:10m)
//   - ne_50m_lakes.geojson                       (lacs, Natural Earth 1:50m)
//
//   mapshaper land-50m.json name=land -clip bbox=-35,-12,130,72 -filter-islands min-area=150km2 -o format=geojson precision=0.01 land.geo.json
//   mapshaper rivers10.geojson -filter "<liste NOMS ci-dessous>" -clip bbox=-20,-5,105,65 \
//            -simplify 25% keep-shapes -o format=geojson precision=0.01 rivers.geo.json
//   mapshaper lakes50.geojson -filter "<lacs>" -o format=geojson precision=0.01 lakes.geo.json
//   node monde.cjs land-110m.json land110.geo.json
//        (world-atlas land-110m converti avec topojson-client, qui garde l'orientation
//         attendue par d3 ; l'Antarctique est retiré)
//
// Le monde entier en 1:110m sert de fond (sans contour) quand on dézoome. Dans l'app,
// le contour des côtes 1:50m est masqué juste à l'intérieur du découpage, pour ne pas
// dessiner les bords artificiels.
//
// Usage : node construire-geo.mjs <dossier-des-geojson> <sortie geo.js>

import fs from 'node:fs';
import path from 'node:path';

const [dir, sortie] = process.argv.slice(2);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

// Noms modernes (Natural Earth) -> noms antiques affichés
const NOMS = {
  'Danube': 'Istros', 'Nile': 'Nil', 'Rosetta Branch': 'Nil', 'Damietta Branch': 'Nil',
  'Euphrates': 'Euphrate', 'Firat': 'Euphrate', 'Al Furat': 'Euphrate',
  'Tigris': 'Tigre', 'Dicle': 'Tigre', 'Indus': 'Indus',
  'Jhelum': 'Hydaspe', 'Chenab': 'Acésinès', 'Ravi': 'Hydraote', 'Beas': 'Hyphase', 'Sutlej': 'Zaradros',
  'Amu  Darya': 'Oxus', 'Panj': 'Oxus', 'Syr  Darya': 'Iaxarte', 'Naryn': 'Iaxarte',
  'Zarafshon': 'Polytimète', 'Helmand': 'Étymandre', 'Harirud': 'Arios', 'Karkheh': 'Choaspès',
  'Evros': 'Hèbre', 'Strymnas': 'Strymon', 'Haliacmon': 'Haliacmon', 'Sakarya': 'Sangarios',
  'Byk Menderes': 'Méandre', 'Ceyhan': 'Pyramos', 'Jordan': 'Jourdain', 'Aras': 'Araxe',
};
const nomAntique = (n) => NOMS[n] || (/Kiz.lirmak/.test(n || '') ? 'Halys' : null);

const r2 = (v) => Math.round(v * 100) / 100;
const arrondir = (c) => (typeof c[0] === 'number' ? [r2(c[0]), r2(c[1])] : c.map(arrondir));

// d3-geo attend des anneaux extérieurs dans le sens horaire et des trous dans le sens
// antihoraire (l'inverse de la RFC 7946 que produit mapshaper). Sinon d3 dessine
// « le monde entier moins la terre ».
// Somme des (x2 − x1)(y2 + y1) sur les arêtes : positive = sens horaire (nord en haut).
const sensHoraire = (r) => {
  let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += (b[0] - a[0]) * (b[1] + a[1]); }
  return s > 0;
};
const orienterPoly = (poly) => poly.map((ring, k) => ((k === 0) === sensHoraire(ring) ? ring : ring.slice().reverse()));
const orienter = (g) => (g.type === 'Polygon' ? { type: g.type, coordinates: orienterPoly(g.coordinates) }
  : g.type === 'MultiPolygon' ? { type: g.type, coordinates: g.coordinates.map(orienterPoly) } : g);

const land = lire('land.geo.json');
const geomsLand = (land.geometries || land.features.map((f) => f.geometry)).map((g) => orienter({ type: g.type, coordinates: arrondir(g.coordinates) }));

const rivers = lire('rivers.geo.json');
const fleuves = rivers.features
  .map((f) => ({ n: nomAntique(f.properties.name), g: { type: f.geometry.type, coordinates: arrondir(f.geometry.coordinates) } }))
  .filter((f) => f.n);

const lakes = lire('lakes.geo.json');
const lacs = lakes.features.map((f) => ({ type: f.geometry.type, coordinates: arrondir(f.geometry.coordinates) }));

// Mer d'Aral : les données modernes la montrent asséchée. Contour approximatif de son
// étendue avant 1960 (proche de l'Antiquité), tracé à la main.
lacs.push({
  type: 'Polygon',
  coordinates: [[[58.3, 44.5], [58.7, 43.8], [59.4, 43.4], [60.2, 43.6], [61.0, 44.0], [61.8, 44.6], [61.0, 45.4], [61.6, 46.2], [61.2, 46.8], [60.0, 46.8], [59.5, 46.5], [58.6, 46.2], [58.2, 45.6], [58.3, 44.5]]],
});

const GEO = {
  source: 'Natural Earth (domaine public) via world-atlas 2.0.2 ; mer d’Aral pré-1960 approximative',
  terres: { type: 'GeometryCollection', geometries: geomsLand },
  // Monde 1:110m déjà orienté pour d3 (converti avec topojson-client, sans l'Antarctique)
  monde: (() => { const m = lire('land110.geo.json'); return { type: 'GeometryCollection', geometries: m.geometries.map((g) => ({ type: g.type, coordinates: arrondir(g.coordinates) })) }; })(),
  fleuves,
  lacs: { type: 'GeometryCollection', geometries: lacs.map(orienter) },
};
fs.writeFileSync(sortie, '// Généré par outils/construire-geo.mjs — ne pas modifier à la main\nwindow.GEO=' + JSON.stringify(GEO) + ';\n');
console.log('geo.js :', (fs.statSync(sortie).size / 1024).toFixed(0), 'Ko,', fleuves.length, 'tronçons de fleuves,', lacs.length, 'lacs');
