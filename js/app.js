// À ton âge : où était Alexandre le Grand quand il avait exactement ton âge.
(() => {
  'use strict';
  const A = window.ALEX, G = window.GEO;
  const $ = (id) => document.getElementById(id);

  // =================================================================
  // Calendrier (julien proleptique pour l'Antiquité, grégorien pour l'utilisateur)
  // =================================================================
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  function jdnJulien(y, m, d) {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
  }
  const jAv = (txt) => { const [b, m, d] = txt.split('-').map(Number); return jdnJulien(1 - b, m, d); };
  function julienDe(J) {
    const c = J + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { an: d - 4800 + Math.floor(m / 10), mois: m + 3 - 12 * Math.floor(m / 10), jour: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function dateTexte(J, court) {
    const { an, mois, jour } = julienDe(Math.floor(J));
    return `${jour === 1 ? '1er' : jour} ${(court ? MOIS_C : MOIS)[mois - 1]} ${1 - an}${court ? '' : ' av. J.-C.'}`;
  }

  const [NB, NM, ND] = A.naissance.split('-').map(Number);
  const NAISS_J = jAv(A.naissance), MORT_J = jAv(A.mort);
  const anniv = (ans) => jdnJulien(1 - (NB - ans), NM, ND);
  const jPourAge = (ans, jours) => anniv(ans) + jours;
  function ageAlex(J) {
    let ans = Math.max(0, Math.floor((J - NAISS_J) / 365.25) - 1);
    while (anniv(ans + 1) <= J) ans++;
    return { ans, jours: Math.floor(J) - anniv(ans) };
  }
  function ageTexte({ ans, jours }) {
    const a = `${ans} an${ans > 1 ? 's' : ''}`;
    if (jours === 0) return `${a}, jour pour jour`;
    return `${a} et ${jours} jour${jours > 1 ? 's' : ''}`;
  }
  function ageUtilisateur(n, t) {
    let ans = t.y - n.y;
    if (t.m < n.m || (t.m === n.m && t.d < n.d)) ans--;
    const dernier = Date.UTC(n.y + ans, n.m - 1, n.d);
    return { ans, jours: Math.round((Date.UTC(t.y, t.m - 1, t.d) - dernier) / 864e5) };
  }
  const parseISO = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
  const aujourdHui = () => { const q = parseISO(PARAMS.get('aujourdhui')); if (q) return q; const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; };
  const plur = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const nf = (n) => Math.round(n).toLocaleString('fr-CA');

  // =================================================================
  // Données : étapes, régions, armée, détachements
  // =================================================================
  const PARAMS = new URLSearchParams(location.search);
  if (/^(dark|light)$/.test(PARAMS.get('theme') || '')) document.documentElement.dataset.theme = PARAMS.get('theme');
  const L = A.lieux;
  const posLieu = (l) => (Array.isArray(l) ? { lat: l[0], lon: l[1], via: true } : { lat: L[l][1], lon: L[l][2], id: l });
  const E = A.etapes.map((e, i) => ({ ...e, i, J: jAv(e.d), ...posLieu(e.l) }));
  const meme = (a, b) => a.lat === b.lat && a.lon === b.lon;
  const R = A.regions.map((r) => ({ ...r, J: jAv(r.d) }));
  const ARMEE = A.armee.map((a) => ({ ...a, J: jAv(a.d) }));
  const DETS = A.detachements.map((d) => ({ ...d, pts: d.pts.map(([dt, l]) => ({ J: jAv(dt), ...posLieu(l) })) }));
  const FIAB = { j: 'Date attestée', m: 'Mois connu', s: 'Saison connue', e: 'Date estimée' };
  const MAJEURS = E.filter((e) => e.g);

  function kmEntre(a, b) {
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  // Distance cumulée jusqu'à chaque étape (vivant seulement)
  const CUMUL = [0];
  for (let i = 1; i < E.length; i++) CUMUL[i] = CUMUL[i - 1] + (E[i].J <= MORT_J ? kmEntre(E[i - 1], E[i]) : 0);

  function indexAu(J) {
    let lo = 0, hi = E.length - 1, r = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (E[mid].J <= J) { r = mid; lo = mid + 1; } else hi = mid - 1; }
    return r;
  }

  // État complet d'Alexandre au jour julien J
  function etat(J) {
    const i = Math.max(0, indexAu(J));
    const a = E[i], b = E[i + 1];
    const s = { J, i, mort: J > MORT_J, lat: a.lat, lon: a.lon };
    // Déplacement continu : J peut être fractionnaire (heure du jour). S'il se passe un
    // événement au point de départ, Alexandre y passe la journée et part le lendemain matin ;
    // il avance ensuite régulièrement pour arriver à l'étape suivante pile à sa date.
    // (si l'étape suivante est le lendemain, il part à midi : bataille le matin, poursuite la nuit)
    const departDe = (q) => E[q].J + (E[q].t && E[q + 1] ? Math.min(1, (E[q + 1].J - E[q].J) / 2) : 0);
    const depart = departDe(i);
    if (b && !meme(a, b) && J >= depart) {
      const t = (J - depart) / (b.J - depart);
      s.lat = a.lat + (b.lat - a.lat) * t;
      s.lon = a.lon + (b.lon - a.lon) * t;
      let o = i; while (o > 0 && E[o].via) o--;
      let k = i + 1; while (E[k + 1] && E[k].via) k++;
      let dist = 0; for (let q = o + 1; q <= k; q++) dist += kmEntre(E[q - 1], E[q]);
      s.marche = { de: E[o], vers: E[k], dep: departDe(o), arr: E[k].J, km: dist, t };
      s.km = CUMUL[i] + kmEntre(a, b) * t;
    } else {
      let d = i; while (d > 0 && meme(E[d - 1], a)) d--;
      s.sejour = { lieu: a, debut: E[d].J, depart: !!(b && !meme(a, b)) };
      s.km = CUMUL[i];
    }
    for (let q = i; q >= 0; q--) if (E[q].t) { s.chap = E[q]; break; }
    s.prochain = MAJEURS.find((e) => e.J > J) || null;
    s.armee = null;
    if (!s.mort) for (const a2 of ARMEE) if (a2.J <= J) s.armee = a2;
    s.dets = [];
    for (const d of DETS) {
      const p = d.pts;
      if (J < p[0].J || J > p[p.length - 1].J) continue;
      let k = 0; while (p[k + 1] && p[k + 1].J <= J) k++;
      const u = p[k], v = p[k + 1] || u, t = v.J > u.J ? (J - u.J) / (v.J - u.J) : 0;
      s.dets.push({ ...d, lat: u.lat + (v.lat - u.lat) * t, lon: u.lon + (v.lon - u.lon) * t, trace: p.slice(0, k + 1).concat([{ lat: u.lat + (v.lat - u.lat) * t, lon: u.lon + (v.lon - u.lon) * t }]) });
    }
    s.regions = R.filter((r) => r.J <= J);
    s.nouvelles = s.regions.filter((r) => J - r.J < 21);
    s.villes = E.filter((e) => e.k === 'fondation' && e.J <= J).length;
    return s;
  }

  // =================================================================
  // Carte
  // =================================================================
  const svg = d3.select('#svg');
  const proj = d3.geoConicConformal().parallels([25, 45]).rotate([-48, 0])
    .fitSize([1000, 620], { type: 'MultiPoint', coordinates: [[18, 22], [78, 22], [78, 46], [18, 46]] });
  const chemin = d3.geoPath(proj);
  const P = (lon, lat) => proj([lon, lat]);
  const PXKM = (() => { const a = P(45, 35), b = P(46, 35); return Math.hypot(b[0] - a[0], b[1] - a[1]) / (111.32 * Math.cos(35 * Math.PI / 180)); })();

  // Polygones des régions : on corrige le sens des anneaux pour d3 (sphère)
  for (const r of R) {
    let ring = r.p.slice();
    if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) ring.push(ring[0]);
    let f = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
    if (d3.geoArea(f) > 2 * Math.PI) { ring = ring.slice().reverse(); f = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }; }
    r.feature = f;
    r.chemin = chemin(f);
  }

  const defs = svg.append('defs');
  const dTerre = chemin(G.terres);
  defs.append('clipPath').attr('id', 'clipTerre').append('path').attr('d', dTerre);
  // Cadre légèrement en retrait du découpage des données 1:50m : masque les bords artificiels des côtes
  const CADRE = (() => {
    const [o, s, e, n] = [-34.9, -11.9, 129.9, 71.9], ring = [];
    for (let x = o; x < e; x += 1) ring.push([x, s]);
    for (let y = s; y < n; y += 1) ring.push([e, y]);
    for (let x = e; x > o; x -= 1) ring.push([x, n]);
    for (let y = n; y > s; y -= 1) ring.push([o, y]);
    ring.push(ring[0]);
    let f = { type: 'Polygon', coordinates: [ring] };
    if (d3.geoArea(f) > 2 * Math.PI) f = { type: 'Polygon', coordinates: [ring.slice().reverse()] };
    return f;
  })();
  defs.append('clipPath').attr('id', 'clipCadre').append('path').attr('d', chemin(CADRE));
  svg.append('rect').attr('class', 'mer').attr('width', '100%').attr('height', '100%');
  const gz = svg.append('g');
  gz.append('path').attr('class', 'terre').attr('d', chemin(G.monde));
  gz.append('path').attr('class', 'terre').attr('d', dTerre);
  const gTerr = gz.append('g').attr('clip-path', 'url(#clipTerre)');
  const pPerse = gTerr.append('path').attr('class', 'perse');
  const pNom = gTerr.append('path').attr('class', 'empire-nom');
  const pEmp = gTerr.append('path').attr('class', 'empire');
  const pNouv = gTerr.append('path').attr('class', 'nouveau');
  gz.append('path').attr('class', 'lacs').attr('d', chemin(G.lacs));
  gz.append('path').attr('class', 'fleuves').attr('d', G.fleuves.map((f) => chemin(f.g)).join(''));
  gz.append('path').attr('class', 'cote').attr('d', dTerre).attr('clip-path', 'url(#clipCadre)');
  const gDetTr = gz.append('g');
  const pRouteJeune = gz.append('path').attr('class', 'route jeune');
  const pRoute = gz.append('path').attr('class', 'route');
  const DEPART_J = jAv('334-04-15'); // départ d'Amphipolis pour l'Asie
  const gov = svg.append('g');
  const gLblReg = gov.append('g');
  const gLblFl = gov.append('g');
  const gLieux = gov.append('g');
  const gLblLieux = gov.append('g');
  const gDets = gov.append('g');
  const gAlex = gov.append('g');

  // Étiquettes des fleuves : un point par fleuve (milieu du plus long tronçon)
  const FLEUVES = (() => {
    const par = new Map();
    for (const f of G.fleuves) {
      const lignes = f.g.type === 'LineString' ? [f.g.coordinates] : f.g.coordinates;
      for (const l of lignes) { const cur = par.get(f.n); if (!cur || l.length > cur.length) par.set(f.n, l); }
    }
    return [...par].map(([n, l]) => ({ n, c: l[Math.floor(l.length / 2)] }));
  })();

  let T = d3.zoomIdentity;
  // Zone navigable (le fond 1:110m couvre le monde ; le détail 1:50m couvre l'Europe à l'Inde)
  const ETENDUE = (() => {
    const pts = [];
    for (let lon = -10; lon <= 106; lon += 2) pts.push(P(lon, -22), P(lon, 66));
    for (let lat = -22; lat <= 66; lat += 2) pts.push(P(-10, lat), P(106, lat));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  })();
  const zoom = d3.zoom().scaleExtent([0.7, 60]).translateExtent(ETENDUE).on('zoom', (ev) => {
    T = ev.transform; gz.attr('transform', T); planifierOverlay();
    if (ev.sourceEvent) suivre = false;
  });
  function bornesZoom() {
    const r = svg.node().getBoundingClientRect();
    const kMin = Math.max(r.width / (ETENDUE[1][0] - ETENDUE[0][0]), r.height / (ETENDUE[1][1] - ETENDUE[0][1]));
    zoom.scaleExtent([kMin, 60]);
  }
  bornesZoom();
  svg.call(zoom).on('dblclick.zoom', null);

  let ETAT = null, suivre = true;
  const ecran = (lon, lat) => T.apply(P(lon, lat));
  const taille = () => { const r = svg.node().getBoundingClientRect(); return [r.width, r.height]; };

  function zoneVisible() {
    const [w, h] = taille();
    const haut = document.querySelector('.haut').getBoundingClientRect().bottom + 8;
    const bas = h - 16;
    return { w, h, cx: w / 2, cy: (haut + Math.max(haut + 80, bas)) / 2, hv: Math.max(80, bas - haut) };
  }
  function centrer(lon, lat, k, duree) {
    const z = zoneVisible();
    k = bornerK(k || T.k);
    const p = P(lon, lat);
    const t = d3.zoomIdentity.translate(z.cx - p[0] * k, z.cy - p[1] * k).scale(k);
    if (duree) svg.transition().duration(duree).call(zoom.transform, t); else svg.call(zoom.transform, t);
  }
  const kPourKm = (km) => zoneVisible().w / (km * PXKM);
  const bornerK = (k) => { const [a, b] = zoom.scaleExtent(); return Math.max(a, Math.min(b, k)); };

  // Couches qui dépendent de la date
  function dessinerCarte(s) {
    const conquis = s.regions.filter((r) => !r.nom), nominaux = s.regions.filter((r) => r.nom);
    pEmp.attr('d', conquis.map((r) => r.chemin).join(''));
    pNom.attr('d', nominaux.map((r) => r.chemin).join(''));
    pNouv.attr('d', s.nouvelles.map((r) => r.chemin).join(''));
    pPerse.attr('d', R.filter((r) => r.perse && r.J > s.J).map((r) => r.chemin).join(''));
    // Trajet : la jeunesse (avant le départ pour l'Asie) en trait discret, l'expédition en trait plein
    const vus = E.slice(0, s.i + 1).filter((e) => e.J <= MORT_J);
    const pts = (arr) => arr.map((e) => P(e.lon, e.lat));
    const jeune = pts(vus.filter((e) => e.J <= DEPART_J));
    const expe = pts(vus.filter((e) => e.J >= DEPART_J));
    if (!s.mort) (s.J >= DEPART_J ? expe : jeune).push(P(s.lon, s.lat));
    const ligne = (p) => (p.length > 1 ? 'M' + p.map((q) => q.join(',')).join('L') : null);
    pRouteJeune.attr('d', ligne(jeune));
    pRoute.attr('d', ligne(expe));
    gDetTr.selectAll('path').data(s.dets.filter((d) => d.nom !== 'Antipater')).join('path').attr('class', 'route-det')
      .attr('d', (d) => 'M' + d.trace.map((p) => P(p.lon, p.lat).join(',')).join('L'));
    planifierOverlay();
  }

  // Overlay (taille constante à l'écran) : lieux, étiquettes, armée, détachements
  let rafOverlay = 0;
  function planifierOverlay() { if (!rafOverlay) rafOverlay = requestAnimationFrame(() => { rafOverlay = 0; dessinerOverlay(); }); }

  function placer(items, w, h, reserve) {
    const boites = [];
    const garde = [];
    items.sort((a, b) => b.prio - a.prio);
    for (const it of items) {
      const lw = it.txt.length * it.cw + 6, lh = it.h || 14;
      let x0 = it.anchor === 'middle' ? it.x - lw / 2 : it.x + (it.dx || 0);
      const y0 = it.y + (it.dy || 0) - lh / 2;
      if (x0 + lw > w - 4 && it.anchor !== 'middle') { it.anchor = 'end'; it.dx = -(it.dx || 0); x0 = it.x + it.dx - lw; }
      const bx = [x0, y0, x0 + lw, y0 + lh];
      if (bx[2] < 0 || bx[0] > w || bx[3] < 0 || bx[1] > h) continue;
      const chevauche = (o) => !(bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]);
      if (boites.some(chevauche) || (it.prio < 100 && reserve.some(chevauche))) continue;
      boites.push(bx); garde.push(it);
    }
    return { garde, boites };
  }

  function dessinerOverlay() {
    const s = ETAT; if (!s) return;
    const [w, h] = taille();
    const k = T.k;
    const ax = ecran(s.lon, s.lat);
    const reserve = [[ax[0] - 22, ax[1] - 22, ax[0] + 22, ax[1] + 22]];
    for (const id of ['dateBloc', 'voyage', 'infoRegion']) {
      const el = $(id); if (!el || el.hidden) continue;
      const b = el.getBoundingClientRect(); reserve.push([b.left - 4, b.top - 4, b.right + 4, b.bottom + 4]);
    }

    // Lieux visités (avec événement)
    const vus = new Map();
    for (let q = 0; q <= s.i; q++) { const e = E[q]; if (e.id && e.t && e.J <= Math.max(s.J, 0)) vus.set(e.id, e); }
    const evts = E.slice(0, s.i + 1).filter((e) => e.t && e.id && (e.k === 'bataille' || e.k === 'fondation'));
    const marqueurs = [];
    for (const [id, e] of vus) {
      const p = ecran(e.lon, e.lat);
      if (p[0] < -20 || p[0] > w + 20 || p[1] < -20 || p[1] > h + 20) continue;
      const bat = evts.some((v) => v.id === id && v.k === 'bataille');
      const fond = evts.some((v) => v.id === id && v.k === 'fondation');
      marqueurs.push({ id, x: p[0], y: p[1], type: fond ? 'fond' : bat ? 'bat' : 'pt', g: MAJEURS.some((m) => m.id === id && m.J <= s.J) });
    }
    gLieux.selectAll('g').data(marqueurs, (d) => d.id + d.type).join((en) => {
      const g = en.append('g');
      g.each(function (d) {
        const n = d3.select(this);
        if (d.type === 'fond') n.append('rect').attr('class', 'pt-fond').attr('x', -3.2).attr('y', -3.2).attr('width', 6.4).attr('height', 6.4).attr('transform', 'rotate(45)');
        else if (d.type === 'bat') { n.append('line').attr('class', 'pt-bat').attr('x1', -3.5).attr('y1', -3.5).attr('x2', 3.5).attr('y2', 3.5); n.append('line').attr('class', 'pt-bat').attr('x1', -3.5).attr('y1', 3.5).attr('x2', 3.5).attr('y2', -3.5); }
        else n.append('circle').attr('class', 'pt-lieu').attr('r', 2.3);
      });
      return g;
    }).attr('transform', (d) => `translate(${d.x},${d.y})`);

    // Étiquettes : lieu actuel, lieux visités, régions, fleuves
    const items = [];
    const ici = s.sejour && s.sejour.lieu.id;
    if (ici) items.push({ txt: L[ici][0], x: ax[0], y: ax[1], dx: 14, dy: 1, cw: 7.4, h: 16, prio: 100, cls: 'lbl-lieu fort', anchor: 'start' });
    for (const m of marqueurs) {
      if (m.id === ici) continue;
      if (!m.g && k < 4.5) continue;
      if (k < 1.6) continue;
      items.push({ txt: L[m.id][0].replace(/ \(.*\)$/, ''), x: m.x, y: m.y, dx: 7, dy: 1, cw: 6.2, prio: m.g ? 50 : 20, cls: 'lbl-lieu', anchor: 'start' });
    }
    for (const d of s.dets) {
      const p = ecran(d.lon, d.lat);
      items.push({ txt: d.nom, x: p[0], y: p[1], dx: 10, dy: 1, cw: 6.4, prio: 60, cls: 'lbl-det', anchor: 'start' });
    }
    const pl1 = placer(items, w, h, reserve);
    const regItems = [];
    if (k > 0.9 && k < 9) {
      for (const r of R) {
        const conq = r.J <= s.J;
        if (!conq && !r.perse) continue;
        const p = ecran(r.c[0], r.c[1]);
        regItems.push({ txt: r.n.toUpperCase(), x: p[0], y: p[1], cw: 7.6, h: 12, prio: conq ? 10 : 5, cls: 'lbl-region' + (conq ? ' conquis' : ''), anchor: 'middle' });
      }
    }
    const flItems = k > 2.2 ? FLEUVES.map((f) => { const p = ecran(f.c[0], f.c[1]); return { txt: f.n, x: p[0], y: p[1], cw: 6, prio: 2, cls: 'lbl-fleuve', anchor: 'middle' }; }) : [];
    const deja = pl1.boites.concat(reserve);
    const filtre = (arr) => arr.sort((a, b) => b.prio - a.prio).filter((it) => {
      const lw = it.txt.length * it.cw + 6, lh = it.h || 14;
      const bx = [it.x - lw / 2, it.y - lh / 2, it.x + lw / 2, it.y + lh / 2];
      if (bx[0] < 2 || bx[2] > w - 2 || bx[1] < 2 || bx[3] > h - 2) return false;
      if (deja.some((o) => !(bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]))) return false;
      deja.push(bx); return true;
    });
    const regs = filtre(regItems), fls = filtre(flItems);

    const ecrire = (g, data) => g.selectAll('text').data(data, (d) => d.cls + d.txt).join('text')
      .attr('class', (d) => d.cls).attr('x', (d) => d.x + (d.anchor === 'middle' ? 0 : d.dx || 0)).attr('y', (d) => d.y + (d.dy || 0))
      .attr('text-anchor', (d) => d.anchor).attr('dominant-baseline', 'middle').text((d) => d.txt);
    ecrire(gLblLieux, pl1.garde);
    ecrire(gLblReg, regs);
    ecrire(gLblFl, fls);

    // Détachements : une masse de points proportionnelle à leur effectif
    gDets.selectAll('path').data(s.dets, (d) => d.nom + d.role).join('path').attr('class', 'soldats-det')
      .attr('d', (d) => { const p = ecran(d.lon, d.lat); return chemPoints(masse(Math.round(d.n / HOMMES_PAR_POINT), null, 0), p[0], p[1]); });

    // Alexandre et son armée
    dessinerAlex(s, ax);
  }

  // ---------- Troupes : 1 point = HOMMES_PAR_POINT hommes ----------
  const HOMMES_PAR_POINT = 1000;
  const bruit = (i) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x) - 0.5; };
  // Disposition de n points autour de (0,0) : en camp (disque) ou en colonne derrière lui (dir = vecteur unitaire)
  function masse(n, dir, trou) {
    const pts = [], sp = 4;
    if (dir) {
      const files = Math.max(2, Math.round(Math.sqrt(n / 5)));
      for (let q = 0; q < n; q++) {
        const rang = Math.floor(q / files), file = q % files;
        const d = trou + 3 + rang * sp + bruit(q) * 1.2, lat = (file - (files - 1) / 2) * sp + bruit(q + 99) * 1.2;
        pts.push([dir[0] * d - dir[1] * lat, dir[1] * d + dir[0] * lat]);
      }
    } else {
      const c = sp / 1.77, depart = trou ? Math.ceil((trou / c) ** 2) : 0;
      for (let q = depart; q < n + depart; q++) {
        const a = q * 2.39996, r = c * Math.sqrt(q + 0.5);
        pts.push([Math.cos(a) * r + bruit(q) * 1.1, Math.sin(a) * r + bruit(q + 7) * 1.1]);
      }
    }
    return pts;
  }
  const chemPoints = (pts, x, y) => pts.map(([a, b]) => 'M' + (x + a).toFixed(1) + ' ' + (y + b).toFixed(1) + 'h0').join('');

  // Effectif avec Alexandre : l'armée moins les détachements partis ailleurs (Antipater est en Europe)
  function effectifs(s) {
    if (s.mort || !s.armee || !s.armee.n) return { total: 0, avecLui: 0 };
    const partis = s.dets.filter((d) => d.nom !== 'Antipater').reduce((t, d) => t + d.n, 0);
    return { total: s.armee.n, avecLui: Math.max(Math.round(s.armee.n * 0.25), s.armee.n - partis), estime: !!s.armee.e || partis > 0 };
  }

  function dessinerAlex(s, ax) {
    gAlex.attr('transform', 'translate(' + ax[0] + ',' + ax[1] + ')');
    const n = Math.round(effectifs(s).avecLui / HOMMES_PAR_POINT);
    let dir = null;
    if (s.marche) {
      // en colonne derrière lui, dans le sens de la marche
      const a = ecran(s.marche.de.lon, s.marche.de.lat), b = ecran(s.lon, s.lat);
      const dx = a[0] - b[0], dy = a[1] - b[1], L0 = Math.hypot(dx, dy);
      if (L0 > 0.5) dir = [dx / L0, dy / L0];
    }
    gAlex.selectAll('path.soldats').data([0]).join('path').attr('class', 'soldats').attr('d', chemPoints(masse(n, dir, 9), 0, 0));
    gAlex.selectAll('circle.pouls').data(s.mort ? [] : [0]).join('circle').attr('class', 'pouls').attr('r', 7);
    gAlex.selectAll('circle.moi').data([0]).join('circle').attr('r', s.mort ? 5.5 : 7).attr('class', 'moi ' + (s.mort ? 'alex-mort' : 'alex'));
    gAlex.selectAll('circle.moi').raise();
  }

  // Toucher une région : petite fiche
  let minuteurInfo = 0;
  svg.on('click', (ev) => {
    if (!ETAT) return;
    const [x, y] = d3.pointer(ev);
    const ll = proj.invert(T.invert([x, y]));
    if (!ll) return;
    const r = R.slice().reverse().find((r) => d3.geoContains(r.feature, ll) && (r.J <= ETAT.J || r.perse));
    const box = $('infoRegion');
    if (!r) { box.hidden = true; return; }
    const conq = r.J <= ETAT.J;
    box.innerHTML = conq
      ? `<b>${r.n}</b> · <span class="gris">auj. ${r.auj}</span><br>${r.nom ? 'Ralliée' : 'Conquise'} le ${dateTexte(r.J)}, à ${ageTexte(ageAlex(r.J))}. ${r.note}.`
      : `<b>${r.n}</b> · <span class="gris">auj. ${r.auj}</span><br>Encore perse à cette date.`;
    box.hidden = false;
    clearTimeout(minuteurInfo); minuteurInfo = setTimeout(() => { box.hidden = true; }, 5000);
  });

  // =================================================================
  // En-tête : date, âge, nombre d'hommes
  // =================================================================
  function remplirEntete(s, age) {
    const J = Math.floor(s.J);
    $('dateAlex').textContent = dateTexte(J);
    let ligne;
    if (VOYAGE !== null || !age) ligne = s.mort ? 'Après la mort d’Alexandre' : 'Alexandre a ' + ageTexte(ageAlex(J));
    else ligne = s.mort ? 'Tu as ' + ageTexte(age) + ' ; Alexandre est mort à 32 ans' : ageTexte(age) + ', comme toi';
    $('ageLigne').textContent = ligne;
    const ef = effectifs(s);
    $('troupes').hidden = !ef.avecLui;
    if (ef.avecLui) $('troupes').textContent = (ef.estime ? '≈ ' : '') + nf(Math.round(ef.avecLui / 100) * 100) + ' hommes · 1 point = 1 000';
  }

  // =================================================================
  // Contrôleur
  // =================================================================
  const CLE = 'atonage.naissance';
  const lireStock = () => { try { return localStorage.getItem(CLE); } catch (e) { return null; } };
  const ecrireStock = (v) => { try { localStorage.setItem(CLE, v); } catch (e) { /* stockage indisponible */ } };
  let NAISSANCE = null;   // {y,m,d}
  let VOYAGE = null;      // jour julien choisi dans « Explorer », sinon null = aujourd’hui
  let jourAffiche = null;

  // Fraction de la journée écoulée (heure locale) : Alexandre avance au fil des heures
  const fractionJour = () => { const d = new Date(); return (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400; };

  function jourDuJour() {
    const qd = PARAMS.get('date');
    if (qd && /^\d{3}-\d{2}-\d{2}$/.test(qd)) return { J: jAv(qd), age: null };
    if (!NAISSANCE) return null;
    const age = ageUtilisateur(NAISSANCE, aujourdHui());
    return { J: jPourAge(age.ans, age.jours) + fractionJour(), age };
  }
  const jCible = () => { const jj = jourDuJour(); return VOYAGE !== null ? VOYAGE : jj ? jj.J : NAISS_J; };

  // opts.J : jour à afficher (animations) ; opts.leger : ne réécrit la fiche que si le jour change
  let ficheJour = null;
  function rendre(opts = {}) {
    const jj = jourDuJour();
    const J = opts.J !== undefined ? opts.J : jCible();
    const avant = ETAT;
    ETAT = etat(Math.max(J, NAISS_J));
    dessinerCarte(ETAT);
    if (!opts.leger || Math.floor(ETAT.J) !== ficheJour) { remplirEntete(ETAT, jj && jj.age); ficheJour = Math.floor(ETAT.J); }
    $('voyage').hidden = VOYAGE === null;
    if (opts.centrer) centrer(ETAT.lon, ETAT.lat, opts.k, opts.duree);
    else if (suivre && avant) {
      const p = ecran(ETAT.lon, ETAT.lat), z = zoneVisible();
      if (Math.hypot(p[0] - z.cx, p[1] - z.cy) > 2) centrer(ETAT.lon, ETAT.lat);
    }
    jourAffiche = Math.floor(J);
  }

  // Animation fluide d'un jour à un autre : on fait avancer le temps, la position suit la route
  let animation = 0;
  function animerVers(J1, duree, opts = {}) {
    cancelAnimationFrame(animation);
    const J0 = opts.depuis !== undefined ? opts.depuis : ETAT ? ETAT.J : J1;
    if (Math.abs(J1 - J0) < 1e-6) { rendre({ J: J1 }); return; }
    const t0 = performance.now();
    const pas = (now) => {
      const u = Math.min(1, (now - t0) / duree);
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      rendre({ J: J0 + (J1 - J0) * e, leger: u < 1 });
      if (u < 1) animation = requestAnimationFrame(pas);
    };
    animation = requestAnimationFrame(pas);
  }

  // Toucher la date : recentrer sur Alexandre. Appui long : changer sa date de naissance.
  let appui = 0, appuiLong = false;
  $('dateBloc').addEventListener('pointerdown', () => { appuiLong = false; clearTimeout(appui); appui = setTimeout(() => { appuiLong = true; ouvrirAccueil(); }, 650); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => $('dateBloc').addEventListener(t, () => clearTimeout(appui)));
  $('dateBloc').addEventListener('click', () => { if (appuiLong) return; suivre = true; centrer(ETAT.lon, ETAT.lat, Math.max(T.k, kPourKm(1100)), 600); });
  $('dateBloc').addEventListener('contextmenu', (e) => e.preventDefault());

  function revenir() {
    arreterLecture();
    const depuis = ETAT ? ETAT.J : undefined;
    VOYAGE = null; suivre = true;
    animerVers(jCible(), 1400, { depuis });
  }
  $('btnAujourdhui').addEventListener('click', revenir);
  // Lecture accélérée (touche espace, sur ordinateur) : le temps s'écoule en continu
  const VITESSE = 40; // jours par seconde
  let lecture = 0, tPrec = 0;
  function arreterLecture() { if (lecture) { cancelAnimationFrame(lecture); lecture = 0; } }
  function boucleLecture(now) {
    const dt = tPrec ? Math.min(0.1, (now - tPrec) / 1000) : 0;
    tPrec = now;
    VOYAGE = Math.min(MORT_J, VOYAGE + dt * VITESSE);
    rendre({ leger: true });
    if (VOYAGE >= MORT_J) { lecture = 0; rendre(); } else lecture = requestAnimationFrame(boucleLecture);
  }
  function basculerLecture() {
    if (lecture) return arreterLecture();
    cancelAnimationFrame(animation);
    if (VOYAGE === null) VOYAGE = Math.max(NAISS_J, Math.min(ETAT.J, MORT_J));
    if (VOYAGE >= MORT_J) VOYAGE = NAISS_J;
    suivre = true; tPrec = 0;
    lecture = requestAnimationFrame(boucleLecture);
  }
  document.addEventListener('keydown', (e) => {
    if (!ETAT || e.target.tagName === 'INPUT') return;
    if (e.key === ' ') { e.preventDefault(); basculerLecture(); return; }
    const pas = e.shiftKey ? 30 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      arreterLecture();
      const depuis = ETAT.J;
      VOYAGE = Math.max(NAISS_J, Math.floor(ETAT.J) + (e.key === 'ArrowRight' ? pas : -pas));
      suivre = true; animerVers(VOYAGE, pas > 1 ? 700 : 350, { depuis });
    }
  });

  // Accueil : la date se tape au clavier (JJ-MM-AAAA), sans calendrier
  function lireJJMMAAAA(txt) {
    const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec((txt || '').trim());
    if (!m) return null;
    const d = +m[1], mo = +m[2], y = +m[3];
    const t = new Date(Date.UTC(y, mo - 1, d));
    if (y < 1900 || t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
    return { y, m: mo, d };
  }
  $('naissance').addEventListener('input', (e) => {
    const ch = e.target.value.replace(/\D/g, '').slice(0, 8);
    let v = ch.slice(0, 2);
    if (ch.length > 2) v += '-' + ch.slice(2, 4);
    if (ch.length > 4) v += '-' + ch.slice(4);
    if (e.inputType && e.inputType.startsWith('delete') && e.target.value.endsWith('-')) v = e.target.value.slice(0, -1);
    e.target.value = v;
    $('erreurNaissance').textContent = '';
  });
  function ouvrirAccueil() {
    $('accueil').hidden = false;
    const t = aujourdHui();
    if (NAISSANCE) $('naissance').value = `${String(NAISSANCE.d).padStart(2, '0')}-${String(NAISSANCE.m).padStart(2, '0')}-${NAISSANCE.y}`;
    setTimeout(() => $('naissance').focus(), 50);
  }
  $('formAccueil').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = lireJJMMAAAA($('naissance').value);
    const t = aujourdHui();
    if (!v) { $('erreurNaissance').textContent = 'Écris ta date sous la forme JJ-MM-AAAA, par exemple 16-11-2004.'; return; }
    if (Date.UTC(v.y, v.m - 1, v.d) > Date.UTC(t.y, t.m - 1, t.d)) { $('erreurNaissance').textContent = 'Cette date est dans le futur.'; return; }
    $('erreurNaissance').textContent = '';
    NAISSANCE = v; ecrireStock(`${v.y}-${String(v.m).padStart(2, '0')}-${String(v.d).padStart(2, '0')}`);
    $('accueil').hidden = true;
    VOYAGE = null; suivre = true;
    ouverture();
  });

  // Démarrage
  const pNaiss = parseISO(PARAMS.get('naissance'));
  if (pNaiss) { NAISSANCE = pNaiss; ecrireStock(PARAMS.get('naissance')); }
  else NAISSANCE = parseISO(lireStock()) || parseISO('2004-02-04'); // date de Victor par défaut
  // À l'ouverture : on rejoue en accéléré les dernières 24 heures de marche, pour voir le chemin
  // parcouru depuis hier, puis la position reste à jour en direct.
  function ouverture() {
    const J = jCible();
    rendre({ J: Math.max(NAISS_J, J - 1), centrer: true, k: kPourKm(+PARAMS.get('km') || 1100) });
    if (PARAMS.get('date') || PARAMS.get('animation') === '0') { rendre({ J }); return; }
    setTimeout(() => animerVers(J, 1800), 350);
  }
  requestAnimationFrame(() => {
    if (!NAISSANCE && !PARAMS.get('date')) { rendre({ centrer: true, k: kPourKm(1100) }); ouvrirAccueil(); }
    else ouverture();
  });
  window.addEventListener('resize', () => { bornesZoom(); planifierOverlay(); });
  // « En direct » : la position est recalculée chaque minute (déplacement graduel au fil des heures)
  setInterval(() => { if (VOYAGE === null && NAISSANCE && !lecture && !document.hidden) rendre({ leger: true }); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && VOYAGE === null && NAISSANCE && !lecture) rendre(); });
  // Accès pour les tests automatisés
  window.ATONAGE = { etat, jAv, NAISS_J, MORT_J };
})();
