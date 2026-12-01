// world-atlas land-110m (TopoJSON, orientation d3) -> GeoJSON, sans l'Antarctique
const fs = require('fs'); const tc = require('topojson-client');
const t = JSON.parse(fs.readFileSync(process.argv[2]));
const f = tc.feature(t, t.objects.land);
const geoms = (f.features || [f]).map((x) => x.geometry);
const out = [];
for (const g of geoms) {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  for (const p of polys) if (!p[0].every(([, la]) => la < -55)) out.push(p);
}
fs.writeFileSync(process.argv[3], JSON.stringify({ type: 'GeometryCollection', geometries: [{ type: 'MultiPolygon', coordinates: out }] }));
console.log('polygones', out.length);
