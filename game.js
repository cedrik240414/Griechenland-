/* Legacy of Olympus
 * Ein Open-World-Spiel im antiken Griechenland. Three.js (r160), alles prozedural.
 */
'use strict';
(() => {
const V3 = THREE.Vector3;
const $ = (id) => document.getElementById(id);

// ============================================================
// Hilfsfunktionen, Zufall, Rauschen
// ============================================================
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rand = mulberry32(20260425);
const rr = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function hash(x, y) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2; a *= 0.5; } return s; }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function angLerp(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az; const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }

// ============================================================
// Welt-Definition
// ============================================================
// Echte Geografie: Längen-/Breitengrad -> Welt (Athen = Ursprung, 1 Einheit ≈ 300 m)
const WORLD = 2800, SEG = 440, CELL = WORLD / SEG, N = SEG + 1, HALF = WORLD / 2;
const GEO = { lon0: 23.727, lat0: 37.972, kx: 285, kz: 370 };
const ll = (lon, lat) => [(lon - GEO.lon0) * GEO.kx, -(lat - GEO.lat0) * GEO.kz];
const COAST = {
  festland: [[19.0, 41.9], [29.0, 41.9], [29.0, 41.0], [28.0, 40.98], [27.5, 40.98], [27.0, 40.75], [26.7, 40.45], [26.4, 40.2], [26.18, 40.05], [26.25, 40.25], [26.55, 40.5], [26.78, 40.62], [26.3, 40.72], [25.95, 40.82], [25.4, 40.88], [24.9, 40.93], [24.4, 40.93], [24.0, 40.8], [23.85, 40.75], [23.95, 40.4], [24.2, 40.3], [24.42, 40.15], [24.1, 40.25], [23.95, 40.15], [23.95, 39.98], [23.75, 40.15], [23.6, 40.22], [23.6, 40.05], [23.4, 39.95], [23.35, 40.15], [23.0, 40.45], [22.95, 40.62], [22.75, 40.55], [22.6, 40.4], [22.6, 40.25], [22.6, 40.05], [22.75, 39.9], [23.0, 39.65], [23.25, 39.45], [23.35, 39.17], [23.05, 39.03], [22.85, 38.95], [22.55, 38.85], [22.7, 38.8], [23.0, 38.7], [23.25, 38.55], [23.55, 38.45], [23.75, 38.32], [23.98, 38.15], [24.02, 38.0], [24.05, 37.75], [24.02, 37.65], [23.85, 37.78], [23.7, 37.9], [23.62, 37.93], [23.55, 38.02], [23.4, 37.98], [23.15, 37.93], [23.0, 37.92], [23.05, 37.82], [23.15, 37.63], [23.4, 37.6], [23.45, 37.45], [23.2, 37.35], [23.05, 37.45], [22.85, 37.5], [22.8, 37.58], [22.72, 37.5], [22.75, 37.2], [22.95, 36.95], [23.05, 36.7], [23.18, 36.45], [22.95, 36.5], [22.8, 36.65], [22.6, 36.78], [22.5, 36.6], [22.48, 36.39], [22.38, 36.6], [22.25, 36.85], [22.12, 37.02], [21.98, 36.85], [21.9, 36.78], [21.7, 36.8], [21.68, 36.92], [21.65, 37.1], [21.67, 37.25], [21.5, 37.5], [21.32, 37.65], [21.15, 37.85], [21.35, 38.15], [21.72, 38.25], [21.8, 38.3], [22.1, 38.23], [22.5, 38.1], [22.75, 38.02], [22.95, 37.95], [22.98, 37.99], [22.9, 38.05], [22.6, 38.2], [22.42, 38.43], [22.2, 38.35], [21.95, 38.38], [21.83, 38.39], [21.77, 38.33], [21.45, 38.35], [21.1, 38.5], [20.95, 38.75], [20.75, 38.95], [20.55, 39.15], [20.27, 39.5], [20.0, 39.85], [19.75, 40.1], [19.4, 40.4], [19.48, 40.6], [19.45, 41.3], [19.0, 41.4]],
  kleinasien: [[29.0, 40.4], [28.0, 40.38], [27.5, 40.32], [26.7, 40.38], [26.4, 40.15], [26.2, 40.0], [26.15, 39.85], [26.07, 39.48], [26.4, 39.5], [26.85, 39.55], [26.7, 39.3], [26.9, 39.05], [26.75, 38.7], [27.05, 38.45], [26.65, 38.45], [26.38, 38.62], [26.3, 38.32], [26.65, 38.2], [26.95, 38.05], [27.25, 37.85], [27.3, 37.6], [27.25, 37.37], [27.45, 37.2], [27.35, 37.03], [27.7, 36.95], [27.4, 36.68], [28.1, 36.8], [28.3, 36.75], [28.6, 36.6], [29.0, 36.6]],
  euboea: [[22.85, 39.03], [23.2, 39.02], [23.45, 38.95], [23.65, 38.75], [24.1, 38.62], [24.35, 38.45], [24.58, 38.15], [24.58, 38.0], [24.45, 37.98], [24.25, 38.15], [24.0, 38.25], [23.75, 38.35], [23.6, 38.47], [23.4, 38.6], [23.15, 38.78], [22.9, 38.92]],
  kreta: [[23.52, 35.3], [23.6, 35.58], [23.75, 35.55], [24.05, 35.52], [24.2, 35.58], [24.3, 35.38], [24.5, 35.37], [24.95, 35.42], [25.15, 35.34], [25.45, 35.3], [25.72, 35.25], [26.1, 35.22], [26.3, 35.3], [26.25, 35.05], [26.1, 35.02], [25.75, 35.0], [25.4, 34.98], [25.0, 34.93], [24.75, 34.92], [24.5, 35.1], [24.2, 35.2], [23.85, 35.23], [23.55, 35.22]],
};
// Inseln als Ellipsen: [Länge, Breite, Radius Länge°, Radius Breite°, Drehung°]
const ISLES = [
  [26.6, 35.75, 0.1, 0.07, 20], // Insel der Piraten
  [27.9, 35.05, 0.09, 0.07, 0], // Nekronesos, die verfluchte Insel
  [19.4, 35.0, 0.12, 0.09, 0], // Insel des Hippogreifs (Südwestrand)
  [19.88, 39.62, 0.12, 0.33, -35], [20.55, 38.22, 0.22, 0.13, -20], [20.67, 38.4, 0.09, 0.14, 10], [20.82, 37.78, 0.13, 0.12, 0], [20.65, 38.72, 0.08, 0.12, 0],
  [22.98, 36.24, 0.09, 0.13, 0], [23.48, 37.74, 0.07, 0.05, 0], [23.47, 37.93, 0.08, 0.05, 0], [24.85, 37.83, 0.15, 0.07, -35], [25.12, 37.6, 0.11, 0.05, -30],
  [25.36, 37.45, 0.07, 0.04, 0], [25.27, 37.4, 0.06, 0.06, 0], [25.47, 37.07, 0.12, 0.14, 0], [25.15, 37.07, 0.08, 0.08, 0], [24.42, 36.71, 0.13, 0.06, 0],
  [24.48, 37.15, 0.12, 0.1, 0], [24.7, 36.97, 0.04, 0.06, 0], [25.43, 36.4, 0.13, 0.12, 0], [25.3, 36.72, 0.05, 0.05, 0], [25.9, 36.85, 0.13, 0.04, -30],
  [27.15, 36.83, 0.22, 0.06, -15], [28.0, 36.2, 0.22, 0.38, -35], [27.15, 35.65, 0.06, 0.2, 0], [26.78, 37.73, 0.2, 0.07, -10], [26.15, 37.62, 0.15, 0.05, -20],
  [26.0, 38.38, 0.12, 0.25, 0], [26.25, 39.17, 0.33, 0.2, -15], [25.25, 39.88, 0.15, 0.12, 0], [25.85, 40.18, 0.1, 0.06, 0], [24.7, 40.68, 0.12, 0.11, 0],
  [25.55, 40.47, 0.08, 0.05, 0], [24.55, 38.88, 0.14, 0.07, -30], [23.45, 39.16, 0.06, 0.04, 0], [23.65, 39.12, 0.06, 0.05, 0], [24.33, 37.62, 0.06, 0.08, 0],
  [24.93, 37.44, 0.05, 0.07, 0], [24.43, 37.4, 0.05, 0.07, 0], [21.0, 37.2, 0.08, 0.07, 0],
];
const POLYS = Object.values(COAST).map(pts => { const p = pts.map(([lo, la]) => ll(lo, la)); const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { p, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) }; });
const ELL = ISLES.map(([lo, la, rlo, rla, rot]) => { const [x, z] = ll(lo, la); return { x, z, rx: Math.max(10, rlo * GEO.kx), rz: Math.max(10, rla * GEO.kz), c: Math.cos(rot * Math.PI / 180), s: Math.sin(rot * Math.PI / 180) }; });
function coastDist(x, z) {
  // vorzeichenbehafteter Abstand zur Küste (positiv = Land)
  let best = -1e9;
  for (const P of POLYS) {
    if (x < P.minX - 150 || x > P.maxX + 150 || z < P.minZ - 150 || z > P.maxZ + 150) continue;
    const p = P.p; let inside = false, md = 1e9;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, zi] = p[i], [xj, zj] = p[j];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
      const d = segDist(x, z, xi, zi, xj, zj); if (d < md) md = d;
    }
    const sd = inside ? md : -md; if (sd > best) best = sd;
  }
  for (const E of ELL) {
    const dx = x - E.x, dz = z - E.z, u = (dx * E.c + dz * E.s) / E.rx, v = (-dx * E.s + dz * E.c) / E.rz;
    const sd = (1 - Math.hypot(u, v)) * Math.min(E.rx, E.rz); if (sd > best) best = sd;
  }
  return best;
}
const PEAKS = [
  [22.35, 40.08, 175, 70], [22.6, 38.53, 85, 50], [22.35, 36.95, 70, 40], [24.77, 35.23, 80, 40], [21.2, 39.7, 80, 85], [21.5, 39.2, 65, 75], [21.9, 38.85, 60, 65],
  [23.05, 39.42, 45, 35], [24.33, 40.16, 60, 20], [22.4, 37.95, 55, 40], [21.8, 37.97, 50, 40], [22.6, 37.25, 45, 35], [22.85, 38.35, 40, 35], [23.3, 38.18, 30, 30],
  [23.8, 37.95, 22, 18], [22.7, 39.8, 50, 30], [25.39, 36.43, 40, 14], [26.85, 39.7, 70, 55], [21.4, 40.5, 70, 90], [27.8, 38.3, 60, 80], [22.15, 37.45, 45, 35],
].map(([lo, la, h, s]) => { const [x, z] = ll(lo, la); return { x, z, h, s }; });
// Orte an ihren echten Positionen
const L_ = (lon, lat, o) => { const [x, z] = ll(lon, lat); return Object.assign({ x, z, h: null }, o); };
const LOCS = {
  athen:     { name: 'Athen', sub: 'Stadt der Athene', x: 0, z: 0, r: 60, h: 6, city: true },
  akropolis: { name: 'Akropolis', x: 0, z: -35, r: 30, h: 22, hidden: true },
  piraeus:   { name: 'Piräus', sub: 'Hafen von Athen', x: -30, z: 82, r: 34, h: 2, city: true },
  theben:    L_(23.32, 38.32, { name: 'Theben', sub: 'Stadt des Kadmos', r: 40, h: 12, city: true }),
  delphi:    L_(22.50, 38.48, { name: 'Delphi', sub: 'Heiligtum des Apollon', r: 46, h: 38, city: true }),
  olympia:   L_(21.63, 37.64, { name: 'Olympia', sub: 'Heiligtum des Zeus', r: 78, h: 5, city: true }),
  sparta:    L_(22.43, 37.07, { name: 'Sparta', sub: 'Stadt der Krieger', r: 62, h: 8, city: true }),
  banditen:  L_(22.75, 37.22, { name: 'Banditenlager', sub: 'Vorsicht, Wanderer', r: 26 }),
  olymp:     L_(22.35, 40.08, { name: 'Gipfel des Olymp', sub: 'Thron der Götter', r: 14 }),
  kreta:     L_(25.16, 35.28, { name: 'Knossos', sub: 'Insel Kreta', r: 62, h: 6, city: true }),
  thera:     L_(25.47, 36.37, { name: 'Thera', sub: 'Die Vulkaninsel', r: 26, city: true }),
  seriphos:  L_(24.48, 37.15, { name: 'Seriphos', sub: 'Insel der Medusa', r: 26, city: true }),
  sirenen:   L_(21.0, 37.2, { name: 'Sireneninsel', sub: 'Hüte dich vor ihrem Gesang', r: 16 }),
  ithaka:    L_(20.69, 38.38, { name: 'Ithaka', sub: 'Heimat des Odysseus', r: 30, city: true }),
  hadesTor:  L_(22.47, 36.45, { name: 'Tor zur Unterwelt', sub: 'Kap Tainaron – Eingang zum Hades', r: 9, hidden: true }),
  hephTor:   L_(25.40, 36.42, { name: 'Schmiede des Hephaistos', r: 8, hidden: true }),
  poseidonTor: L_(21.05, 37.17, { name: 'Grotte des Poseidon', r: 7, hidden: true }),
  medusaTor: L_(24.53, 37.11, { name: 'Hort der Medusa', r: 8, hidden: true }),
  typhonTor: L_(22.45, 40.03, { name: 'Gipfel der Stürme', r: 8, hidden: true }),
  polyphemTor: L_(20.64, 38.44, { name: 'Höhle des Polyphem', r: 8, hidden: true }),
  heimat:    L_(21.80, 37.05, { name: 'Siedlungsplatz', sub: 'Freier Bauplatz bei Pylos', r: 45 }),
  eleusis:   L_(22.42, 39.64, { name: 'Siedlungsplatz', sub: 'Freier Bauplatz bei Larissa', r: 45 }),
  lebadeia:  L_(22.52, 40.76, { name: 'Siedlungsplatz', sub: 'Freier Bauplatz bei Pella', r: 45 }),
  chalkis:   L_(26.25, 39.2, { name: 'Siedlungsplatz', sub: 'Freier Bauplatz auf Lesbos', r: 45 }),
  megara:    L_(23.35, 38.0, { name: 'Megara', r: 45 }),
  argos:     L_(22.73, 37.63, { name: 'Argos', r: 45 }),
  korinth:   L_(22.88, 37.91, { name: 'Korinth', r: 45 }),
  troja:     L_(26.24, 39.96, { name: 'Troja', sub: 'Die Stadt des Priamos', r: 55, city: true }),
  marathon:  L_(23.97, 38.15, { name: 'Marathon', sub: 'Schlachtfeld von 490 v. Chr.', r: 18 }),
  thermopylen: L_(22.53, 38.8, { name: 'Thermopylen', sub: 'Hier standen die 300', r: 18 }),
  dodona:    L_(20.79, 39.55, { name: 'Dodona', sub: 'Orakel des Zeus', r: 20 }),
  rhodos:    L_(28.22, 36.44, { name: 'Rhodos', sub: 'Stadt des Koloss', r: 38, city: true }),
  delos:     L_(25.27, 37.40, { name: 'Delos', sub: 'Heilige Insel des Apollon', r: 18 }),
  ephesos:   L_(27.34, 37.94, { name: 'Ephesos', sub: 'Tempel der Artemis', r: 40, city: true }),
  milet:     L_(27.28, 37.53, { name: 'Milet', sub: 'Stadt des Thales', r: 30, city: true }),
  halikarnassos: L_(27.43, 37.04, { name: 'Halikarnassos', sub: 'Das Mausoleum', r: 30, city: true }),
  samos:     L_(26.85, 37.70, { name: 'Samos', sub: 'Heimat des Pythagoras', r: 24, city: true }),
  kos:       L_(27.18, 36.85, { name: 'Kos', sub: 'Insel des Hippokrates', r: 24, city: true }),
  chios:     L_(26.1, 38.37, { name: 'Chios', sub: 'Insel Homers', r: 22, city: true }),
  stagira:   L_(23.75, 40.53, { name: 'Stagira', sub: 'Geburtsort des Aristoteles', r: 22, city: true }),
  korkyra:   L_(19.92, 39.6, { name: 'Korkyra', sub: 'Die Insel Korfu', r: 25, city: true }),
};
const LOC_LIST = Object.values(LOCS);
const RP = (k, dx = 0, dz = 0) => [LOCS[k].x + dx, LOCS[k].z + dz];
const ROADS = [
  [RP('athen'), RP('megara'), RP('korinth'), RP('argos'), RP('sparta'), RP('hadesTor')],
  [RP('athen'), RP('piraeus')],
  [RP('athen'), RP('marathon')],
  [RP('athen'), RP('theben'), RP('delphi')],
  [RP('theben'), RP('thermopylen'), RP('eleusis'), RP('typhonTor', -60, 90), RP('lebadeia'), RP('stagira')],
  [RP('korinth'), ll(22.3, 38.05), RP('olympia'), RP('heimat'), RP('sparta')],
  [RP('sparta'), RP('banditen')],
  [RP('delphi'), ll(21.6, 38.9), RP('dodona')],
  [RP('kreta'), ll(25.16, 35.34)],
  [RP('troja'), ll(26.8, 39.3), ll(27.15, 38.6), RP('ephesos'), RP('milet'), RP('halikarnassos')],
];
const ROAD_SEGS = [];
for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) ROAD_SEGS.push([r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]]);
function roadDist(x, z) { let m = 1e9; for (const s of ROAD_SEGS) { const d = segDist(x, z, s[0], s[1], s[2], s[3]); if (d < m) m = d; } return m; }
const FORESTS = [
  [21.9, 37.3, 80], [21.4, 39.5, 90], [22.9, 39.3, 70], [22.9, 38.3, 60], [22.2, 40.4, 90], [27.2, 38.8, 90],
].map(([lo, la, r]) => { const [x, z] = ll(lo, la); return { x, z, r }; });
const MYTH_SPOTS = { dryaden: ll(20.95, 39.25), nemea: ll(22.25, 37.8), kalydon: ll(21.5, 38.45) };
for (const k in MYTH_SPOTS) FORESTS.push({ x: MYTH_SPOTS[k][0], z: MYTH_SPOTS[k][1], r: 80, myth: true });

function rawHeight(x, z) {
  const sd = coastDist(x, z) + fbm(x * 0.012 + 11, z * 0.012 - 7, 3) * 7;
  let h;
  if (sd < 0) h = Math.max(-38, sd * 0.9);
  else {
    const land = Math.min(1, sd / 90);
    const hills = fbm(x * 0.008, z * 0.008, 5) * 0.5 + 0.5;
    h = Math.min(sd * 0.25, 4) + land * 10 + hills * hills * 40 * smooth(0, 0.5, land);
  }
  const onLand = smooth(-4, 30, sd);
  if (onLand > 0) for (const p of PEAKS) { const d2 = (x - p.x) ** 2 + (z - p.z) ** 2; if (d2 < 9 * p.s * p.s) h += p.h * Math.exp(-d2 / (2 * p.s * p.s)) * onLand; }
  return h;
}
for (const L of LOC_LIST) if (L.h === null) L.h = Math.max(3, rawHeight(L.x, L.z));
function shapedHeight(x, z) {
  let h = rawHeight(x, z);
  for (const L of LOC_LIST) {
    const d = Math.hypot(x - L.x, z - L.z);
    const w = smooth(L.r * 1.7, L.r, d);
    if (w > 0) h = lerp(h, L.h, w);
  }
  return h;
}

const HGT = new Float32Array(N * N);
function heightAt(x, z) {
  const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL;
  if (gx < 0 || gz < 0 || gx >= SEG || gz >= SEG) return -38;
  const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  const a = HGT[iz * N + ix], b = HGT[(iz + 1) * N + ix], d = HGT[iz * N + ix + 1], c = HGT[(iz + 1) * N + ix + 1];
  if (fx + fz <= 1) return a + (d - a) * fx + (b - a) * fz;
  return c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
}
function slopeAt(x, z) { const e = 2; return Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e); }
function inCity(x, z, pad = 1.1) { for (const L of LOC_LIST) if (Math.hypot(x - L.x, z - L.z) < L.r * pad) return L; return null; }

function terrainColor(x, z, h, slope) {
  let c;
  if (h < -0.4) c = mixc([0.30, 0.42, 0.40], [0.80, 0.72, 0.52], smooth(-22, -0.4, h));
  else {
    const n = fbm(x * 0.02, z * 0.02, 3) * 0.5 + 0.5;
    const n2 = fbm(x * 0.07 + 3, z * 0.07, 2) * 0.5 + 0.5;
    c = mixc([0.40, 0.49, 0.21], [0.69, 0.62, 0.34], smooth(0.3, 0.75, n));
    c = mixc(c, [0.33, 0.42, 0.18], smooth(0.55, 0.8, n2) * 0.5);
    for (const F of FORESTS) { const d = Math.hypot(x - F.x, z - F.z); if (d < F.r * 1.2) c = mixc(c, [0.27, 0.36, 0.16], smooth(F.r * 1.2, F.r * 0.5, d) * 0.7); }
    c = mixc(c, [0.56, 0.53, 0.48], Math.max(smooth(0.6, 1.0, slope), smooth(62, 100, h)));
    c = mixc(c, [0.95, 0.96, 0.98], smooth(118, 136, h + n * 10));
    c = mixc([0.87, 0.79, 0.57], c, smooth(1.4, 3.2, h));
    const rd = roadDist(x, z);
    if (rd < 4.5 && h > 0.3) c = mixc([0.62, 0.52, 0.38], c, smooth(2.4, 4.5, rd));
    for (const L of LOC_LIST) {
      if (!L.city) continue;
      const d = Math.hypot(x - L.x, z - L.z);
      if (d < L.r) c = mixc(c, [0.72, 0.67, 0.56], smooth(L.r * 0.95, L.r * 0.55, d) * 0.6 * (1 - smooth(0.25, 0.6, slope)));
    }
  }
  return c;
}

// ============================================================
// Realismus: Qualitätsstufe, Bodendetails, Wind, Gras, Wasser
// ============================================================
const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
let QUALITY = 'mittel';
try { QUALITY = localStorage.getItem('hellas-quality') || (IS_TOUCH ? 'mittel' : 'hoch'); } catch (e) { QUALITY = IS_TOUCH ? 'mittel' : 'hoch'; }
const U_TIME = { value: 0 };
const NOISE_GLSL = `
float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
// Feine, weltfeste Struktur auf Boden und Stein (kein Kachelmuster, keine Texturen nötig)
function addDetail(mat, amp, scale, opts = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U_TIME;
    sh.vertexShader = 'varying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 wp0 = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wp0 = instanceMatrix * wp0;
  #endif
  vWP = (modelMatrix * wp0).xyz; vWN = normalize(mat3(modelMatrix) * normal);`);
    sh.fragmentShader = 'varying vec3 vWP;\nvarying vec3 vWN;\n' + NOISE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 an = abs(vWN); vec2 uv = an.y > 0.7 ? vWP.xz : (an.x > an.z ? vWP.zy : vWP.xy);
    float n = vn(uv * ${(scale * 4).toFixed(3)}) * 0.5 + vn(uv * ${(scale * 13).toFixed(3)}) * 0.3 + vn(uv * ${(scale * 0.7).toFixed(3)}) * 0.6;
    diffuseColor.rgb *= 1.0 + (n - 0.7) * ${amp.toFixed(3)};
    ${opts.terrain ? `
    float steep = 1.0 - smoothstep(0.55, 0.85, vWN.y);
    float strata = vn(vec2(vWP.y * 1.6, (vWP.x + vWP.z) * 0.08)) * 0.5 + 0.5;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.78 + strata * 0.35), steep * 0.8);
    float wet = 1.0 - smoothstep(-0.2, 0.8, vWP.y);
    diffuseColor.rgb *= 1.0 - wet * 0.28;
    float far = smoothstep(40.0, 400.0, length(vWP - cameraPosition));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.96, 0.98, 1.04), far);` : ''}
  }`);
  };
  mat.customProgramCacheKey = () => 'detail' + amp + '_' + scale + (opts.terrain ? 't' : '');
  return mat;
}
// Wind für Baumkronen und Gras (Instanzen schwanken je nach Höhe über dem Boden)
function addWind(mat, amp, freq, minY = 0) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = U_TIME;
    if (!sh.vertexShader.includes('uniform float uTime')) sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
  {
    vec3 ip = vec3(0.0);
    #ifdef USE_INSTANCING
    ip = instanceMatrix[3].xyz;
    #endif
    float hk = max(0.0, position.y - ${minY.toFixed(2)});
    float ph = uTime * ${freq.toFixed(2)} + ip.x * 0.11 + ip.z * 0.07;
    float gust = 0.6 + 0.4 * sin(uTime * 0.37 + ip.x * 0.01);
    transformed.x += sin(ph) * hk * ${amp.toFixed(3)} * gust;
    transformed.z += cos(ph * 0.83) * hk * ${(amp * 0.6).toFixed(3)} * gust;
  }
  #include <project_vertex>`);
  };
  const ck = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => ck + 'wind' + amp + '_' + freq;
  return mat;
}
// Wellen auf dem Wasser: bewegte Normalen, Glanz und Farbverlauf zur Tiefe hin
function setupWater() {
  waterMat.color.setHex(0x1a6488); waterMat.specular.setHex(0xd8e8f0); waterMat.shininess = 140; waterMat.opacity = 0.84;
  waterMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U_TIME;
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vWP;\n' + NOISE_GLSL + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  {
    vec2 p = vWP.xz; float t = uTime;
    float dx = sin(p.x * 0.21 + t * 1.3) * 0.5 + sin(p.x * 0.53 + p.y * 0.31 + t * 2.1) * 0.3 + (vn(p * 0.9 + t * 0.6) - 0.5) * 0.6 + (vn(p * 3.1 - t * 0.9) - 0.5) * 0.3;
    float dz = cos(p.y * 0.19 + t * 1.1) * 0.5 + sin(p.y * 0.47 - p.x * 0.27 + t * 1.7) * 0.3 + (vn(p.yx * 0.9 - t * 0.5) - 0.5) * 0.6 + (vn(p.yx * 2.7 + t * 0.8) - 0.5) * 0.3;
    float fade = 1.0 - smoothstep(60.0, 500.0, length(vWP - cameraPosition));
    normal = normalize(normal + (viewMatrix * vec4(dx * 0.18 * fade, 0.0, dz * 0.18 * fade, 0.0)).xyz);
  }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 vd = normalize(cameraPosition - vWP);
    float fr = pow(1.0 - max(vd.y, 0.0), 3.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.72, 0.82), fr * 0.55);
    diffuseColor.a = mix(diffuseColor.a, 1.0, fr * 0.6);
  }`);
  };
  waterMat.needsUpdate = true;
}
// Gras rund um den Spieler (wandert mit), mit Wind
const GRASS = { mesh: null, cx: 1e9, cz: 1e9, n: 0 };
function buildGrass() {
  const n = QUALITY === 'hoch' ? 16000 : 7000;
  const bl = [], cl = [];
  for (let k = 0; k < 9; k++) { const a = rand() * Math.PI, w = 0.022 + rand() * 0.012, hgt = 0.28 + rand() * 0.3, r0 = rand() * 0.38, a0 = rand() * 6.28, ox = Math.cos(a0) * r0, oz = Math.sin(a0) * r0, lx = (rand() - 0.5) * 0.22, lz = (rand() - 0.5) * 0.22;
    const ca = Math.cos(a) * w, sa = Math.sin(a) * w;
    const A = [ox - ca, 0, oz - sa], B = [ox + ca, 0, oz + sa], C = [ox + lx, hgt, oz + lz];
    bl.push(...A, ...B, ...C, ...B, ...A, ...C); for (let q = 0; q < 2; q++) cl.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.15, 1.15, 1.08); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  const nn = new Float32Array(bl.length); for (let i = 0; i < nn.length; i += 3) nn[i + 1] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  const mat = addWind(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), 0.22, 2.2, 0);
  const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.receiveShadow = true; im.count = 0;
  im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  scene.add(im); GRASS.mesh = im; GRASS.n = n;
}
function updateGrass() {
  const im = GRASS.mesh; if (!im) return;
  const P = player.pos;
  im.visible = !curD && !player.sailing && !player.bird && !player.flying && !player.adminFly && P.y - heightAt(P.x, P.z) < 25;
  if (!im.visible || Math.hypot(P.x - GRASS.cx, P.z - GRASS.cz) < 14) return;
  GRASS.cx = P.x; GRASS.cz = P.z;
  const R = QUALITY === 'hoch' ? 40 : 28, dummy = updateGrass.d || (updateGrass.d = new THREE.Object3D()), c = new THREE.Color();
  let k = 0, seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gx0 = Math.floor(P.x / 2), gz0 = Math.floor(P.z / 2), cells = Math.ceil(R / 2);
  for (let gz = gz0 - cells; gz <= gz0 + cells && k < GRASS.n; gz++) for (let gx = gx0 - cells; gx <= gx0 + cells && k < GRASS.n; gx++) {
    seed = ((gx * 73856093) ^ (gz * 19349663)) & 0x7fffffff || 1;
    for (let j = 0; j < 5 && k < GRASS.n; j++) {
      const x = gx * 2 + rnd() * 2, z = gz * 2 + rnd() * 2, sc = 0.7 + rnd() * 0.8, rot = rnd() * 6.28;
      const d = Math.hypot(x - P.x, z - P.z); if (d > R) continue;
      const h = heightAt(x, z); if (h < 1.6 || h > 95) continue;
      const ix = Math.round((x + HALF) / CELL), iz = Math.round((z + HALF) / CELL); if (ix < 0 || iz < 0 || ix > SEG || iz > SEG) continue;
      const ci = (iz * (SEG + 1) + ix) * 3, r = terrainColorsSRGB[ci] / 255, gg = terrainColorsSRGB[ci + 1] / 255, b = terrainColorsSRGB[ci + 2] / 255;
      if (gg < r * 0.9 || gg < 0.3 || (r > 0.6 && b > 0.5)) continue; // kein Gras auf Fels, Sand, Wegen, Schnee
      if (onTrack(x, z) || (ARENA.x && Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.R + 1.5)) continue;
      dummy.position.set(x, h - 0.03, z); dummy.rotation.set(0, rot, 0); dummy.scale.set(sc, sc * (0.8 + rnd() * 0.6), sc); dummy.updateMatrix();
      im.setMatrixAt(k, dummy.matrix);
      const v = 0.85 + rnd() * 0.3; c.setRGB(r * v * 1.05, gg * v * 1.12, b * v * 0.9, THREE.SRGBColorSpace); im.setColorAt(k, c);
      k++;
    }
  }
  im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
}
function applyRealism() {
  addDetail(TERRAIN_MAT, 0.32, 0.55, { terrain: true });
  for (const k of ['stone', 'stone2', 'marble', 'marble2', 'white', 'cloth']) addDetail(M[k], 0.16, 0.9);
  for (const k of ['wood', 'darkwood']) addDetail(M[k], 0.22, 1.6);
  setupWater();
  buildGrass();
  scene.fog.near = 160; scene.fog.far = 1250;
}
function setQuality(q) {
  QUALITY = q; try { localStorage.setItem('hellas-quality', q); } catch (e) {}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'hoch' ? 1.75 : 1.25));
  sun.shadow.mapSize.set(q === 'hoch' ? 2048 : 1024, q === 'hoch' ? 2048 : 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  if (GRASS.mesh) { scene.remove(GRASS.mesh); GRASS.mesh = null; buildGrass(); GRASS.cx = 1e9; }
  renderer.setSize(innerWidth, innerHeight);
}

// ============================================================
// Renderer, Szene, Licht, Himmel
// ============================================================
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY === 'hoch' ? 1.75 : 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 4200);
scene.fog = new THREE.Fog(0xbfd9ef, 220, 1300);

const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x8a7a55, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(QUALITY === 'hoch' ? 2048 : 1024, QUALITY === 'hoch' ? 2048 : 1024);
const SC = sun.shadow.camera; SC.left = -75; SC.right = 75; SC.top = 75; SC.bottom = -75; SC.near = 1; SC.far = 600;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

const skyMat = new THREE.ShaderMaterial({
  uniforms: { top: { value: new THREE.Color(0x3d7fd0) }, bottom: { value: new THREE.Color(0xcfe3f2) }, sunDir: { value: new V3(0, 1, 0) }, sunCol: { value: new THREE.Color(0xfff0d0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP;' +
    'void main(){ vec3 d = normalize(vP); float h = max(d.y, 0.0); vec3 c = mix(bottom, top, pow(h, 0.55));' +
    'float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 10.0) * 0.22);' +
    'if (d.y < 0.0) c = bottom; gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }',
  side: THREE.BackSide, depthWrite: false, fog: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 16), skyMat);
sky.renderOrder = -10;
scene.add(sky);
const starGeo = new THREE.BufferGeometry();
{ const p = []; for (let i = 0; i < 1600; i++) { const u = rand() * 2 - 1, t = rand() * Math.PI * 2, y = Math.abs(u); const r = Math.sqrt(1 - y * y); p.push(Math.cos(t) * r * 3300, y * 3300 + 50, Math.sin(t) * r * 3300); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Wasser
const waterMat = new THREE.MeshPhongMaterial({ color: 0x1f6f9a, specular: 0x99bbcc, shininess: 90, transparent: true, opacity: 0.86 });
const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1), waterMat);
water.rotation.x = -Math.PI / 2;
water.receiveShadow = true;
scene.add(water);

// ============================================================
// Materialien & statische Geometrie (zusammengefasst pro Region)
// ============================================================
const matCache = {};
function lam(hex, emissive) {
  const k = hex + '|' + (emissive || 0);
  if (!matCache[k]) matCache[k] = new THREE.MeshLambertMaterial({ color: hex, emissive: emissive || 0 });
  return matCache[k];
}
const M = {
  marble: lam(0xf1ece1), marble2: lam(0xdcd3c1), white: lam(0xefe8da), terracotta: lam(0xb5553a), roof2: lam(0x9c4a32),
  wood: lam(0x7a5230), darkwood: lam(0x4a321e), stone: lam(0xb8ab92), stone2: lam(0x9a8f7c), dark: lam(0x2b2218),
  bronze: lam(0xb98d3a), red: lam(0x9b1c1c), blue: lam(0x2a4d8f), cloth: lam(0xe7dcc3), minoan: lam(0xa8302a),
  black: lam(0x1a1a1a), gold: lam(0xe8c46a, 0x3a2a00), fire: lam(0xff9a2a, 0xff6a00), water: lam(0x3f8fc0, 0x0a2030),
  tent: lam(0x8a6a44), sail: lam(0xf2ead6), olive: lam(0x7d8c4a),
};
const STATIC = new Map();
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _eu = new THREE.Euler(), _pv = new V3(), _sv = new V3();
function addStatic(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _eu.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_eu); _pv.set(x, y, z); _sv.set(sx, sy, sz); _m4.compose(_pv, _q, _sv);
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(_m4);
  const key = mat.uuid + '|' + Math.floor(x / 220) + ',' + Math.floor(z / 220);
  if (!STATIC.has(key)) STATIC.set(key, { mat, list: [] });
  STATIC.get(key).list.push(g);
}
function finalizeStatic() {
  for (const { mat, list } of STATIC.values()) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of list) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; g.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
  }
  STATIC.clear();
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  col: new THREE.CylinderGeometry(0.46, 0.55, 1, 14, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  sphere: new THREE.SphereGeometry(0.5, 12, 8),
  minoanCol: new THREE.CylinderGeometry(0.6, 0.42, 1, 12, 1),
};
{ const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); G.prism = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); G.prism.translate(0, 0, -0.5); }

// Kollision
const CGRID = 16, cgrid = new Map();
const ckey = (cx, cz) => cx * 100003 + cz;
let CAPTURE = null;
function addCollider(c) {
  if (CAPTURE) CAPTURE.cols.push(c);
  let minX, maxX, minZ, maxZ;
  if (c.t === 'c') { minX = c.x - c.r; maxX = c.x + c.r; minZ = c.z - c.r; maxZ = c.z + c.r; }
  else if (c.t === 'ring') { const o = c.R + c.w; minX = c.x - o; maxX = c.x + o; minZ = c.z - o; maxZ = c.z + o; }
  else { minX = c.minX; maxX = c.maxX; minZ = c.minZ; maxZ = c.maxZ; }
  const m = 1.5;
  for (let cx = Math.floor((minX - m) / CGRID); cx <= Math.floor((maxX + m) / CGRID); cx++)
    for (let cz = Math.floor((minZ - m) / CGRID); cz <= Math.floor((maxZ + m) / CGRID); cz++) {
      const k = ckey(cx, cz); if (!cgrid.has(k)) cgrid.set(k, []); cgrid.get(k).push(c);
    }
}
function circleCol(x, z, r) { addCollider({ t: 'c', x, z, r }); }
function boxCol(minX, maxX, minZ, maxZ, top = 1e9) { addCollider({ t: 'b', minX, maxX, minZ, maxZ, top }); }
function resolveCollisions(p, r) {
  const list = cgrid.get(ckey(Math.floor(p.x / CGRID), Math.floor(p.z / CGRID)));
  if (!list) return false;
  let hit = false;
  for (const c of list) {
    if (c.t === 'c') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r;
      if (d < R && d > 1e-6) { p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; hit = true; }
    } else if (c.t === 'ring') {
      // runde Wand (z. B. Palisade): drückt nach innen oder außen, Tore bleiben frei
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      if (Math.abs(d - c.R) < c.w + r && d > 1e-6) {
        const ang = Math.atan2(dz, dx); let gate = false;
        for (const g of c.gates || []) { let da = Math.abs(ang - g) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da; if (da < c.gw) { gate = true; break; } }
        if (!gate) { const R2 = d < c.R ? c.R - c.w - r : c.R + c.w + r; p.x = c.x + dx / d * R2; p.z = c.z + dz / d * R2; hit = true; }
      }
    } else {
      if (p.y !== undefined && p.y >= c.top - 0.25) continue;
      if (p.x > c.minX - r && p.x < c.maxX + r && p.z > c.minZ - r && p.z < c.maxZ + r) {
        const a = p.x - (c.minX - r), b = (c.maxX + r) - p.x, cc = p.z - (c.minZ - r), d = (c.maxZ + r) - p.z;
        const m = Math.min(a, b, cc, d);
        if (m === a) p.x = c.minX - r; else if (m === b) p.x = c.maxX + r; else if (m === cc) p.z = c.minZ - r; else p.z = c.maxZ + r;
        hit = true;
      }
    }
  }
  return hit;
}
const platforms = [];
function addPlatform(minX, maxX, minZ, maxZ, top) { platforms.push({ minX, maxX, minZ, maxZ, top }); }
function groundAt(x, z) {
  let h = heightAt(x, z);
  for (const p of platforms) if (x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ && p.top > h) h = p.top;
  return h;
}

const RES = [];
let FORCE_BUILD = false;
function reserve(x, z, r) { RES.push([x, z, r]); }
function isFree(x, z, r) { for (const q of RES) if (Math.hypot(x - q[0], z - q[1]) < r + q[2]) return false; return true; }
// Lokales Koordinatensystem für Gebäude
class Frame {
  constructor(x, z, rot = 0, y = null) { this.x = x; this.z = z; this.rot = rot; this.y = y === null ? heightAt(x, z) : y; this.c = Math.cos(rot); this.s = Math.sin(rot); }
  w(lx, lz) { return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  put(geo, mat, lx, ly, lz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const [x, z] = this.w(lx, lz); addStatic(geo, mat, x, this.y + ly, z, rx, this.rot + ry, rz, sx, sy, sz); }
  box(mat, lx, ly, lz, w, h, d, collide = false, top = null) {
    this.put(G.box, mat, lx, ly + h / 2, lz, 0, 0, 0, w, h, d);
    if (collide) this.colBox(lx, lz, w, d, top === null ? 1e9 : this.y + top);
  }
  colBox(lx, lz, w, d, top = 1e9) {
    const pts = [this.w(lx - w / 2, lz - d / 2), this.w(lx + w / 2, lz - d / 2), this.w(lx - w / 2, lz + d / 2), this.w(lx + w / 2, lz + d / 2)];
    boxCol(Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1])), top);
  }
  platform(lx, lz, w, d, top) {
    const pts = [this.w(lx - w / 2, lz - d / 2), this.w(lx + w / 2, lz + d / 2), this.w(lx - w / 2, lz + d / 2), this.w(lx + w / 2, lz - d / 2)];
    addPlatform(Math.min(...pts.map(q => q[0])), Math.max(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[1])), this.y + top);
  }
}

// ============================================================
// Gebäude-Bausteine
// ============================================================
function temple(f, W, L, nx, nz, colH, opt = {}) {
  const cm = opt.colMat || M.marble, base = opt.baseMat || M.marble2;
  reserve(f.x, f.z, Math.hypot(W, L) / 2 + 2);
  // Stufen (Krepis)
  for (let i = 0; i < 3; i++) { const inset = i * 0.7; f.box(base, 0, -2 + 0, 0, W + 2.8 - inset * 2, 2 + 0.4 * (i + 1) - 0.0, L + 2.8 - inset * 2); }
  const top = 1.2;
  f.platform(0, 0, W + 2.8, L + 2.8, top);
  const sx = (W - 1.2) / (nx - 1), sz = (L - 1.2) / (nz - 1);
  const ring = [];
  for (let i = 0; i < nx; i++) { ring.push([-W / 2 + 0.6 + i * sx, -L / 2 + 0.6]); ring.push([-W / 2 + 0.6 + i * sx, L / 2 - 0.6]); }
  for (let j = 1; j < nz - 1; j++) { ring.push([-W / 2 + 0.6, -L / 2 + 0.6 + j * sz]); ring.push([W / 2 - 0.6, -L / 2 + 0.6 + j * sz]); }
  for (const [x, z] of ring) {
    f.put(opt.colGeo || G.col, cm, x, top + colH / 2, z, 0, 0, 0, 1, colH, 1);
    f.box(cm, x, top + colH, z, 1.35, 0.3, 1.35);
    f.box(cm, x, top - 0.05, z, 1.3, 0.2, 1.3);
    const [wx, wz] = f.w(x, z); circleCol(wx, wz, 0.62);
  }
  const eY = top + colH + 0.3;
  f.box(cm, 0, eY, 0, W + 0.4, 0.8, L + 0.4);
  f.box(opt.friezeMat || M.marble2, 0, eY + 0.8, 0, W + 0.5, 0.6, L + 0.5);
  const pY = eY + 1.4, pH = W * 0.2;
  f.put(G.prism, cm, 0, pY, 0, 0, 0, 0, W + 0.5, pH, L + 0.5);
  const ang = Math.atan2(pH, W / 2), slab = Math.hypot(W / 2, pH) + 0.5;
  for (const s of [-1, 1]) f.put(G.box, opt.roofMat || M.terracotta, s * W / 4, pY + pH / 2 + 0.12, 0, 0, 0, -s * ang, slab, 0.22, L + 1.0);
  // Cella
  if (!opt.noCella) {
    const cw = W - 5, cl = L - 7.5;
    f.box(opt.cellaMat || M.marble2, 0, top, 0, cw, colH + 0.3, cl, true);
    f.box(M.dark, 0, top, cl / 2 + 0.01, 2.2, 4, 0.1);
  }
  if (opt.chest !== false) { const [cx, cz] = f.w(0, opt.noCella ? 0 : (L - 7.5) / 2 + 1.5); opt.chestRef = addChest(cx, f.y + top, cz, f.rot, opt.tier || 1); }
  if (opt.guards !== false && W >= 7) for (const s of [-1, 1]) { const [gx, gz] = f.w(s * (W / 2 - 1.2), L / 2 + 2.6); TEMPLE_GUARDS.push([gx, gz, f.rot]); }
}
function tholos(f, R, n, colH) {
  reserve(f.x, f.z, R + 3);
  for (let i = 0; i < 3; i++) f.put(G.cyl, M.marble2, 0, -0.8 + i * 0.4, 0, 0, 0, 0, (R + 2.4 - i * 0.7) * 2, 2.4, (R + 2.4 - i * 0.7) * 2);
  f.platform(0, 0, R * 2 + 3, R * 2 + 3, 1.2);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
    f.put(G.col, M.marble, x, 1.2 + colH / 2, z, 0, 0, 0, 0.9, colH, 0.9);
    const [wx, wz] = f.w(x, z); circleCol(wx, wz, 0.55);
  }
  f.put(G.cyl, M.marble, 0, 1.2 + colH + 0.35, 0, 0, 0, 0, R * 2 + 1.4, 0.7, R * 2 + 1.4);
  f.put(G.cone, M.terracotta, 0, 1.2 + colH + 0.7 + 1.2, 0, 0, 0, 0, R * 2 + 1.8, 2.4, R * 2 + 1.8);
}
function house(x, z, rot, w, d, h, opt = {}) {
  if (!FORCE_BUILD && !isFree(x, z, Math.max(w, d) * 0.62)) return null;
  reserve(x, z, Math.max(w, d) * 0.62);
  const f = new Frame(x, z, rot);
  const y0 = Math.min(heightAt(...f.w(-w / 2, -d / 2)), heightAt(...f.w(w / 2, d / 2)), heightAt(...f.w(-w / 2, d / 2)), heightAt(...f.w(w / 2, -d / 2)));
  f.y = y0;
  const wallM = opt.wall || M.white;
  f.box(M.stone2, 0, -3, 0, w + 0.3, 3.3, d + 0.3);
  f.box(wallM, 0, 0, 0, w, h, d, true);
  f.put(G.prism, opt.roof || M.terracotta, 0, h, 0, 0, Math.PI / 2, 0, d + 0.8, 1.7, w + 0.8);
  f.box(M.darkwood, 0, 0, d / 2 + 0.03, 1.0, 1.9, 0.08);
  for (const sx of [-1, 1]) if (w > 4.5) f.box(M.dark, sx * w * 0.3, h * 0.55, d / 2 + 0.03, 0.6, 0.6, 0.06);
  return f;
}
function statue(x, z, rot, s = 1, mat = M.marble, y = null) {
  reserve(x, z, 1.5 * s);
  const f = new Frame(x, z, rot, y);
  f.box(M.marble2, 0, 0, 0, 1.6 * s, 1.4 * s, 1.6 * s, true);
  const b = 1.4 * s;
  f.put(G.cyl, mat, 0, b + 0.9 * s, 0, 0, 0, 0, 0.8 * s, 1.8 * s, 0.6 * s);
  f.box(mat, 0, b + 1.8 * s, 0, 0.9 * s, 0.9 * s, 0.45 * s);
  f.put(G.sphere, mat, 0, b + 2.95 * s, 0, 0, 0, 0, 0.5 * s, 0.55 * s, 0.5 * s);
  f.put(G.cyl8, mat, 0.6 * s, b + 1.6 * s, 0, 0, 0, 0, 0.18 * s, 1.4 * s, 0.18 * s);
  f.put(G.cyl8, mat, -0.6 * s, b + 2.6 * s, 0.2 * s, 0, 0, 0, 0.1 * s, 4.2 * s, 0.1 * s);
  f.put(G.cone, mat, -0.6 * s, b + 4.9 * s, 0.2 * s, 0, 0, 0, 0.2 * s, 0.5 * s, 0.2 * s);
  f.put(G.cyl, mat, 0.65 * s, b + 1.3 * s, 0.25 * s, Math.PI / 2, 0, 0, 1.1 * s, 0.1 * s, 1.1 * s);
  f.put(G.sphere, mat, 0, b + 3.25 * s, 0, 0, 0, 0, 0.55 * s, 0.35 * s, 0.6 * s);
  return f;
}
const fires = [];
function brazier(x, z, y = null) {
  const f = new Frame(x, z, 0, y);
  f.put(G.cyl8, M.bronze, 0, 0.6, 0, 0, 0, 0, 0.25, 1.2, 0.25);
  f.put(G.cyl, M.bronze, 0, 1.3, 0, 0, 0, 0, 1.0, 0.3, 1.0);
  const fm = new THREE.Mesh(G.cone, M.fire); fm.position.set(x, f.y + 1.85, z); fm.scale.set(0.7, 1.0, 0.7); scene.add(fm); fires.push(fm);
  circleCol(x, z, 0.5);
}
function campfire(x, z) {
  const f = new Frame(x, z, 0);
  for (let i = 0; i < 4; i++) f.put(G.cyl8, M.darkwood, 0, 0.15, 0, 0, i * Math.PI / 4, Math.PI / 2, 0.18, 1.6, 0.18);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; f.put(G.sphere, M.stone2, Math.cos(a) * 1.0, 0.1, Math.sin(a) * 1.0, 0, 0, 0, 0.45, 0.35, 0.45); }
  const fm = new THREE.Mesh(G.cone, M.fire); fm.position.set(x, f.y + 0.75, z); fm.scale.set(0.9, 1.2, 0.9); scene.add(fm); fires.push(fm);
  interactables.push({ pos: () => new V3(x, f.y, z), r: 3, active: () => fishCount() > 0, label: 'Am Lagerfeuer kochen', fn: () => cookMenu('Lagerfeuer') });
  interactables.push({ pos: () => new V3(x, f.y, z), r: 4.2, active: () => !curD && isNight() && !player.sleeping && !player.form && !player.mounted, label: 'Am Lagerfeuer schlafen', fn: () => startSleep('Lagerfeuer') });
}
function fountain(x, z) {
  reserve(x, z, 3.5);
  const f = new Frame(x, z, 0);
  f.put(G.cyl, M.marble2, 0, 0.35, 0, 0, 0, 0, 5, 0.7, 5);
  f.put(G.cyl, M.water, 0, 0.62, 0, 0, 0, 0, 4.4, 0.1, 4.4);
  f.put(G.cyl, M.marble, 0, 1.3, 0, 0, 0, 0, 0.6, 2, 0.6);
  f.put(G.cyl, M.marble, 0, 2.3, 0, 0, 0, 0, 1.8, 0.3, 1.8);
  circleCol(x, z, 2.6);
  return f;
}
function stoa(f, W, D, n, colH) {
  reserve(f.x, f.z, W / 2 + 1);
  f.box(M.marble2, 0, -2, 0, W + 1, 2.5, D + 1);
  f.platform(0, 0, W + 1, D + 1, 0.5);
  f.box(M.white, 0, 0.5, -D / 2 + 0.3, W, colH + 0.4, 0.6, true);
  for (const s of [-1, 1]) f.box(M.white, s * (W / 2 - 0.3), 0.5, 0, 0.6, colH + 0.4, D, true);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + 1 + i * (W - 2) / (n - 1);
    f.put(G.col, M.marble, x, 0.5 + colH / 2, D / 2 - 0.6, 0, 0, 0, 0.8, colH, 0.8);
    const [wx, wz] = f.w(x, D / 2 - 0.6); circleCol(wx, wz, 0.5);
  }
  f.box(M.marble, 0, 0.5 + colH, 0, W + 0.4, 0.6, D + 0.4);
  f.put(G.prism, M.terracotta, 0, 1.1 + colH, 0, 0, Math.PI / 2, 0, D + 0.8, 1.8, W + 0.8);
}
function theatre(f, R, rows) {
  reserve(f.x, f.z, R + rows * 1.6);
  for (let i = 0; i < rows; i++) {
    const r = R + i * 1.6;
    const segs = 14;
    for (let s = 0; s <= segs; s++) {
      const a = Math.PI * (s / segs), x = Math.cos(a) * r, z = -Math.sin(a) * r;
      f.put(G.box, M.stone, x, i * 0.55 + 0.3, z, 0, -a + Math.PI / 2, 0, 2 * r * Math.PI / segs + 0.3, 0.6 + i * 0.55 * 2, 1.6);
    }
  }
  f.put(G.cyl, M.marble2, 0, 0.1, 0, 0, 0, 0, R * 1.5, 0.2, R * 1.5);
}
function tree(x, z, kind) { TREES.push({ x, z, kind, s: rr(0.8, 1.3), r: rand() * 6.28 }); }
const TREES = [];

// ============================================================
// Schatztruhen, Relikte, Ruinen-Tempel
// ============================================================
const CHESTS = [], TEMPLE_GUARDS = [], RUINS = [];
const RELICS = {
  perseus: { name: 'Schwert des Perseus', desc: '+8 Schaden' },
  achilles: { name: 'Helm des Achilles', desc: 'Du erleidest 20 % weniger Schaden' },
  hermes: { name: 'Sandalen des Hermes', desc: '+20 % Laufgeschwindigkeit' },
  apollon: { name: 'Amulett des Apollon', desc: '+40 maximales Leben' },
  athene: { name: 'Schild der Athene', desc: 'Dein Schild hält fast jeden Schlag ab' },
  herakles: { name: 'Gürtel des Herakles', desc: 'Sprinten kostet nur halb so viel Ausdauer' },
};
function makeChestMesh(tier) {
  const g = new THREE.Group();
  const wood = lam(tier === 3 ? 0xe8c46a : tier === 2 ? 0x5a2e1a : 0x7a5230, tier === 3 ? 0x4a3000 : 0), trim = tier >= 2 ? M.gold : M.bronze;
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  add(new THREE.BoxGeometry(1.1, 0.6, 0.7), wood, 0, 0.3, 0);
  for (const x of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.1, 0.62, 0.72), trim, x, 0.3, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.35); g.add(lid);
  add(new THREE.BoxGeometry(1.12, 0.24, 0.72), wood, 0, 0.12, 0.36, lid);
  for (const x of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.1, 0.26, 0.74), trim, x, 0.12, 0.36, lid);
  add(new THREE.BoxGeometry(0.18, 0.2, 0.06), trim, 0, -0.05, 0.73, lid);
  const glow = add(new THREE.TorusGeometry(0.95, 0.04, 6, 28), new THREE.MeshBasicMaterial({ color: tier === 3 ? 0xffffff : tier === 2 ? 0xffd24a : 0xe8c46a, transparent: true, opacity: 0.8 }), 0, 0.05, 0);
  glow.rotation.x = Math.PI / 2; glow.castShadow = false;
  return { root: g, lid, glow };
}
function addChest(x, y, z, rot, tier = 1, ruin) {
  const m = makeChestMesh(tier);
  m.root.position.set(x, y, z); m.root.rotation.y = rot; scene.add(m.root);
  const ch = { id: CHESTS.length, x, y, z, tier, m, opened: false, ruin };
  CHESTS.push(ch);
  interactables.push({ pos: () => new V3(ch.x, ch.y, ch.z), label: tier === 3 ? 'Göttlichen Schatz öffnen' : tier === 2 ? 'Schatz öffnen' : 'Truhe öffnen', r: 2.6, active: () => !ch.opened, fn: () => tryOpenChest(ch) });
  return ch;
}
function markChestOpened(ch) { ch.opened = true; ch.m.lid.rotation.x = -1.9; ch.m.glow.visible = false; }
function tryOpenChest(ch) {
  if (ch.opened) return;
  if (ch.dungeon !== undefined) {
    const boss = enemies.find(e => e.dungeon === ch.dungeon && e.def.boss && !e.dead);
    if (boss) { toast('Besiege zuerst ' + boss.def.name + '!'); sfx('block'); return; }
  }
  if (ch.ruin !== undefined) {
    const alive = enemies.filter(e => e.ruin === ch.ruin && !e.dead).length;
    if (alive) { toast('Die Tempelwächter bewachen den Schatz! (' + alive + ' übrig)'); sfx('block'); return; }
  }
  markChestOpened(ch); if (!S.chests.includes(ch.id)) S.chests.push(ch.id);
  if (ch.tier === 3) { addMoney(Math.round(rr(150, 250))); const dd = DUNGEONS[ch.dungeon]; if (dd && dd.reward) gainGear(dd.reward); player.potions += 3; sfx('quest'); save(); return; }
  addMoney(Math.round(ch.tier === 2 ? rr(45, 95) : ch.bonus ? rr(25, 60) : rr(12, 35)));
  if (rand() < (ch.tier === 2 ? 0.75 : ch.bonus ? 0.6 : 0.35)) { const n = ch.tier === 2 ? 2 : 1; player.potions += n; toast('+' + n + ' Ambrosia', 'gold'); }
  if (ch.tier === 2) {
    const left = Object.keys(RELICS).filter(k => !player.relics.includes(k));
    if (left.length) gainRelic(pick(left)); else { addMoney(60); }
  }
  sfx('quest'); save();
}
function gainRelic(k) {
  player.relics.push(k);
  const R = RELICS[k];
  if (k === 'perseus') player.dmg += 8;
  if (k === 'apollon') { player.maxHp += 40; player.hp += 40; }
  banner(R.name, R.desc);
  toast('Relikt gefunden: ' + R.name + ' (' + player.relics.length + '/6)', 'gold');
}
const RUIN_NAMES = ['Tempel des Hermes', 'Tempel des Poseidon', 'Tempel der Artemis', 'Tempel des Ares', 'Tempel der Hera', 'Tempel des Dionysos', 'Tempel des Hephaistos', 'Tempel der Demeter'];
function buildRuins() {
  let tries = 0;
  while (RUINS.length < 8 && tries < 4000) {
    tries++;
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z);
    if (h < 4 || h > 90) continue;
    if (inCity(x, z, 1.8) || roadDist(x, z) < 25 || !isFree(x, z, 22)) continue;
    let ok = true;
    for (const [dx, dz] of [[-10, -12], [10, -12], [-10, 12], [10, 12]]) if (Math.abs(heightAt(x + dx, z + dz) - h) > 3.5 || heightAt(x + dx, z + dz) < 2) ok = false;
    if (!ok || RUINS.some(r => Math.hypot(r.x - x, r.z - z) < 170)) continue;
    buildRuin(x, z, RUIN_NAMES[RUINS.length]);
  }
}
function buildRuin(x, z, name) {
  const rot = Math.floor(rand() * 4) * Math.PI / 2;
  let y0 = 1e9; for (const [dx, dz] of [[-8, -10], [8, -10], [-8, 10], [8, 10], [0, 0]]) y0 = Math.min(y0, heightAt(x + dx, z + dz));
  const f = new Frame(x, z, rot, y0);
  reserve(x, z, 16);
  const W = 10, L = 15, top = 1.2, colH = 5.5, rm = lam(0xd9d0bc), moss = lam(0x9fa884);
  for (let i = 0; i < 3; i++) f.box(i === 0 ? moss : M.marble2, 0, -4, 0, W + 2.8 - i * 1.4, 4 + 0.4 * (i + 1), L + 2.8 - i * 1.4);
  f.platform(0, 0, W + 2.8, L + 2.8, top);
  const ring = [], nx = 4, nz = 6, sx = (W - 1.2) / (nx - 1), sz = (L - 1.2) / (nz - 1);
  for (let i = 0; i < nx; i++) { ring.push([-W / 2 + 0.6 + i * sx, -L / 2 + 0.6]); ring.push([-W / 2 + 0.6 + i * sx, L / 2 - 0.6]); }
  for (let j = 1; j < nz - 1; j++) { ring.push([-W / 2 + 0.6, -L / 2 + 0.6 + j * sz]); ring.push([W / 2 - 0.6, -L / 2 + 0.6 + j * sz]); }
  for (const [cx, cz] of ring) {
    const r = rand();
    if (r < 0.18) continue;
    const h = r < 0.55 ? colH : rr(1, colH * 0.7);
    f.put(G.col, rand() < 0.3 ? moss : rm, cx, top + h / 2, cz, 0, 0, 0, 1, h, 1);
    f.box(rm, cx, top - 0.05, cz, 1.3, 0.2, 1.3);
    if (h === colH) f.box(rm, cx, top + colH, cz, 1.35, 0.3, 1.35);
    const [wx, wz] = f.w(cx, cz); circleCol(wx, wz, 0.62);
  }
  for (let i = 0; i < 5; i++) {
    const s = rand() < 0.5 ? -1 : 1, lx = s * rr(W / 2 + 2, W / 2 + 5), lz = rr(-L / 2, L / 2), len = rr(1.5, 3.2);
    f.put(G.col, moss, lx, 0.5, lz, Math.PI / 2, rand() * 6, 0, 1, len, 1);
    const [wx, wz] = f.w(lx, lz); circleCol(wx, wz, 0.8);
  }
  f.box(rm, -W / 2 - 3, 0, L / 2 - 2, 3, 0.8, 1.2, true);
  f.box(rm, 2, top, -L / 2 + 1.5, 4.5, 0.8, 1.0, true, top + 0.8);
  // Zerbrochene Götterstatue
  f.box(M.marble2, 0, top, -L / 2 + 3.5, 1.6, 1.2, 1.6, true);
  f.put(G.cyl, rm, 0, top + 2.0, -L / 2 + 3.5, 0, 0, 0, 0.8, 1.6, 0.6);
  f.put(G.sphere, rm, 1.6, top + 0.3, -L / 2 + 4.5, 0, 0, 0, 0.55, 0.6, 0.55);
  const [cx, cz] = f.w(0, 1);
  const idx = RUINS.length;
  const chest = addChest(cx, f.y + top, cz, rot, 2, idx);
  RUINS.push({ x, z, name, chest, y: f.y + top, guards: [f.w(-2.5, 4.5), f.w(2.5, 4.5), f.w(0, -2.5)] });
}

// ============================================================
// Eigene Stadt (Polis) gründen und ausbauen
// ============================================================
const TOWN_LEVELS = [
  { name: 'Siedlungsplatz', income: 0 },
  { name: 'Siedlung', cost: 50, income: 4, desc: 'drei Häuser, ein Lagerfeuer und die ersten Siedler' },
  { name: 'Dorf', cost: 150, income: 10, desc: 'mehr Häuser, einen Brunnen und einen Marktstand' },
  { name: 'Kleinstadt', cost: 300, income: 18, desc: 'einen eigenen Tempel mit Wachen und eine Palisade' },
  { name: 'Polis', cost: 600, income: 30, desc: 'Wachtürme, eine Säulenhalle und deine goldene Heldenstatue' },
];
const TOWN_LINES = ['Willkommen in {S}!', 'Die Felder hier sind fruchtbar. Bald wird {S} wachsen.', 'Wenn wir mehr Drachmen hätten, könnten wir einen Tempel bauen …', 'Die Steuern liegen in der Schatzkammer beim Grenzstein bereit.', '{S} wird eines Tages größer als Athen!', 'Ich hoffe, niemand erobert uns …'];
// Stadtplätze: freie Bauplätze und feindliche Poleis (Schlüssel müssen mit server/src/index.js übereinstimmen)
const TOWN_SITES = [
  { key: 'heimat' }, { key: 'eleusis' }, { key: 'lebadeia' }, { key: 'chalkis' },
  { key: 'megara', def: { owner: 'npc', ownerName: 'Megarer', name: 'Megara', lvl: 2 }, col: 0x2a5a9a },
  { key: 'argos', def: { owner: 'npc', ownerName: 'Argiver', name: 'Argos', lvl: 3 }, col: 0x2a7a3a },
  { key: 'korinth', def: { owner: 'npc', ownerName: 'Korinther', name: 'Korinth', lvl: 4 }, col: 0x7a2a7a },
];
const SITE = Object.fromEntries(TOWN_SITES.map(s => [s.key, s]));
const builtLvl = {};
function defaultTowns() { const o = {}; for (const s of TOWN_SITES) o[s.key] = s.def ? Object.assign({ collected: Date.now() }, s.def) : null; return o; }
function myCid() { return NET.account ? 'acc:' + NET.account.name.toLowerCase() : 'me'; }
function townsState() { return NET.towns || S.towns; }
function isMine(T) { return !!T && (T.owner === 'me' || T.owner === myCid()); }
function isMember(T) { return !!T && (T.members || []).some(m => m.cid === myCid()); }
const townCap = (T) => TOWN_LEVELS[T.lvl].income * 25;
const townTreasury = (T) => Math.floor(Math.min(townCap(T), TOWN_LEVELS[T.lvl].income * Math.max(0, Date.now() - (T.collected || Date.now())) / 60000));
function townNPC(site, name, dx, dz, look, wander = 10) {
  const L = LOCS[site];
  return addNPC(name, L.x + dx, L.z + dz, look, function () { const T = townsState()[site]; talk([{ who: this.name, text: pick(TOWN_LINES).replace('{S}', T ? T.name : 'unsere Stadt') }]); }, wander);
}
// ---------- Brücke und Steg bei der Inselstadt (Siedlungsplatz auf Lesbos) ----------
function buildBridge(x0, z0, dx, dz, maxLen = 260) {
  // vom Startpunkt in Richtung (dx,dz): erstes Wasser suchen, dann das nächste Ufer
  let w1 = -1, w2 = -1;
  for (let d = 0; d < maxLen; d += 1) { const h = heightAt(x0 + dx * d, z0 + dz * d); if (w1 < 0 && h < 0) w1 = d; else if (w1 >= 0 && h > 0.6) { w2 = d; break; } }
  if (w1 < 0 || w2 < 0) return null;
  const s = w1 - 7, e = w2 + 7, len = e - s, rot = Math.atan2(dx, dz);
  const f = new Frame(x0 + dx * s, z0 + dz * s, rot, 0);
  const hs = heightAt(x0 + dx * s, z0 + dz * s), he = heightAt(x0 + dx * e, z0 + dz * e);
  const arch = Math.max(4.5, 7 - Math.abs(he - hs) * 0.3);
  const deck = (t) => lerp(hs, he, t) + Math.sin(Math.PI * t) * arch + 0.25;
  const W = 5.2, stone = M.stone, stone2 = M.stone2, STEP = 2;
  for (let d = 0; d < len; d += STEP) {
    const t0 = d / len, t1 = Math.min(1, (d + STEP) / len), y0 = deck(t0), y1 = deck(t1), ym = (y0 + y1) / 2, pitch = Math.atan2(y1 - y0, STEP);
    f.put(G.box, stone, 0, ym - 0.35, d + STEP / 2, -pitch, 0, 0, W, 0.7, STEP + 0.15);
    for (const sx of [-1, 1]) {
      f.put(G.box, stone2, sx * (W / 2 - 0.2), ym + 0.45, d + STEP / 2, -pitch, 0, 0, 0.4, 0.9, STEP + 0.15);
      if (d % 6 === 0) f.put(G.box, M.marble2, sx * (W / 2 - 0.2), ym + 1.05, d + STEP / 2, 0, 0, 0, 0.5, 0.35, 0.5);
    }
    f.platform(0, d + STEP / 2, W - 0.8, STEP + 0.3, ym + 0.02);
  }
  // Geländer als Wand, damit niemand ins Wasser fällt (an den Enden offen)
  for (const sx of [-1, 1]) for (let d = 4; d < len - 4; d += STEP) { const ym = (deck(d / len) + deck((d + STEP) / len)) / 2; f.colBox(sx * (W / 2 - 0.2), d + STEP / 2, 0.4, STEP, 1e9); }
  // Pfeiler und Bögen im Wasser
  for (let d = 8; d < len - 6; d += 9) { const xz = f.w(0, d), g = heightAt(xz[0], xz[1]); if (g > 0.3) continue; const top = deck(d / len) - 0.7; f.put(G.box, stone2, 0, (g - 2 + top) / 2, d, 0, 0, 0, W - 0.6, top - g + 2, 2.2); f.put(G.box, M.stone, 0, -0.2, d, 0, 0, 0, W + 0.4, 0.6, 3.0); }
  // Laternen an beiden Enden
  for (const d of [1, len - 1]) for (const sx of [-1, 1]) { const y = deck(d / len); f.put(G.cyl8, M.darkwood, sx * (W / 2 + 0.4), y + 1.1, d, 0, 0, 0, 0.18, 2.2, 0.18); f.put(G.sphere, M.fire, sx * (W / 2 + 0.4), y + 2.3, d, 0, 0, 0, 0.35, 0.35, 0.35); }
  for (let d = 0; d < len; d += 8) { const [x, z] = f.w(0, d); reserve(x, z, 4.5); }
  return { f, len, s, e };
}
function buildJetty(x0, z0, dx, dz) {
  let w1 = -1; for (let d = 0; d < 300; d++) if (heightAt(x0 + dx * d, z0 + dz * d) < 0) { w1 = d; break; }
  if (w1 < 0) return null;
  const s = w1 - 5, len = 30, rot = Math.atan2(dx, dz), f = new Frame(x0 + dx * s, z0 + dz * s, rot, 0), W = 3.6, top = 1.1;
  const plank = addDetail(new THREE.MeshLambertMaterial({ color: 0x8a6440 }), 0.35, 3.0);
  for (let d = 0; d < len; d += 1) { const [x, z] = f.w(0, d + 0.5); if (heightAt(x, z) > top + 0.2) continue; f.put(G.box, plank, 0, top - 0.12, d + 0.5, 0, 0, 0, W, 0.22, 0.92); }
  f.platform(0, len / 2, W, len, top);
  for (let d = 2; d <= len; d += 4) for (const sx of [-1, 1]) f.put(G.cyl8, M.darkwood, sx * (W / 2 - 0.1), top - 2.5, d, 0, 0, 0, 0.32, 5.4, 0.32);
  f.box(M.wood, 0, top, len - 0.4, W, 0.9, 0.25, true);
  for (const sx of [-1, 1]) f.put(G.box, M.wood, sx * (W / 2 + 0.05), top + 0.45, len - 4, 0, 0, 0, 0.18, 0.9, 8);
  for (const sx of [-1, 1]) f.colBox(sx * (W / 2 + 0.05), len - 4, 0.25, 8, 1e9);
  // Poller mit Tau, Laterne, Fässer
  for (const d of [10, 20]) f.put(G.cyl8, M.darkwood, W / 2 - 0.4, top + 0.35, d, 0, 0, 0, 0.35, 0.7, 0.35);
  f.put(G.cyl8, M.darkwood, -W / 2 + 0.3, top + 1.3, len - 1, 0, 0, 0, 0.14, 2.6, 0.14); f.put(G.sphere, M.fire, -W / 2 + 0.3, top + 2.7, len - 1, 0, 0, 0, 0.32, 0.32, 0.32);
  for (let i = 0; i < 3; i++) f.put(G.cyl, M.darkwood, -0.9 + i * 0.65, top + 0.4, 3 + (i % 2) * 0.7, 0, 0, 0, 0.55, 0.8, 0.55);
  // Ein Fischerboot liegt am Steg
  const boat = makeShip(); boat.root.scale.setScalar(0.45); const [bx, bz] = f.w(W / 2 + 2.6, len * 0.55); boat.root.position.set(bx, -0.15, bz); boat.root.rotation.y = rot; scene.add(boat.root);
  for (let d = 0; d < len; d += 6) { const [x, z] = f.w(0, d); reserve(x, z, 3.5); }
  return { f, len };
}
function buildIslandLinks() {
  const L = LOCS.chalkis; if (!L) return;
  buildBridge(L.x + 18, L.z, 0, -1);   // nach Norden zum Festlandstreifen
  buildJetty(L.x, L.z + 6, -1, 0);     // nach Westen ins offene Meer
}
function buildTownBases() {
  for (const s of TOWN_SITES) {
    const L = LOCS[s.key];
    reserve(L.x, L.z, 52);
    const f = new Frame(L.x, L.z, 0);
    f.box(M.stone2, 0, -0.5, 0, 1.2, 2.6, 0.7, true);
    f.box(M.gold, 0, 2.05, 0, 1.25, 0.15, 0.75);
    interactables.push({ pos: () => new V3(L.x, heightAt(L.x, L.z), L.z), label: () => { const T = townsState()[s.key]; return !T ? 'Stadt gründen' : isMine(T) ? 'Deine Stadt verwalten' : 'Grenzstein von ' + T.name; }, r: 3.6, fn: () => talkTown(s.key) });
    builtLvl[s.key] = 0;
  }
}
const TOWN_PARTS = {};
function demolishTown(site) {
  for (const part of TOWN_PARTS[site] || []) {
    for (const o of part.objs) { scene.remove(o); if (o.geometry && o.isMesh && !o.geometry.parameters) o.geometry.dispose(); const fi = fires.indexOf(o); if (fi >= 0) fires.splice(fi, 1); }
    for (const c of part.cols) for (const list of cgrid.values()) { const i = list.indexOf(c); if (i >= 0) list.splice(i, 1); }
    for (const p of part.plats) { const i = platforms.indexOf(p); if (i >= 0) platforms.splice(i, 1); }
    for (const n of part.npcs) { scene.remove(n.h.root); const i = npcs.indexOf(n); if (i >= 0) npcs.splice(i, 1); }
    for (const it of part.inters) { const i = interactables.indexOf(it); if (i >= 0) interactables.splice(i, 1); }
  }
  TOWN_PARTS[site] = []; builtLvl[site] = 0;
}
function buildTownLevel(site, l) {
  if (STATIC.size) finalizeStatic();
  const sc0 = scene.children.length, pl0 = platforms.length, np0 = npcs.length, it0 = interactables.length;
  CAPTURE = { cols: [] };
  try { buildTownLevel0(site, l); } finally {
    (TOWN_PARTS[site] = TOWN_PARTS[site] || []).push({ objs: scene.children.slice(sc0), cols: CAPTURE.cols, plats: platforms.slice(pl0), npcs: npcs.slice(np0), inters: interactables.slice(it0) });
    CAPTURE = null;
  }
}
function buildTownLevel0(site, l) {
  const L = LOCS[site], X = L.x, Z = L.z;
  const vil = { tunic: 0x6a7a4a, pants: 0x3a3024, beard: true };
  FORCE_BUILD = true;
  if (l === 1) {
    house(X - 14, Z + 6, Math.PI / 2, 6, 6, 3.8); house(X + 14, Z + 8, -Math.PI / 2, 6, 6, 3.8); house(X - 4, Z - 14, 0, 7, 6, 4);
    campfire(X + 7, Z - 5);
    townNPC(site, 'Siedler Kostas', 4, 6, vil); townNPC(site, 'Siedlerin Melina', -6, -4, { tunic: 0x9b3b2b, pants: 0x4a2a2a, veil: 0xe8dcc0 });
  }
  if (l === 2) {
    house(X - 24, Z - 8, Math.PI / 2, 6, 6, 4); house(X + 24, Z - 6, -Math.PI / 2, 6, 6, 4); house(X - 16, Z + 22, 0, 7, 6, 4); house(X + 16, Z + 22, 0, 6, 6, 4);
    fountain(X, Z + 14);
    interactables.push({ pos: () => new V3(X, heightAt(X, Z + 14), Z + 14), label: 'Aus dem Brunnen trinken', r: 4.2, fn: () => { player.hp = player.maxHp; player.stamina = 100; toast('Das Wasser erfrischt dich.'); sfx('drink'); } });
    const m = new Frame(X + 12, Z - 20, 0); m.box(M.wood, 0, 0, 0, 4, 1, 1.6, true); for (const [x, z] of [[-1.9, -0.7], [1.9, -0.7], [-1.9, 0.7], [1.9, 0.7]]) m.box(M.wood, x, 0, z, 0.15, 2.8, 0.15); m.put(G.box, M.blue, 0, 2.9, 0, 0.18, 0, 0, 4.6, 0.1, 2.6);
    townNPC(site, 'Händlerin Eirene', 12, -17.5, { tunic: 0x2f6a5a, pants: 0x2a3a30, veil: 0x3a5a8a }, 0).talkFn = function () { talkMerchant(); };
    townNPC(site, 'Bauer Stavros', -10, 18, vil); townNPC(site, 'Fischer Alexios', 18, 10, { tunic: 0x3a5a8a, pants: 0x2a2a3a });
  }
  if (l === 3) {
    const tf = new Frame(X, Z - 32, 0);
    temple(tf, 8, 12, 4, 6, 4.6, { guards: false });
    house(X - 30, Z + 10, Math.PI / 2, 6, 6, 4); house(X + 30, Z + 16, -Math.PI / 2, 6, 6, 4); house(X - 28, Z - 20, Math.PI / 2, 6, 6, 4);
    for (let i = 0; i < 140; i++) {
      const a = i / 140 * Math.PI * 2;
      if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.13 || Math.abs(a - Math.PI) < 0.13) continue; // Tore im Osten und Westen
      const f = new Frame(X + Math.cos(a) * 48, Z + Math.sin(a) * 48, 0);
      f.put(G.cone, M.darkwood, 0, 1.6, 0, 0, 0, 0, 0.6, 3.2, 0.6); circleCol(f.x, f.z, 0.4);
    }
    addCollider({ t: 'ring', x: X, z: Z, R: 48, w: 0.55, gates: [0, Math.PI], gw: 0.11 }); // geschlossene Palisade – nur durch die Tore im Osten und Westen
    townNPC(site, 'Priesterin Phoibe', 3, -20, { tunic: 0xf4f0e6, pants: 0xd8d0c0, veil: 0xf4f0e6, wreath: true }, 4);
  }
  if (l === 4) {
    statue(X, Z - 17, 0, 1.4, M.gold);
    stoa(new Frame(X, Z + 34, Math.PI), 24, 6, 9, 4.2);
    for (const [dx, dz] of [[48, 8], [48, -8], [-48, 8], [-48, -8], [0, -48], [0, 48]]) {
      const f = new Frame(X + dx, Z + dz, 0);
      f.box(M.stone, 0, -1, 0, 3.4, 8, 3.4, true); f.box(M.stone2, 0, 7, 0, 4, 0.6, 4);
      for (const [cx, cz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) f.box(M.stone2, cx, 7.6, cz, 0.7, 0.9, 0.7);
      f.put(G.cone4, M.roof2, 0, 9.2, 0, 0, Math.PI / 4, 0, 4.6, 2.4, 4.6);
    }
    house(X + 30, Z - 24, -Math.PI / 2, 7, 7, 4.5); house(X - 32, Z + 26, Math.PI / 2, 7, 7, 4.5);
    townNPC(site, 'Schatzmeister Theodoros', -4, 4, { tunic: 0x6b2f7a, pants: 0x3a1a4a, beard: true, hair: 0x9a9080 }, 3);
    townNPC(site, 'Bürger Nikolaos', 10, 26, vil); townNPC(site, 'Bürgerin Thalia', -12, 28, { tunic: 0xb08a5a, pants: 0x5a4a3a, veil: 0x7a3a5a });
  }
  FORCE_BUILD = false;
  finalizeStatic();
}
// Gebäude, Namen und Garnisonen an den aktuellen Zustand anpassen
function syncTowns() {
  const TS = townsState();
  for (const s of TOWN_SITES) {
    const T = TS[s.key], L = LOCS[s.key];
    const target = T ? T.lvl : 0;
    if (builtLvl[s.key] > target) demolishTown(s.key);
    while (builtLvl[s.key] < target) buildTownLevel(s.key, ++builtLvl[s.key]);
    if (!T) { L.name = 'Siedlungsplatz'; L.sub = 'Freier Bauplatz – gründe hier deine Stadt'; }
    else if (isMine(T)) { L.name = T.name; L.sub = TOWN_LEVELS[T.lvl].name + ' – deine Stadt'; }
    else if (isMember(T)) { L.name = T.name; L.sub = 'Verbündete Stadt – du bist Bürger'; }
    else { L.name = T.name; L.sub = (T.owner === 'npc' ? 'Polis der ' : 'Stadt von ') + T.ownerName + ' – eroberbar'; }
    syncGarrison(s.key, T);
  }
}
function garrison(site) { return enemies.filter(e => e.site === site); }
function syncGarrison(site, T) {
  const want = T && !isMine(T) && !isMember(T) && T.lvl > 0 ? Math.min(60, 2 + T.lvl * 2 + (T.def || 0) + (T.guards || 0)) : 0;
  const cur = garrison(site);
  const owner = T ? T.ownerName : '';
  if (cur.length && (cur.length !== want || cur[0].owner !== owner) && !(cur.some(e => e.dead) && cur.length === want)) { for (const e of cur) removeEnemy(e); }
  if (want && garrison(site).length === 0) {
    const L = LOCS[site], col = SITE[site].col || 0x8a1a1a;
    for (let i = 0; i < want; i++) {
      const a = i / want * Math.PI * 2, r = 8 + (i % 3) * 6;
      const e = spawnEnemy('soldat', L.x + Math.cos(a) * r, L.z + Math.sin(a) * r, { name: 'Soldat von ' + T.name, col });
      e.site = site; e.owner = owner;
    }
  }
}
function removeEnemy(e) { scene.remove(e.m.root); const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); }
function townAction(site, action, extra = {}) {
  if (NET.towns) { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(Object.assign({ t: 'town', site, action }, extra))); else toast('Keine Verbindung zum Server – Aktion nicht möglich.'); return; }
  const T = S.towns[site], now = Date.now();
  if (action === 'found') S.towns[site] = { owner: 'me', ownerName: heroName(), name: extra.name, lvl: 1, collected: now };
  if (action === 'upgrade') T.lvl++;
  if (action === 'collect') T.collected = now;
  if (action === 'conquer') { T.owner = 'me'; T.ownerName = heroName(); T.collected = now; T.def = 0; T.guards = 0; T.members = []; }
  if (action === 'train') T.def = Math.min(10, (T.def || 0) + 2);
  if (action === 'guards') T.guards = Math.max(0, Math.min(MAX_ALLIES, extra.n | 0));
  if (action === 'join') T.members = (T.members || []).concat([{ cid: 'me', name: heroName() }]);
  if (action === 'leave') T.members = (T.members || []).filter(m => m.cid !== 'me');
  if (action === 'kick') T.members = (T.members || []).filter(m => m.cid !== extra.member);
  if (action === 'sell') { const d = TOWN_SITES.find(x => x.key === site); S.towns[site] = d && d.def ? Object.assign({}, d.def, { collected: now }) : null; }
  syncTowns(); save();
}
function talkTown(site) {
  const T = townsState()[site], L = TOWN_LEVELS;
  if (!T) {
    talk([{ who: 'Grenzstein', text: 'Fruchtbares Land mit einer Quelle. Hier könntest du eine eigene Stadt gründen! Kosten: 50 Drachmen.', opts: [
      { label: 'Stadt gründen (50 Drachmen)', fn: () => foundTown(site) }, { label: 'Später', fn: () => { } }] }]);
    return;
  }
  const ownerTxt = (T.owner === 'npc' ? 'den ' : '') + T.ownerName;
  if (isMember(T)) {
    const next = L[T.lvl + 1], opts = [];
    if (next) opts.push({ label: 'Beim Ausbau helfen: ' + next.name + ' (' + next.cost + ' Drachmen)', fn: () => upgradeTown(site) });
    opts.push({ label: 'Als Soldat ausbilden lassen (60 Drachmen) – Soldaten ' + armySize() + '/' + MAX_ALLIES, fn: () => { if (armySize() >= MAX_ALLIES) { toast('Du hast schon ' + MAX_ALLIES + ' Soldaten (Gefolge + Stadtwachen).'); return; } if (spend(60)) { spawnAlly('buerger'); toast('Ein Bürgersoldat aus ' + T.name + ' folgt dir!', 'gold'); save(); } } });
    if ((T.def || 0) < 10) opts.push({ label: 'Stadtwache mitfinanzieren (100 Drachmen) – Verteidiger ' + (T.def || 0) + '/10', fn: () => { if (spend(100)) { townAction(site, 'train'); toast('Die Stadtwache von ' + T.name + ' wird stärker!', 'gold'); } } });
    opts.push({ label: 'Die Stadt verlassen', fn: () => { townAction(site, 'leave'); toast('Du bist kein Bürger von ' + T.name + ' mehr.'); } }, { label: 'Zurück', fn: () => { } });
    talk([{ who: T.name, text: 'Willkommen zurück, Bürger! ' + T.name + ' gehört ' + ownerTxt + ' (' + L[T.lvl].name + '). Bürger: ' + (T.members || []).map(m => m.name).join(', ') + '. Die Soldaten der Stadt sind deine Verbündeten.', opts }]);
    return;
  }
  if (!isMine(T)) {
    const alive = garrison(site).filter(e => !e.dead).length;
    const loot = townTreasury(T) + (T.owner === 'npc' ? T.lvl * 60 : 0);
    const join = { label: '🤝 ' + T.name + ' beitreten – Bürger werden (50 Drachmen Tribut)', fn: () => { if (spend(50)) { townAction(site, 'join'); banner('Bürger von ' + T.name, 'Die Soldaten der Stadt sind jetzt deine Verbündeten.'); sfx('quest'); } } };
    if (alive) { talk([{ who: 'Grenzstein von ' + T.name, text: T.name + ' gehört ' + ownerTxt + ' (' + L[T.lvl].name + ', ' + (T.members || []).length + ' Bürger). ' + alive + ' Soldaten verteidigen die Stadt. Schließ dich ihr an – oder besiege die Garnison und erobere sie!', opts: [join, { label: 'Später', fn: () => { } }] }]); return; }
    talk([{ who: 'Grenzstein von ' + T.name, text: 'Die Garnison ist geschlagen! ' + T.name + ' liegt dir zu Füßen. In der Schatzkammer liegen ' + loot + ' Drachmen.', opts: [
      { label: '⚔ ' + T.name + ' erobern!', fn: () => { if (loot) addMoney(loot); townAction(site, 'conquer'); addCrime(2); banner(T.name + ' erobert!', 'Die Stadt gehört jetzt dir – baue sie aus und sammle Steuern ein.'); sfx('quest'); } },
      join, { label: 'Noch nicht', fn: () => { } }] }]);
    return;
  }
  const next = L[T.lvl + 1], opts = [], tr = townTreasury(T);
  if (tr >= 1) opts.push({ label: 'Steuern einsammeln (' + tr + ' Drachmen)', fn: () => { addMoney(tr); townAction(site, 'collect'); } });
  if (next) opts.push({ label: 'Ausbauen zur ' + next.name + ' (' + next.cost + ' Drachmen)', fn: () => upgradeTown(site) });
  opts.push({ label: 'Bürger zu Soldaten ausbilden (60 Drachmen) – Soldaten ' + armySize() + '/' + MAX_ALLIES, fn: () => { if (armySize() >= MAX_ALLIES) { toast('Du hast schon ' + MAX_ALLIES + ' Soldaten (Gefolge + Stadtwachen).'); return; } if (spend(60)) { spawnAlly('buerger'); toast('Ein Bürgersoldat aus ' + T.name + ' folgt dir!', 'gold'); save(); } } });
  opts.push({ label: '🛡 Soldaten als Stadtwache stationieren – Gefolge ' + allies.length + ', in der Stadt ' + guardCount(site), fn: () => askGuards(site, false) });
  if (guardCount(site)) opts.push({ label: '📯 Stadtwache zurück ins Gefolge holen (' + guardCount(site) + ')', fn: () => askGuards(site, true) });
  if ((T.def || 0) < 10) opts.push({ label: 'Stadtwache trainieren (100 Drachmen) – Verteidiger ' + (T.def || 0) + '/10', fn: () => { if (spend(100)) { townAction(site, 'train'); toast('Die Stadtwache von ' + T.name + ' wird stärker!', 'gold'); } } });
  if ((T.members || []).length) opts.push({ label: 'Bürger verwalten (' + T.members.length + ')', fn: () => talk([{ who: T.name, text: 'Bürger von ' + T.name + ': ' + T.members.map(m => m.name).join(', ') + '. Wen willst du verbannen?', opts: T.members.slice(0, 8).map(m => ({ label: 'Verbannen: ' + m.name, fn: () => townAction(site, 'kick', { member: m.cid }) })).concat([{ label: 'Zurück', fn: () => talkTown(site) }]) }]) });
  { const price = townSellPrice(T); opts.push({ label: '💰 Stadt verkaufen (' + price + ' Drachmen' + (tr >= 1 ? ' + ' + tr + ' aus der Schatzkammer' : '') + ')', fn: () => talk([{ who: T.name, text: 'Willst du ' + T.name + ' wirklich verkaufen? Du bekommst ' + price + ' Drachmen' + (tr >= 1 ? ' und die ' + tr + ' Drachmen aus der Schatzkammer' : '') + '. Die Stadt ist danach weg' + (SITE[site].def ? ' und gehört wieder den ' + SITE[site].def.ownerName : ' und der Platz wird wieder frei') + '. Bürger verlieren ihre Stadt.', opts: [
    { label: 'Ja, verkaufen', fn: () => { if (NET.towns && !(NET.ws && NET.ws.readyState === 1)) { toast('Keine Verbindung zum Server – Verkauf nicht möglich.'); return; } addMoney(price + Math.max(0, tr)); townAction(site, 'sell'); banner(T.name + ' verkauft', 'Du hast ' + (price + Math.max(0, tr)) + ' Drachmen erhalten.'); sfx('coin'); } },
    { label: 'Nein, behalten', fn: () => talkTown(site) }] }]) }); }
  opts.push({ label: 'Zurück', fn: () => { } });
  const all = Object.values(townsState()).filter(isMine);
  talk([{ who: T.name, text: T.name + ' – ' + L[T.lvl].name + ' (Stufe ' + T.lvl + '/4). Einnahmen: ' + L[T.lvl].income + ' Drachmen pro Minute. Schatzkammer: ' + tr + ' / ' + townCap(T) + '.' + (next ? ' Ausbau bringt: ' + next.desc + '.' : ' Deine Polis ist vollendet!') + (all.length > 1 ? ' Du herrschst über ' + all.length + ' Städte.' : '') + ' Vorsicht: Andere Helden können deine Stadt erobern!', opts }]);
}
// ---------- Zur eigenen Stadt reisen ----------
function myTownSites() { const TS = townsState(); return TOWN_SITES.filter(s => TS[s.key] && (isMine(TS[s.key]) || isMember(TS[s.key]))); }
function townTravelMenu() {
  const list = myTownSites();
  if (!list.length) { toast('Du hast noch keine eigene Stadt. Gründe eine an einem 🚩 Siedlungsplatz (siehe Karte).'); return; }
  if (list.length === 1) { travelToTown(list[0].key); return; }
  const TS = townsState();
  talk([{ who: 'Reise', text: 'Zu welcher Stadt willst du reisen?', opts: list.map(s => ({ label: '🏛 ' + TS[s.key].name + (isMine(TS[s.key]) ? ' (deine Stadt)' : ' (Bürger)'), fn: () => travelToTown(s.key) })).concat([{ label: 'Abbrechen', fn: () => { } }]) }]);
}
function travelToTown(site) {
  if (curD) { toast('Aus der Unterwelt kannst du nicht reisen – geh erst hinaus.'); return; }
  if (race || OLY) { toast('Nicht während eines Wettkampfs!'); return; }
  if (player.dead) return;
  if (clock.elapsedTime - (player.lastHurt || -99) < 5) { toast('Mitten im Kampf kannst du nicht reisen.'); return; }
  const T = townsState()[site]; if (!T) return;
  if (mapOpen) { mapOpen = false; $('bigmap').classList.add('hidden'); }
  if (heroOpen) toggleHero();
  fadeTo(() => {
    if (player.riding) player.riding = null;
    if (player.mounted) dismount(); if (player.flying) stopFlying(true);
    if (player.sailing) { player.sailing = false; ship.root.visible = false; }
    if (player.bird) toggleBird();
    if (player.adminFly) player.adminFly = false;
    const L = LOCS[site], x = L.x + 5, z = L.z + 5;
    player.pos.set(x, groundAt(x, z) + 0.3, z); player.vy = 0; if (player.vel) player.vel.set(0, 0, 0);
    allies.forEach((a, i) => { const ang = i / Math.max(1, allies.length) * 6.28, r = 3 + (i % 3); a.x = x + Math.cos(ang) * r; a.z = z + Math.sin(ang) * r; a.y = groundAt(a.x, a.z); });
    toast('Willkommen in ' + T.name + '!', 'gold'); sfx('quest');
  });
}
function townSellPrice(T) { let c = 0; for (let l = 1; l <= T.lvl; l++) c += TOWN_LEVELS[l].cost || 0; return Math.round(c * 0.5 + (T.def || 0) * 25); }
function foundTown(site) {
  if (!spend(TOWN_LEVELS[1].cost)) return;
  let nm = null;
  try { if (document.pointerLockElement) document.exitPointerLock(); nm = window.prompt('Wie soll deine Stadt heißen?', 'Neu-Hellas'); } catch (e) { }
  for (const k in keys) keys[k] = false;
  const name = (nm && nm.trim().slice(0, 24)) || 'Neu-Hellas';
  townAction(site, 'found', { name });
  banner(name + ' gegründet!', 'Baue deine Stadt am Grenzstein aus und sammle Steuern ein.');
  sfx('quest');
}
function upgradeTown(site) {
  const T = townsState()[site], next = TOWN_LEVELS[T.lvl + 1];
  if (!next || !spend(next.cost)) return;
  fadeTo(() => townAction(site, 'upgrade'));
  banner(T.name + ' wird zur ' + next.name + '!', 'Neu: ' + next.desc);
  sfx('quest');
}
const GUARD_LINES = ['Halt! Dies ist heiliger Boden. Benimm dich, Fremder.', 'Die Opfertruhe gehört den Göttern – doch sie belohnen die Mutigen.', 'Man sagt, in vergessenen Tempeln in der Wildnis liegen Relikte der Helden. Aber sie werden bewacht …', 'Ich halte hier Wache, Tag und Nacht.', 'Ruhig bleiben. Keine Waffen im Tempel ziehen.'];
function addGuardNPC(x, z, rot) {
  const n = addNPC('Tempelwache', x, z, { tunic: 0x8e1717, armor: 0xb98d3a, helmet: true, crest: 0x1a1a1a, shield: true, shieldEmblem: 0x1a1a1a, weapon: 'spear', greaves: true, pants: 0x3a1a14 }, function () { talk([{ who: 'Tempelwache', text: pick(GUARD_LINES) }]); }, 0);
  n.yaw = rot;
  return n;
}

// ============================================================
// Gelände erzeugen
// ============================================================
let terrainColorsSRGB = null;
const TERRAIN_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
function buildTerrain() {
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) HGT[iz * N + ix] = shapedHeight(-HALF + ix * CELL, -HALF + iz * CELL);
  const pos = new Float32Array(N * N * 3), col = new Float32Array(N * N * 3);
  terrainColorsSRGB = new Uint8ClampedArray(N * N * 3);
  const tc = new THREE.Color();
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const i = iz * N + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = HGT[i];
    pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
    const hx = HGT[iz * N + Math.min(SEG, ix + 1)] - HGT[iz * N + Math.max(0, ix - 1)];
    const hz = HGT[Math.min(SEG, iz + 1) * N + ix] - HGT[Math.max(0, iz - 1) * N + ix];
    const slope = Math.hypot(hx, hz) / (2 * CELL);
    const c = terrainColor(x, z, h, slope);
    const v = 0.94 + hash(ix, iz) * 0.12;
    tc.setRGB(c[0] * v, c[1] * v, c[2] * v, THREE.SRGBColorSpace);
    col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b;
    terrainColorsSRGB[i * 3] = c[0] * 255; terrainColorsSRGB[i * 3 + 1] = c[1] * 255; terrainColorsSRGB[i * 3 + 2] = c[2] * 255;
  }
  const idx = new Uint32Array(SEG * SEG * 6);
  let k = 0;
  for (let iz = 0; iz < SEG; iz++) for (let ix = 0; ix < SEG; ix++) {
    const a = iz * N + ix, b = (iz + 1) * N + ix, c = (iz + 1) * N + ix + 1, d = iz * N + ix + 1;
    idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, TERRAIN_MAT);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
function findShore(x, z, dx, dz, maxD = 200) {
  const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  let lx = x, lz = z;
  for (let d = 0; d < maxD; d += 1) { const px = x + dx * d, pz = z + dz * d; if (heightAt(px, pz) < -1.6) return { land: [lx, lz], water: [px, pz], dir: [dx, dz] }; if (heightAt(px, pz) > 0.3) { lx = px; lz = pz; } }
  return null;
}

// ============================================================
// Orte bauen
// ============================================================
const SPOTS = {}; // wichtige Positionen
function buildAthens() {
  const A = LOCS.athen;
  // Akropolis
  const pf = new Frame(-4, -42, 0, 22);
  temple(pf, 14, 30, 8, 15, 7.2, { friezeMat: lam(0xc9bda5) });
  statue(-7, -18, Math.PI, 1.6, M.bronze, 22);
  const er = new Frame(14, -36, Math.PI / 2, 22);
  temple(er, 7, 11, 4, 5, 5);
  for (const [x, z] of [[-16, -30], [14, -44], [-18, -46]]) brazier(x, z, 22);
  // Propyläen-Treppe (nach Süden)
  for (let i = 0; i < 9; i++) { const f = new Frame(4, -5 + i * 2.2, 0, 22 - i * 1.8 - 1.8); f.box(M.marble2, 0, -4, 0, 7, 5.8, 2.4); f.platform(0, 0, 7, 2.4, 1.8); }
  reserve(4, 4, 6);
  // Agora
  stoa(new Frame(0, 58, Math.PI), 44, 9, 14, 5);
  SPOTS.agora = [0, 34];
  SPOTS.respawn = [0, 47];
  SPOTS.fountain = [-12, 32];
  fountain(-12, 32);
  statue(12, 40, 0, 1.1);
  for (const [x, z] of [[-20, 22], [20, 22], [-20, 46], [20, 46]]) brazier(x, z);
  // Marktstand
  { const f = new Frame(13, 27, 0); f.box(M.wood, 0, 0, 0, 4, 1, 1.6, true); for (const [x, z] of [[-1.9, -0.7], [1.9, -0.7], [-1.9, 0.7], [1.9, 0.7]]) f.box(M.wood, x, 0, z, 0.15, 2.8, 0.15); f.put(G.box, M.red, 0, 2.9, 0, 0.18, 0, 0, 4.6, 0.1, 2.6); SPOTS.merchant = [13, 29.2]; for (let i = 0; i < 4; i++) f.put(G.sphere, M.terracotta, -1.4 + i * 0.9, 1.3, 0, 0, 0, 0, 0.5, 0.7, 0.5); }
  // Häuser
  for (let gx = -66; gx <= 66; gx += 11) for (let gz = -66; gz <= 72; gz += 11) {
    const x = gx + rr(-2, 2), z = gz + rr(-2, 2);
    if (Math.hypot(x, z + 35) < 55) continue;
    if (Math.abs(x) < 28 && z > 12 && z < 66) continue;
    if (Math.hypot(x, z) > A.r - 4) continue;
    if (roadDist(x, z) < 6) continue;
    if (rand() < 0.22) continue;
    house(x, z, Math.floor(rand() * 4) * Math.PI / 2, rr(5, 7.5), rr(5, 7.5), rr(3.2, 4.6));
  }
  // Olivenhain östlich
  for (let i = 0; i < 60; i++) { const a = rand() * 6.28, d = rr(90, 150); const x = 40 + Math.cos(a) * d * 0.6, z = -90 + Math.sin(a) * d * 0.5; if (heightAt(x, z) > 1.5 && !inCity(x, z)) tree(x, z, 'olive'); }
}
function buildDelphi() {
  const L = LOCS.delphi;
  temple(new Frame(L.x, L.z - 14, 0, L.h), 12, 26, 6, 13, 6.5);
  theatre(new Frame(L.x - 22, L.z - 20, Math.PI / 2, L.h), 8, 7);
  SPOTS.pythia = [L.x, L.z + 4];
  // Dreifuß + Feuer
  brazier(L.x - 3, L.z + 2, L.h); brazier(L.x + 3, L.z + 2, L.h);
  for (const [dx, dz] of [[18, 10], [22, -4], [-14, 18]]) { const f = new Frame(L.x + dx, L.z + dz, Math.PI / 2, L.h); temple(f, 5, 7, 2, 2, 3.5, { noCella: false }); }
  for (let i = 0; i < 5; i++) house(L.x + rr(-35, 35), L.z + rr(14, 38), 0, 5, 5, 3.5);
  statue(L.x + 8, L.z + 14, Math.PI, 1.2);
}
function buildOlympia() {
  const L = LOCS.olympia;
  temple(new Frame(L.x, L.z - 30, 0, L.h), 13, 28, 6, 13, 7, { friezeMat: lam(0xb9a888) });
  statue(L.x + 14, L.z - 18, 0, 1.4, M.gold);
  // Stadion
  const sf = new Frame(L.x, L.z + 26, 0, L.h);
  sf.box(lam(0xc9a978), 0, 0.02, 0, 150, 0.06, 22);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sf.box(M.stone, 0, 0, s * (12.5 + i * 1.6), 154, 0.6 + i * 0.6, 1.6, true, 0.6 + i * 0.6);
  sf.box(M.white, -68, 0.05, 0, 0.6, 0.08, 21);
  sf.box(M.white, 68, 0.05, 0, 0.6, 0.08, 21);
  for (const z of [-10.5, 10.5]) { sf.box(M.marble, -68, 0, z, 0.5, 1.6, 0.5); sf.box(M.marble, 68, 0, z, 0.5, 1.6, 0.5); }
  SPOTS.raceStart = [L.x - 68, L.z + 26]; SPOTS.raceEnd = [L.x + 68, L.z + 26];
  for (let x = -84; x <= 84; x += 6) reserve(L.x + x, L.z + 26, 15); // Rennbahn freihalten (Tavernen, Händler usw.)
  SPOTS.judge = [L.x - 72, L.z + 20];
  stoa(new Frame(L.x - 30, L.z - 4, Math.PI / 2, L.h), 24, 7, 9, 4.5);
  for (let i = 0; i < 6; i++) house(L.x + rr(20, 55), L.z + rr(-50, 0), Math.floor(rand() * 4) * Math.PI / 2, 6, 6, 4);
  brazier(L.x - 4, L.z - 10); brazier(L.x + 4, L.z - 10);
  for (let i = 0; i < 25; i++) tree(L.x + rr(-70, 70), L.z + rr(-70, -45), rand() < 0.5 ? 'olive' : 'cypress');
}
function buildSparta() {
  const L = LOCS.sparta;
  temple(new Frame(L.x - 30, L.z - 25, Math.PI / 2, L.h), 8, 14, 4, 6, 5, { colMat: M.stone, baseMat: M.stone2, cellaMat: M.stone2 });
  // Kaserne
  const bf = new Frame(L.x + 22, L.z - 18, 0, L.h);
  reserve(bf.x, bf.z, 15);
  bf.box(M.stone, 0, 0, 0, 26, 4, 8, true); bf.put(G.prism, M.roof2, 0, 4, 0, 0, Math.PI / 2, 0, 9, 2, 27);
  SPOTS.leonidas = [L.x, L.z + 2];
  statue(L.x, L.z - 8, 0, 1.4, M.bronze);
  // Übungspuppen
  for (let i = 0; i < 5; i++) { const f = new Frame(L.x + 10 + i * 3.5, L.z + 12, 0, L.h); f.put(G.cyl8, M.wood, 0, 1, 0, 0, 0, 0, 0.25, 2, 0.25); f.box(M.cloth, 0, 1.2, 0, 0.7, 0.8, 0.4); f.put(G.cyl, M.bronze, 0, 1.4, 0.3, Math.PI / 2, 0, 0, 1.0, 0.1, 1.0); circleCol(f.x, f.z, 0.5); }
  for (let gx = -60; gx <= 60; gx += 12) for (let gz = -60; gz <= 60; gz += 12) {
    const x = L.x + gx + rr(-2, 2), z = L.z + gz + rr(-2, 2);
    if (Math.hypot(gx, gz) < 30 || Math.hypot(gx, gz) > L.r - 5 || rand() < 0.35 || roadDist(x, z) < 6) continue;
    house(x, z, Math.floor(rand() * 4) * Math.PI / 2, rr(5, 7), rr(5, 7), rr(3, 4), { wall: lam(0xd9c7a5), roof: M.roof2 });
  }
  brazier(L.x - 5, L.z + 6); brazier(L.x + 5, L.z + 6);
}
let piraeusDock = null, kretaDock = null;
function dock(L, dirx, dirz) {
  const s = findShore(L.x, L.z, dirx, dirz, 260);
  if (!s) return null;
  const [lx, lz] = s.land, [dx, dz] = s.dir;
  const len = 26, rot = Math.atan2(dx, dz);
  const cx = lx + dx * (len / 2 - 2), cz = lz + dz * (len / 2 - 2);
  const f = new Frame(cx, cz, rot, 0);
  reserve(lx, lz, 8);
  f.box(M.wood, 0, 1.0, 0, 4, 0.35, len);
  f.platform(0, 0, 4, len, 1.35);
  for (let i = 0; i < 6; i++) for (const sx of [-1.8, 1.8]) f.put(G.cyl8, M.darkwood, sx, -1.5, -len / 2 + 2 + i * 4.4, 0, 0, 0, 0.35, 5, 0.35);
  // Trireme
  const bx = 5.5;
  const tf = new Frame(...f.w(bx, 3), rot, 0);
  tf.box(M.darkwood, 0, -0.6, 0, 3.4, 1.6, 20);
  tf.put(G.prism, M.darkwood, 0, -0.6, 0, Math.PI, 0, 0, 3.4, 1.2, 20);
  tf.box(M.red, 0, 0.8, 0, 3.5, 0.25, 20.2);
  tf.put(G.cone4, M.bronze, 0, 0, 11, Math.PI / 2, 0, 0, 0.8, 2.4, 0.8);
  tf.put(G.cyl8, M.wood, 0, 5, 0, 0, 0, 0, 0.3, 9, 0.3);
  tf.box(M.sail, 0, 3.2, 0.3, 7, 5, 0.08);
  tf.box(M.red, 0, 5.2, 0.32, 7.05, 0.7, 0.08);
  tf.box(M.wood, 0, 8.6, 0.2, 8, 0.25, 0.25);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) tf.put(G.cyl8, M.wood, s * 2.6, 0.1, -7 + i * 2, 0, 0, s * 1.2, 0.12, 3.2, 0.12);
  tf.colBox(0, 0, 3.6, 20.5);
  return { land: [lx + dx * 1.5, lz + dz * 1.5], end: f.w(0, len / 2 - 2), boatman: f.w(-1.2, -len / 2 + 3.5), rot };
}
function buildPiraeus() {
  const L = LOCS.piraeus;
  piraeusDock = dock(L, 0, 1);
  for (let i = 0; i < 12; i++) {
    const x = L.x + rr(-34, 10), z = L.z + rr(-30, 30);
    if (roadDist(x, z) < 6 || heightAt(x, z) < 1.2) continue;
    house(x, z, Math.floor(rand() * 4) * Math.PI / 2, rr(5, 7), rr(5, 7), rr(3, 4));
  }
  for (let i = 0; i < 10; i++) { const f = new Frame(L.x + rr(-8, 8), L.z + rr(-14, 14), rand() * 6); if (f.y < 1) continue; f.box(M.wood, 0, 0, 0, 1.2, 1.0, 1.2, true); }
  for (let i = 0; i < 6; i++) { const f = new Frame(L.x + rr(-10, 10), L.z + rr(-14, 14), 0); if (f.y < 1) continue; f.put(G.sphere, M.terracotta, 0, 0.6, 0, 0, 0, 0, 0.8, 1.3, 0.8); }
}
const MAZE = { n: 9, cell: 6, x0: 0, z0: 0 };
function buildKreta() {
  const L = LOCS.kreta;
  kretaDock = dock(L, 0, -1);
  const n = MAZE.n, C = MAZE.cell, x0 = L.x - n * C / 2, z0 = L.z + 4 - n * C / 2;
  MAZE.x0 = x0; MAZE.z0 = z0;
  const hW = [], vW = [];
  for (let r = 0; r <= n; r++) { hW.push(Array(n).fill(true)); }
  for (let r = 0; r < n; r++) { vW.push(Array(n + 1).fill(true)); }
  const vis = Array.from({ length: n }, () => Array(n).fill(false));
  const stack = [[0, n - 1]]; vis[n - 1][0] = true;
  while (stack.length) {
    const [c, r] = stack[stack.length - 1];
    const nb = [];
    if (r > 0 && !vis[r - 1][c]) nb.push([c, r - 1, 'n']);
    if (r < n - 1 && !vis[r + 1][c]) nb.push([c, r + 1, 's']);
    if (c > 0 && !vis[r][c - 1]) nb.push([c - 1, r, 'w']);
    if (c < n - 1 && !vis[r][c + 1]) nb.push([c + 1, r, 'e']);
    if (!nb.length) { stack.pop(); continue; }
    const [nc, nr, d] = pick(nb);
    if (d === 'n') hW[r][c] = false; if (d === 's') hW[r + 1][c] = false;
    if (d === 'w') vW[r][c] = false; if (d === 'e') vW[r][c + 1] = false;
    vis[nr][nc] = true; stack.push([nc, nr]);
  }
  // Zentralkammer öffnen
  for (let r = 3; r <= 5; r++) for (let c = 3; c <= 5; c++) { if (r > 3) hW[r][c] = false; if (c > 3) vW[r][c] = false; }
  hW[n][4] = false; // Eingang Süden
  const f = new Frame(x0, z0, 0, L.h);
  const wm = lam(0xc4a676), H = 4.5;
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) if (hW[r][c]) f.box(wm, c * C + C / 2, 0, r * C, C + 0.8, H, 0.8, true);
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) if (vW[r][c]) f.box(wm, c * C, 0, r * C + C / 2, 0.8, H, C + 0.8, true);
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) f.box(M.minoan, c * C, H - 0.4, r * C, 1.0, 0.5, 1.0);
  SPOTS.mazeCenter = [x0 + 4.5 * C, z0 + 4.5 * C];
  reserve(L.x, L.z + 4, 42);
  SPOTS.mazeEntrance = [x0 + 4.5 * C, z0 + n * C + 4];
  // Minoische Säulen am Eingang
  for (const s of [-1, 1]) { const cf = new Frame(SPOTS.mazeEntrance[0] + s * 4, SPOTS.mazeEntrance[1] + 2, 0, L.h); cf.put(G.minoanCol, M.minoan, 0, 2.5, 0, 0, 0, 0, 1, 5, 1); cf.box(M.dark, 0, 5, 0, 1.6, 0.6, 1.6); circleCol(cf.x, cf.z, 0.7); }
  { const gf = new Frame(SPOTS.mazeEntrance[0], SPOTS.mazeEntrance[1] + 2, 0, L.h); gf.box(M.minoan, 0, 5.5, 0, 10, 0.8, 1.4); for (const s of [-1, 1]) gf.put(G.cone, M.white, s * 2.5, 6.6, 0, 0, 0, s * 0.5, 0.5, 1.6, 0.5); }
  for (let i = 0; i < 6; i++) house(L.x + rr(-50, 50), L.z + rr(32, 55) * (rand() < 0.5 ? 1 : -1), 0, 6, 6, 4, { wall: lam(0xe9d9b8), roof: M.minoan });
}
function buildMisc() {
  // Theben
  const T = LOCS.theben;
  for (let i = 0; i < 14; i++) { const x = T.x + rr(-36, 36), z = T.z + rr(-36, 36); if (roadDist(x, z) < 6 || Math.hypot(x - T.x, z - T.z) < 10) continue; house(x, z, Math.floor(rand() * 4) * Math.PI / 2, rr(5, 7), rr(5, 7), rr(3, 4.2)); }
  temple(new Frame(T.x + 6, T.z - 18, Math.PI / 2), 7, 12, 4, 6, 4.5);
  fountain(T.x - 4, T.z + 4);
  SPOTS.thebenFountain = [T.x - 4, T.z + 4];
  // Olymp-Gipfel
  const O = LOCS.olymp;
  tholos(new Frame(O.x, O.z, 0, O.h), 5, 10, 5);
  SPOTS.shrine = [O.x, O.z];
  { const f = new Frame(O.x, O.z, 0, O.h + 1.2); f.box(M.marble2, 0, 0, 0, 1.6, 1.1, 1.6, true); const fm = new THREE.Mesh(G.cone, lam(0x8fd0ff, 0x4aa0ff)); fm.position.set(O.x, O.h + 3.0, O.z); fm.scale.set(0.8, 1.4, 0.8); scene.add(fm); fires.push(fm); }
  // Banditenlager
  const B = LOCS.banditen;
  campfire(B.x, B.z);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const f = new Frame(B.x + Math.cos(a) * 11, B.z + Math.sin(a) * 11, a); f.put(G.cone4, M.tent, 0, 1.6, 0, 0, Math.PI / 4, 0, 4.5, 3.2, 4.5); circleCol(f.x, f.z, 1.8); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.abs(a - 1.2) < 0.25) continue; const f = new Frame(B.x + Math.cos(a) * 20, B.z + Math.sin(a) * 20, 0); f.put(G.cone, M.darkwood, 0, 1.3, 0, 0, 0, 0, 0.45, 2.6, 0.45); circleCol(f.x, f.z, 0.35); }
  for (let i = 0; i < 6; i++) { const f = new Frame(B.x + rr(-8, 8), B.z + rr(-8, 8), rand()); f.box(M.wood, 0, 0, 0, 1.1, 0.9, 1.1, true); }
  // Bauernhöfe
  let farms = 0;
  for (let i = 0; i < 400 && farms < 18; i++) {
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z);
    if (h < 3 || h > 40 || slopeAt(x, z) > 0.25 || inCity(x, z, 1.8) || roadDist(x, z) < 10 || roadDist(x, z) > 50) continue;
    house(x, z, rand() * 6.28, 6, 5, 3.5);
    for (let k = 0; k < 14; k++) tree(x + rr(-25, 25), z + rr(-25, 25), 'olive');
    farms++;
  }
}

// ============================================================
// Vegetation (InstancedMesh)
// ============================================================
function buildVegetation() {
  // zufällige Verteilung
  for (let i = 0; i < 44000; i++) {
    const x = rr(-HALF + 20, HALF - 20), z = rr(-HALF + 20, HALF - 20);
    const h = heightAt(x, z);
    if (h < 2 || h > 115) continue;
    if (inCity(x, z, 1.15) || roadDist(x, z) < 5) continue;
    const sl = slopeAt(x, z);
    let dens = fbm(x * 0.006 + 40, z * 0.006, 3) * 0.5 + 0.5;
    let inF = false;
    for (const F of FORESTS) if (Math.hypot(x - F.x, z - F.z) < F.r) { dens += 0.6; inF = true; }
    if (rand() > dens * 0.55) continue;
    if (!isFree(x, z, 0.5)) continue;
    if (sl > 0.9) { if (rand() < 0.5) tree(x, z, 'rock'); continue; }
    const r = rand();
    if (h > 70) tree(x, z, r < 0.6 ? 'pine' : 'rock');
    else if (inF) tree(x, z, r < 0.55 ? 'pine' : r < 0.85 ? 'cypress' : 'bush');
    else tree(x, z, r < 0.35 ? 'olive' : r < 0.55 ? 'cypress' : r < 0.7 ? 'pine' : r < 0.88 ? 'bush' : 'rock');
  }
  const IC = (d) => cgeo('ic' + d, () => new THREE.IcosahedronGeometry(1, QUALITY === 'hoch' ? d : 0));
  const leafMat = (amp) => addWind(addDetail(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.25, 2.2), amp, 1.4, -3);
  const barkMat = (hex) => addDetail(new THREE.MeshLambertMaterial({ color: hex }), 0.35, 3.5);
  const trunk = (rt, rb, h, bends = 0) => { const g = new THREE.CylinderGeometry(rt, rb, h, 7, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5; p.setX(i, p.getX(i) + Math.sin(y * 3.1 + bends) * 0.12 * y); p.setZ(i, p.getZ(i) + Math.cos(y * 2.3 + bends) * 0.1 * y); } g.computeVertexNormals(); return g; };
  const blobs = (list) => colored(list.map(([x, y, z, sx, sy, sz, hex]) => [IC(1), hex, x, y, z, 0, 0, 0, sx, sy, sz, 0.35]));
  const kinds = {
    olive: [{ g: trunk(0.16, 0.32, 2.3, 1), m: barkMat(0x6b5a46), y: 1.1, s: [1, 1, 1] },
      { g: blobs([[0, 0.1, 0, 1.6, 0.9, 1.5, 0x7d8c50], [0.9, 0.35, 0.4, 1.0, 0.7, 1.0, 0x8a9a5c], [-0.8, 0.25, -0.5, 1.1, 0.7, 1.0, 0x6f7e46], [0.1, 0.75, -0.3, 1.0, 0.6, 0.9, 0x86965a]]), m: leafMat(0.02), y: 2.8, s: [1, 1, 1] }],
    cypress: [{ g: trunk(0.12, 0.22, 1.5), m: barkMat(0x5a4430), y: 0.75, s: [1, 1, 1] },
      { g: blobs([[0, 0, 0, 0.95, 3.6, 0.95, 0x2f4b29], [0, 1.6, 0.05, 0.7, 2.4, 0.7, 0x35542e], [0.12, -1.2, 0, 0.85, 1.8, 0.85, 0x2a4425]]), m: leafMat(0.012), y: 4.9, s: [1, 1, 1] }],
    pine: [{ g: trunk(0.18, 0.34, 5.2, 2), m: barkMat(0x6a4a30), y: 2.5, s: [1, 1, 1] },
      { g: blobs([[0, 0, 0, 2.4, 0.75, 2.3, 0x3f5f2f], [1.3, -0.2, 0.6, 1.4, 0.6, 1.3, 0x46663a], [-1.2, -0.15, -0.7, 1.5, 0.6, 1.4, 0x385528], [0.3, 0.35, -0.2, 1.5, 0.5, 1.5, 0x4a6c36]]), m: leafMat(0.018), y: 5.6, s: [1, 1, 1] }],
    bush: [{ g: blobs([[0, 0, 0, 1.0, 0.75, 1.0, 0x5d7036], [0.55, -0.1, 0.3, 0.7, 0.55, 0.7, 0x667a3c], [-0.5, -0.1, -0.25, 0.7, 0.5, 0.6, 0x55682f]]), m: leafMat(0.04), y: 0.5, s: [1.2, 0.85, 1.2] }],
    rock: [{ g: (() => { const g = new THREE.DodecahedronGeometry(1.2, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3) * Math.cos(p.getZ(i) * 2.7)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; })(), m: addDetail(new THREE.MeshLambertMaterial({ color: 0x9c968a }), 0.4, 1.2), y: 0.4, s: [1.3, 0.8, 1.1] }],
  };
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  for (const [kind, parts] of Object.entries(kinds)) {
    const list = TREES.filter(t => t.kind === kind);
    if (!list.length) continue;
    for (const p of parts) {
      const im = new THREE.InstancedMesh(p.g, p.m, list.length);
      im.castShadow = true; im.receiveShadow = true;
      list.forEach((t, i) => {
        const y = heightAt(t.x, t.z);
        const sc = kind === 'rock' ? t.s * 1.4 : t.s;
        dummy.position.set(t.x, y + p.y * sc - (kind === 'rock' ? 0.3 : 0.05), t.z);
        dummy.rotation.set(kind === 'rock' ? t.r : 0, t.r, 0);
        dummy.scale.set(p.s[0] * sc, p.s[1] * sc, p.s[2] * sc);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        const v = 0.85 + hash(Math.floor(t.x * 10), Math.floor(t.z * 10)) * 0.3;
        col.setRGB(v, v, v); im.setColorAt(i, col);
      });
      im.instanceMatrix.needsUpdate = true;
      scene.add(im);
    }
    for (const t of list) if (kind !== 'bush') circleCol(t.x, t.z, kind === 'rock' ? 1.1 * t.s * 1.4 : 0.45);
  }
}

// Wolken
const clouds = [];
function buildClouds() {
  const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555, transparent: true, opacity: 0.92, fog: false });
  for (let i = 0; i < 40; i++) {
    const g = new THREE.Group();
    const n = 4 + Math.floor(rand() * 5);
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(G.sphere, cm); m.position.set(rr(-25, 25), rr(-3, 5), rr(-12, 12)); const s = rr(14, 28); m.scale.set(s * 1.4, s * 0.6, s); g.add(m); }
    g.position.set(rr(-1600, 1600), rr(230, 320), rr(-1600, 1600));
    scene.add(g); clouds.push(g);
  }
}

// ============================================================
// Figuren
// ============================================================
// ---------- Realistischere Figuren: runde Körperteile mit Gelenken, zu wenigen Meshes verschmolzen ----------
const CHAR_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const GLOW_MATS = {};
const GEO_CACHE = {};
const cgeo = (key, mk) => GEO_CACHE[key] || (GEO_CACHE[key] = mk());
const SPH = () => cgeo('sph', () => new THREE.SphereGeometry(1, QUALITY === 'hoch' ? 12 : 9, QUALITY === 'hoch' ? 9 : 7));
const SPL = () => cgeo('spl', () => new THREE.SphereGeometry(1, 6, 4));
const CAPG = () => cgeo('cap', () => new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
const CYL = (rt, rb, h, s = 10) => cgeo('c' + rt + '_' + rb + '_' + h + '_' + s, () => new THREE.CylinderGeometry(rt, rb, h, s));
const BOXG = () => cgeo('box', () => new THREE.BoxGeometry(1, 1, 1));
const _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _ce = new THREE.Euler(), _cp = new V3(), _cs = new V3(), _cc = new THREE.Color();
function colored(parts) {
  const geos = [];
  for (let [geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, shade = 0] of parts) {
    if (geo === SPH() && Math.max(sx, sy, sz) < 0.06) geo = SPL();
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    _ce.set(rx, ry, rz); _cq.setFromEuler(_ce); _cp.set(x, y, z); _cs.set(sx, sy, sz); _cm.compose(_cp, _cq, _cs); g.applyMatrix4(_cm);
    _cc.set(hex);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
    let minY = 1e9, maxY = -1e9; for (let i = 0; i < n; i++) { const yy = pos.getY(i); if (yy < minY) minY = yy; if (yy > maxY) maxY = yy; }
    for (let i = 0; i < n; i++) { const t = shade ? 1 - shade + shade * (pos.getY(i) - minY) / Math.max(1e-4, maxY - minY) : 1; col[i * 3] = _cc.r * t; col[i * 3 + 1] = _cc.g * t; col[i * 3 + 2] = _cc.b * t; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const P = new Float32Array(total * 3), Nn = new Float32Array(total * 3), C = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { P.set(g.attributes.position.array, o); Nn.set(g.attributes.normal.array, o); C.set(g.attributes.color.array, o); o += g.attributes.position.array.length; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.computeBoundingSphere();
  return out;
}
function charMesh(parts, glow, parent, x = 0, y = 0, z = 0) {
  const mat = glow ? (GLOW_MATS[glow] || (GLOW_MATS[glow] = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: glow }))) : CHAR_MAT;
  const m = new THREE.Mesh(colored(parts), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
const darker = (hex, f = 0.75) => { const c = new THREE.Color(hex); return new THREE.Color(c.r * f, c.g * f, c.b * f).getHex(); };
function makeHumanoid(o = {}) {
  const g = new THREE.Group();
  const skinC = o.skin ?? 0xc98f5e, top = o.armor ?? o.tunic ?? 0xe8e0cc, tun = o.tunic ?? 0xe8e0cc, pantsC = o.pants ?? 0x4a3a2a, hairC = o.hair ?? 0x2a1a0e, beltC = o.belt ?? 0x5a3a1a;
  const glow = o.glow || 0;
  const mesh = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  // Rumpf (statisch)
  const torso = [
    [SPH(), pantsC, 0, 0.98, 0, 0, 0, 0, 0.2, 0.14, 0.14, 0.2],
    [CYL(0.165, 0.175, 0.24, 12), top, 0, 1.16, 0, 0, 0, 0, 1, 1, 0.78, 0.15],
    [CYL(0.235, 0.17, 0.36, 12), top, 0, 1.44, 0, 0, 0, 0, 1, 1, 0.68, 0.2],
    [SPH(), top, 0, 1.6, 0, 0, 0, 0, 0.24, 0.07, 0.15],
    [CYL(0.178, 0.178, 0.05, 12), beltC, 0, 1.055, 0, 0, 0, 0, 1, 1, 0.8],
    [CYL(0.05, 0.058, 0.14, 8), skinC, 0, 1.69, 0.005],
  ];
  if (o.armor) torso.push([CYL(0.2, 0.22, 0.22, 12, 1), darker(top, 0.85), 0, 0.93, 0, 0, 0, 0, 1, 1, 0.75]);
  if (o.cape) torso.push([BOXG(), o.cape, 0, 1.18, -0.15, 0.1, 0, 0, 0.44, 0.95, 0.025, 0.25]);
  charMesh(torso, glow, g);
  // Kopf
  const head = new THREE.Group(); head.position.set(0, 1.77, 0); g.add(head);
  const hp = [
    [SPH(), skinC, 0, 0.08, 0, 0, 0, 0, 0.105, 0.125, 0.115],
    [SPH(), skinC, 0, 0.0, 0.02, 0, 0, 0, 0.08, 0.06, 0.085],
    [BOXG(), darker(skinC, 0.92), 0, 0.06, 0.113, 0.15, 0, 0, 0.028, 0.05, 0.035],
    [SPH(), skinC, -0.104, 0.07, 0, 0, 0, 0, 0.018, 0.032, 0.02], [SPH(), skinC, 0.104, 0.07, 0, 0, 0, 0, 0.018, 0.032, 0.02],
    [SPH(), 0xf4f0ea, -0.038, 0.095, 0.095, 0, 0, 0, 0.018, 0.013, 0.012], [SPH(), 0xf4f0ea, 0.038, 0.095, 0.095, 0, 0, 0, 0.018, 0.013, 0.012],
    [SPH(), 0x2a1a10, -0.038, 0.095, 0.105, 0, 0, 0, 0.009, 0.009, 0.006], [SPH(), 0x2a1a10, 0.038, 0.095, 0.105, 0, 0, 0, 0.009, 0.009, 0.006],
    [BOXG(), hairC, -0.04, 0.118, 0.104, 0, 0, 0.12, 0.042, 0.01, 0.012], [BOXG(), hairC, 0.04, 0.118, 0.104, 0, 0, -0.12, 0.042, 0.01, 0.012],
    [BOXG(), 0x8a3a30, 0, 0.018, 0.1, 0, 0, 0, 0.04, 0.008, 0.01],
  ];
  if (!o.helmet && !o.bull) hp.push([CAPG(), hairC, 0, 0.1, -0.012, -0.15, 0, 0, 0.115, 0.115, 0.125]);
  if (o.beard) hp.push([SPH(), o.beardCol ?? hairC, 0, -0.005, 0.055, 0, 0, 0, 0.085, 0.075, 0.07]);
  if (o.helmet) {
    const hc = o.helmetCol ?? 0xb98d3a;
    hp.push([CAPG(), hc, 0, 0.085, 0, 0, 0, 0, 0.128, 0.14, 0.135], [BOXG(), hc, -0.085, 0.02, 0.07, 0, 0.35, 0, 0.03, 0.12, 0.08], [BOXG(), hc, 0.085, 0.02, 0.07, 0, -0.35, 0, 0.03, 0.12, 0.08],
      [BOXG(), hc, 0, 0.07, 0.122, 0, 0, 0, 0.022, 0.1, 0.02], [BOXG(), darker(hc, 0.8), 0, 0.125, 0.112, 0, 0, 0, 0.2, 0.025, 0.03],
      [BOXG(), hc, 0, 0.0, -0.1, 0.35, 0, 0, 0.2, 0.13, 0.03], [BOXG(), darker(hc, 0.7), 0, 0.235, 0, 0, 0, 0, 0.03, 0.04, 0.26],
      [BOXG(), o.crest ?? 0xa01818, 0, 0.3, -0.02, 0, 0, 0, 0.05, 0.13, 0.32, 0.35], [BOXG(), o.crest ?? 0xa01818, 0, 0.2, -0.21, 0.55, 0, 0, 0.045, 0.2, 0.08, 0.35]);
  }
  if (o.veil) hp.push([CAPG(), o.veil, 0, 0.09, -0.02, -0.25, 0, 0, 0.13, 0.15, 0.145]);
  if (o.wreath) hp.push([cgeo('wreath', () => new THREE.TorusGeometry(1, 0.15, 5, 14)), 0x5a7a2a, 0, 0.15, 0, Math.PI / 2, 0, 0, 0.115, 0.115, 0.115]);
  if (o.horns) for (const sx of [-1, 1]) hp.push([cgeo('horn', () => new THREE.ConeGeometry(0.05, 0.28, 6)), 0xe8dcc0, sx * 0.1, 0.24, -0.02, 0, 0, -sx * 0.5]);
  if (o.cyclops) hp.push([SPH(), 0xffffff, 0, 0.1, 0.1, 0, 0, 0, 0.05, 0.045, 0.03], [SPH(), 0x101010, 0, 0.1, 0.125, 0, 0, 0, 0.022, 0.022, 0.01]);
  if (o.snakes) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; hp.push([cgeo('snake', () => new THREE.ConeGeometry(0.03, 0.28, 5)), 0x3a7a2a, Math.cos(a) * 0.11, 0.17, Math.sin(a) * 0.11, Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]); }
  if (o.bull) hp.push([BOXG(), skinC, 0, 0.06, 0.1, 0, 0, 0, 0.26, 0.24, 0.32], [BOXG(), 0x2a1a10, 0, 0.0, 0.27, 0, 0, 0, 0.2, 0.14, 0.1], [cgeo('bhorn', () => new THREE.ConeGeometry(0.05, 0.4, 6)), 0xeee6d0, -0.22, 0.2, 0.05, 0, 0, 1.1], [cgeo('bhorn', () => new THREE.ConeGeometry(0.05, 0.4, 6)), 0xeee6d0, 0.22, 0.2, 0.05, 0, 0, -1.1]);
  charMesh(hp, glow, head);
  if (o.eyes) for (const sx of [-1, 1]) mesh(cgeo('eyeg', () => new THREE.SphereGeometry(0.02, 6, 4)), lam(o.eyes, o.eyes), sx * 0.038, 0.095, 0.11, head);
  if (o.bull) head.scale.setScalar(1.3);
  // Arme mit Ellbogen
  const arm = (sx) => {
    const p = new THREE.Group(); p.position.set(sx * 0.255, 1.56, 0); g.add(p);
    charMesh([[SPH(), top, 0, -0.01, 0, 0, 0, 0, 0.075, 0.075, 0.075], [CYL(0.068, 0.062, 0.13, 8), tun, 0, -0.07, 0], [CYL(0.054, 0.046, 0.3, 8), skinC, 0, -0.16, 0]], glow, p);
    const f = new THREE.Group(); f.position.set(0, -0.31, 0); p.add(f);
    const fp = [[SPH(), skinC, 0, 0, 0, 0, 0, 0, 0.048, 0.048, 0.048], [CYL(0.046, 0.036, 0.26, 8), skinC, 0, -0.13, 0], [SPH(), skinC, 0, -0.3, 0.01, 0, 0, 0, 0.038, 0.055, 0.028]];
    if (o.bracers) fp.push([CYL(0.05, 0.043, 0.14, 8), o.bracers, 0, -0.19, 0]);
    charMesh(fp, glow, f);
    return [p, f];
  };
  const [armL, foreL] = arm(1), [armR, foreR] = arm(-1);
  // Beine mit Knien
  const leg = (sx) => {
    const p = new THREE.Group(); p.position.set(sx * 0.1, 0.95, 0); g.add(p);
    charMesh([[CYL(0.088, 0.066, 0.46, 10), pantsC, 0, -0.22, 0]], glow, p);
    const k = new THREE.Group(); k.position.set(0, -0.45, 0); p.add(k);
    const lp = [[SPH(), skinC, 0, 0, 0, 0, 0, 0, 0.06, 0.06, 0.06], [CYL(0.06, 0.042, 0.42, 8), skinC, 0, -0.21, 0], [BOXG(), 0x5a3a1a, 0, -0.455, 0.045, 0, 0, 0, 0.09, 0.05, 0.23]];
    if (o.greaves) lp.push([CYL(0.07, 0.054, 0.3, 10), 0xb98d3a, 0, -0.19, 0.008]);
    charMesh(lp, glow, k);
    return [p, k];
  };
  const [legL, kneeL] = leg(-1), [legR, kneeR] = leg(1);
  let weapon = null, shield = null;
  if (o.shield && o.weapon !== 'bow') {
    shield = new THREE.Group(); g.add(shield);
    const disc = mesh(cgeo('shieldg', () => new THREE.CylinderGeometry(0.42, 0.42, 0.05, 22)), lam(o.shieldCol ?? 0xb98d3a), 0, 0, 0, shield);
    mesh(cgeo('shieldb', () => new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14)), lam(o.shieldEmblem ?? 0x8a1a1a), 0, 0.03, 0, shield);
    mesh(cgeo('shieldr', () => new THREE.TorusGeometry(0.41, 0.025, 6, 26)), M.bronze, 0, 0.028, 0, shield).rotation.x = Math.PI / 2;
    disc.receiveShadow = true;
  }
  const W = (x, y, z, parent = foreR) => { weapon = new THREE.Group(); weapon.position.set(x, y, z); parent.add(weapon); return weapon; };
  const steel = o.wcol ? lam(o.wcol, o.wglow || 0) : lam(0xd8d8d0);
  if (o.weapon === 'dagger') { W(0, -0.3, 0.03); mesh(new THREE.BoxGeometry(0.045, 0.02, 0.32), steel, 0, 0, 0.24, weapon); mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), M.bronze, 0, 0, 0.07, weapon); }
  if (o.weapon === 'sword') { W(0, -0.3, 0.03); mesh(new THREE.BoxGeometry(0.06, 0.025, 0.78), steel, 0, 0, 0.47, weapon); mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), M.bronze, 0, 0, 0.07, weapon); mesh(new THREE.ConeGeometry(0.03, 0.08, 4), steel, 0, 0, 0.9, weapon).rotation.x = Math.PI / 2; }
  if (o.weapon === 'spear') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6), M.wood, 0, 0, 0.55, weapon).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(0.06, 0.32, 6), steel, 0, 0, 1.95, weapon).rotation.x = Math.PI / 2; }
  if (o.weapon === 'axe') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 6), M.wood, 0, 0, 0.5, weapon).rotation.x = Math.PI / 2; for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.4, 0.28), (o.wcol ? steel : lam(0x9a9a9a)), 0, s * 0.2, 1.05, weapon); }
  if (o.weapon === 'fireSword') { W(0, -0.3, 0.03); mesh(new THREE.BoxGeometry(0.09, 0.04, 1.1), lam(0xff8a30, 0xff4a00), 0, 0, 0.62, weapon); mesh(new THREE.BoxGeometry(0.3, 0.05, 0.07), M.gold, 0, 0, 0.07, weapon); }
  if (o.weapon === 'trident') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), lam(0x2a8a8a), 0, 0, 0.55, weapon).rotation.x = Math.PI / 2; for (const sx of [-0.11, 0, 0.11]) mesh(new THREE.ConeGeometry(0.035, 0.38, 5), M.gold, sx, 0, 2.0, weapon).rotation.x = Math.PI / 2; mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), M.gold, 0, 0, 1.8, weapon); }
  if (o.weapon === 'bow') { W(0, -0.3, 0, foreL); const R = 0.55, arcG = new THREE.TorusGeometry(R, 0.03, 6, 18, Math.PI); arcG.rotateZ(Math.PI); arcG.rotateY(Math.PI / 2); const arc = mesh(arcG, o.bowCol ? lam(o.bowCol, o.bowCol === 0xdfe8ff ? 0x304060 : 0) : M.darkwood, 0, R * 0.55, 0, weapon); arc.scale.set(1, 0.55, 1); mesh(new THREE.BoxGeometry(0.01, 0.01, R * 2), lam(0xf2ecdc), 0, R * 0.55, 0, weapon); mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), lam(0x3a2a1a), 0, 0, 0, weapon); }
  if (o.weapon === 'keraunos') { W(0, -0.3, 0.03); const bm = lam(0xfff6a0, 0xffd020); [[0, 0.2, 0.5], [0.1, 0.55, -0.6], [0, 0.95, 0.5]].forEach(([x, z, r]) => { const m = mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), bm, x, 0, z, weapon); m.rotation.y = r; }); }
  if (o.weapon === 'longsword') { W(0, -0.3, 0.03); mesh(new THREE.BoxGeometry(0.065, 0.025, 1.15), steel, 0, 0, 0.66, weapon); mesh(new THREE.BoxGeometry(0.3, 0.045, 0.05), M.bronze, 0, 0, 0.07, weapon); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), M.darkwood, 0, 0, -0.06, weapon).rotation.x = Math.PI / 2; }
  if (o.weapon === 'olympblade') { W(0, -0.3, 0.03); mesh(new THREE.BoxGeometry(0.08, 0.03, 1.3), lam(0xfff6d0, 0xffd040), 0, 0, 0.74, weapon); mesh(new THREE.BoxGeometry(0.42, 0.06, 0.08), M.gold, 0, 0, 0.07, weapon); mesh(new THREE.ConeGeometry(0.045, 0.14, 4), lam(0xffffff, 0xffe080), 0, 0, 1.45, weapon).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.07, 8, 6), lam(0x80c0ff, 0x4080ff), 0, 0, -0.08, weapon); }
  if (o.weapon === 'sigilblade') { W(0, -0.3, 0.03); const gold = lam(0xffd34a, 0x6a4a00), dark = lam(0x18161f, 0x0a0812);
    mesh(new THREE.BoxGeometry(0.085, 0.028, 1.25), dark, 0, 0, 0.74, weapon); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.014, 0.034, 1.2), gold, sx * 0.048, 0, 0.72, weapon);
    mesh(new THREE.ConeGeometry(0.05, 0.16, 4), gold, 0, 0, 1.43, weapon).rotation.x = Math.PI / 2;
    const tri = [[-0.15, -0.09, 0.15, -0.09], [-0.15, -0.09, 0, 0.17], [0.15, -0.09, 0, 0.17]];
    for (const [x1, y1, x2, y2] of tri) { const L2 = Math.hypot(x2 - x1, y2 - y1), m2 = mesh(new THREE.BoxGeometry(L2, 0.022, 0.03), gold, (x1 + x2) / 2, (y1 + y2) / 2, 0.1, weapon); m2.rotation.z = Math.atan2(y2 - y1, x2 - x1); }
    mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 18), gold, 0, -0.003, 0.1, weapon); mesh(new THREE.BoxGeometry(0.018, 0.26, 0.03), gold, 0, 0.04, 0.1, weapon);
    mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 6), dark, 0, 0, -0.02, weapon).rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.04, 6, 4), gold, 0, 0, -0.13, weapon); }
  if (o.weapon === 'hammer') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), M.wood, 0, 0, 0.45, weapon).rotation.x = Math.PI / 2; mesh(new THREE.BoxGeometry(0.22, 0.22, 0.4), (o.wcol ? steel : lam(0x6a6a6a)), 0, 0, 1.05, weapon).rotation.y = Math.PI / 2; }
  if (o.weapon === 'javelin') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6), M.wood, 0, 0, 0.3, weapon).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(0.045, 0.22, 6), steel, 0, 0, 1.25, weapon).rotation.x = Math.PI / 2; }
  if (o.weapon === 'club') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.15, 0.06, 1.3, 7), M.darkwood, 0, 0, 0.55, weapon).rotation.x = Math.PI / 2; }
  if (o.weapon === 'staff') { W(0, -0.3, 0); mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 6), M.darkwood, 0, 0.3, 0.05, weapon); }
  if (o.scale) g.scale.setScalar(o.scale);
  if (shield) { shield.position.set(0.4, 1.22, 0.06); shield.rotation.set(0, 0.35, Math.PI / 2); }
  return { root: g, legL, legR, kneeL, kneeR, armL, armR, foreL, foreR, head, weapon, shield, shieldK: 0, phase: rand() * 6 };
}
const _shQ0 = new THREE.Quaternion(), _shQ1 = new THREE.Quaternion(), _shE0 = new THREE.Euler(), _shE1 = new THREE.Euler();
function animateHumanoid(h, speed, dt, opt = {}) {
  h.phase += dt * (speed > 0.1 ? 2.4 + speed * 0.62 : 0);
  const run = speed > 9, amp = Math.min(1, speed / 6) * (run ? 0.85 : 0.6);
  const s = Math.sin(h.phase) * amp, c = Math.cos(h.phase);
  const kneeA = Math.max(0, c) * amp * (run ? 1.6 : 1.1), kneeB = Math.max(0, -c) * amp * (run ? 1.6 : 1.1);
  if (!opt.sitting) { h.legL.rotation.x = s; h.legR.rotation.x = -s; h.legL.rotation.z = 0; h.legR.rotation.z = 0; if (h.kneeL) { h.kneeL.rotation.x = kneeA; h.kneeR.rotation.x = kneeB; } }
  else { h.legL.rotation.x = -1.45; h.legR.rotation.x = -1.45; h.legL.rotation.z = -0.3; h.legR.rotation.z = 0.3; if (h.kneeL) { h.kneeL.rotation.x = 1.35; h.kneeR.rotation.x = 1.35; } }
  h.armL.rotation.x = opt.block ? -1.35 : (opt.sitting ? -0.5 : -s * 0.75);
  h.armL.rotation.z = opt.block ? -0.5 : -0.06;
  if (h.foreL) h.foreL.rotation.x = opt.block ? -0.5 : opt.sitting ? -0.6 : -0.2 - Math.abs(s) * (run ? 0.9 : 0.35);
  if (opt.attack !== undefined && opt.attack > 0) {
    const t = 1 - opt.attack;
    h.armR.rotation.x = t < 0.35 ? lerp(-0.3, -2.7, t / 0.35) : lerp(-2.7, -0.4, (t - 0.35) / 0.65);
    if (h.foreR) h.foreR.rotation.x = t < 0.35 ? lerp(-0.2, -1.2, t / 0.35) : lerp(-1.2, 0, (t - 0.35) / 0.65);
  } else { h.armR.rotation.x = opt.sitting ? -0.6 : s * 0.75 - (h.weapon ? 0.25 : 0); if (h.foreR) h.foreR.rotation.x = opt.sitting ? -0.6 : -0.25 - Math.abs(s) * (run ? 0.9 : 0.35) - (h.weapon ? 0.2 : 0); }
  h.armR.rotation.z = 0.06;
  if (opt.idleTalk) { h.armR.rotation.x = -0.6 + Math.sin(performance.now() / 300) * 0.25; if (h.foreR) h.foreR.rotation.x = -0.9; }
  if (opt.bow) { h.armL.rotation.x = -1.5; h.armL.rotation.z = 0; if (h.foreL) h.foreL.rotation.x = 0; h.armR.rotation.x = -1.35; h.armR.rotation.z = 0.55 - (opt.attack > 0 ? opt.attack * 0.4 : 0); if (h.foreR) h.foreR.rotation.x = -1.5; }
  if (h.shield && h.shield.parent === h.root) {
    h.shieldK = lerp(h.shieldK || 0, opt.block ? 1 : 0, Math.min(1, dt * 14));
    const k = h.shieldK, bob = Math.sin(h.phase) * 0.03 * (1 - k);
    h.shield.position.set(lerp(0.4, 0.08, k), lerp(1.22, 1.32, k) + bob, lerp(0.06, 0.48, k));
    _shE0.set(0, 0.35, Math.PI / 2); _shQ0.setFromEuler(_shE0); _shE1.set(Math.PI / 2, 0, 0); _shQ1.setFromEuler(_shE1);
    h.shield.quaternion.copy(_shQ0).slerp(_shQ1, k);
  }
  if (h.head) { h.head.rotation.x = speed > 0.1 ? Math.sin(h.phase * 2) * 0.03 : Math.sin(performance.now() / 1400 + h.phase) * 0.04; }
}
function makeWolf(col = 0x6e6a64, heads = 1) {
  const g = new THREE.Group(), dk = darker(col, 0.55), belly = darker(col, 1.25) & 0xffffff;
  charMesh([
    [SPH(), col, 0, 0.82, -0.12, 0, 0, 0, 0.27, 0.27, 0.6, 0.35],
    [SPH(), col, 0, 0.9, 0.38, 0, 0, 0, 0.32, 0.34, 0.4, 0.3],
    [SPH(), belly, 0, 0.72, 0.1, 0, 0, 0, 0.2, 0.15, 0.5],
    [CYL(0.15, 0.2, 0.42, 10), col, 0, 1.02, 0.66, -0.9, 0, 0],
  ], 0, g);
  const headsArr = [];
  for (let hi = 0; hi < heads; hi++) {
    const off = heads === 1 ? 0 : (hi - 1) * 0.34;
    const head = new THREE.Group(); head.position.set(off, 1.08, 0.84 - Math.abs(off) * 0.3); head.rotation.y = -off * 0.8; g.add(head);
    const hp = [[SPH(), col, 0, 0, 0, 0, 0, 0, 0.17, 0.16, 0.19], [CYL(0.06, 0.11, 0.3, 8), col, 0, -0.04, 0.24, Math.PI / 2 + 0.1, 0, 0], [SPH(), 0x1a1614, 0, -0.03, 0.39, 0, 0, 0, 0.04, 0.035, 0.035], [BOXG(), dk, 0, -0.1, 0.22, 0, 0, 0, 0.1, 0.03, 0.24]];
    for (const s of [-1, 1]) hp.push([cgeo('wear', () => new THREE.ConeGeometry(0.06, 0.17, 5)), dk, s * 0.09, 0.17, -0.05, -0.2, 0, -s * 0.2]);
    charMesh(hp, 0, head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(cgeo('weye', () => new THREE.SphereGeometry(0.028, 6, 4)), heads > 1 ? lam(0xff3010, 0xff2000) : lam(0xffd040, 0x806000)); e.position.set(s * 0.085, 0.05, 0.15); head.add(e); }
    headsArr.push(head);
  }
  const head = headsArr[heads === 1 ? 0 : 1];
  const tail = new THREE.Group(); tail.position.set(0, 0.95, -0.66); tail.rotation.x = -2.3; g.add(tail);
  charMesh([[CYL(0.07, 0.04, 0.55, 7), col, 0, 0.27, 0], [SPH(), dk, 0, 0.55, 0, 0, 0, 0, 0.05, 0.08, 0.05]], 0, tail);
  const legs = [], lower = [];
  for (const [x, z, fr] of [[-0.15, 0.45, 1], [0.15, 0.45, 1], [-0.15, -0.5, 0], [0.15, -0.5, 0]]) {
    const p = new THREE.Group(); p.position.set(x, 0.78, z); g.add(p);
    charMesh([[CYL(0.085, 0.06, 0.36, 8), col, 0, -0.16, fr ? 0 : -0.03, fr ? 0 : 0.2, 0, 0]], 0, p);
    const k = new THREE.Group(); k.position.set(0, -0.34, fr ? 0 : -0.06); p.add(k);
    charMesh([[CYL(0.05, 0.04, 0.36, 7), col, 0, -0.17, 0, fr ? 0 : -0.25, 0, 0], [SPH(), dk, 0, -0.38, 0.03, 0, 0, 0, 0.055, 0.035, 0.07]], 0, k);
    legs.push(p); lower.push(k);
  }
  return { root: g, legs, lower, head, heads: headsArr, tail, phase: 0 };
}
function makeHorse(col = 0x6b4325, saddle = true, noHead = false) {
  const g = new THREE.Group(), d = col === 0x6b4325 ? 0x2a1a10 : col === 0x1e1a18 ? 0x0e0c0a : 0xd8d0c0, hoof = 0x2a2420;
  const body = [
    [SPH(), col, 0, 1.45, -0.35, 0, 0, 0, 0.42, 0.44, 0.62, 0.3],
    [SPH(), col, 0, 1.48, 0.42, 0, 0, 0, 0.44, 0.47, 0.58, 0.3],
    [CYL(0.36, 0.4, 0.7, 12), col, 0, 1.46, 0.05, Math.PI / 2, 0, 0, 1, 1, 1.08],
  ];
  if (!noHead) body.push([CYL(0.17, 0.3, 0.95, 10), col, 0, 2.02, 0.95, 0.62, 0, 0, 0.85, 1, 1], [BOXG(), d, 0, 2.15, 0.82, 0.62, 0, 0, 0.07, 0.95, 0.24]);
  if (saddle) body.push([SPH(), 0x8a1e1a, 0, 1.86, -0.05, 0, 0, 0, 0.36, 0.1, 0.4], [BOXG(), 0x5a3a1a, 0, 1.6, -0.05, 0, 0, 0, 0.9, 0.5, 0.05]);
  charMesh(body, 0, g);
  const head = new THREE.Group(); head.position.set(0, 2.42, 1.3); head.rotation.x = 2.05; g.add(head); head.visible = !noHead;
  charMesh([
    [SPH(), col, 0, 0, 0, 0, 0, 0, 0.17, 0.18, 0.2],
    [CYL(0.1, 0.16, 0.52, 10), col, 0, 0.3, 0.02, 0, 0, 0, 0.95, 1, 0.85],
    [SPH(), darker(col, 0.6), 0, 0.56, 0.02, 0, 0, 0, 0.11, 0.07, 0.1],
    [cgeo('hear', () => new THREE.ConeGeometry(0.05, 0.16, 5)), col, -0.08, -0.17, -0.06, Math.PI, 0, 0.25], [cgeo('hear', () => new THREE.ConeGeometry(0.05, 0.16, 5)), col, 0.08, -0.17, -0.06, Math.PI, 0, -0.25],
    [SPH(), 0x0c0a08, -0.14, 0.08, 0.06, 0, 0, 0, 0.03, 0.035, 0.03], [SPH(), 0x0c0a08, 0.14, 0.08, 0.06, 0, 0, 0, 0.03, 0.035, 0.03],
    [BOXG(), d, 0, -0.14, -0.06, 0.3, 0, 0, 0.06, 0.14, 0.12],
  ], 0, head);
  const tail = new THREE.Group(); tail.position.set(0, 1.62, -0.92); tail.rotation.x = 0.4; g.add(tail);
  charMesh([[CYL(0.06, 0.12, 0.85, 7), d, 0, -0.38, -0.05, 0.1, 0, 0]], 0, tail);
  const legs = [], lower = [];
  for (const [x, z, fr] of [[-0.22, 0.68, 1], [0.22, 0.68, 1], [-0.22, -0.7, 0], [0.22, -0.7, 0]]) {
    const p = new THREE.Group(); p.position.set(x, 1.28, z); g.add(p);
    charMesh([[CYL(fr ? 0.13 : 0.16, 0.08, 0.56, 9), col, 0, -0.24, fr ? 0.02 : -0.04, fr ? 0 : 0.18, 0, 0]], 0, p);
    const k = new THREE.Group(); k.position.set(0, -0.54, fr ? 0.02 : -0.08); p.add(k);
    charMesh([[CYL(0.065, 0.06, 0.52, 8), col, 0, -0.26, 0], [SPH(), col, 0, -0.52, 0.01, 0, 0, 0, 0.07, 0.06, 0.07], [CYL(0.075, 0.085, 0.1, 8), hoof, 0, -0.62, 0.01]], 0, k);
    legs.push(p); lower.push(k);
  }
  return { root: g, legs, lower, head, tail, phase: 0 };
}
function animateQuad(q, speed, dt, k = 2.2) {
  q.phase += dt * (speed > 0.1 ? 3 + speed * 0.42 : 0);
  const a = Math.min(1, speed / 8) * 0.65, gallop = speed > 14;
  const ph = [0, Math.PI, gallop ? 0.6 : Math.PI, gallop ? Math.PI + 0.6 : 0];
  for (let i = 0; i < 4; i++) {
    const t = q.phase + ph[i], s = Math.sin(t) * a;
    q.legs[i].rotation.x = s;
    if (q.lower) q.lower[i].rotation.x = i < 2 ? -Math.max(0, Math.cos(t)) * a * 1.5 : Math.max(0, Math.cos(t)) * a * 1.2;
  }
  if (q.head && q.head.rotation) q.head.rotation.z = Math.sin(performance.now() / 900) * 0.04;
  if (q.tail) q.tail.rotation.z = Math.sin(performance.now() / 250) * 0.2;
}

// ============================================================
// Spielzustand
// ============================================================
const player = {
  pos: new V3(0, 10, 26), vy: 0, yaw: Math.PI, onGround: false, hp: 100, maxHp: 100, stamina: 100,
  money: 20, potions: 1, dmg: 14, blessed: false, mounted: false, blocking: false, atkCd: 0, atkAnim: 0,
  lastHurt: -99, swimming: false, dead: false, zapCd: 0, speedNow: 0, hasArmor: false, hasBlade: false, shieldTier: 0, relics: [], gear: [], hasShip: false, chiron: false, wTier: 0, aTier: 0, horse: 'gaul', horses: ['gaul'], shipTier: 0, wanted: 0, adminFly: false, up: {}, skins: ['standard'], skin: 'standard', bowMode: false, flying: false, sailing: false, stoned: 0, medCd: 0,
};
const S = { stage: 0, olives: 0, wolves: 0, bandits: 0, amph: [], raceBest: null, time: 0.32, played: 0, chests: [], found: [], towns: defaultTowns(), bossDead: [], foundD: [], quiz: [], bounty: null, olympia: {}, zeus: 0, zeusKills: 0, altars: [] };
let hero, horse;
const npcs = [], enemies = [], pickups = [], floaters = [], bolts = [];
let race = null, dialog = null, started = false, paused = false, mapOpen = false;
const keys = {};
let camYaw = 0, camPitch = 0.32, camZoom = 1;
const mouse = { left: false, right: false };

// ---------- UI ----------
function toast(msg, cls = '') { const d = document.createElement('div'); d.className = 'toast panel ' + cls; d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 3200); while ($('toasts').children.length > 5) $('toasts').firstChild.remove(); }
let locTimer = 0;
function showLoc(L) { $('locName').innerHTML = L.name + (L.sub ? '<small>' + L.sub + '</small>' : ''); $('locName').style.opacity = 1; locTimer = 3.2; }
let bannerTimer = 0;
function banner(title, sub) { $('banner').querySelector('h2').textContent = title; $('banner').querySelector('div').textContent = sub; $('banner').style.opacity = 1; bannerTimer = 4.5; }
function fadeTo(fn) { $('fade').style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { $('fade').style.opacity = 0; }, 250); }, 650); }
function floatText(x, y, z, text, color = '#fff', big = false) { floaters.push({ p: new V3(x, y, z), text, color, t: 1.2, big }); }

// ---------- Audio ----------
let actx = null;
function sfx(type) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const P = { hit: [200, 60, 0.15, 'sawtooth', 0.12], swing: [500, 140, 0.12, 'triangle', 0.05], coin: [880, 1400, 0.14, 'square', 0.035], quest: [523, 1046, 0.7, 'triangle', 0.1], hurt: [140, 50, 0.25, 'square', 0.08], zap: [1800, 60, 0.6, 'sawtooth', 0.12], block: [900, 700, 0.08, 'square', 0.05], drink: [300, 700, 0.3, 'sine', 0.1] }[type];
    if (!P) return;
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = P[3]; o.frequency.setValueAtTime(P[0], t); o.frequency.exponentialRampToValueAtTime(P[1], t + P[2]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(0.0008, t + P[2]);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + P[2] + 0.05);
  } catch (e) { /* kein Audio */ }
}

// ---------- Dialog ----------
// Ein Dialog ist eine Liste von Seiten: { who, text, opts:[{label, fn}] }
function talk(pages) { dialog = { pages, i: 0 }; renderDialog(); }
function renderDialog() {
  if (!dialog) { $('dialog').classList.add('hidden'); return; }
  const p = dialog.pages[dialog.i];
  $('dialog').classList.remove('hidden');
  $('dlgName').textContent = p.who || '';
  $('dlgText').textContent = p.text;
  const o = $('dlgOpts'); o.innerHTML = '';
  if (p.opts) {
    p.opts.forEach((op, i) => { const b = document.createElement('button'); b.textContent = (i + 1) + '. ' + op.label; b.onclick = (e) => { e.stopPropagation(); chooseOpt(i); }; o.appendChild(b); });
    $('dlgHint').textContent = 'Wähle mit 1–' + p.opts.length + ' · Esc schließen';
  } else $('dlgHint').textContent = '[E] Weiter';
}
function advanceDialog() {
  if (!dialog) return;
  const p = dialog.pages[dialog.i];
  if (p.opts) return;
  if (p.fn) p.fn();
  if (!dialog || dialog.pages[dialog.i] !== p) return; // fn hat neuen Dialog gestartet
  dialog.i++;
  if (dialog.i >= dialog.pages.length) dialog = null;
  renderDialog();
}
function chooseOpt(i) {
  if (!dialog) return;
  const p = dialog.pages[dialog.i];
  if (!p.opts || !p.opts[i]) return;
  const before = dialog;
  dialog = null;
  p.opts[i].fn && p.opts[i].fn();
  if (dialog === null && before) renderDialog();
}

// ---------- Quests ----------
const STAGES = [
  () => 'Sprich mit dem Ältesten Perikles auf der Agora von Athen.',
  () => `Sammle heilige Oliven im Hain nordöstlich von Athen (${S.olives}/5).`,
  () => 'Bringe die Oliven zu Perikles auf der Agora.',
  () => 'Reise nach Delphi (Nordwesten) und befrage die Pythia.',
  () => `Besiege Wölfe in den Wäldern (${S.wolves}/5).`,
  () => 'Kehre zur Pythia in Delphi zurück.',
  () => 'Reise nach Sparta (Süden) und sprich mit Leonidas.',
  () => `Vertreibe die Banditen aus ihrem Lager östlich von Sparta (${S.bandits}/4).`,
  () => 'Berichte Leonidas in Sparta von deinem Sieg.',
  () => 'Erklimme den Olymp (Norden) und bete am Schrein des Zeus.',
  () => 'Segle von Piräus nach Kreta und besiege den Minotauros im Labyrinth.',
  () => 'Kehre als Held zu Perikles nach Athen zurück.',
  () => 'Hellas gehört dir. Erkunde die Welt, sammle Amphoren und lauf in Olympia um die Wette!',
];
function setStage(s) { S.stage = s; $('questText').textContent = STAGES[s](); sfx('quest'); if (s === 1) spawnOlives(); save(); }
function updateQuestText() { $('questText').textContent = STAGES[S.stage](); }
function questTarget() {
  if (curD) return null;
  const nearestOf = (arr) => { let b = null, bd = 1e9; for (const a of arr) { const d = Math.hypot(a.x - player.pos.x, a.z - player.pos.z); if (d < bd) { bd = d; b = a; } } return b; };
  switch (S.stage) {
    case 0: case 2: case 11: return { x: SPOTS.agora[0], z: SPOTS.agora[1] };
    case 1: { const o = nearestOf(pickups.filter(p => p.kind === 'olive' && !p.taken)); return o ? { x: o.x, z: o.z } : null; }
    case 3: case 5: return { x: SPOTS.pythia[0], z: SPOTS.pythia[1] };
    case 4: { const w = nearestOf(enemies.filter(e => e.type === 'wolf' && !e.dead)); return w ? { x: w.x, z: w.z } : null; }
    case 6: case 8: return { x: SPOTS.leonidas[0], z: SPOTS.leonidas[1] };
    case 7: return { x: LOCS.banditen.x, z: LOCS.banditen.z };
    case 9: return { x: SPOTS.shrine[0], z: SPOTS.shrine[1] };
    case 10: {
      const onCrete = Math.hypot(player.pos.x - LOCS.kreta.x, player.pos.z - LOCS.kreta.z) < 260;
      if (!onCrete) return piraeusDock ? { x: piraeusDock.boatman[0], z: piraeusDock.boatman[1] } : null;
      const inMaze = player.pos.x > MAZE.x0 - 2 && player.pos.x < MAZE.x0 + 56 && player.pos.z > MAZE.z0 - 2 && player.pos.z < MAZE.z0 + 56;
      return inMaze ? { x: SPOTS.mazeCenter[0], z: SPOTS.mazeCenter[1] } : { x: SPOTS.mazeEntrance[0], z: SPOTS.mazeEntrance[1] };
    }
  }
  return null;
}

// ---------- Speichern ----------
function saveData() {
    const sp = curD ? { x: curD.out[0], z: curD.out[1] } : player.pos;
  return ({ v: 3, S, p: { x: sp.x, z: sp.z, hp: player.hp, maxHp: player.maxHp, money: player.money, potions: player.potions, dmg: player.dmg, blessed: player.blessed, hasArmor: player.hasArmor, hasBlade: player.hasBlade, relics: player.relics, shieldTier: player.shieldTier, gear: player.gear, hasShip: player.hasShip, chiron: player.chiron, wTier: player.wTier, aTier: player.aTier, horse: player.horse, horses: player.horses, prevRide: player.prevRide, weapons: player.weapons, armors: player.armors, javelins: player.javelins, shieldEq: player.shieldEq, bowEq: player.bowEq, bows: player.bows, shipTier: player.shipTier, wanted: player.wanted, allies: allies.map(a => ({ type: a.type, hp: Math.round(a.hp) })), up: player.up, skins: player.skins, skin: player.skin } });
}
function save() {
  try { localStorage.setItem(saveKey(), JSON.stringify(saveData())); } catch (e) { /* ignorieren */ }
  cloudSave(false);
}
function loadSave() { try { const s = localStorage.getItem(saveKey()); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

// ============================================================
// NPCs
// ============================================================
const VILLAGER_LINES = [
  'Chaire, Fremder! Die Götter seien mit dir.', 'Hast du die neue Statue der Athene gesehen? Ganz aus Bronze!',
  'Man sagt, auf Kreta haust ein Ungeheuer, halb Mensch, halb Stier.', 'Die Oliven sind dieses Jahr prächtig.',
  'Pass auf in den Wäldern – die Wölfe sind hungrig geworden.', 'In Olympia laufen die schnellsten Männer von Hellas.',
  'Sokrates stellt schon wieder allen Leuten Fragen …', 'Nimm die Straße, Wanderer. Abseits lauern Banditen.',
  'Zeus wohnt auf dem Olymp, ganz im Norden. Kein Sterblicher hat den Gipfel erklommen.',
  'Ein Schluck aus dem Brunnen erfrischt Körper und Geist.', 'Die Spartaner? Harte Leute. Sie essen schwarze Suppe!',
  'Ich hätte gern ein Pferd wie deins. Pfeif einfach, und es kommt.',
];
function addNPC(name, x, z, look, talkFn, wander = 0) {
  const h = look.model || makeHumanoid(look);
  h.root.position.set(x, groundAt(x, z), z);
  scene.add(h.root);
  const n = { name, h, x, z, home: [x, z], wander, tx: x, tz: z, wt: rr(1, 5), talkFn, yaw: rand() * 6.28, talking: 0 };
  npcs.push(n);
  interactables.push({ pos: () => n.h.root.position, label: 'Sprechen: ' + name.split(',')[0], fn: () => { n.talking = 2.5; n.talkFn.call(n); }, npc: n });
  return n;
}
function buildNPCs() {
  for (const [gx, gz, gr] of TEMPLE_GUARDS) addGuardNPC(gx, gz, gr);
  TEMPLE_GUARDS.length = 0;
  const [ax, az] = SPOTS.agora;
  addNPC('Perikles, der Älteste', ax, az, { tunic: 0xf2ecdc, beard: true, hair: 0xb8b0a0, cape: 0x6b2f7a, weapon: 'staff' }, talkPerikles);
  addNPC('Kleon, der Händler', SPOTS.merchant[0], SPOTS.merchant[1], { tunic: 0x2f6a5a, beard: true, hair: 0x2a1a0e }, talkMerchant);
  addNPC('Pythia, das Orakel', SPOTS.pythia[0], SPOTS.pythia[1], { tunic: 0xf4f0e6, veil: 0xf4f0e6, skin: 0xe0b08a, wreath: true }, talkPythia);
  addNPC('Leonidas', SPOTS.leonidas[0], SPOTS.leonidas[1], { tunic: 0x8e1717, armor: 0xb98d3a, helmet: true, crest: 0xa01818, beard: true, shield: true, shieldEmblem: 0x8a1a1a, weapon: 'spear', cape: 0x8e1717, greaves: true, pants: 0x4a1414, scale: 1.08 }, talkLeonidas);
  addNPC('Kampfrichter', SPOTS.judge[0], SPOTS.judge[1], { tunic: 0x3a5a9a, beard: true, hair: 0x6a5a4a, wreath: true, weapon: 'staff' }, talkJudge);
  if (piraeusDock) addNPC('Fährmann Nikias', piraeusDock.boatman[0], piraeusDock.boatman[1], { tunic: 0x6a5a3a, beard: true, hair: 0x3a2a1a }, () => talkFerry('piraeus'));
  if (kretaDock) addNPC('Fährmann Minos', kretaDock.boatman[0], kretaDock.boatman[1], { tunic: 0xa8302a, beard: true }, () => talkFerry('kreta'));
  const tunics = [0xe8e0cc, 0x9b3b2b, 0x3a5a8a, 0x7a6a3a, 0xcfc4a8, 0x5a7a4a, 0xb08a5a];
  for (const [key, n] of [['athen', 9], ['sparta', 4], ['delphi', 3], ['piraeus', 4], ['olympia', 4], ['theben', 4], ['kreta', 3]]) {
    const L = LOCS[key];
    for (let i = 0; i < n; i++) {
      let x, z, t = 0; do { x = L.x + rr(-L.r * 0.6, L.r * 0.6); z = L.z + rr(-L.r * 0.6, L.r * 0.6); t++; } while (t < 40 && (heightAt(x, z) < 1 || onTrack(x, z, 16) || (key === 'athen' && Math.hypot(x, z + 35) < 30)));
      const female = rand() < 0.45;
      const line = pick(VILLAGER_LINES);
      addNPC(female ? pick(['Ariadne', 'Phoibe', 'Kalliope', 'Thalia', 'Eirene', 'Melina']) : pick(['Demetrios', 'Nikolaos', 'Alexios', 'Kostas', 'Theodoros', 'Stavros']),
        x, z, { tunic: pick(tunics), hair: pick([0x2a1a0e, 0x4a2a1a, 0x1a1008, 0x6a4a2a]), beard: !female && rand() < 0.6, veil: female && rand() < 0.5 ? pick([0xe8dcc0, 0x7a3a5a, 0x3a5a8a]) : null, skin: pick([0xc98f5e, 0xb57a4c, 0xd9a577]) },
        function () { talk([{ who: this.name, text: line }]); }, 14);
    }
  }
}
function talkPerikles() {
  const W = 'Perikles';
  if (S.stage === 0) talk([
    { who: W, text: 'Chaire, junger Held! Endlich bist du da. Hellas braucht jemanden mit Mut und starkem Arm.' },
    { who: W, text: 'Die Götter sind unruhig. Bevor wir sie um Rat fragen, müssen wir ihnen ein Opfer bringen.' },
    { who: W, text: 'Sammle fünf heilige Oliven im Hain nordöstlich der Akropolis. Sie leuchten golden im Licht der Athene.', fn: () => setStage(1) },
  ]);
  else if (S.stage === 1) talk([{ who: W, text: `Du hast ${S.olives} von 5 Oliven. Der Hain liegt nordöstlich – folge dem goldenen Zeichen.` }]);
  else if (S.stage === 2) talk([
    { who: W, text: 'Wunderbar! Athene wird zufrieden sein. Hier, nimm diese Drachmen für deine Mühe.', fn: () => { addMoney(30); player.potions += 1; toast('+1 Ambrosia', 'gold'); } },
    { who: W, text: 'Nun reise nach Delphi im Nordwesten, hinter Theben. Die Pythia wird dir sagen, was die Götter verlangen.' },
    { who: W, text: 'Tipp: Drücke R, um dein Pferd zu rufen. Mit deinem kleinen Dolch kommst du nicht weit – der Schmied verkauft Schwerter, Schilde und Rüstungen. Und die Gelehrten belohnen kluge Köpfe mit Geschenken!' },
    { who: W, text: 'Noch etwas: Überall in Hellas gibt es freie Siedlungsplätze – zum Beispiel bei Pylos, Larissa, Pella und auf Lesbos. Dort kannst du am Grenzstein deine eigene Stadt gründen. Und in den Tempeln von Hellas warten Opfergaben auf Helden!', fn: () => setStage(3) },
  ]);
  else if (S.stage === 11) talk([
    { who: W, text: 'Bei Zeus! Der Minotauros ist tot? Ganz Athen wird deinen Namen besingen!' },
    { who: W, text: 'Du bist nun ein wahrer Held von Hellas. Nimm diesen Lorbeerkranz – und diese Truhe voller Drachmen.', fn: () => { addMoney(200); setStage(12); banner('HELD VON HELLAS', 'Die Sage ist vollbracht – doch die Welt wartet auf dich.'); } },
  ]);
  else talk([{ who: W, text: pick(['Die Götter beobachten dich, Held.', 'Vergiss nicht: Mut ohne Weisheit ist wie ein Schiff ohne Steuer.', 'Athen ist stolz auf dich.']) }]);
}
function talkMerchant() {
  const W = 'Kleon';
  const opts = [
    { label: 'Ambrosia-Trank kaufen (15 Drachmen)', fn: () => { if (spend(15)) { player.potions++; toast('+1 Ambrosia', 'gold'); } talkMerchant(); } },
    { label: player.hasArmor ? 'Bronzepanzer (bereits gekauft)' : 'Bronzepanzer: +50 Leben (80 Drachmen)', fn: () => { if (!player.hasArmor && spend(80)) { player.hasArmor = true; player.maxHp += 50; player.hp = player.maxHp; toast('Bronzepanzer angelegt! Max. Leben +50', 'gold'); refreshHeroLook(); } talkMerchant(); } },
    { label: player.hasBlade ? 'Geschliffene Klinge (bereits gekauft)' : 'Geschliffene Klinge: +6 Schaden (60 Drachmen)', fn: () => { if (!player.hasBlade && spend(60)) { player.hasBlade = true; player.dmg += 6; toast('Deine Klinge ist schärfer! Schaden +6', 'gold'); } talkMerchant(); } },
    { label: 'Auf Wiedersehen', fn: () => { } },
  ];
  talk([{ who: W, text: `Willkommen an meinem Stand! Du hast ${player.money} Drachmen. Was darf es sein?`, opts }]);
}
function talkPythia() {
  const W = 'Pythia';
  if (S.stage === 3) talk([
    { who: W, text: '… Die Dämpfe sprechen … Ich sehe dich, Wanderer aus Athen.' },
    { who: W, text: 'Apollon verlangt einen Beweis deiner Stärke. Die Wölfe in den dunklen Wäldern bedrohen die Pilger.' },
    { who: W, text: 'Besiege fünf von ihnen. Dann kehre zurück, und ich werde dir dein Schicksal enthüllen.', fn: () => setStage(4) },
  ]);
  else if (S.stage === 4) talk([{ who: W, text: `Noch streifen Wölfe umher … (${S.wolves}/5). Die Wälder um Delphi und im Westen sind voll von ihnen.` }]);
  else if (S.stage === 5) talk([
    { who: W, text: 'Apollon ist zufrieden. Höre nun die Prophezeiung:' },
    { who: W, text: '„Wo Bronze singt und Männer nicht weichen, dort lernst du Mut. Wo der Göttervater thront, empfängst du Macht. Wo der Stier im Dunkeln brüllt, wirst du zum Helden.“' },
    { who: W, text: 'Geh zuerst nach Sparta im Süden. Leonidas wird dich prüfen.', fn: () => { addMoney(40); setStage(6); } },
  ]);
  else talk([{ who: W, text: pick(['Erkenne dich selbst.', 'Nichts im Übermaß.', 'Die Zukunft ist wie Rauch – sie zeigt sich nur dem, der geduldig ist.']) }]);
}
function talkLeonidas() {
  const W = 'Leonidas';
  if (S.stage === 6) talk([
    { who: W, text: 'Ein Athener? Hier in Sparta zählen keine Worte, nur Taten.' },
    { who: W, text: 'Östlich der Stadt haben sich Banditen verschanzt. Sie überfallen unsere Händler.' },
    { who: W, text: 'Vertreibe vier von ihnen, und ich nenne dich einen Krieger. Halte dein Schild hoch – rechte Maustaste!', fn: () => { S.bandits = 0; setStage(7); } },
  ]);
  else if (S.stage === 7) talk([{ who: W, text: `Ich höre noch keine Siegesrufe. (${S.bandits}/4)` }]);
  else if (S.stage === 8) talk([
    { who: W, text: 'Ha! Du kämpfst wie ein Spartaner. Nimm diesen Speerschliff – deine Waffe wird tödlicher sein.', fn: () => { player.dmg += 8; toast('Spartanische Ausbildung: Schaden +8', 'gold'); addMoney(50); } },
    { who: W, text: 'Doch gegen das Ungeheuer auf Kreta brauchst du mehr als Stahl. Erklimme den Olymp im fernen Norden und bitte Zeus um seinen Segen.', fn: () => setStage(9) },
  ]);
  else talk([{ who: W, text: pick(['Komm mit deinem Schild zurück – oder auf ihm.', 'Ein Spartaner fragt nicht, wie viele Feinde es sind, sondern wo sie sind.', 'Trainiere hart. Der Kampf verzeiht keine Schwäche.']) }]);
}
function prayShrine() {
  if (S.zeus === 4) { zeusShrine(); return; }
  if (S.stage === 9) talk([
    { who: 'Stimme des Zeus', text: 'STERBLICHER. Du hast den Gipfel erklommen, den nur Götter betreten.' },
    { who: 'Stimme des Zeus', text: 'Deine Taten sind mir nicht verborgen geblieben. Nimm meinen Blitz – drücke Q, und der Himmel wird für dich sprechen.', fn: () => { player.blessed = true; player.maxHp += 30; player.hp = player.maxHp; flash = 1; sfx('zap'); toast('Segen des Zeus: Blitz (Q) & +30 Leben', 'gold'); } },
    { who: 'Stimme des Zeus', text: 'Nun geh nach Kreta. Der Fährmann in Piräus bringt dich hin. Töte das Ungeheuer, das Minos im Labyrinth verbirgt.', fn: () => setStage(10) },
  ]);
  else if (player.blessed) talk([{ who: 'Schrein des Zeus', text: 'Die blaue Flamme brennt ewig. Du fühlst dich gestärkt.', fn: () => { player.hp = player.maxHp; } }]);
  else talk([{ who: 'Schrein des Zeus', text: 'Eine blaue Flamme brennt auf dem Altar. Du spürst eine gewaltige Macht … doch die Götter schweigen noch.' }]);
}
function addMoney(n) { player.money += n; toast('+' + n + ' Drachmen', 'gold'); sfx('coin'); }
function spend(n) { if (player.money < n) { toast('Nicht genug Drachmen!'); return false; } player.money -= n; sfx('coin'); return true; }

const interactables = [];
function buildInteractables() {
  interactables.push({ pos: () => new V3(SPOTS.shrine[0], LOCS.olymp.h + 1.2, SPOTS.shrine[1] + 0.0), label: 'Am Schrein beten', fn: prayShrine, r: 4.5 });
  for (const f of [SPOTS.fountain, SPOTS.thebenFountain]) interactables.push({ pos: () => new V3(f[0], heightAt(f[0], f[1]), f[1]), label: 'Aus dem Brunnen trinken', r: 4.2, fn: () => { player.hp = player.maxHp; player.stamina = 100; toast('Du fühlst dich erfrischt. Leben voll.'); sfx('drink'); } });
}

// ============================================================
// Gegner
// ============================================================
const EDEF = {
  wolf: { hp: 38, dmg: 7, speed: 9.5, range: 1.9, aggro: 26, cd: 1.2, name: 'Wolf', money: [0, 3], r: 0.6 },
  bandit: { hp: 65, dmg: 11, speed: 6.5, range: 2.1, aggro: 24, cd: 1.4, name: 'Bandit', money: [6, 16], r: 0.5 },
  guard: { hp: 110, dmg: 14, speed: 6.2, range: 2.6, aggro: 22, cd: 1.5, name: 'Tempelwächter', money: [12, 25], r: 0.5 },
  minotaur: { hp: 650, dmg: 26, speed: 6.5, range: 3.6, aggro: 21, cd: 1.8, name: 'Minotauros', money: [150, 150], r: 1.0, hitR: 1.4, top: 4.4, charge: true, bossLike: true },
  gigant: { hp: 550, dmg: 32, speed: 6, range: 4.2, aggro: 32, cd: 2.0, name: 'Gigant', money: [120, 120], r: 1.4, hitR: 1.8, top: 7.2, charge: true, bossLike: true },
  typhon: { hp: 3600, dmg: 42, speed: 6.5, range: 5.2, aggro: 45, cd: 1.6, name: 'Typhon, Vater der Ungeheuer', money: [500, 500], r: 2.0, hitR: 2.6, top: 9.5, charge: true, boss: true, storm: true },
  athlet: { hp: 220, dmg: 11, speed: 7.5, range: 2.0, aggro: 80, cd: 1.0, name: 'Champion Milon', money: [0, 0], r: 0.5, bossLike: true },
  satyr: { hp: 70, dmg: 12, speed: 8.5, range: 2.2, aggro: 24, cd: 1.2, name: 'Satyr', money: [5, 12], r: 0.5 },
  dryade: { hp: 60, dmg: 14, speed: 7, range: 2.4, aggro: 22, cd: 1.5, name: 'Dryade', money: [6, 14], r: 0.45 },
  eber: { hp: 90, dmg: 14, speed: 10, range: 2.0, aggro: 24, cd: 1.3, name: 'Wildeber', money: [4, 10], r: 0.8, top: 2.0 },
  eber_boss: { hp: 650, dmg: 26, speed: 9, range: 3.2, aggro: 26, cd: 1.6, name: 'Kalydonischer Eber', money: [180, 180], r: 1.6, hitR: 1.8, top: 4.0, charge: true, bossLike: true },
  loewe: { hp: 700, dmg: 28, speed: 9, range: 3.2, aggro: 26, cd: 1.5, name: 'Nemeischer Löwe', money: [200, 200], r: 1.4, hitR: 1.6, top: 3.4, charge: true, bossLike: true },
  kopfgeld: { hp: 170, dmg: 16, speed: 7, range: 2.4, aggro: 30, cd: 1.2, name: 'Gesetzloser', money: [20, 40], r: 0.55, bossLike: true },
  jaeger: { hp: 95, dmg: 13, speed: 8.5, range: 2.5, aggro: 400, cd: 1.4, name: 'Stadtwache', money: [5, 10], r: 0.5, hunter: true },
  soldat: { hp: 90, dmg: 13, speed: 6.5, range: 2.6, aggro: 26, cd: 1.4, name: 'Soldat', money: [8, 18], r: 0.5 },
  skelett: { hp: 55, dmg: 10, speed: 6.5, range: 2.1, aggro: 22, cd: 1.3, name: 'Skelettkrieger', money: [3, 10], r: 0.45 },
  schatten: { hp: 50, dmg: 13, speed: 8.5, range: 2.0, aggro: 24, cd: 1.1, name: 'Schatten', money: [4, 12], r: 0.45 },
  feuergeist: { hp: 70, dmg: 14, speed: 7, range: 2.1, aggro: 24, cd: 1.3, name: 'Feuergeist', money: [5, 14], r: 0.45 },
  triton: { hp: 80, dmg: 13, speed: 6.5, range: 2.7, aggro: 24, cd: 1.4, name: 'Triton', money: [6, 14], r: 0.5 },
  schlangenkrieger: { hp: 75, dmg: 13, speed: 7, range: 2.2, aggro: 24, cd: 1.3, name: 'Schlangenkrieger', money: [6, 14], r: 0.5 },
  zentaur: { hp: 110, dmg: 15, speed: 11, range: 2.7, aggro: 28, cd: 1.4, name: 'Wilder Zentaur', money: [10, 25], r: 0.9, hitR: 0.8, top: 3.1 },
  harpyie: { hp: 45, dmg: 9, speed: 10, range: 2.4, aggro: 26, cd: 1.3, name: 'Harpyie', money: [3, 9], r: 0.5, fly: true, top: 4.2 },
  zyklop: { hp: 420, dmg: 26, speed: 5.5, range: 3.8, aggro: 24, cd: 2.0, name: 'Zyklop', money: [60, 90], r: 1.1, hitR: 1.6, top: 5.4, charge: true },
  kerberos: { hp: 1100, dmg: 30, speed: 8, range: 3.9, aggro: 30, cd: 1.6, name: 'Kerberos', money: [250, 250], r: 1.6, hitR: 2.2, top: 4.6, charge: true, boss: true },
  talos: { hp: 1400, dmg: 36, speed: 5.5, range: 4.3, aggro: 30, cd: 2.0, name: 'Talos, der Bronzeriese', money: [300, 300], r: 1.4, hitR: 2.0, top: 6.6, charge: true, boss: true },
  skylla: { hp: 1200, dmg: 28, speed: 2.5, range: 6.5, aggro: 32, cd: 1.3, name: 'Skylla', money: [280, 280], r: 2.4, hitR: 2.8, top: 6.6, boss: true },
  ares: { hp: 1500, dmg: 32, speed: 7.5, range: 3.2, aggro: 80, cd: 1.3, name: 'Ares, Gott des Krieges', money: [600, 600], r: 0.9, hitR: 1.1, top: 4.2, boss: true },
  chimaera: { hp: 1700, dmg: 30, speed: 9, range: 3.4, aggro: 80, cd: 1.4, name: 'Die Chimära', money: [600, 600], r: 1.4, hitR: 1.7, top: 4, charge: true, boss: true },
  apollon: { hp: 1900, dmg: 34, speed: 8, range: 3.4, aggro: 80, cd: 1.2, name: 'Apollon, Gott des Lichts', money: [700, 700], r: 0.9, hitR: 1.1, top: 4.2, boss: true },
  greif: { hp: 1700, dmg: 30, speed: 10, range: 3.2, aggro: 80, cd: 1.3, name: 'Der Greif', money: [700, 700], r: 1.2, hitR: 1.6, top: 4.5, fly: true, boss: true },
  kronos: { hp: 3200, dmg: 44, speed: 6.5, range: 5.5, aggro: 80, cd: 1.6, name: 'Kronos, Herr der Titanen', money: [1200, 1200], r: 1.8, hitR: 2.4, top: 10, charge: true, boss: true, storm: true },
  argos: { hp: 3000, dmg: 40, speed: 6, range: 5, aggro: 40, cd: 1.6, name: 'Argos Panoptes, der Hundertäugige', money: [1000, 1000], r: 1.6, hitR: 2.2, top: 9, charge: true, boss: true },
  atlas: { hp: 3600, dmg: 46, speed: 5.5, range: 5.5, aggro: 40, cd: 1.8, name: 'Atlas, der Titan', money: [1200, 1200], r: 1.9, hitR: 2.6, top: 11, charge: true, boss: true },
  goettersoldat: { hp: 260, dmg: 26, speed: 7.5, range: 2.8, aggro: 28, cd: 1.2, name: 'Wächter des Olymp', money: [40, 70], r: 0.55 },
  sturmgeist: { hp: 180, dmg: 24, speed: 11, range: 2.6, aggro: 30, cd: 1.1, name: 'Sturmgeist', money: [30, 60], r: 0.5, fly: true, top: 4.2 },
  titanwaechter: { hp: 650, dmg: 38, speed: 5.5, range: 4, aggro: 26, cd: 1.8, name: 'Titanenwächter', money: [90, 140], r: 1.1, hitR: 1.5, top: 5.5, charge: true },
  phoenix: { hp: 220, dmg: 28, speed: 12, range: 2.8, aggro: 30, cd: 1.2, name: 'Phönix', money: [40, 80], r: 0.6, fly: true, top: 4 },
  pirat: { hp: 80, dmg: 12, speed: 7, range: 2.2, aggro: 24, cd: 1.3, name: 'Pirat', money: [8, 20], r: 0.5 },
  piratenkapitaen: { hp: 420, dmg: 20, speed: 7, range: 2.5, aggro: 26, cd: 1.2, name: 'Piratenkapitän', money: [120, 160], r: 0.6, bossLike: true },
  baer: { hp: 170, dmg: 18, speed: 8.5, range: 2.5, aggro: 17, cd: 1.6, name: 'Braunbär', money: [8, 22], r: 0.9, hitR: 1.1, top: 2.4 },
  hydra: { hp: 1300, dmg: 30, speed: 3.5, range: 6.5, aggro: 30, cd: 1.5, name: 'Hydra von Lerna', money: [400, 400], r: 2.2, hitR: 3.0, top: 6.5, boss: true },
  medusa: { hp: 950, dmg: 24, speed: 6, range: 2.6, aggro: 30, cd: 1.4, name: 'Medusa', money: [260, 260], r: 0.6, hitR: 0.6, top: 2.8, boss: true, gaze: true },
};
// ============================================================
// Tierwelt: Bären, Hirsche, Wildpferde, Adler, Hippogreif, Hydra
// ============================================================
function makeBear(col = 0x5a3a22) {
  const g = new THREE.Group(), dk = darker(col, 0.6), lt = darker(col, 1.2) & 0xffffff;
  charMesh([
    [SPH(), col, 0, 1.15, -0.25, 0, 0, 0, 0.62, 0.6, 0.85, 0.3], [SPH(), col, 0, 1.3, 0.45, 0, 0, 0, 0.66, 0.68, 0.62, 0.25],
    [SPH(), dk, 0, 1.55, 0.55, 0, 0, 0, 0.5, 0.28, 0.4], [SPH(), col, 0, 1.0, 0.1, 0, 0, 0, 0.5, 0.4, 0.9],
  ], 0, g);
  const head = new THREE.Group(); head.position.set(0, 1.4, 1.12); g.add(head);
  charMesh([[SPH(), col, 0, 0, 0, 0, 0, 0, 0.34, 0.3, 0.33], [SPH(), lt, 0, -0.08, 0.3, 0, 0, 0, 0.17, 0.14, 0.2], [SPH(), 0x111111, 0, -0.04, 0.48, 0, 0, 0, 0.06, 0.05, 0.05],
    [SPH(), col, -0.22, 0.24, -0.04, 0, 0, 0, 0.09, 0.09, 0.06], [SPH(), col, 0.22, 0.24, -0.04, 0, 0, 0, 0.09, 0.09, 0.06],
    [SPH(), 0x140a04, -0.13, 0.08, 0.27, 0, 0, 0, 0.035, 0.035, 0.03], [SPH(), 0x140a04, 0.13, 0.08, 0.27, 0, 0, 0, 0.035, 0.035, 0.03]], 0, head);
  const legs = [], lower = [];
  for (const [x, z, fr] of [[-0.36, 0.55, 1], [0.36, 0.55, 1], [-0.34, -0.6, 0], [0.34, -0.6, 0]]) {
    const p = new THREE.Group(); p.position.set(x, 1.0, z); g.add(p);
    charMesh([[CYL(0.2, 0.17, 0.55, 9), col, 0, -0.25, 0]], 0, p);
    const k = new THREE.Group(); k.position.set(0, -0.52, 0); p.add(k);
    charMesh([[CYL(0.16, 0.15, 0.4, 9), col, 0, -0.18, 0], [SPH(), dk, 0, -0.42, 0.08, 0, 0, 0, 0.19, 0.09, 0.25]], 0, k);
    legs.push(p); lower.push(k);
  }
  return { root: g, legs, lower, head, phase: 0 };
}
function makeDeer(stag) {
  const g = new THREE.Group(), col = 0x9a6a3a, lt = 0xe8d8c0;
  charMesh([[SPH(), col, 0, 1.15, 0, 0, 0, 0, 0.3, 0.33, 0.75, 0.3], [SPH(), lt, 0, 1.0, 0.05, 0, 0, 0, 0.22, 0.18, 0.6], [CYL(0.09, 0.15, 0.6, 8), col, 0, 1.5, 0.62, -0.55, 0, 0], [SPH(), lt, 0, 1.22, -0.72, 0, 0, 0, 0.1, 0.12, 0.06]], 0, g);
  const head = new THREE.Group(); head.position.set(0, 1.82, 0.85); g.add(head);
  const hp = [[SPH(), col, 0, 0, 0, 0, 0, 0, 0.12, 0.13, 0.16], [CYL(0.04, 0.08, 0.26, 7), col, 0, -0.04, 0.17, Math.PI / 2, 0, 0], [SPH(), 0x111111, 0, -0.03, 0.31, 0, 0, 0, 0.035, 0.03, 0.03],
    [cgeo('dear', () => new THREE.ConeGeometry(0.05, 0.2, 5)), col, -0.12, 0.12, -0.05, 0, 0, 0.9], [cgeo('dear', () => new THREE.ConeGeometry(0.05, 0.2, 5)), col, 0.12, 0.12, -0.05, 0, 0, -0.9]];
  if (stag) for (const s of [-1, 1]) { hp.push([CYL(0.02, 0.03, 0.55, 5), 0xe0d0b0, s * 0.1, 0.36, -0.04, -0.2, 0, -s * 0.35]); for (let k = 0; k < 3; k++) hp.push([CYL(0.015, 0.02, 0.24, 5), 0xe0d0b0, s * (0.15 + k * 0.03), 0.3 + k * 0.13, 0.04, 0.7, 0, -s * 0.7]); }
  charMesh(hp, 0, head);
  const legs = [], lower = [];
  for (const [x, z] of [[-0.14, 0.45], [0.14, 0.45], [-0.14, -0.5], [0.14, -0.5]]) { const p = new THREE.Group(); p.position.set(x, 1.0, z); g.add(p); charMesh([[CYL(0.07, 0.04, 0.5, 6), col, 0, -0.24, 0]], 0, p); const k = new THREE.Group(); k.position.set(0, -0.48, 0); p.add(k); charMesh([[CYL(0.035, 0.03, 0.48, 6), col, 0, -0.24, 0], [SPH(), 0x2a1a10, 0, -0.5, 0.02, 0, 0, 0, 0.04, 0.03, 0.05]], 0, k); legs.push(p); lower.push(k); }
  return { root: g, legs, lower, head, phase: 0 };
}
function makeEagle() {
  const g = new THREE.Group(), br = 0x4a3020, wh = 0xf0ece0;
  charMesh([[SPH(), br, 0, 0, 0, 0, 0, 0, 0.3, 0.26, 0.75], [SPH(), wh, 0, 0.12, 0.7, 0, 0, 0, 0.2, 0.19, 0.22], [cgeo('beak', () => new THREE.ConeGeometry(0.11, 0.42, 6)), 0xe8b030, 0, 0.08, 0.95, Math.PI / 2 + 0.3, 0, 0, 0.6, 0.6, 0.6], [BOXG(), br, 0, 0, -0.85, 0, 0, 0, 0.5, 0.04, 0.5]], 0, g);
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.22, 0.05, 0.05); g.add(w); const p = [[BOXG(), br, s * 1.0, 0, 0, 0, 0, 0, 2.0, 0.06, 0.7, 0.2]]; for (let k = 0; k < 5; k++) p.push([BOXG(), 0x3a2418, s * (1.8 + k * 0.12), 0, -0.1 - k * 0.07, 0, s * (0.3 + k * 0.15), 0, 0.12, 0.03, 0.8]); charMesh(p, 0, w); wings.push(w); }
  return { root: g, wings };
}
function makeHippogriff(col = 0xc8a070) {
  const p = makeHorse(col, false, true);
  const head = new THREE.Group(); head.position.set(0, 2.15, 1.25); p.root.add(head);
  charMesh([[CYL(0.2, 0.32, 0.8, 10), 0xf2ece0, 0, -0.25, -0.15, 0.55, 0, 0], [SPH(), 0xf2ece0, 0, 0.12, 0.05, 0, 0, 0, 0.26, 0.26, 0.3], [cgeo('hbeak', () => new THREE.ConeGeometry(0.12, 0.45, 6)), 0xe8b030, 0, 0.02, 0.38, Math.PI / 2 + 0.45, 0, 0],
    [SPH(), 0xd08a10, -0.15, 0.2, 0.2, 0, 0, 0, 0.05, 0.05, 0.04], [SPH(), 0xd08a10, 0.15, 0.2, 0.2, 0, 0, 0, 0.05, 0.05, 0.04], [BOXG(), 0x8a6a4a, 0, 0.36, -0.1, -0.4, 0, 0, 0.08, 0.2, 0.3]], 0, head);
  p.head = head; p.wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.42, 1.8, 0.35); p.root.add(w); const wp = [[BOXG(), 0x8a6a4a, s * 1.1, 0, 0, 0, 0, 0, 2.2, 0.08, 1.0, 0.2]]; for (let k = 0; k < 6; k++) wp.push([BOXG(), k % 2 ? 0x6a4a30 : 0x9a7a5a, s * (2.1 + k * 0.16), 0, -0.15 - k * 0.08, 0, s * (0.25 + k * 0.12), 0, 0.16, 0.04, 1.2]); charMesh(wp, 0, w); p.wings.push(w); }
  return p;
}
function taperTube(pts, r0, r1, seg = 20, rad = 9) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg), k = lerp(r0, r1, i / seg); for (let j = 0; j <= rad; j++) { const idx = i * (rad + 1) + j; pos.setXYZ(idx, c.x + (pos.getX(idx) - c.x) * k, c.y + (pos.getY(idx) - c.y) * k, c.z + (pos.getZ(idx) - c.z) * k); } }
  g.computeVertexNormals(); return { g, curve };
}
function makeHydra() {
  const g = new THREE.Group(), C = 0x2e4f2a, D = 0x1c3018, B = 0x9aa860, SP = 0x5a3a2a;
  // Körper: dicker Schlangenleib, der in Windungen am Boden liegt und sich zu den Hälsen aufrichtet
  const coil = [[0, 2.5, 1.7], [0, 1.9, 0.9], [0.2, 1.2, 0.1], [0.9, 0.75, -0.8]];
  for (let k = 0; k <= 22; k++) { const a = -0.4 - k / 22 * Math.PI * 3.2, r = 2.6 - k * 0.075; coil.push([Math.cos(a) * r + 0.2, 0.7 - k * 0.012 + (k < 4 ? 0.25 - k * 0.06 : 0), Math.sin(a) * r * 0.85 - 1.6]); }
  const bodyT = taperTube(coil, 1.15, 0.1, 80, 12);
  const body = [[bodyT.g, C, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0.45], [SPH(), C, 0, 2.55, 1.75, 0, 0, 0, 1.35, 0.9, 1.0, 0.3]];
  for (let k = 0; k < 26; k++) { const t = 0.02 + k / 26 * 0.9, p = bodyT.curve.getPointAt(t), tg = bodyT.curve.getTangentAt(t), r = lerp(1.15, 0.1, t); body.push([cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, p.x, p.y + r * 0.85, p.z, -0.35 + tg.y, Math.atan2(tg.x, tg.z), 0, Math.max(0.3, r), Math.max(0.3, r), Math.max(0.3, r)]); }
  for (let k = 0; k < 18; k++) { const t = 0.05 + k / 18 * 0.85, p = bodyT.curve.getPointAt(t), r = lerp(1.15, 0.1, t); body.push([SPH(), B, p.x, p.y - r * 0.55, p.z, 0, 0, 0, r * 0.8, r * 0.35, r * 0.8]); }
  charMesh(body, 0, g);
  // Hälse mit Drachenköpfen
  const necks = [], jaws = [];
  for (let i = 0; i < 9; i++) {
    const sp = (i - 4) / 4, n = new THREE.Group(); n.position.set(sp * 0.9, 2.6, 1.9); g.add(n);
    const side = sp * 2.1, h = 3.2 + (1 - Math.abs(sp)) * 1.2, fwd = 2.6 + (1 - Math.abs(sp)) * 0.9;
    const pts = [[0, 0, 0], [side * 0.3, h * 0.45, -0.25], [side * 0.7, h * 0.88, fwd * 0.25], [side * 0.95, h, fwd * 0.7], [side * 1.02, h - 0.6, fwd * 1.1]];
    const tube = taperTube(pts, 0.55, 0.3, 22, 9);
    const np = [[tube.g, C, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0.3]];
    for (let k = 1; k < 6; k++) { const p = tube.curve.getPointAt(k / 7); np.push([cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, p.x, p.y + 0.4 - k * 0.03, p.z - 0.15, -0.6, 0, 0, 0.5, 0.5, 0.5]); }
    charMesh(np, 0, n);
    // Kopf
    const end = tube.curve.getPointAt(1), tan = tube.curve.getTangentAt(1);
    const head = new THREE.Group(); head.position.copy(end); n.add(head);
    head.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(tan.x * 0.6, Math.min(tan.y, 0) * 0.6 - 0.35, Math.max(0.4, tan.z)).normalize());
    charMesh([
      [SPH(), C, 0, 0.05, 0, 0, 0, 0, 0.42, 0.36, 0.5, 0.3], [BOXG(), C, 0, 0.05, 0.55, -0.05, 0, 0, 0.42, 0.24, 0.8], [BOXG(), D, 0, 0.2, 0.3, 0, 0, 0, 0.5, 0.1, 0.4],
      [SPH(), 0x111111, -0.13, 0.12, 0.93, 0, 0, 0, 0.04, 0.035, 0.03], [SPH(), 0x111111, 0.13, 0.12, 0.93, 0, 0, 0, 0.04, 0.035, 0.03],
      [cgeo('hhorn', () => new THREE.ConeGeometry(0.08, 0.55, 6)), 0xd8ccb0, -0.25, 0.3, -0.25, -1.0, 0, 0.35], [cgeo('hhorn', () => new THREE.ConeGeometry(0.08, 0.55, 6)), 0xd8ccb0, 0.25, 0.3, -0.25, -1.0, 0, -0.35],
      [cgeo('hfrill', () => new THREE.ConeGeometry(0.06, 0.35, 4)), SP, -0.38, 0.0, -0.2, 0, 0, 1.4], [cgeo('hfrill', () => new THREE.ConeGeometry(0.06, 0.35, 4)), SP, 0.38, 0.0, -0.2, 0, 0, -1.4],
      ...[-0.15, -0.05, 0.05, 0.15].map(x => [cgeo('htooth', () => new THREE.ConeGeometry(0.035, 0.14, 4)), 0xf4f0e0, x, -0.1, 0.85, Math.PI, 0, 0]),
    ], 0, head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(cgeo('heye', () => new THREE.SphereGeometry(0.07, 8, 6)), lam(0xffd020, 0xffa000)); e.position.set(s * 0.24, 0.17, 0.32); head.add(e); }
    const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.05); head.add(jaw);
    charMesh([[BOXG(), B, 0, -0.05, 0.42, 0, 0, 0, 0.36, 0.12, 0.75], [BOXG(), 0x8a2a2a, 0, 0.02, 0.4, 0, 0, 0, 0.28, 0.04, 0.6], ...[-0.13, 0, 0.13].map(x => [cgeo('htooth', () => new THREE.ConeGeometry(0.035, 0.14, 4)), 0xf4f0e0, x, 0.06, 0.7, 0, 0, 0])], 0, jaw);
    necks.push(n); jaws.push(jaw);
  }
  g.scale.setScalar(0.95);
  return { root: g, necks, jaws };
}
function hydraHit(e, dmg) {
  e.chop = (e.chop || 0) + dmg;
  while (e.chop >= 120 && e.heads > 0) {
    e.chop -= 120; e.heads--;
    floatText(e.x, e.y + 8, e.z, 'Kopf abgeschlagen!', '#ffd24a', true);
    if (S.torch || player.gear.includes('hephklinge')) floatText(e.x, e.y + 6.8, e.z, 'Mit der Fackel ausgebrannt – er wächst nicht nach!', '#ff9a4a');
    else { (e.regrow = e.regrow || []).push(clock.elapsedTime + 6); }
  }
  if (e.heads <= 0 && !e.dead) { e.hp = 0; }
}
function updateHydra(e, dt) {
  if (S.hydraDead && !e.ladon) { e.dead = true; e.deadT = 99; e.m.root.visible = false; return; }
  e.heads = e.heads ?? 5;
  if (e.regrow && e.regrow.length && clock.elapsedTime > e.regrow[0]) { e.regrow.shift(); e.heads = Math.min(9, e.heads + 2); e.hp = Math.min(e.maxHp, e.hp + 160); floatText(e.x, e.y + 8, e.z, 'Zwei neue Köpfe wachsen nach!', '#9aff7a', true); sfx('hurt'); }
  e.def = Object.assign({}, e.def, { dmg: 10 + e.heads * 4 });
  if (e.m.necks) e.m.necks.forEach((n, i) => { n.visible = [4, 3, 5, 2, 6, 1, 7, 0, 8].indexOf(i) < e.heads; });
}

// ---------- Friedliche Tiere: Hirsche, Wildpferde, Adler, der Hippogreif ----------
const WILD = [];
const WILD_BREEDS = { wildpferd: 0.8, nisaios: 0.15, goldmaehne: 0.05 };
function wildHorseBreed(rare) { const r = rand(); if (rare && r < 0.45) return 'nisaios'; if (r < 0.05) return 'goldmaehne'; if (r < 0.15) return 'nisaios'; return 'wildpferd'; }
function addWild(kind, x, z, extra = {}) {
  let m;
  if (kind === 'hirsch') m = makeDeer(rand() < 0.4);
  else if (kind === 'pferd') m = makeHorse(HORSES[extra.breed].col, false);
  else if (kind === 'adler') m = makeEagle();
  else if (kind === 'hippogreif') { m = makeHippogriff(); m.root.scale.setScalar(1.15); }
  scene.add(m.root);
  const w = Object.assign({ kind, m, x, z, home: [x, z], yaw: rand() * 6.28, state: 'graze', t: rand() * 4, sp: 0, y: groundAt(x, z), flee: 0 }, extra);
  m.root.position.set(x, w.y, z); WILD.push(w); return w;
}
function buildWildlife() {
  const herds = [[22.4, 39.5, 1], [22.0, 39.3, 0], [22.75, 37.7, 0], [23.1, 38.4, 0], [21.9, 37.6, 0]];
  for (const [lo, la, rare] of herds) { const [cx, cz] = ll(lo, la); for (let i = 0; i < 5; i++) { const x = cx + rr(-25, 25), z = cz + rr(-25, 25); if (heightAt(x, z) < 1.5) continue; addWild('pferd', x, z, { breed: wildHorseBreed(rare) }); } }
  for (const F of FORESTS) for (let i = 0; i < 4; i++) { const x = F.x + rr(-F.r * 0.7, F.r * 0.7), z = F.z + rr(-F.r * 0.7, F.r * 0.7); if (heightAt(x, z) > 1.5) addWild('hirsch', x, z); }
  for (const k of ['olymp', 'delphi', 'sparta', 'kreta']) { const L = LOCS[k]; if (L) for (let i = 0; i < 2; i++) addWild('adler', L.x + rr(-60, 60), L.z + rr(-60, 60), { r: rr(40, 90), alt: rr(90, 150), ph: rand() * 6.28 }); }
  const [hx, hz] = ll(19.4, 35.0); HIPPO_ISLE.x = hx; HIPPO_ISLE.z = hz;
  if (!player.gear.includes('hippogreif')) HIPPO_ISLE.w = addWild('hippogreif', hx + 8, hz + 4);
  // Bären in den Wäldern und Bergen
  for (const F of FORESTS) if (!F.myth) for (let i = 0; i < 2; i++) { const x = F.x + rr(-F.r * 0.5, F.r * 0.5), z = F.z + rr(-F.r * 0.5, F.r * 0.5); if (heightAt(x, z) > 2) spawnEnemy('baer', x, z); }
}
const HIPPO_ISLE = { x: 0, z: 0, w: null, bow: 0 };
function buildLerna() {
  const [cx, cz] = ll(22.74, 37.5); let x = cx, z = cz, best = -1e9;
  for (let k = 0; k < 600; k++) { const tx = cx + rr(-180, 180), tz = cz + rr(-180, 180), h = heightAt(tx, tz); if (h < 2 || h > 40 || slopeAt(tx, tz) > 0.3) continue; let m = 1e9; for (const L of LOC_LIST) m = Math.min(m, Math.hypot(tx - L.x, tz - L.z) - L.r); for (const F of FORESTS.concat(typeof MYTH_FORESTS !== 'undefined' ? MYTH_FORESTS : [])) m = Math.min(m, Math.hypot(tx - F.x, tz - F.z) - (F.r || 60) - 20); if (roadDist(tx, tz) < 25) continue; if (m > best) { best = m; x = tx; z = tz; } }
  LERNA.x = x; LERNA.z = z;
  // Sumpf: dunkle Tümpel, tote Bäume, Nebelsteine
  const mud = lam(0x7a7a48), pond = new THREE.MeshPhongMaterial({ color: 0x3a5a48, specular: 0x667766, shininess: 60, transparent: true, opacity: 0.85 }), dead = lam(0x3a3024);
  for (let i = 0; i < 9; i++) { const px = x + rr(-26, 26), pz = z + rr(-26, 26), h = heightAt(px, pz); if (i % 2) { const pm = new THREE.Mesh(G.cyl, pond); pm.position.set(px, h + 0.06, pz); pm.scale.set(rr(5, 11), 0.05, rr(4, 9)); pm.rotation.y = rand() * 3; pm.receiveShadow = true; scene.add(pm); } else addStatic(G.cyl, mud, px, h + 0.02, pz, 0, rand() * 3, 0, rr(3, 6), 0.03, rr(3, 5)); for (let r2 = 0; r2 < 5; r2++) addStatic(G.cyl8, lam(0x6a7a3a), px + rr(-4, 4), h + 0.6, pz + rr(-4, 4), rr(-0.2, 0.2), 0, rr(-0.2, 0.2), 0.05, 1.2, 0.05); }
  for (let i = 0; i < 10; i++) { const px = x + rr(-34, 34), pz = z + rr(-34, 34), h = heightAt(px, pz); if (Math.hypot(px - x, pz - z) < 10) continue; addStatic(G.cyl8, dead, px, h + 2, pz, rr(-0.15, 0.15), 0, rr(-0.15, 0.15), 0.35, 4, 0.35); addStatic(G.cyl8, dead, px + 0.5, h + 3.4, pz, 0, 0, 0.9, 0.15, 1.8, 0.15); }
  reserve(x, z, 30);
  LERNA.e = spawnEnemy('hydra', x, z); LERNA.e.heads = 5;
  const [ix, iz] = [x + 30, z + 18];
  addNPC('Iolaos, Neffe des Herakles', ix, iz, { tunic: 0x7a4a2a, armor: 0x8a7a5a, beard: true, hair: 0x3a2a1a, weapon: 'staff', cape: 0x5a2a1a }, function () {
    if (S.hydraDead) { talk([{ who: this.name, text: 'Du hast die Hydra bezwungen – wie einst mein Onkel Herakles! Ganz Argos singt von dir.' }]); return; }
    if (S.torch) { talk([{ who: this.name, text: 'Du hast meine Fackel. Schlag der Hydra die Köpfe ab – das Feuer brennt die Wunden aus, sodass keine neuen nachwachsen!' }]); return; }
    talk([{ who: this.name, text: 'Dort im Sumpf lauert die Hydra! Für jeden Kopf, den man ihr abschlägt, wachsen zwei nach. Herakles und ich haben es so gemacht: Ich brenne die Wunden mit einer Fackel aus. Nimm sie!', opts: [{ label: 'Fackel nehmen', fn: () => { S.torch = true; save(); banner('Fackel des Iolaos', 'Abgeschlagene Hydra-Köpfe wachsen nicht mehr nach.'); sfx('quest'); } }, { label: 'Ich schaffe das ohne Feuer', fn: () => { } }] }]);
  });
  finalizeStatic();
  LOCS.lerna = { x, z, r: 30, name: 'Sumpf von Lerna', sub: 'Hort der Hydra', h: heightAt(x, z) };
  LOC_LIST.push(LOCS.lerna);
  // Interaktionen für Tiere
  interactables.push({ pos: () => { const w = nearestWild('pferd', 4.5); return w ? new V3(w.x, w.y, w.z) : new V3(1e9, 0, 1e9); }, r: 4.5, active: () => !!nearestWild('pferd', 4.5) && !WILD.some(w => w.taming), label: () => { const w = nearestWild('pferd', 4.5); return 'Zähmen: ' + (w ? HORSES[w.breed].name.replace('Gezähmtes ', '') : 'Wildpferd'); }, fn: startTame });
  interactables.push({ pos: () => { const w = HIPPO_ISLE.w; return w ? new V3(w.x, w.y, w.z) : new V3(1e9, 0, 1e9); }, r: 6, active: () => HIPPO_ISLE.w && !HIPPO_ISLE.w.gone && !player.gear.includes('hippogreif') && !(HIPPO_ISLE.bow > 0), label: 'Vor dem Hippogreif verbeugen', fn: bowToHippogriff });
}
const LERNA = { x: 0, z: 0, e: null };

const _wv = new V3();
function updateWildlife(dt) {
  const P = player.pos, t = clock.elapsedTime, fast = player.speedNow > 8 || player.mounted || player.atkAnim > 0;
  for (const w of WILD) {
    if (w.gone) continue;
    const d = Math.hypot(w.x - P.x, w.z - P.z);
    const vis = d < 260 && !curD; w.m.root.visible = vis; if (!vis) continue;
    if (w.kind === 'adler') {
      w.ph += dt * 0.35; const L = w.home; w.x = L[0] + Math.cos(w.ph) * w.r; w.z = L[1] + Math.sin(w.ph) * w.r;
      w.m.root.position.set(w.x, heightAt(w.x, w.z) * 0 + w.alt, w.z); w.m.root.rotation.set(0, w.ph + Math.PI, -0.35);
      const f = Math.sin(t * 2.2 + w.ph * 4) * 0.25 * (Math.sin(t * 0.3 + w.r) > 0.6 ? 1 : 0.15); w.m.wings[0].rotation.z = f; w.m.wings[1].rotation.z = -f; continue;
    }
    if (w.kind === 'hippogreif') { updateHippogriffWild(w, dt, d); continue; }
    // Flucht oder Grasen
    const scary = (w.kind === 'hirsch' && d < 18 && player.speedNow > 2.5) || (w.kind === 'pferd' && d < 16 && fast);
    if (scary && !w.taming) { w.state = 'flee'; w.flee = 4; }
    let sp = 0;
    if (w.state === 'flee') {
      w.flee -= dt; if (w.flee <= 0) w.state = 'graze';
      const a = Math.atan2(w.x - P.x, w.z - P.z); w.yaw = angLerp(w.yaw, a, Math.min(1, dt * 4)); sp = w.kind === 'hirsch' ? 13 : 15;
    } else {
      w.t -= dt;
      if (w.t <= 0) { w.t = rr(3, 8); w.walk = rand() < 0.45; if (w.walk) { const a = rand() * 6.28; w.tx = w.home[0] + Math.cos(a) * 20; w.tz = w.home[1] + Math.sin(a) * 20; if (w.kind === 'pferd' && rand() < 0.35) { if (w.water === undefined) { w.water = null; for (let r = 10; r < 80 && !w.water; r += 5) for (let b = 0; b < 6.28; b += 0.4) { const x = w.home[0] + Math.cos(b) * r, z = w.home[1] + Math.sin(b) * r; if (heightAt(x, z) < -0.3) { w.water = [x - Math.cos(b) * 3, z - Math.sin(b) * 3]; break; } } } if (w.water) { w.tx = w.water[0]; w.tz = w.water[1]; w.t = 14; } } } }
      if (w.taming) { w.walk = false; w.yaw = angLerp(w.yaw, Math.atan2(player.pos.x - w.x, player.pos.z - w.z), Math.min(1, dt * 2)); }
      if (w.walk && w.tx !== undefined) { const dx = w.tx - w.x, dz = w.tz - w.z, dd = Math.hypot(dx, dz); if (dd > 1) { w.yaw = angLerp(w.yaw, Math.atan2(dx, dz), Math.min(1, dt * 2)); sp = 1.6; } else w.walk = false; }
    }
    if (sp) { const nx = w.x + Math.sin(w.yaw) * sp * dt, nz = w.z + Math.cos(w.yaw) * sp * dt; if (heightAt(nx, nz) > 0.2 && Math.hypot(nx - w.home[0], nz - w.home[1]) < 90) { w.x = nx; w.z = nz; } else { w.yaw += 1.5; w.walk = false; } }
    w.y = groundAt(w.x, w.z); w.m.root.position.set(w.x, w.y, w.z); w.m.root.rotation.y = w.yaw;
    animateQuad(w.m, sp, dt);
    // Kopf beim Grasen senken (Pferde trinken / fressen)
    if (w.m.head) w.m.head.rotation.x = lerp(w.m.head.rotation.x, sp < 0.5 && !w.taming ? (w.kind === 'pferd' ? 2.9 : 0.9) : (w.kind === 'pferd' ? 2.05 : 0), Math.min(1, dt * 2));
    if (w.taming) { w.taming.t += dt; if (d > 5 || player.speedNow > 4) { w.taming = null; toast('Das Wildpferd ist unruhig geworden. Bleib ruhig und nah dran!'); } else if (w.taming.t > 4) tameDone(w); else if (Math.floor(w.taming.t * 2) !== w.taming.last) { w.taming.last = Math.floor(w.taming.t * 2); floatText(w.x, w.y + 3, w.z, '♥'.repeat(1 + Math.floor(w.taming.t)), '#ffb0c0'); } }
  }
}
function nearestWild(kind, r) { let b = null, bd = r; for (const w of WILD) { if (w.gone || w.kind !== kind) continue; const d = Math.hypot(w.x - player.pos.x, w.z - player.pos.z); if (d < bd) { bd = d; b = w; } } return b; }
function startTame() {
  const w = nearestWild('pferd', 4.5); if (!w) return;
  if (player.mounted) { toast('Steig zuerst ab – zu Fuß und langsam nähern!'); return; }
  w.taming = { t: 0, last: -1 }; w.state = 'graze'; toast('Ganz ruhig … bleib 4 Sekunden still neben dem Pferd.');
}
function tameDone(w) {
  w.taming = null; w.gone = true; w.m.root.visible = false; scene.remove(w.m.root);
  const k = w.breed; if (!player.horses.includes(k)) player.horses.push(k);
  banner('Gezähmt: ' + HORSES[k].name, k === 'wildpferd' ? 'Ein treues Wildpferd. Beim Stallmeister kannst du es reiten.' : 'Eine seltene Rasse! Sehr schnell und ausdauernd.'); sfx('quest');
  player.horse = k; setHorseModel(); save();
  setTimeout(() => { const x = w.home[0] + rr(-20, 20), z = w.home[1] + rr(-20, 20); if (heightAt(x, z) > 1) addWild('pferd', x, z, { breed: wildHorseBreed(false) }); }, 240000);
}
function updateHippogriffWild(w, dt, d) {
  if (player.gear.includes('hippogreif')) { w.gone = true; scene.remove(w.m.root); return; }
  const t = clock.elapsedTime, H = HIPPO_ISLE;
  if (d < 9 && player.speedNow > 5 && !w.trust) { w.fly = 3; if (!w.warned) { w.warned = 1; toast('Der Hippogreif ist stolz und scheu. Nähere dich langsam und verbeuge dich (E).'); } }
  if (w.fly > 0) { w.fly -= dt; const a = t * 0.8; w.x = H.x + Math.cos(a) * 20; w.z = H.z + Math.sin(a) * 14; w.y = lerp(w.y, groundAt(w.x, w.z) + 9, Math.min(1, dt * 2)); w.yaw = a + Math.PI / 2; const f = Math.sin(t * 7) * 0.7; w.m.wings[0].rotation.z = 0.3 + f; w.m.wings[1].rotation.z = -0.3 - f; animateQuad(w.m, 0, dt); }
  else { w.y = lerp(w.y, groundAt(w.x, w.z), Math.min(1, dt * 3)); w.m.wings[0].rotation.z = 0.9; w.m.wings[1].rotation.z = -0.9; if (d < 20) w.yaw = angLerp(w.yaw, Math.atan2(player.pos.x - w.x, player.pos.z - w.z), Math.min(1, dt * 2)); animateQuad(w.m, 0, dt); }
  w.m.root.position.set(w.x, w.y, w.z); w.m.root.rotation.y = w.yaw;
  if (H.bow > 0) { if (d > 6 || player.speedNow > 1.5) { H.bow = 0; hero.root.rotation.x = 0; toast('Du hast dich bewegt – der Hippogreif misstraut dir.'); } else { H.bow += dt; hero.root.rotation.x = 0.5; if (H.bow > 3.5) { H.bow = 0; hero.root.rotation.x = 0; w.trust = 1; w.gone = true; scene.remove(w.m.root); gainGear('hippogreif'); sfx('quest'); } } }
}
function bowToHippogriff() { const w = HIPPO_ISLE.w; if (!w || w.gone) return; if (w.fly > 0) { toast('Warte, bis er gelandet ist.'); return; } HIPPO_ISLE.bow = 0.01; toast('Du verbeugst dich tief … bleib ganz still.'); }
// Zuchtpferde beim Stallmeister
function breedHorses() {
  const own = player.horses.filter(k => !HORSES[k].chariot && !HORSES[k].siege);
  if (own.length < 2) { toast('Du brauchst mindestens zwei eigene Pferde zum Züchten.'); return; }
  if (S.foalAt) { toast('Es wird schon ein Fohlen erwartet.'); return; }
  if (!spend(300)) return;
  const best = own.reduce((a, k) => Math.max(a, HORSES[k].speed[1]), 0);
  S.foalAt = Date.now() + 180000; S.foalFast = best >= 48; save();
  toast('Deine Pferde werden gepaart. In 3 Minuten ist das Fohlen da!', 'gold');
}
function checkFoal() {
  if (!S.foalAt || Date.now() < S.foalAt) return;
  const k = S.foalFast ? 'hellasblut' : 'zuchtpferd'; S.foalAt = 0;
  if (!player.horses.includes(k)) player.horses.push(k);
  banner('Ein Fohlen ist geboren!', HORSES[k].name + ' – beim Stallmeister auswählbar.'); sfx('quest'); save();
}
function spawnEnemy(type, x, z, over) {
  let model;
  if (type === 'wolf') model = makeWolf(pick([0x6e6a64, 0x5a5550, 0x7d7468]));
  else if (type === 'bandit') model = makeHumanoid({ tunic: pick([0x3a2a1a, 0x4a3a2a, 0x2a2a2a]), hair: 0x1a1008, beard: true, weapon: 'sword', armor: 0x5a4a3a, veil: 0x3a2a1a });
  else if (type === 'guard') model = makeHumanoid({ tunic: 0x2a2a3a, armor: 0x8a7a5a, helmet: true, crest: 0x2a2a2a, shield: true, shieldCol: 0x6a5a3a, shieldEmblem: 0x2a2a2a, weapon: 'spear', greaves: true, pants: 0x1e1e26, scale: 1.12 });
  else if (type === 'soldat') model = makeHumanoid({ tunic: (over && over.col) || 0x8a1a1a, armor: 0x9a8a5a, helmet: true, crest: (over && over.col) || 0x8a1a1a, shield: true, shieldCol: 0xb98d3a, shieldEmblem: (over && over.col) || 0x8a1a1a, cape: (over && over.col) || 0x8a1a1a, weapon: 'spear', greaves: true, pants: 0x2a2a2a });
  else if (type === 'gigant') model = makeHumanoid({ skin: 0x8a7a6a, tunic: 0x5a4a3a, pants: 0x4a3a2a, armor: 0x6a6a5a, hair: 0x3a2a1a, beard: true, weapon: 'club', eyes: 0xffa040, scale: 3.0 });
  else if (type === 'typhon') model = makeHumanoid({ skin: 0x2a4a2a, tunic: 0x1a2a1a, pants: 0x1a2a1a, armor: 0x2a3a2a, hair: 0x1a3a1a, snakes: true, eyes: 0xff2010, cape: 0x111111, weapon: 'axe', scale: 3.6 });
  else if (type === 'athlet') model = makeHumanoid({ skin: 0xc98f5e, tunic: 0xc98f5e, pants: 0xf2ecdc, belt: 0xf2ecdc, beard: true, hair: 0x2a1a0e, wreath: true, scale: 1.1 });
  else if (type === 'satyr') model = makeHumanoid({ skin: 0xc99a6e, tunic: 0xc99a6e, pants: 0x5a3a22, hair: 0x3a2a1a, beard: true, horns: true, weapon: 'club' });
  else if (type === 'dryade') model = makeHumanoid({ skin: 0x7aa060, glow: 0x1a3a10, tunic: 0x4a7a3a, pants: 0x3a6a2a, hair: 0x2a6a1a, wreath: true, eyes: 0xb0ff80, weapon: 'staff' });
  else if (type === 'eber') model = makeBoar(0x4a3424, false);
  else if (type === 'ares') model = makeHumanoid({ skin: 0xc08060, tunic: 0x6a0a0a, armor: 0x8a1a10, helmet: true, helmetCol: 0x8a1a10, crest: 0x1a1a1a, shield: true, shieldCol: 0x6a0a0a, shieldEmblem: 0xe8c46a, weapon: 'spear', cape: 0x3a0505, greaves: true, eyes: 0xff4020, glow: 0x300808, scale: 1.7 });
  else if (type === 'chimaera') { model = makeChimera(); model.root.scale.setScalar(1.3); }
  else if (type === 'apollon') model = makeHumanoid({ skin: 0xf0d0a0, tunic: 0xfff0c0, armor: 0xe8c46a, hair: 0xffd060, wreath: true, weapon: 'fireSword', cape: 0xffd040, glow: 0x5a4010, eyes: 0xffffa0, scale: 1.7 });
  else if (type === 'greif') { model = makeHippogriff(0xc8a050); model.root.scale.setScalar(1.5); }
  else if (type === 'kronos') model = makeHumanoid({ skin: 0x7a6a5a, tunic: 0x2a2a30, armor: 0x3a3440, hair: 0x9a9a9a, beard: true, beardCol: 0xcfcfcf, cape: 0x101014, weapon: 'axe', eyes: 0xffa020, glow: 0x100808, scale: 3.6 });
  else if (type === 'argos') model = makeHumanoid({ skin: 0x9a8a6a, tunic: 0x4a3a2a, pants: 0x3a2a1a, hair: 0x2a1a0e, cyclops: true, eyes: 0x40c0ff, weapon: 'club', scale: 3.2 });
  else if (type === 'atlas') model = makeHumanoid({ skin: 0x8a6a4a, tunic: 0x5a4a3a, armor: 0x7a6a5a, hair: 0x4a3a2a, beard: true, weapon: 'hammer', eyes: 0xffd040, scale: 3.9 });
  else if (type === 'goettersoldat') model = makeHumanoid({ tunic: 0xf2ecdc, armor: 0xe8c46a, helmet: true, helmetCol: 0xe8c46a, crest: 0xffffff, shield: true, shieldCol: 0xe8c46a, shieldEmblem: 0xffffff, weapon: 'spear', greaves: true, glow: 0x201808, scale: 1.15 });
  else if (type === 'sturmgeist') model = makeHumanoid({ skin: 0x9ab0d0, tunic: 0x5a6a8a, pants: 0x4a5a7a, veil: 0x8a9ab8, eyes: 0xd0f0ff, glow: 0x1a2a4a, weapon: 'keraunos' });
  else if (type === 'titanwaechter') model = makeHumanoid({ skin: 0xb98d3a, tunic: 0xa07a30, armor: 0xc99a42, helmet: true, crest: 0xb98d3a, weapon: 'hammer', eyes: 0xff8a30, scale: 2.2 });
  else if (type === 'phoenix') { model = makeEagle(); model.root.traverse(o => { if (o.isMesh) o.material = lam(0xff6a20, 0xc03000); }); model.root.scale.setScalar(1.6); }
  else if (type === 'pirat') model = makeHumanoid({ tunic: pick([0x6a1a1a, 0x2a2a3a, 0x5a4a2a, 0x1a3a4a]), veil: pick([0x9a1a1a, 0x1a1a1a, 0xd8d0b8]), beard: rand() < 0.7, pants: 0x2a2018, weapon: pick(['sword', 'axe', 'dagger']) });
  else if (type === 'piratenkapitaen') model = makeHumanoid({ tunic: 0x1a1a1a, armor: 0x5a2a1a, cape: 0x8a1010, veil: 0x111111, beard: true, beardCol: 0x1a1008, weapon: 'longsword', scale: 1.15 });
  else if (type === 'baer') model = makeBear(pick([0x5a3a22, 0x4a2e1a, 0x6a4a2e]));
  else if (type === 'hydra') model = makeHydra();
  else if (type === 'eber_boss') model = makeBoar(0x3a2418, true);
  else if (type === 'loewe') model = makeLion();
  else if (type === 'kopfgeld') model = makeHumanoid({ tunic: 0x2a1a1a, armor: 0x4a3a2a, helmet: true, helmetCol: 0x3a3a3a, crest: 0x111111, weapon: 'axe', cape: 0x3a0a0a, beard: true, pants: 0x1a1a1a, scale: 1.15 });
  else if (type === 'jaeger') model = makeHumanoid({ tunic: 0x2a3a6a, armor: 0x9a8a5a, helmet: true, crest: 0x2a3a6a, shield: true, shieldEmblem: 0x2a3a6a, weapon: 'spear', cape: 0x2a3a6a, greaves: true, pants: 0x1a1a2a });
  else if (type === 'skelett') model = makeHumanoid({ skin: 0xe6dfc8, tunic: 0xd8d0b8, pants: 0xcfc6ac, hair: 0xe6dfc8, belt: 0x6a5a4a, weapon: 'sword', eyes: 0x101010, shield: rand() < 0.5, shieldCol: 0x6a5a4a });
  else if (type === 'schatten') model = makeHumanoid({ skin: 0x1a1a26, tunic: 0x14141c, pants: 0x101018, hair: 0x0a0a10, veil: 0x14141c, weapon: 'sword', eyes: 0x60ffd0 });
  else if (type === 'feuergeist') model = makeHumanoid({ skin: 0xff6a20, glow: 0xb02a00, tunic: 0x3a1a10, pants: 0x2a1008, hair: 0xffb040, weapon: 'fireSword', eyes: 0xffff80 });
  else if (type === 'triton') model = makeHumanoid({ skin: 0x4a8a8a, tunic: 0x2a5a6a, pants: 0x1a4a5a, hair: 0x1a3a3a, beard: true, weapon: 'trident' });
  else if (type === 'schlangenkrieger') model = makeHumanoid({ skin: 0x6a8a4a, armor: 0x4a5a3a, tunic: 0x3a4a2a, pants: 0x2a3a1a, helmet: true, crest: 0x2a4a1a, weapon: 'sword', shield: true, shieldCol: 0x4a5a3a, eyes: 0xffd000 });
  else if (type === 'zentaur') model = makeCentaur({ tunic: 0x5a3a2a, hair: 0x2a1a0e, beard: true, weapon: 'spear', body: pick([0x5a3a22, 0x7a5230, 0x3a2a1a]) });
  else if (type === 'harpyie') model = makeHarpy();
  else if (type === 'zyklop') model = makeHumanoid({ skin: 0x9a8a6a, tunic: 0x5a4a3a, pants: 0x4a3a2a, hair: 0x3a2a1a, cyclops: true, beard: true, weapon: 'club', scale: 2.4 });
  else if (type === 'kerberos') { model = makeWolf(0x1e1818, 3); model.root.scale.setScalar(3.2); }
  else if (type === 'talos') model = makeHumanoid({ skin: 0xb98d3a, tunic: 0xa07a30, pants: 0x8a6a2a, armor: 0xc99a42, hair: 0xb98d3a, helmet: true, crest: 0xb98d3a, weapon: 'sword', eyes: 0xff6a20, scale: 2.8 });
  else if (type === 'skylla') model = makeSkylla();
  else if (type === 'medusa') model = makeHumanoid({ skin: 0x7aa06a, tunic: 0x4a2a5a, pants: 0x3a2a4a, hair: 0x2a5a1a, snakes: true, eyes: 0xffee40, weapon: 'sword', scale: 1.1 });
  else model = makeHumanoid({ skin: 0x5a3b25, tunic: 0x2a1a10, belt: 0xb98d3a, weapon: 'axe', bull: true, scale: 1.75, hair: 0x2a1a10 });
  scene.add(model.root);
  const def = over ? Object.assign({}, EDEF[type], over) : EDEF[type];
  const e = { type, def, m: model, baseScale: model.root.scale.x, x, z, home: [x, z], hp: def.hp, maxHp: def.hp, state: 'idle', cd: 0, wind: 0, wt: rr(0, 4), tx: x, tz: z, yaw: rand() * 6.28, dead: false, respawn: 0, flashT: 0, atkAnim: 0, chargeT: 0, chargeCd: 4, speedNow: 0, y: groundAt(x, z), deadT: 0 };
  model.root.position.set(x, e.y, z);
  enemies.push(e);
  return e;
}
function buildEnemies() {
  for (const F of FORESTS) {
    if (F.myth) continue;
    const n = 4;
    for (let i = 0; i < n; i++) { let x, z, t = 0; do { x = F.x + rr(-F.r * 0.6, F.r * 0.6); z = F.z + rr(-F.r * 0.6, F.r * 0.6); t++; } while (t < 30 && heightAt(x, z) < 1.5); spawnEnemy('wolf', x, z); }
  }
  const B = LOCS.banditen;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; spawnEnemy('bandit', B.x + Math.cos(a) * 6, B.z + Math.sin(a) * 6); }
  for (const [a, b2, t] of [['korinth', 'olympia', 0.4], ['korinth', 'olympia', 0.42], ['athen', 'theben', 0.55], ['athen', 'theben', 0.57], ['argos', 'sparta', 0.5]]) { const A = LOCS[a], B = LOCS[b2]; spawnEnemy('bandit', lerp(A.x, B.x, t) + rr(-8, 8), lerp(A.z, B.z, t) + rr(-8, 8)); }
  spawnEnemy('minotaur', SPOTS.mazeCenter[0], SPOTS.mazeCenter[1]);
  RUINS.forEach((r, i) => { r.guards.forEach(([gx, gz], k) => { const e = spawnEnemy(r.kind === 'old' ? 'skelett' : r.kind === 'forest' ? r.guardTypes[k] : 'guard', gx, gz); e.ruin = i; }); });
}
function hurtPlayer(dmg, from) {
  if (player.dead || player.adminFly || INV || (EV && EV.lock)) return;
  if (player.godMode && NET.account && NET.account.admin) { floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, 'Unsterblich', '#ffe9b0'); return; }
  if ((player.iframe || 0) > clock.elapsedTime) { floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, 'Ausgewichen!', '#c8f0ff'); return; }
  if (player.blocking) {
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const dx = from.x - player.pos.x, dz = from.z - player.pos.z, d = Math.hypot(dx, dz) || 1;
    if ((dx * fx + dz * fz) / d > -0.1) {
      if (clock.elapsedTime - (player.blockStart || 0) < 0.35 || curShield() === 'aigis') {
        sfx('block'); floatText(player.pos.x, player.pos.y + 2.6, player.pos.z, 'Parade!', '#ffd24a', true);
        if (from.def && !from.def.boss) { from.stunT = 1.5; floatText(from.x, from.y + 2.6, from.z, 'Betäubt', '#9ad0ff'); }
        return;
      }
      if (player.stamina < 5) { dmg *= 0.6; floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, 'Schild durchbrochen!', '#ff9a7a'); }
      else { dmg *= Math.max(0.02, (player.relics.includes('athene') ? 0.05 : (SHIELDS[curShield()].mult || 0.35)) - 0.03 * upLvl('shield')); sfx('block'); floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, 'Geblockt', '#e8c46a'); player.stamina = Math.max(0, player.stamina - 10 * (1 - 0.12 * upLvl('shield'))); }
    }
  }
  if (player.hasArmor) dmg *= 0.85;
  if (player.relics.includes('achilles')) dmg *= 0.8;
  if (player.gear.includes('hadeshelm')) dmg *= 0.7;
  if (player.gear.includes('aigis')) dmg *= 0.6;
  if (player.gear.includes('atlasguertel')) dmg *= 0.75;
  if (player.form === 'titan') dmg *= 0.5;
  dmg *= 1 - ARMORS[player.aTier || 0].red;
  dmg = Math.round(dmg);
  if (OLY && OLY.ev === 'ringen' && player.hp - dmg < player.maxHp * 0.1) { player.hp = player.maxHp * 0.5; olyCleanup(); banner('Pankration verloren', 'Der Champion war heute stärker. Versuch es noch einmal!'); return; }
  player.hp -= dmg; player.lastHurt = clock.elapsedTime;
  if (from && from.x !== undefined && player.vel && !player.mounted) { const kx = player.pos.x - from.x, kz = player.pos.z - from.z, kd = Math.hypot(kx, kz) || 1, imp = Math.min(9, 2 + dmg * 0.12); player.vel.x += kx / kd * imp; player.vel.z += kz / kd * imp; }
  $('damageFlash').style.opacity = 1; setTimeout(() => $('damageFlash').style.opacity = 0, 120);
  sfx('hurt');
  if (player.hp <= 0) die();
}
function die() {
  player.hp = 0; player.dead = true; race = null;
  if (player.mounted) dismount();
  const inRealm = player.realm, T0 = trialState();
  banner('Du bist gefallen', inRealm ? (T0.done ? 'Die Götter tragen dich zurück zum Tor des Olymp …' : 'Zeus holt dich zurück in den Wolkentempel – versuch es noch einmal!') : 'Hermes geleitet dich zurück nach Athen …');
  setTimeout(() => fadeTo(() => {
    const lost = Math.floor(player.money * 0.2); player.money -= lost;
    curD = null; player.flying = false; player.sailing = false; player.stoned = 0; setWanted(Math.floor((player.wanted || 0) / 2));
    if (inRealm) { if (TRIAL_FIGHT) { removeEnemy(TRIAL_FIGHT); TRIAL_FIGHT = null; T0.fighting = false; } const sp = T0.done ? [REALM.X, REALM.Z + 20] : [REALM.CT[0], REALM.CT[1] + 28]; player.pos.set(sp[0], REALM.Y + 0.5, sp[1]); REALM.safe = sp; }
    else player.pos.set(SPOTS.respawn[0], groundAt(SPOTS.respawn[0], SPOTS.respawn[1]) + 0.5, SPOTS.respawn[1]);
    player.hp = player.maxHp; player.dead = false; player.vy = 0;
    for (const e of enemies) if (!e.dead) { e.state = 'idle'; e.hp = e.maxHp; }
    if (lost) toast('-' + lost + ' Drachmen verloren');
  }), 1800);
}
function damageEnemy(e, dmg, crit = false) {
  e.hp -= dmg; e.flashT = 0.15; e.state = 'chase';
  if (e.type === 'hydra') hydraHit(e, dmg);
  if (e.type === 'gigant' && e.gi !== undefined) { S.gigHp = S.gigHp || []; S.gigHp[e.gi] = Math.max(1, Math.round(e.hp)); }
  if (!e.def.boss && !e.def.bossLike && !e.def.charge && (e.def.hitR || 0.3) < 1 && e.x !== undefined) { const kx = e.x - player.pos.x, kz = e.z - player.pos.z, kd = Math.hypot(kx, kz) || 1; e.kb = { x: kx / kd * Math.min(10, 3 + dmg * 0.05), z: kz / kd * Math.min(10, 3 + dmg * 0.05), t: 0.18 }; }
  floatText(e.x, e.y + (e.def.top || (e.type === 'wolf' ? 1.7 : 2.4)), e.z, String(Math.round(dmg)) + (crit ? '!' : ''), crit ? '#ffd24a' : '#ffffff', crit);
  sfx('hit');
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (!e.adminSpawn) { const ai = ARMORS.findIndex(a => a.drop === e.type); if (ai >= 0 && !ownArmors().includes(ai)) setTimeout(() => gainArmor(ai), 2200); }
  if (!e.adminSpawn) { const wi = WEAPONS.findIndex(w => w.drop === e.type); if (wi >= 0 && !ownWeapons().includes(wi)) setTimeout(() => gainWeapon(wi), 6500); }
  if (e.sq) { S.sqKill = S.sqKill || {}; S.sqKill[e.sq] = true; }
  if (e.isBountyBoss && S.bounty && S.bounty.contract) { S.contractN = (S.contractN || 0) + 1; setTimeout(() => toast('Auftrag erfüllt! Kehre zur Schattengilde zurück.', 'gold'), 1500); }
  if (e.trial) trialBossKilled(e);
  if (e.adminSpawn) { }
  else if (e.ladon) { setTimeout(() => gainGear('ladonschuppe'), 600); }
  else if (e.type === 'hydra') { S.hydraDead = true; setTimeout(() => gainGear('hydragift'), 600); }
  if (e.type === 'argos' && !e.adminSpawn) setTimeout(() => gainGear('argosauge'), 600);
  if (e.type === 'atlas' && !e.adminSpawn) { setTimeout(() => gainGear('atlasguertel'), 600); setTimeout(() => gainGear('titanform'), 3200); }
  setTimeout(checkLegends, 100);
  e.dead = true; e.deadT = 0; e.respawn = 100;
  if (e.site && !isMine(townsState()[e.site]) && !isMember(townsState()[e.site])) { player.crimeKills = (player.crimeKills || 0) + 1; if (player.crimeKills % 2 === 0) addCrime(1); }
  if (e.def.hunter) { player.hunterKills = (player.hunterKills || 0) + 1; if (player.hunterKills % 3 === 0) addCrime(1); setTimeout(() => removeEnemy(e), 6000); }
  if (OLY && e === OLY.foe) { const hpf = player.hp / player.maxHp; OLY.foe = null; olyCleanup(); olyResult('ringen', hpf, 'Sieg mit ' + Math.round(hpf * 100) + ' % Leben'); }
  if (e.isBountyBoss && S.bounty) { const rw = S.bounty.reward; banner('Kopfgeld kassiert!', e.def.name + ' ist erledigt – ' + rw + ' Drachmen'); addMoney(rw); S.bounty = null; updateQuestText(); save(); }
  const [a, b] = e.def.money; const m = Math.round(rr(a, b));
  if (m > 0) { player.money += m; floatText(e.x, e.y + 1.5, e.z, '+' + m + ' Dr', '#e8c46a'); sfx('coin'); }
  if (e.type === 'wolf' && S.stage === 4) { S.wolves++; updateQuestText(); if (S.wolves >= 5) { toast('Genug Wölfe besiegt! Zurück zur Pythia.', 'gold'); setStage(5); } }
  if (e.type === 'bandit' && S.stage === 7 && Math.hypot(e.home[0] - LOCS.banditen.x, e.home[1] - LOCS.banditen.z) < 40) { S.bandits++; updateQuestText(); if (S.bandits >= 4) { toast('Das Lager ist befreit! Zurück zu Leonidas.', 'gold'); setStage(8); } }
  if (e.type === 'minotaur' && !e.adminSpawn) { banner('DER MINOTAUROS IST BESIEGT', 'Kehre nach Athen zurück, Held!'); if (S.stage === 10) setStage(11); S.minoDead = true; save(); }
  if (e.type === 'gigant' && S.zeus === 2) { if (S.gigHp && e.gi !== undefined) { S.gigHp.splice(e.gi, 1); enemies.forEach(o => { if (o.type === 'gigant' && o.gi > e.gi) o.gi--; }); } S.zeusKills = (S.zeusKills || 0) + 1; updateZeusText(); toast('Gigant gefallen (' + S.zeusKills + '/3)', 'gold'); if (S.zeusKills >= 3) setZeus(3); else save(); }
  if (e.type === 'typhon' && S.zeus === 5) setTimeout(() => setZeus(6), 4500);
  noteLegend(e.type);
  if (e.def.boss && e.key) { banner(e.def.name + ' ist besiegt!', 'Öffne den Schatz am Ende der Halle.'); if (!S.bossDead.includes(e.key)) S.bossDead.push(e.key); sfx('quest'); save(); }
}
function updateEnemy(e, dt) {
  if (e.type === 'hydra' && !e.dead) updateHydra(e, dt);
  const P = player.pos;
  let tgtAlly = null;
  if (allies.length && !e.dead && e.state === 'chase') { let best = Math.hypot(P.x - e.x, P.z - e.z); for (const a of allies) { const da = Math.hypot(a.x - e.x, a.z - e.z); if (da < best - 1 && da < 25) { best = da; tgtAlly = a; } } }
  const dx = (tgtAlly ? tgtAlly.x : P.x) - e.x, dz = (tgtAlly ? tgtAlly.z : P.z) - e.z, d = Math.hypot(dx, dz);
  if (d > 320) { e.m.root.visible = false; if (e.dead) { e.respawn -= dt; if (e.respawn <= 0 && canRevive(e)) revive(e); } return; }
  e.m.root.visible = true;
  if (e.kb && e.kb.t > 0 && !e.dead && !e.fly) { e.kb.t -= dt; const ox = e.x, oz = e.z; e.x += e.kb.x * dt; e.z += e.kb.z * dt; if (e.realm && groundAt(e.x, e.z) < REALM.Y - 3) { e.x = ox; e.z = oz; } }
  if (e.dead) {
    e.deadT += dt;
    e.m.root.rotation.z = Math.min(Math.PI / 2, e.deadT * 4) * (e.type === 'wolf' ? 1 : 1);
    e.m.root.position.y = e.y - Math.max(0, e.deadT - 2) * 0.5;
    if (e.deadT > 6) e.m.root.visible = false;
    e.respawn -= dt;
    if (e.respawn <= 0 && d > 120 && canRevive(e)) revive(e);
    return;
  }
  const D = e.def;
  let mvx = 0, mvz = 0, spd = 0;
  e.cd -= dt; e.atkAnim = Math.max(0, e.atkAnim - dt * 2.5);
  if (e.stoned > 0) { e.stoned -= dt; e.state = 'chase'; e.m.root.position.set(e.x, e.y, e.z); return; }
  if (e.stunT > 0) { e.stunT -= dt; e.state = 'chase'; e.m.root.rotation.z = Math.sin(clock.elapsedTime * 20) * 0.08; return; }
  if (e.state === 'idle') {
    e.wt -= dt;
    if (e.wt <= 0) { e.wt = rr(3, 8); const a = rand() * 6.28, r = rand() * (D.charge || D.boss ? 5 : 14); e.tx = e.home[0] + Math.cos(a) * r; e.tz = e.home[1] + Math.sin(a) * r; }
    const tx = e.tx - e.x, tz = e.tz - e.z, td = Math.hypot(tx, tz);
    if (td > 0.8) { mvx = tx / td; mvz = tz / td; spd = D.speed * 0.3; }
    const homeD = Math.hypot(e.x - e.home[0], e.z - e.home[1]);
    if (d < D.aggro * (ARMORS[player.aTier || 0].shadow ? 0.5 : 1) && !player.dead && !player.flying && !player.adminFly && !player.bird && !player.sailing && !(player.swimming && !D.fly) && homeD < 90 && Math.abs(P.y - e.y) < 12) e.state = 'chase';
  } else if (e.state === 'chase') {
    const homeD = Math.hypot(e.x - e.home[0], e.z - e.home[1]);
    if (player.dead || player.flying || player.adminFly || player.bird || player.sailing || d > D.aggro * 2.5 || homeD > (D.hunter ? 1e9 : D.boss ? 40 : e.type === 'gigant' ? 70 : D.charge ? 30 : 110)) { e.state = 'idle'; e.tx = e.home[0]; e.tz = e.home[1]; if (e.type !== 'gigant') e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.5); }
    else {
      if (D.charge) {
        e.chargeCd -= dt;
        if (e.chargeT > 0) { e.chargeT -= dt; mvx = Math.sin(e.yaw); mvz = Math.cos(e.yaw); spd = 17; if (d < 2.6 && !e.chargeHit) { e.chargeHit = true; if (tgtAlly) hurtAlly(tgtAlly, D.dmg * 1.2); else hurtPlayer(D.dmg * 1.2, e); player.knock = { x: mvx * 18, z: mvz * 18, t: 0.25 }; } }
        else if (e.chargeCd <= 0 && d > 7 && d < 20) { e.chargeT = 1.0; e.chargeCd = 6; e.chargeHit = false; e.yaw = Math.atan2(dx, dz); floatText(e.x, e.y + (D.top || 4) + 0.3, e.z, 'BRÜLL!', '#ff7050', true); }
      }
      if (D.storm) {
        e.stormCd = (e.stormCd ?? 4) - dt; e.summonCd = (e.summonCd ?? 15) - dt;
        if (e.stormCd <= 0 && d < 45) { e.stormCd = e.hp < e.maxHp * 0.4 ? 3.5 : 5.5; stormStrike(e); }
        if (e.summonCd <= 0) { e.summonCd = 22; for (let k = 0; k < 2; k++) { const h = spawnEnemy('harpyie', e.x + rr(-6, 6), e.z + rr(-6, 6)); h.dungeon = e.dungeon; h.state = 'chase'; } floatText(e.x, e.y + 10, e.z, 'Kommt, meine Kinder!', '#ff9a7a', true); }
      }
      if (D.gaze) {
        e.gazeCd = (e.gazeCd ?? 5) - dt;
        if (e.gazeT > 0) {
          e.gazeT -= dt;
          if (e.gazeT <= 0) {
            const cf = new V3(); camera.getWorldDirection(cf);
            const tv = new V3(e.x - camera.position.x, e.y + 2 - camera.position.y, e.z - camera.position.z).normalize();
            if (cf.dot(tv) > 0.5) { player.stoned = 2.5; hurtPlayer(14, e); floatText(P.x, P.y + 2.6, P.z, 'Versteinert!', '#c8c8c0', true); }
            else floatText(P.x, P.y + 2.6, P.z, 'Ausgewichen!', '#b0ff60');
          }
        } else if (e.gazeCd <= 0 && d < 28) { e.gazeCd = 7; e.gazeT = 1.4; floatText(e.x, e.y + 3.4, e.z, 'SCHAU WEG!', '#b0ff60', true); }
      }
      if (e.chargeT <= 0 && !(e.gazeT > 0)) {
        e.yaw = angLerp(e.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
        if (d > D.range * 0.85) { mvx = dx / d; mvz = dz / d; spd = D.speed; }
        else if (e.cd <= 0 && e.wind <= 0) { e.wind = 0.42; e.atkAnim = 1; }
        if (e.wind > 0) { e.wind -= dt; spd *= 0.3; if (e.wind <= 0) { e.cd = D.cd; if (d < D.range * 1.35) { if (tgtAlly && allies.includes(tgtAlly)) hurtAlly(tgtAlly, D.dmg * rr(0.85, 1.15)); else hurtPlayer(D.dmg * rr(0.85, 1.15), e); } } }
      }
    }
  }
  if (spd > 0) {
    const ox = e.x, oz = e.z;
    const nx = e.x + mvx * spd * dt, nz = e.z + mvz * spd * dt;
    if (e.realm ? groundAt(nx, nz) > REALM.Y - 3 : (D.fly || groundAt(nx, nz) > -0.6)) {
      const p = { x: nx, z: nz }; resolveCollisions(p, D.r); e.x = p.x; e.z = p.z;
    }
    if (e.state === 'idle') e.yaw = angLerp(e.yaw, Math.atan2(mvx, mvz), Math.min(1, dt * 5));
    e.speedNow = Math.hypot(e.x - ox, e.z - oz) / dt;
  } else e.speedNow = 0;
  e.y = (e.realm ? Math.max(groundAt(e.x, e.z), REALM.Y) : Math.max(groundAt(e.x, e.z), D.fly ? 0 : -99)) + (D.fly ? 2.2 + Math.sin(clock.elapsedTime * 2 + e.x) * 0.4 - (e.wind > 0 ? 1.2 : 0) : 0);
  const r = e.m.root; r.position.set(e.x, e.y, e.z); r.rotation.y = e.yaw;
  const fs = e.flashT > 0 ? 1.12 : 1; e.flashT -= dt;
  r.scale.setScalar(e.baseScale * fs); r.rotation.z = 0;
  const m = e.m, t = clock.elapsedTime;
  if (m.centaur) { animateQuad(m, e.speedNow, dt); if (e.atkAnim > 0) { const k = 1 - e.atkAnim; m.armR.rotation.x = k < 0.35 ? lerp(-0.3, -2.7, k / 0.35) : lerp(-2.7, -0.4, (k - 0.35) / 0.65); } else m.armR.rotation.x = -0.5; }
  else if (m.wings) { const f = Math.sin(t * 12 + e.x) * 0.7; m.wings[0].rotation.z = f; m.wings[1].rotation.z = -f; }
  else if (m.necks && m.jaws) m.necks.forEach((n, i) => { const strike = e.atkAnim > 0 && i % 3 === Math.floor(t) % 3 ? Math.sin(e.atkAnim * Math.PI) : 0; n.rotation.x = Math.sin(t * 1.1 + i * 0.9) * 0.12 + strike * 0.55; n.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.1; n.rotation.y = Math.sin(t * 0.6 + i) * 0.12; m.jaws[i].rotation.x = 0.15 + Math.max(0, Math.sin(t * 1.7 + i * 2.3)) * 0.35 + strike * 0.6; });
  else if (m.necks) m.necks.forEach((n, i) => { n.rotation.x = Math.sin(t * 1.5 + i) * 0.25 + (e.atkAnim > 0 ? Math.sin(e.atkAnim * Math.PI) * 0.9 : 0); n.rotation.z = Math.cos(t * 1.2 + i * 2) * 0.2; });
  else if (m.legs) { animateQuad(m, e.speedNow, dt); for (const h of (m.heads || [m.head])) h.rotation.x = e.atkAnim > 0 ? -Math.sin(e.atkAnim * Math.PI) * 0.6 : 0; }
  else animateHumanoid(m, e.speedNow, dt, { attack: e.atkAnim });
}
function canRevive(e) { return !e.ev && !e.adminSpawn && !e.arena && !e.trial && !e.raid && !e.sq && !e.boarding && !e.cursed && e.type !== 'minotaur' && e.type !== 'gigant' && !e.def.boss && !e.def.hunter && !e.bountyOf && !(e.site && isMine(townsState()[e.site])) && !(e.ruin !== undefined && RUINS[e.ruin].chest.opened); }
function revive(e) { e.dead = false; e.hp = e.maxHp; e.x = e.home[0]; e.z = e.home[1]; e.state = 'idle'; e.m.root.rotation.z = 0; e.m.root.visible = true; }

// ---------- Spieler-Angriffe ----------
function playerAttack() {
  if (sirenTap()) return;
  if (player.sailing && !dialog && !heroOpen && !player.dead) { shipFire(); return; }
  if (dialog || heroOpen || player.dead || (player.swimming && !player.gear.includes('poseidon') && !player.bird && player.form !== 'siren') || player.stoned > 0 || player.sailing) return;
  if (OLY && OLY.ev === 'speer') { throwJavelin(); return; }
  if (player.mounted && HORSES[player.horse].siege) { siegeFire(); return; }
  if (player.blocking) { shieldBash(); return; }
  if (player.bird) { throwBlitz(true); return; }
  if (player.form === 'siren') { sirenSong(); return; }
  if (player.form === 'drache') { dragonBreath(); return; }
  if (player.blitzMode) { blitzStrike(); return; }
  if (player.bowMode) { shootArrow(); return; }
  if (player.javMode) { throwSpearJ(); return; }
  if (player.atkCd > 0) return;
  const WPN = WEAPONS[player.wTier || 0];
  player.atkCd = WPN.cd || 0.55; player.atkAnim = 1;
  let fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  const reach = (player.form === 'titan' ? 7 : player.form === 'centaur' ? 4.2 : player.mounted ? (HORSES[player.horse].war ? 4.6 : 3.8) : (WPN.reach || 3.0)) + (player.gear.includes('poseidon') ? 1.2 : 0);
  // Sanftes Auto-Zielen: nächsten Gegner im weiten Kegel vor der Kamera anvisieren
  let tgt = null, best = 1e9;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.pos.x, dz = e.z - player.pos.z, d = Math.hypot(dx, dz);
    const er = e.def.hitR || 0.3;
    if (d < reach + er + 1.2 && (d < 1 || (dx * fx + dz * fz) / d > -0.15) && d < best) { best = d; tgt = e; }
  }
  if (tgt) { const d = Math.hypot(tgt.x - player.pos.x, tgt.z - player.pos.z) || 1; fx = (tgt.x - player.pos.x) / d; fz = (tgt.z - player.pos.z) / d; }
  player.yaw = Math.atan2(fx, fz);
  sfx('swing');
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.pos.x, dz = e.z - player.pos.z, d = Math.hypot(dx, dz);
    const er = e.def.hitR || 0.3;
    if (d < reach + er && player.pos.y > e.y - (player.flying ? 6 : 3.5) && player.pos.y < e.y + Math.max(player.flying ? 6 : 3.5, (e.def.top || 2) * 0.8) && (d < 1 || (dx * fx + dz * fz) / d > 0.4)) {
      const crit = rand() < 0.15;
      damageEnemy(e, playerDamage() * rr(0.85, 1.15) * (crit ? 2 : 1) * (player.form === 'centaur' ? 1.3 : 1), crit);
      if (WPN.knock && !e.dead && !e.def.boss) { e.stunT = 1.2; floatText(e.x, e.y + 2.6, e.z, 'Umgeworfen!', '#9ad0ff'); }
      if (!e.dead && !e.def.charge && !e.def.boss) { const k = (WPN.knock ? 3.5 : 1.2) / (d || 1); const p = { x: e.x + dx * k, z: e.z + dz * k }; if (e.def.fly || groundAt(p.x, p.z) > -0.5) { resolveCollisions(p, e.def.r); e.x = p.x; e.z = p.z; } }
    }
  }
}
let flash = 0;
function zeusBolt() {
  if (!player.blessed) { toast('Du hast den Segen des Zeus noch nicht.'); return; }
  if (player.zapCd > 0) { toast('Der Blitz lädt noch … (' + Math.ceil(player.zapCd) + ' s)'); return; }
  const targets = enemies.filter(e => !e.dead && Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 30);
  player.zapCd = 9; flash = 1; sfx('zap');
  if (!targets.length) { makeBolt(player.pos.x - Math.sin(camYaw) * 12, player.pos.z - Math.cos(camYaw) * 12); return; }
  for (const e of targets) { makeBolt(e.x, e.z); damageEnemy(e, 85 + player.dmg, false); }
}
function makeBolt(x, z) {
  const y0 = groundAt(x, z); const pts = []; let px = x, pz = z;
  for (let i = 0; i <= 12; i++) { pts.push(new V3(px, y0 + 60 - i * 5, pz)); px = x + rr(-2.5, 2.5) * (12 - i) / 12; pz = z + rr(-2.5, 2.5) * (12 - i) / 12; }
  pts[pts.length - 1].set(x, y0, z);
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xcfe8ff, transparent: true, fog: false }));
  scene.add(line); bolts.push({ line, t: 0.35 });
  const glow = new THREE.PointLight(0x9fd0ff, 60, 40, 2); glow.position.set(x, y0 + 3, z); scene.add(glow); bolts.push({ line: glow, t: 0.35 });
}

// ---------- Pferd ----------
function mount() {
  if (player.form) { toast('Verwandle dich zuerst zurück.'); return; }
  if (curD) { toast('Hier unten kann dein Pferd nicht hin.'); return; }
  if (player.flying || player.sailing) return;
  if (player.swimming || (race && !race.mount)) { toast(race ? 'Beim Wettlauf kein Pferd!' : 'Im Wasser kann dein Pferd nicht kommen.'); return; }
  player.mounted = true; horse.root.visible = true; toast('Dein Pferd ist da. (R zum Absteigen)'); sfx('coin');
}
function dismount() { player.mounted = false; horse.root.visible = false; }
function refreshHeroLook() {
  const p = hero.root.position.clone(), r = hero.root.rotation.y;
  scene.remove(hero.root);
  hero = makeHumanoid(heroLook());
  hero.root.position.copy(p); hero.root.rotation.y = r; scene.add(hero.root);
  netSendLook();
}
function heroLook() { ownWeapons(); ownArmors(); const gr = player.gear || []; const sk = (SKINS.find(k => k.id === player.skin) || SKINS[0]).look; return Object.assign({ tunic: 0x24456e, armor: (player.aTier ? ARMORS[player.aTier].col : null) || (player.hasArmor ? 0xb98d3a : null), helmet: true, helmetCol: gr.includes('hadeshelm') ? 0x2a2a34 : (player.aTier >= 2 || player.hasArmor) ? 0xc9a24a : 0x8f6f45, crest: gr.includes('hadeshelm') ? 0x3a80ff : 0xa01818, bracers: 0x5a3a1e, beard: true, beardCol: 0x3a2414, skin: 0xc8946a, shield: curShield() !== 0, shieldCol: (SHIELDS[curShield()].col || 0x8a6a3a), shieldEmblem: (SHIELDS[curShield()].emb || 0x1c3a7a), bowCol: BOWS[curBow()].col, weapon: (WEAPONS[player.wTier || 0].model || 'sword'), wcol: WEAPONS[player.wTier || 0].wcol, wglow: WEAPONS[player.wTier || 0].wglow, cape: CAPE_COLORS[nameHash(heroName()) % CAPE_COLORS.length], pants: 0x2e2a26, belt: 0x6a4424, greaves: player.hasArmor || player.aTier >= 2, hair: 0x2a1a0e }, sk, ARMORS[player.aTier || 0].look || (ARMORS[player.aTier || 0].shadow ? SHADOW_LOOK : {}), player.bowMode ? { weapon: 'bow' } : player.blitzMode ? { weapon: 'keraunos' } : player.javMode ? { weapon: 'javelin' } : {}, { helmet: true }); }

// ---------- Sammelobjekte ----------
const ampGeo = (() => { const pts = []; const prof = [[0, 0], [0.18, 0.02], [0.3, 0.25], [0.36, 0.55], [0.3, 0.85], [0.14, 1.0], [0.1, 1.15], [0.16, 1.22], [0.0, 1.22]]; for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 12); })();
const ampMat = new THREE.MeshLambertMaterial({ color: 0xb5553a, emissive: 0x2a0a00 });
const oliveMat = new THREE.MeshLambertMaterial({ color: 0xe8c46a, emissive: 0xb08020 });
function buildPickups() {
  let n = 0, tries = 0;
  rand = mulberry32(777);
  while (n < 40 && tries < 5000) {
    tries++;
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z);
    if (h < 2 || h > 120 || inCity(x, z, 0.5)) continue;
    const m = new THREE.Mesh(ampGeo, ampMat); m.scale.setScalar(1.4); m.position.set(x, h, z); m.castShadow = true; scene.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 24), oliveMat); ring.rotation.x = Math.PI / 2; ring.position.set(x, h + 0.1, z); scene.add(ring);
    pickups.push({ kind: 'amph', id: n, x, z, y: h, mesh: m, ring, taken: S.amph.includes(n) });
    if (S.amph.includes(n)) { m.visible = false; ring.visible = false; }
    n++;
  }
}
function spawnOlives() {
  for (const p of pickups.filter(p => p.kind === 'olive')) { scene.remove(p.mesh); }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].kind === 'olive') pickups.splice(i, 1);
  const spots = TREES.filter(t => t.kind === 'olive' && Math.hypot(t.x - 40, t.z + 90) < 110 && Math.hypot(t.x, t.z) > 60);
  for (let i = 0; i < 5; i++) {
    const t = spots.length ? spots[Math.floor(rand() * spots.length)] : { x: 40 + rr(-40, 40), z: -90 + rr(-40, 40) };
    const x = t.x + 1.4, z = t.z + 1.4, y = heightAt(x, z) + 1.2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), oliveMat); m.scale.set(1, 1.3, 1); m.position.set(x, y, z); scene.add(m);
    pickups.push({ kind: 'olive', x, z, y, mesh: m, taken: false });
  }
}
function updatePickups(dt, t) {
  for (const p of pickups) {
    if (p.taken) continue;
    if (p.kind === 'olive') { p.mesh.position.y = p.y + Math.sin(t * 3 + p.x) * 0.2; p.mesh.rotation.y += dt * 2; }
    else p.ring.scale.setScalar(1 + Math.sin(t * 3 + p.x) * 0.12);
    const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (d < (player.mounted ? 2.8 : 1.8) && Math.abs(player.pos.y - p.y) < 3) {
      p.taken = true; p.mesh.visible = false; if (p.ring) p.ring.visible = false;
      if (p.kind === 'amph') { S.amph.push(p.id); const m = Math.round(rr(8, 20)); addMoney(m); toast('Amphore gefunden! (' + S.amph.length + '/40)'); if (rand() < 0.3) { player.potions++; toast('+1 Ambrosia', 'gold'); } save(); }
      else if (S.stage === 1) { S.olives++; sfx('coin'); toast('Heilige Olive (' + S.olives + '/5)', 'gold'); updateQuestText(); if (S.olives >= 5) setStage(2); }
    }
  }
}

// ============================================================
// Karte
// ============================================================
let mapCanvas;
function buildMapCanvas() {
  mapCanvas = document.createElement('canvas'); mapCanvas.width = N; mapCanvas.height = N;
  const ctx = mapCanvas.getContext('2d'), img = ctx.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const h = HGT[i];
    let r = terrainColorsSRGB[i * 3], g = terrainColorsSRGB[i * 3 + 1], b = terrainColorsSRGB[i * 3 + 2];
    if (h < 0) { const t = clamp(-h / 30, 0, 1); r = lerp(70, 22, t); g = lerp(140, 70, t); b = lerp(170, 120, t); }
    else { const sh = clamp(h / 150, 0, 1) * 30; r += sh; g += sh; b += sh; }
    img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
const w2m = (x) => (x + HALF) / CELL; // Welt -> Kartenpixel
function drawMinimap() {
  const c = $('minimap'), ctx = c.getContext('2d'), S2 = c.width;
  if (player.realm) { drawRealmMap(ctx, S2, 0.55, player.pos.x, player.pos.z, true); return; }
  if (curD) {
    const P = player.pos, sc = 2.4, rel = (x, z) => [S2 / 2 + (x - P.x) * sc, S2 / 2 + (z - P.z) * sc];
    ctx.fillStyle = '#0e0b08'; ctx.fillRect(0, 0, S2, S2);
    ctx.fillStyle = '#3e342a';
    for (const r of curD.R) { const [x, y] = rel(r.x - r.W / 2, r.z - r.L / 2); ctx.fillRect(x, y, r.W * sc, r.L * sc); }
    for (let i = 0; i < curD.R.length - 1; i++) { const a = curD.R[i], b = curD.R[i + 1], g = (a.x + b.x) / 2; const [x, y] = rel(g - 3, a.z + a.L / 2); ctx.fillRect(x, y, 6 * sc, (b.z - b.L / 2 - a.z - a.L / 2) * sc); }
    if (curD.chest && !curD.chest.opened) { const [x, y] = rel(curD.chest.x, curD.chest.z); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x - 3, y - 3, 6, 6); }
    for (const e of enemies) { if (e.dead || e.dungeon !== curD.idx) continue; const [x, y] = rel(e.x, e.z); ctx.fillStyle = e.def.boss ? '#ff3a1a' : '#c0392b'; ctx.beginPath(); ctx.arc(x, y, e.def.boss ? 5 : 2.5, 0, 7); ctx.fill(); }
    ctx.save(); ctx.translate(S2 / 2, S2 / 2); ctx.rotate(-player.yaw + Math.PI); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    return;
  }
  const range = 320, scale = S2 / (range / CELL);
  const px = w2m(player.pos.x), pz = w2m(player.pos.z);
  ctx.fillStyle = '#16465e'; ctx.fillRect(0, 0, S2, S2);
  ctx.save(); ctx.translate(S2 / 2, S2 / 2); ctx.scale(scale, scale); ctx.translate(-px, -pz);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(mapCanvas, 0, 0);
  ctx.restore();
  const toMini = (x, z) => [S2 / 2 + (w2m(x) - px) * scale, S2 / 2 + (w2m(z) - pz) * scale];
  ctx.font = '600 10px Alegreya Sans, sans-serif'; ctx.textAlign = 'center';
  for (const m of (EV ? EV.marks : [])) { let [mx, my] = toMini(m.x, m.z); const c = S2 / 2, d = Math.hypot(mx - c, my - c), R = S2 / 2 - 8; if (d > R) { mx = c + (mx - c) / d * R; my = c + (my - c) / d * R; } ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke(); }
  if (liveEventOn() && !evDoneFor(LIVE.id || 1) && !EV && !INV) { const F = evPos(LIVE.id || 1); let [mx, my] = toMini(F.x, F.z); const c = S2 / 2, d = Math.hypot(mx - c, my - c), R = S2 / 2 - 8; if (d > R) { mx = c + (mx - c) / d * R; my = c + (my - c) / d * R; } ctx.fillStyle = '#ff2a2a'; ctx.beginPath(); ctx.arc(mx, my, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  { const Gd = isAdminHero() && DUNGEONS.find(d => d.key === 'gilde'); if (Gd && Gd.at) { const [mx, my] = toMini(Gd.at[0], Gd.at[1]); if (mx > -10 && my > -10 && mx < S2 + 10 && my < S2 + 10) { ctx.fillStyle = '#c01818'; ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke(); } } }
  for (const L of LOC_LIST) { if (L.hidden) continue; const [mx, my] = toMini(L.x, L.z); if (mx < -40 || my < -20 || mx > S2 + 40 || my > S2 + 20) continue; ctx.fillStyle = '#1b140c'; ctx.fillRect(mx - 2.5, my - 2.5, 5, 5); ctx.fillStyle = '#fff3d0'; ctx.fillText(L.name, mx, my - 6); }
  const q = questTarget();
  if (q) {
    let [mx, my] = toMini(q.x, q.z);
    const dx = mx - S2 / 2, dy = my - S2 / 2, dd = Math.hypot(dx, dy), maxR = S2 / 2 - 10;
    if (dd > maxR) { mx = S2 / 2 + dx / dd * maxR; my = S2 / 2 + dy / dd * maxR; }
    ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx + 5, my); ctx.lineTo(mx, my + 7); ctx.lineTo(mx - 5, my); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.font = '700 12px Alegreya Sans, sans-serif'; ctx.textAlign = 'center';
  for (const q2 of QUIZZERS) { if (S.quiz.includes(q2.id)) continue; const [mx, my] = toMini(q2.x, q2.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 6) continue; ctx.fillStyle = '#1a3a5a'; ctx.beginPath(); ctx.arc(mx, my, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#8fe0ff'; ctx.fillText('?', mx, my + 4); }
  for (const tv of TAVERNS) { const [mx, my] = toMini(tv.x, tv.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 6) continue; ctx.fillStyle = '#c08040'; ctx.fillText('🍺', mx, my + 4); }
  for (const st of TOWN_SITES) { const L = LOCS[st.key], T = townsState()[st.key]; const [mx, my] = toMini(L.x, L.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 8) continue; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(mx, my, 8, 0, 7); ctx.fill(); ctx.strokeStyle = !T ? '#7dff9a' : isMine(T) ? '#ffd24a' : isMember(T) ? '#4ab0ff' : '#ff6a5a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(!T ? '🚩' : '🏛', mx, my + 4); }
  { const zt = zeusTarget(); if (zt) { let [mx, my] = toMini(zt.x, zt.z); const ddx = mx - S2 / 2, ddy = my - S2 / 2, dd = Math.hypot(ddx, ddy), mr = S2 / 2 - 10; if (dd > mr) { mx = S2 / 2 + ddx / dd * mr; my = S2 / 2 + ddy / dd * mr; } ctx.fillStyle = '#b07aff'; ctx.beginPath(); ctx.arc(mx, my, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke(); } }
  if (S.bounty) { let [mx, my] = toMini(S.bounty.x, S.bounty.z); const ddx = mx - S2 / 2, ddy = my - S2 / 2, dd = Math.hypot(ddx, ddy), mr = S2 / 2 - 10; if (dd > mr) { mx = S2 / 2 + ddx / dd * mr; my = S2 / 2 + ddy / dd * mr; } ctx.fillStyle = '#e0402a'; ctx.beginPath(); ctx.arc(mx, my, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke(); }
  for (const ch of CHESTS) { if (ch.opened) continue; const [mx, my] = toMini(ch.x, ch.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 6) continue; ctx.fillStyle = ch.tier === 2 ? '#ffd24a' : '#d8b860'; ctx.strokeStyle = '#2a1a00'; ctx.lineWidth = 1; ctx.fillRect(mx - 3, my - 2.5, 6, 5); ctx.strokeRect(mx - 3, my - 2.5, 6, 5); }
  for (const e of enemies) { if (e.dead) continue; const [mx, my] = toMini(e.x, e.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 4) continue; ctx.fillStyle = e.type === 'minotaur' ? '#ff3a1a' : '#c0392b'; ctx.beginPath(); ctx.arc(mx, my, e.type === 'minotaur' ? 4 : 2.2, 0, 7); ctx.fill(); }
  for (const r of NET.others.values()) { if (!r.st) continue; const [mx, my] = toMini(r.pos.x, r.pos.z); if (Math.hypot(mx - S2 / 2, my - S2 / 2) > S2 / 2 - 5) continue; ctx.fillStyle = '#4ab0ff'; ctx.strokeStyle = '#002'; ctx.beginPath(); ctx.arc(mx, my, 4, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.translate(S2 / 2, S2 / 2); ctx.rotate(-player.yaw + Math.PI);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
const MAPV = { z: 1, cx: 450, cy: 450 };
function clampMapView(W) { const h = W / (2 * MAPV.z); MAPV.cx = clamp(MAPV.cx, h, W - h); MAPV.cy = clamp(MAPV.cy, h, W - h); }
function mapZoomAt(sx, sy, nz, W) {
  nz = clamp(nz, 1, 8);
  const wx = (sx - W / 2) / MAPV.z + MAPV.cx, wy = (sy - W / 2) / MAPV.z + MAPV.cy;
  MAPV.z = nz; MAPV.cx = wx - (sx - W / 2) / nz; MAPV.cy = wy - (sy - W / 2) / nz; clampMapView(W);
}
function setupMapZoom() {
  const c = $('bigmapCanvas'), pts = new Map(); let pinch = 0;
  const toCanvas = (e) => { const r = c.getBoundingClientRect(), f = c.width / r.width; return [(e.clientX - r.left) * f, (e.clientY - r.top) * f]; };
  c.addEventListener('pointerdown', (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); pts.set(e.pointerId, toCanvas(e)); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  c.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), now = toCanvas(e); pts.set(e.pointerId, now);
    if (pts.size === 1) { MAPV.cx -= (now[0] - prev[0]) / MAPV.z; MAPV.cy -= (now[1] - prev[1]) / MAPV.z; clampMapView(c.width); }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (pinch) mapZoomAt(mx, my, MAPV.z * d / pinch, c.width);
      pinch = d;
    }
  });
  const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = toCanvas(e); mapZoomAt(x, y, MAPV.z * (e.deltaY > 0 ? 0.85 : 1.18), c.width); }, { passive: false });
  c.addEventListener('dblclick', (e) => { e.preventDefault(); const [x, y] = toCanvas(e); mapZoomAt(x, y, MAPV.z > 3 ? 1 : MAPV.z * 2.2, c.width); });
  $('sleepWake').addEventListener('click', (e) => { e.stopPropagation(); wakeUp('Du bist aufgestanden.'); });
  $('mapClose').addEventListener('click', (e) => { e.stopPropagation(); if (mapOpen) pressKey('KeyM', true); });
  $('mapTown').addEventListener('click', (e) => { e.stopPropagation(); townTravelMenu(); });
  $('mapCenter').addEventListener('click', (e) => { e.stopPropagation(); const k = c.width / N; MAPV.cx = w2m(player.pos.x) * k; MAPV.cy = w2m(player.pos.z) * k; if (MAPV.z < 2.5) MAPV.z = 2.5; clampMapView(c.width); });
}
function drawBigMap() {
  const c = $('bigmapCanvas'), ctx = c.getContext('2d'), W = c.width, k = W / N, Z = MAPV.z;
  if (player.realm) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const isl of REALM.islands) { const e = isl.ext || isl.r; x0 = Math.min(x0, isl.x - e); x1 = Math.max(x1, isl.x + e); z0 = Math.min(z0, isl.z - e); z1 = Math.max(z1, isl.z + e); } const sc = W * 0.86 / Math.max(x1 - x0, z1 - z0); drawRealmMap(ctx, W, sc, (x0 + x1) / 2, (z0 + z1) / 2 + 20 / sc, false); return; }
  clampMapView(W);
  const MP = (wx, wz) => [(w2m(wx) * k - MAPV.cx) * Z + W / 2, (w2m(wz) * k - MAPV.cy) * Z + W / 2];
  ctx.fillStyle = '#16465e'; ctx.fillRect(0, 0, W, W);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mapCanvas, (0 - MAPV.cx) * Z + W / 2, (0 - MAPV.cy) * Z + W / 2, W * Z, W * Z);
  ctx.strokeStyle = 'rgba(232,196,106,.5)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, W - 2);
  ctx.textAlign = 'center';
  for (const L of LOC_LIST) {
    if (L.hidden) continue;
    const [x, y] = MP(L.x, L.z);
    if (x < -60 || y < -30 || x > W + 60 || y > W + 30) continue;
    ctx.fillStyle = '#1b140c'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#e8c46a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    ctx.font = '700 17px Cinzel, serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(L.name, x, y - 10); ctx.fillStyle = '#fff3d0'; ctx.fillText(L.name, x, y - 10);
  }
  const q = questTarget();
  if (q) { const [x, y] = MP(q.x, q.z); ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const [x, y] = MP(player.pos.x, player.pos.z);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-player.yaw + Math.PI); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.font = '700 22px Cinzel, serif'; ctx.fillStyle = '#e8c46a'; ctx.textAlign = 'left'; ctx.fillText('LEGACY OF OLYMPUS', 20, 36);
  ctx.font = '15px Alegreya Sans, sans-serif'; ctx.fillStyle = '#fff3d0'; ctx.fillText('Rätsel: ' + S.quiz.length + '/' + QUIZZERS.length + '   ·   Amphoren: ' + S.amph.length + '/40   ·   Relikte: ' + player.relics.length + '/6   ·   Tempel entdeckt: ' + S.found.length + '/' + RUINS.length + '   ·   [M] schließen   ·   Zoom: zwei Finger / Mausrad', 20, 58); ctx.fillText('🚩 freier Siedlungsplatz (hier kannst du eine Stadt gründen)   ·   🏛 Stadt: gold = deine, blau = Bürger, rot = fremd', 20, 80);
  ctx.textAlign = 'center';
  ctx.textAlign = 'center'; ctx.font = '700 14px Alegreya Sans, sans-serif';
  for (const [qx, qz, qn] of sqMarkers()) { const [x, y] = MP(qx, qz); ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📜', x, y + 6); ctx.font = '600 13px Alegreya Sans, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(qn, x, y + 22); ctx.fillStyle = '#ffe9b0'; ctx.fillText(qn, x, y + 22); }
  if (RAID.on) { const [x, y] = MP(RAID.on.L.x, RAID.on.L.z); ctx.font = '20px sans-serif'; ctx.fillText('🔥', x, y + 6); }
  for (const q2 of QUIZZERS) { const [x, y] = MP(q2.x, q2.z); ctx.fillStyle = S.quiz.includes(q2.id) ? '#4a5a6a' : '#1a3a5a'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.fillStyle = S.quiz.includes(q2.id) ? '#9aa' : '#8fe0ff'; ctx.fillText(S.quiz.includes(q2.id) ? '✓' : '?', x, y + 5); }
  for (const tv of TAVERNS) { const [x, y] = MP(tv.x, tv.z); ctx.fillText('🍺', x + 12, y + 14); }
  if (S.bounty) { const [x, y] = MP(S.bounty.x, S.bounty.z); ctx.fillStyle = '#e0402a'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('☠', x, y + 5); }
  for (const st of TOWN_SITES) {
    const L = LOCS[st.key], T = townsState()[st.key], [x, y] = MP(L.x, L.z);
    const col = !T ? '#7dff9a' : isMine(T) ? '#ffd24a' : isMember(T) ? '#4ab0ff' : '#ff6a5a';
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.stroke();
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(!T ? '🚩' : '🏛', x, y + 6);
    const lab = !T ? 'Siedlungsplatz (frei)' : T.name + (isMine(T) ? ' (deine Stadt)' : isMember(T) ? ' (Bürger)' : ' – ' + T.ownerName);
    ctx.font = '700 14px Alegreya Sans, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(lab, x, y + 30); ctx.fillStyle = col; ctx.fillText(lab, x, y + 30);
  }
  DUNGEONS.forEach(d => { if ((!d.reward || d.hidden) && !S.foundD.includes(d.idx)) return; const [x, y] = MP(d.at[0], d.at[1]); ctx.fillStyle = S.bossDead.includes(d.key) || (d.chest && d.chest.opened) ? '#6a5a70' : '#b05aff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.font = '600 13px Alegreya Sans, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(d.name, x, y - 10); ctx.fillStyle = '#e8d0ff'; ctx.fillText(d.name, x, y - 10); });
  if ((liveEventOn() && !evDoneFor(LIVE.id || 1)) || INV || EV) { const id = EV ? EV.id : INV ? 1 : (LIVE.id || 1), F = evPos(id), [x, y] = MP(F.x, F.z), lab = '⚔ LIVE-EVENT: ' + EVENT_DEFS[id].name; ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.stroke(); ctx.textAlign = 'center'; ctx.font = '700 15px Alegreya Sans, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(lab, x, y - 28); ctx.fillStyle = '#ff6a5a'; ctx.fillText(lab, x, y - 28); }
  if (EV) for (const m of EV.marks) { const [x, y] = MP(m.x, m.z); ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = '700 13px Alegreya Sans, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(m.label, x, y - 12); ctx.fillStyle = '#ffe9a0'; ctx.fillText(m.label, x, y - 12); }
  { const Gd = isAdminHero() && DUNGEONS.find(d => d.key === 'gilde'); if (Gd && Gd.at) { const [x, y] = MP(Gd.at[0], Gd.at[1]); ctx.fillStyle = '#c01818'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); ctx.textAlign = 'center'; ctx.font = '700 14px Alegreya Sans, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('🗡', x, y + 5); ctx.font = '700 13px Alegreya Sans, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('Schattengilde (Admin)', x, y + 24); ctx.fillStyle = '#ff9a9a'; ctx.fillText('Schattengilde (Admin)', x, y + 24); } }
  S.found.forEach(i => { const r = RUINS[i]; if (!r) return; const [x, y] = MP(r.x, r.z); ctx.fillStyle = r.chest.opened ? '#8a8070' : '#ffd24a'; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 5, y - 5, 10, 10); ctx.font = '600 13px Alegreya Sans, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(r.name, x, y + 20); ctx.fillStyle = '#fff3d0'; ctx.fillText(r.name, x, y + 20); });
  ctx.textAlign = 'center'; ctx.font = '700 18px Cinzel, serif'; ctx.fillText('N', W / 2, 24);
}

// ============================================================
// Overlay: Lebensbalken, Namen, Schadenszahlen, Questmarker
// ============================================================
const overlay = $('overlay'), octx = overlay.getContext('2d');
function resizeOverlay() { overlay.width = innerWidth * devicePixelRatio; overlay.height = innerHeight * devicePixelRatio; octx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
const _v = new V3();
function project(x, y, z) { _v.set(x, y, z).project(camera); return { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight, behind: _v.z > 1 }; }
function drawOverlay(dt) {
  octx.clearRect(0, 0, innerWidth, innerHeight);
  if (!started) return;
  octx.textAlign = 'center';
  for (const e of enemies) {
    if (e.dead || !e.m.root.visible) continue;
    const d = Math.hypot(e.x - player.pos.x, e.z - player.pos.z);
    if (d > 38 || (e.state !== 'chase' && e.hp >= e.maxHp && d > 14)) continue;
    const top = e.def.top || (e.type === 'wolf' ? 1.6 : 2.4);
    const s = project(e.x, e.y + top, e.z); if (s.behind) continue;
    const big = e.def.boss || e.def.bossLike; const w = big ? 110 : 46;
    octx.fillStyle = 'rgba(0,0,0,.6)'; octx.fillRect(s.x - w / 2 - 1, s.y - 1, w + 2, 7);
    octx.fillStyle = '#c0392b'; octx.fillRect(s.x - w / 2, s.y, w * Math.max(0, e.hp / e.maxHp), 5);
    if (big || d < 14) { octx.font = '600 12px Alegreya Sans, sans-serif'; octx.fillStyle = '#ffdcd0'; octx.fillText(e.def.name, s.x, s.y - 4); }
  }
  for (const n of npcs) {
    const p = n.h.root.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (d > 18) continue;
    const s = project(p.x, p.y + 2.45 * n.h.root.scale.y, p.z); if (s.behind) continue;
    octx.font = '600 13px Alegreya Sans, sans-serif'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.6)';
    const nm = n.name.split(',')[0];
    octx.strokeText(nm, s.x, s.y); octx.fillStyle = n.wander ? '#efe2c2' : '#ffd24a'; octx.fillText(nm, s.x, s.y);
  }
  for (const r of NET.others.values()) {
    if (!r.h.root.visible) continue;
    const p = r.h.root.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (d > 120) continue;
    const s = project(p.x, p.y + 2.6, p.z); if (s.behind) continue;
    octx.font = '700 14px Alegreya Sans, sans-serif'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.7)';
    octx.strokeText(r.name, s.x, s.y); octx.fillStyle = '#8fd0ff'; octx.fillText(r.name, s.x, s.y);
    if (r.bubble) { octx.font = '600 14px Alegreya Sans, sans-serif'; const w = Math.min(260, octx.measureText(r.bubble.text).width + 16); octx.fillStyle = 'rgba(28,20,12,.85)'; octx.fillRect(s.x - w / 2, s.y - 38, w, 22); octx.fillStyle = '#f3e9d2'; octx.fillText(r.bubble.text.slice(0, 40), s.x, s.y - 22); }
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t -= dt; f.p.y += dt * 1.4;
    if (f.t <= 0) { floaters.splice(i, 1); continue; }
    const s = project(f.p.x, f.p.y, f.p.z); if (s.behind) continue;
    octx.globalAlpha = Math.min(1, f.t * 2); octx.font = (f.big ? '700 24px' : '700 17px') + ' Cinzel, serif';
    octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.7)'; octx.strokeText(f.text, s.x, s.y); octx.fillStyle = f.color; octx.fillText(f.text, s.x, s.y);
    octx.globalAlpha = 1;
  }
  // Zeus-Marker
  const zt = zeusTarget();
  if (zt && !mapOpen) {
    const s3 = project(zt.x, groundAt(zt.x, zt.z) + 5, zt.z), m3 = 40;
    let x = s3.behind ? innerWidth - s3.x : s3.x, y = s3.behind ? innerHeight - m3 : s3.y;
    x = clamp(x, m3, innerWidth - m3); y = clamp(y, m3, innerHeight - m3);
    octx.fillStyle = '#b07aff'; octx.strokeStyle = '#1a0030'; octx.lineWidth = 2;
    octx.beginPath(); octx.moveTo(x, y - 11); octx.lineTo(x + 8, y); octx.lineTo(x, y + 11); octx.lineTo(x - 8, y); octx.closePath(); octx.fill(); octx.stroke();
    octx.font = '600 12px Alegreya Sans, sans-serif'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.6)'; const lb = '⚡ ' + Math.round(Math.hypot(zt.x - player.pos.x, zt.z - player.pos.z)) + ' m';
    octx.strokeText(lb, x, y + 26); octx.fillStyle = '#e0c8ff'; octx.fillText(lb, x, y + 26);
  }
  // Kopfgeld-Marker
  if (S.bounty && !curD && !mapOpen) {
    const b = S.bounty, s2 = project(b.x, groundAt(b.x, b.z) + 4, b.z), m2 = 40;
    let x = s2.behind ? innerWidth - s2.x : s2.x, y = s2.behind ? innerHeight - m2 : s2.y;
    x = clamp(x, m2, innerWidth - m2); y = clamp(y, m2, innerHeight - m2);
    const d = Math.hypot(b.x - player.pos.x, b.z - player.pos.z);
    octx.fillStyle = '#e0402a'; octx.strokeStyle = '#2a0000'; octx.lineWidth = 2;
    octx.beginPath(); octx.moveTo(x, y - 11); octx.lineTo(x + 8, y); octx.lineTo(x, y + 11); octx.lineTo(x - 8, y); octx.closePath(); octx.fill(); octx.stroke();
    octx.font = '600 12px Alegreya Sans, sans-serif'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.6)'; const lb = '☠ ' + Math.round(d) + ' m';
    octx.strokeText(lb, x, y + 26); octx.fillStyle = '#ffb0a0'; octx.fillText(lb, x, y + 26);
  }
  // Questmarker
  const q = questTarget();
  if (q && !mapOpen) {
    const qy = groundAt(q.x, q.z) + 3.5;
    const s = project(q.x, qy, q.z);
    let x = s.x, y = s.y; const m = 40;
    if (s.behind) { x = innerWidth - x; y = innerHeight - m; }
    const off = x < m || x > innerWidth - m || y < m || y > innerHeight - m || s.behind;
    x = clamp(x, m, innerWidth - m); y = clamp(y, m, innerHeight - m);
    const d = Math.hypot(q.x - player.pos.x, q.z - player.pos.z);
    if (d > 4) {
      octx.globalAlpha = off ? 0.75 : 1;
      octx.fillStyle = '#ffd24a'; octx.strokeStyle = '#2a1a00'; octx.lineWidth = 2;
      octx.beginPath(); octx.moveTo(x, y - 11); octx.lineTo(x + 8, y); octx.lineTo(x, y + 11); octx.lineTo(x - 8, y); octx.closePath(); octx.fill(); octx.stroke();
      octx.font = '600 13px Alegreya Sans, sans-serif'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.6)';
      const t = Math.round(d) + ' m'; octx.strokeText(t, x, y + 26); octx.fillStyle = '#fff3d0'; octx.fillText(t, x, y + 26);
      octx.globalAlpha = 1;
    }
  }
}

// ============================================================
// Inseln, Schiffe, Dungeons, Höhlen, alte Ruinen, Mythen
// ============================================================
const DOCKS = {};
const DOCK_TITLES = { piraeus: 'Piräus', kreta: 'Kreta', thera: 'Thera', seriphos: 'Seriphos', ithaka: 'Ithaka', troja: 'Troja', rhodos: 'Rhodos', ephesos: 'Ephesos', sirenen: 'die Sireneninsel' };
const DOCK_PRICE = { piraeus: 10, kreta: 10, thera: 15, seriphos: 15, sirenen: 12, ithaka: 20, troja: 25, rhodos: 25, ephesos: 22 };
const GEAR = {
  fluchring: { name: 'Ring von Nekronesos', desc: 'Ein verfluchter Ring aus dem Gold der Toten: +10 Schaden.' },
  olympklinge: { name: 'Klinge des Olymp', desc: 'Die stärkste Waffe aller Welten: 95 Schaden, große Reichweite.' },
  olympdrache: { name: 'Drache des Olymp', desc: 'Y oder 🐉: Die stärkste Verwandlung – blitzschnell im Wasser, an Land und in der Luft, mit Feueratem.' },
  titanform: { name: 'Gestalt der Titanen', desc: '0 oder 🗿: Werde zu einem riesigen Titanen – doppelter Schaden, halber erlittener Schaden, schneller.' },
  fluegelsandalen: { name: 'Flügelsandalen des Hermes', desc: '+25 % Lauftempo.' },
  ladonschuppe: { name: 'Schuppe des Ladon', desc: '+100 Leben.' },
  argosauge: { name: 'Auge des Argos', desc: '+20 Schaden.' },
  atlasguertel: { name: 'Gürtel des Atlas', desc: 'Du erleidest 25 % weniger Schaden.' },
  mondbogen: { name: 'Silberbogen der Selene', desc: 'Pfeile aus Mondlicht: +80 % Bogenschaden.' },
  herakleskeule: { name: 'Keule des Herakles', desc: 'Die legendäre Keule: +30 Schaden.' },
  hippogreif: { name: 'Hippogreif', desc: 'Halb Adler, halb Pferd: T zum Fliegen – deutlich schneller als Pegasus!' },
  hydragift: { name: 'Pfeile mit Hydragift', desc: 'Deine Pfeile machen 60 % mehr Schaden.' },
  hephklinge: { name: 'Klinge des Hephaistos', desc: 'Eine glühende Götterklinge: +25 Schaden' },
  hadeshelm: { name: 'Helm des Hades', desc: 'Du erleidest 30 % weniger Schaden' },
  poseidon: { name: 'Dreizack des Poseidon & Hippokamp', desc: '+15 Schaden, mehr Reichweite – und im Wasser reitest du ein Seepferd!' },
  pegasus: { name: 'Pegasus & Haupt der Medusa', desc: 'T: Auf Pegasus fliegen  ·  G: Feinde versteinern' },
};
const THEMES = {
  hades: { wall: 0x37323f, floor: 0x26222c, col: 0x4a4452, fire: 0x40ff90, light: 0x70ffb8, H: 9, pool: 0x1a3a7a },
  fire: { wall: 0x4a2a22, floor: 0x33241e, col: 0x5a3a2a, fire: 0xff7a20, light: 0xffa050, H: 9, pool: 0xff5a10 },
  sea: { wall: 0x2f5a5e, floor: 0x3a6a6a, col: 0x5a8a8a, fire: 0x60d0ff, light: 0x90d8ff, H: 9, pool: 0x2080b0 },
  stone: { wall: 0x8a8478, floor: 0x6a665c, col: 0xa8a294, fire: 0xb0ff60, light: 0xd8ffb0, H: 9, pool: 0x3a5a2a },
  cave: { wall: 0x5a4a3a, floor: 0x4a3e30, col: 0x6a5a48, fire: 0xffa040, light: 0xffc070, H: 6.5, pool: 0x2a4a6a },
};
const DUNGEONS = [];
let curD = null;
G.rock = new THREE.DodecahedronGeometry(1, 0);

function downhillRot(x, z) { const e = 3; const gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e); return Math.atan2(-gx, -gz); }
function buildEntrance(def) {
  const [x, z] = def.at;
  const rot = downhillRot(x, z);
  const f = new Frame(x, z, rot);
  f.y = Math.min(heightAt(...f.w(-3, 0)), heightAt(...f.w(3, 0)), f.y);
  const cave = def.theme === 'cave';
  const rockM = lam(cave ? 0x6a5a48 : 0x4e4a50);
  for (const s of [-1, 1]) { f.put(G.rock, rockM, s * 3, 1.6, 0, rand(), rand(), 0, 2.2, 3.6, 2.2); const [wx, wz] = f.w(s * 3, 0); circleCol(wx, wz, 2); }
  f.put(G.rock, rockM, 0, 5.0, 0, 0.3, 0.5, 0, 4.6, 1.9, 2.6);
  f.put(G.rock, rockM, 0, 2.5, -2.2, 0, 0, 0, 4, 4, 2.5);
  f.box(lam(0x030303), 0, -0.2, -0.9, 3.6, 4.6, 0.6);
  const fireM = lam(THEMES[def.theme].fire, THEMES[def.theme].fire);
  if (!cave || def.boss) for (const s of [-1, 1]) {
    const [bx, bz] = f.w(s * 5, 2);
    const bf = new Frame(bx, bz, 0); bf.put(G.cyl8, M.bronze, 0, 0.6, 0, 0, 0, 0, 0.25, 1.2, 0.25); bf.put(G.cyl, M.bronze, 0, 1.3, 0, 0, 0, 0, 1.0, 0.3, 1.0);
    const fm = new THREE.Mesh(G.cone, fireM); fm.position.set(bx, bf.y + 1.85, bz); fm.scale.set(0.7, 1.0, 0.7); scene.add(fm); fires.push(fm); circleCol(bx, bz, 0.5);
  }
  def.out = f.w(0, 5);
  reserve(x, z, 9);
  const [ix, iz] = f.w(0, 1.5);
  interactables.push({ pos: () => new V3(ix, heightAt(ix, iz), iz), label: (cave ? 'Höhle betreten: ' : 'Betreten: ') + def.name, r: 4, fn: () => enterDungeon(def) });
}
function buildDungeonInterior(def) {
  const idx = DUNGEONS.length; def.idx = idx; DUNGEONS.push(def);
  const O = { x: 6500 + (idx % 4) * 450, y: 240, z: -6000 + Math.floor(idx / 4) * 450 };
  const T = THEMES[def.theme], H = T.H;
  const wm = lam(T.wall), fm = lam(T.floor), cm = lam(T.col), fireM = lam(T.fire, T.fire), poolM = lam(T.pool, (T.pool >> 1) & 0x7f7f7f);
  const rooms = []; let cz = 0, cx = 0;
  for (let i = 0; i < def.rooms; i++) {
    const boss = !!def.boss && i === def.rooms - 1;
    const W = boss ? 34 : Math.round(rr(16, 22)), L = boss ? 32 : Math.round(rr(16, 22));
    if (i > 0) cx += rr(-5, 5);
    rooms.push({ x: O.x + cx, z: O.z + cz + L / 2, W, L, boss, H: boss ? H + 3 : H });
    cz += L + 10;
  }
  def.O = O; def.R = rooms; def.H = H;
  const links = []; for (let i = 0; i < rooms.length - 1; i++) links.push((rooms[i].x + rooms[i + 1].x) / 2);
  const F = new Frame(0, 0, 0, O.y);
  const wallX = (xa, xb, z, h) => { if (xb - xa > 0.2) F.box(wm, (xa + xb) / 2, -0.5, z, xb - xa, h + 0.5, 1.2, true); };
  const wallZ = (x, za, zb, h) => { if (zb - za > 0.2) F.box(wm, x, -0.5, (za + zb) / 2, 1.2, h + 0.5, zb - za, true); };
  const dfire = (x, z) => {
    F.put(G.cyl8, cm, x, 0.7, z, 0, 0, 0, 0.3, 1.4, 0.3); F.put(G.cyl, cm, x, 1.5, z, 0, 0, 0, 1.0, 0.3, 1.0); circleCol(x, z, 0.5);
    const m = new THREE.Mesh(G.cone, fireM); m.position.set(x, O.y + 2.05, z); m.scale.set(0.7, 1.0, 0.7); scene.add(m); fires.push(m);
  };
  rooms.forEach((r, i) => {
    const x0 = r.x - r.W / 2, x1 = r.x + r.W / 2, z0 = r.z - r.L / 2, z1 = r.z + r.L / 2;
    F.box(fm, r.x, -1, r.z, r.W + 2.4, 1, r.L + 2.4); F.platform(r.x, r.z, r.W + 2.4, r.L + 2.4, 0);
    F.box(wm, r.x, r.H, r.z, r.W + 2.4, 1, r.L + 2.4);
    wallZ(x0 - 0.6, z0 - 1.2, z1 + 1.2, r.H); wallZ(x1 + 0.6, z0 - 1.2, z1 + 1.2, r.H);
    if (i > 0) { const g = links[i - 1]; wallX(x0 - 1.2, g - 3, z0 - 0.6, r.H); wallX(g + 3, x1 + 1.2, z0 - 0.6, r.H); F.box(wm, g, H, z0 - 0.6, 6, r.H - H + 0.01, 1.2); }
    else wallX(x0 - 1.2, x1 + 1.2, z0 - 0.6, r.H);
    if (i < rooms.length - 1) { const g = links[i]; wallX(x0 - 1.2, g - 3, z1 + 0.6, r.H); wallX(g + 3, x1 + 1.2, z1 + 0.6, r.H); F.box(wm, g, H, z1 + 0.6, 6, r.H - H + 0.01, 1.2); }
    else wallX(x0 - 1.2, x1 + 1.2, z1 + 0.6, r.H);
    // Säulen & Feuer
    const px = r.W / 3.3, pz = r.L / 3.3;
    if (def.theme === 'cave') {
      for (let k = 0; k < 9; k++) { const sx = rr(x0 + 1.5, x1 - 1.5), sz = rr(z0 + 1.5, z1 - 1.5); if (i === 0 && Math.abs(sx - r.x) < 3) continue; const h = rr(1, 3.2); F.put(G.cone, cm, sx, h / 2, sz, 0, 0, 0, rr(0.6, 1.2), h, rr(0.6, 1.2)); circleCol(sx, sz, 0.5); F.put(G.cone, cm, sx + rr(-1, 1), r.H - 0.8, sz + rr(-1, 1), Math.PI, 0, 0, 0.7, rr(1, 2), 0.7); }
      for (let k = 0; k < 14; k++) { const side = k % 4, t = rand(); const sx = side < 2 ? (side ? x0 : x1) : lerp(x0, x1, t), sz = side < 2 ? lerp(z0, z1, t) : (side === 2 ? z0 : z1); F.put(G.rock, wm, sx, rr(0.5, r.H - 1), sz, rand(), rand(), 0, rr(1.4, 2.6), rr(1.4, 2.6), rr(1.4, 2.6)); }
    } else {
      for (const [sx, sz] of [[-px, -pz], [px, -pz], [-px, pz], [px, pz]]) { F.put(G.col, cm, r.x + sx, r.H / 2, r.z + sz, 0, 0, 0, 1.5, r.H, 1.5); circleCol(r.x + sx, r.z + sz, 0.9); }
    }
    for (const [fx, fz] of [[x0 + 1.6, z0 + 1.6], [x1 - 1.6, z0 + 1.6], [x0 + 1.6, z1 - 1.6], [x1 - 1.6, z1 - 1.6]]) dfire(fx, fz);
    // Thema
    if (def.theme === 'fire') for (const s of [-1, 1]) F.box(poolM, r.x + s * (r.W / 2 - 0.9), 0.01, r.z, 1.2, 0.05, r.L - 4);
    if (def.theme === 'hades') { F.box(poolM, r.x, 0.01, r.z, r.W * 0.25, 0.04, r.L - 6); for (let k = 0; k < 8; k++) F.put(G.sphere, lam(0xe6dfc8), rr(x0 + 1, x1 - 1), 0.15, rr(z0 + 1, z1 - 1), 0, 0, 0, 0.35, 0.3, 0.4); }
    if (def.theme === 'sea') { for (const [sx, sz] of [[-px, 0], [px, 0]]) F.put(G.cyl, poolM, r.x + sx, 0.02, r.z + sz, 0, 0, 0, 5, 0.05, 5); for (let k = 0; k < 6; k++) F.put(G.cone, lam(0xd06a6a), rr(x0 + 1, x1 - 1), 0.6, rand() < 0.5 ? z0 + 1 : z1 - 1, 0, 0, 0, 0.5, 1.2, 0.5); }
    if (def.theme === 'stone' && !r.boss) for (let k = 0; k < 3; k++) statue(rr(x0 + 3, x1 - 3), rr(z0 + 3, z1 - 3), rand() * 6.28, 1, lam(0x8e8a80), O.y);
    if (def.theme === 'stone' && r.boss) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; statue(r.x + Math.cos(a) * 11, r.z + Math.sin(a) * 10, a + Math.PI, 1, lam(0x8e8a80), O.y); }
  });
  links.forEach((g, i) => {
    const za = rooms[i].z + rooms[i].L / 2 + 1.2, zb = rooms[i + 1].z - rooms[i + 1].L / 2 - 1.2;
    F.box(fm, g, -1, (za + zb) / 2, 6.4, 1, zb - za + 0.2); F.platform(g, (za + zb) / 2, 6.4, zb - za + 0.4, 0);
    F.box(wm, g, H, (za + zb) / 2, 8.6, 1, zb - za);
    wallZ(g - 3.6, za, zb, H); wallZ(g + 3.6, za, zb, H);
  });
  const r0 = rooms[0];
  def.start = [r0.x, r0.z - r0.L / 2 + 5];
  // Portal nach draußen
  const pm = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.22, 8, 30), new THREE.MeshBasicMaterial({ color: T.light }));
  pm.position.set(r0.x, O.y + 2.2, r0.z - r0.L / 2 + 0.9); scene.add(pm); fires.push(pm);
  interactables.push({ pos: () => new V3(r0.x, O.y, r0.z - r0.L / 2 + 1.8), label: 'Zurück an die Oberfläche', r: 3.2, fn: exitDungeon });
  // Schatz
  const rl = rooms[rooms.length - 1];
  if (!def.noChest) { const ch = addChest(rl.x, O.y, rl.z + rl.L / 2 - 4, Math.PI, def.reward ? 3 : 2); ch.dungeon = idx; def.chest = ch; }
}
function spawnDungeonEnemies() {
  for (const def of DUNGEONS) {
    def.R.forEach((r, i) => {
      if (i === 0) return;
      if (r.boss) { const e = spawnEnemy(def.boss, r.x, r.z, def.bossOver); e.dungeon = def.idx; e.key = def.key; return; }
      if (def.peaceful || !def.enemies.length) return;
      const n = 2 + Math.floor(rand() * 2) + (i === def.R.length - 1 ? 1 : 0);
      for (let k = 0; k < n; k++) { const e = spawnEnemy(pick(def.enemies), r.x + rr(-r.W / 3, r.W / 3), r.z + rr(-r.L / 3, r.L / 3)); e.dungeon = def.idx; }
    });
  }
}
function enterDungeon(def) {
  if (def.req && !def.req()) { toast(def.reqMsg); return; }
  if (player.mounted) dismount();
  fadeTo(() => {
    curD = def;
    player.pos.set(def.start[0], def.O.y + 0.2, def.start[1]); player.vy = 0;
    camYaw = Math.PI; camPitch = 0.25;
    showLoc({ name: def.name, sub: def.sub });
    if (!S.foundD.includes(def.idx)) S.foundD.push(def.idx);
  });
}
function exitDungeon() {
  const def = curD; if (!def) return;
  fadeTo(() => {
    curD = null;
    player.pos.set(def.out[0], groundAt(def.out[0], def.out[1]) + 0.3, def.out[1]); player.vy = 0;
    camYaw = downhillRot(def.at[0], def.at[1]) + Math.PI;
    for (const e of enemies) if (e.dungeon === def.idx && !e.dead) { e.state = 'idle'; e.x = e.home[0]; e.z = e.home[1]; }
    save();
  });
}
function buildDungeons() {
  const L = LOCS;
  const defs = [
    { key: 'hades', name: 'Unterwelt des Hades', sub: 'Reich der Toten – bewacht von Kerberos', at: [L.hadesTor.x, L.hadesTor.z], theme: 'hades', rooms: 4, enemies: ['skelett', 'schatten'], boss: 'kerberos', reward: 'hadeshelm' },
    { key: 'hephaistos', name: 'Schmiede des Hephaistos', sub: 'Im glühenden Herzen des Vulkans', at: [L.hephTor.x, L.hephTor.z], theme: 'fire', rooms: 4, enemies: ['feuergeist', 'skelett'], boss: 'talos', reward: 'hephklinge' },
    { key: 'poseidon', name: 'Grotte des Poseidon', sub: 'Wo die Skylla lauert', at: [L.poseidonTor.x, L.poseidonTor.z], theme: 'sea', rooms: 4, enemies: ['triton'], boss: 'skylla', reward: 'poseidon' },
    { key: 'medusa', name: 'Hort der Medusa', sub: 'Schau ihr niemals in die Augen', at: [L.medusaTor.x, L.medusaTor.z], theme: 'stone', rooms: 4, enemies: ['schlangenkrieger', 'skelett'], boss: 'medusa', reward: 'pegasus' },
    { key: 'typhon', name: 'Gipfel der Stürme', sub: 'Typhon, der Vater der Ungeheuer, erwartet dich', at: [L.typhonTor.x, L.typhonTor.z], theme: 'storm', rooms: 3, enemies: ['harpyie', 'schatten'], boss: 'typhon', reward: 'blitzvogel', req: () => S.zeus >= 5, reqMsg: 'Ein gewaltiger Sturm versperrt den Eingang. (Prüfungen des Zeus – frag Hermes in Olympia)' },
    { key: 'polyphem', name: 'Höhle des Polyphem', sub: 'Hier haust der Zyklop', at: [L.polyphemTor.x, L.polyphemTor.z], theme: 'cave', rooms: 3, enemies: ['wolf'], boss: 'zyklop', bossOver: { name: 'Polyphem', hp: 900, boss: true, money: [150, 150] } },
  ];
  for (const d of defs) { buildDungeonInterior(d); buildEntrance(d); }
  const names = ['Höhle der Nymphen', 'Bärenhöhle', 'Grotte des Pan', 'Höhle der Schatten', 'Kristallhöhle', 'Fledermaushöhle', 'Höhle des Echos'];
  let tries = 0, n = 0;
  const placed = [];
  while (n < names.length && tries < 6000) {
    tries++;
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z), sl = slopeAt(x, z);
    if (h < 8 || h > 95 || sl < 0.28 || sl > 1.2 || inCity(x, z, 1.6) || roadDist(x, z) < 14 || !isFree(x, z, 20)) continue;
    if (placed.some(p => Math.hypot(p[0] - x, p[1] - z) < 160) || RUINS.some(r => Math.hypot(r.x - x, r.z - z) < 60)) continue;
    const r = downhillRot(x, z), ox = x + Math.sin(r) * 6, oz = z + Math.cos(r) * 6;
    if (heightAt(ox, oz) < 1.5) continue;
    placed.push([x, z]);
    const d = { key: 'cave' + n, name: names[n], sub: 'Eine dunkle Höhle', at: [x, z], theme: 'cave', rooms: 2 + (rand() < 0.5 ? 1 : 0), enemies: ['wolf', 'skelett', 'schatten'] };
    buildDungeonInterior(d); buildEntrance(d); n++;
  }
}

// ---------- Alte Ruinen ----------
const OLD_RUIN_NAMES = ['Ruinen von Mykene', 'Alte Festung', 'Verlassenes Dorf', 'Ruinen von Tiryns', 'Turm der Wächter', 'Grab des Agamemnon', 'Altes Heroon', 'Ruinen von Argos', 'Verfallene Wachstation'];
function buildOldRuins() {
  let tries = 0, n = 0;
  while (n < OLD_RUIN_NAMES.length && tries < 5000) {
    tries++;
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z);
    if (h < 3 || h > 85 || slopeAt(x, z) > 0.35 || inCity(x, z, 1.7) || roadDist(x, z) < 18 || !isFree(x, z, 18)) continue;
    if (RUINS.some(r => Math.hypot(r.x - x, r.z - z) < 140)) continue;
    buildOldRuin(x, z, OLD_RUIN_NAMES[n]); n++;
  }
}
function buildOldRuin(x, z, name) {
  const rot = rand() * 6.28, f = new Frame(x, z, rot);
  reserve(x, z, 14);
  const sm = lam(0xb8ab92), moss = lam(0x8f9870);
  for (const [wx, wz, len, alongX] of [[-7, 0, 10, false], [7, 0, 10, false], [0, -5, 14, true], [0, 5, 14, true]]) {
    for (let k = 0; k < 3; k++) {
      if (rand() < 0.28) continue;
      const seg = len / 3, off = -len / 2 + seg * (k + 0.5), h = rr(0.8, 3.8);
      const px = alongX ? wx + off : wx, pz = alongX ? wz : wz + off;
      f.box(rand() < 0.4 ? moss : sm, px, -0.8, pz, alongX ? seg : 0.9, h + 0.8, alongX ? 0.9 : seg, true);
    }
  }
  for (const s of [-1, 1]) f.box(sm, s * 2, -0.5, 8, 0.9, 4.5, 0.9, true);
  f.box(sm, 0, 4, 8, 5, 0.8, 1);
  for (let k = 0; k < 9; k++) f.put(G.rock, rand() < 0.5 ? moss : sm, rr(-10, 10), 0.2, rr(-8, 10), rand(), rand(), 0, rr(0.5, 1.1), rr(0.4, 0.8), rr(0.5, 1.1));
  for (let k = 0; k < 3; k++) { const [cx, cz] = [rr(-5, 5), rr(-3, 3)]; const h = rr(0.6, 2); f.put(G.col, sm, cx, h / 2, cz, 0, 0, 0, 1, h, 1); const [wx, wz] = f.w(cx, cz); circleCol(wx, wz, 0.6); }
  const [cx, cz] = f.w(rr(-2, 2), rr(-1.5, 1.5));
  const ch = addChest(cx, heightAt(cx, cz), cz, rot, 1, RUINS.length); ch.bonus = true;
  RUINS.push({ x, z, name, chest: ch, y: f.y, kind: 'old', guards: [f.w(-3, 2), f.w(3, -2)] });
}

// ---------- Inseln ----------
function buildIslands() {
  const toP = (L) => [LOCS.piraeus.x - L.x, LOCS.piraeus.z - L.z];
  const T = LOCS.thera, Se = LOCS.seriphos, Si = LOCS.sirenen, I = LOCS.ithaka;
  DOCKS.piraeus = piraeusDock; DOCKS.kreta = kretaDock;
  DOCKS.thera = dock(T, ...toP(T)); DOCKS.seriphos = dock(Se, ...toP(Se)); DOCKS.sirenen = dock(Si, ...toP(Si)); DOCKS.ithaka = dock(I, 1, 0.2);
  for (const k of ['troja', 'rhodos', 'ephesos']) { const L = LOCS[k]; DOCKS[k] = dock(L, ...toP(L)); }
  // Thera: weiße Häuser mit blauen Dächern, kleiner Tempel des Hephaistos, Vulkan
  for (let i = 0; i < 9; i++) house(T.x + rr(-24, 24), T.z + rr(-24, 24), Math.floor(rand() * 4) * Math.PI / 2, rr(4.5, 6), rr(4.5, 6), rr(3, 4), { wall: lam(0xf6f2ea), roof: M.blue });
  temple(new Frame(T.x - 4, T.z + 26, Math.PI), 7, 11, 4, 5, 4.5, { tier: 1 });
  { const px = T.x - 25, pz = T.z + 18, py = heightAt(px, pz); const lava = new THREE.Mesh(G.cyl, lam(0xff5a10, 0xff3a00)); lava.position.set(px, py - 1.2, pz); lava.scale.set(14, 1, 14); scene.add(lava); const lava2 = new THREE.Mesh(G.cone, lam(0xff8a20, 0xff5000)); lava2.position.set(px, py + 1, pz); lava2.scale.set(5, 3, 5); scene.add(lava2); fires.push(lava2); }
  // Seriphos: versteinerte Helden
  for (let i = 0; i < 6; i++) house(Se.x + rr(-22, 22), Se.z + rr(-22, 22), Math.floor(rand() * 4) * Math.PI / 2, rr(5, 6.5), rr(5, 6.5), 3.6);
  let st = 0;
  for (let i = 0; i < 200 && st < 12; i++) { const a = rand() * 6.28, d = rr(35, 95); const x = Se.x + Math.cos(a) * d * 0.6, z = Se.z + Math.sin(a) * d * 0.6; if (heightAt(x, z) < 2 || !isFree(x, z, 3)) continue; statue(x, z, rand() * 6.28, rr(0.9, 1.15), lam(0x8e8a80)); st++; }
  // Sireneninsel: Felsen
  for (let i = 0; i < 16; i++) { const x = Si.x + rr(-50, 50), z = Si.z + rr(-50, 50); if (heightAt(x, z) < 0.5) continue; addStatic(G.rock, lam(0x7a746a), x, heightAt(x, z) + 0.5, z, rand(), rand(), 0, rr(1.5, 4), rr(1.5, 5), rr(1.5, 4)); circleCol(x, z, 2); }
  // Ithaka: Palast des Odysseus
  stoa(new Frame(I.x + 4, I.z - 18, 0), 22, 7, 8, 4.5);
  for (let i = 0; i < 7; i++) house(I.x + rr(-28, 28), I.z + rr(-5, 28), Math.floor(rand() * 4) * Math.PI / 2, rr(5, 6.5), rr(5, 6.5), 3.8);
  fountain(I.x - 8, I.z + 2);
}
function buildIslandNPCs() {
  const names = { thera: 'Fährmann Iason', seriphos: 'Fährmann Glaukos', sirenen: 'Fährmann Nereus', ithaka: 'Fährmann Eumaios', troja: 'Fährmann Aineias', rhodos: 'Fährmann Helios', ephesos: 'Fährmann Kroisos' };
  for (const [k, nm] of Object.entries(names)) { const d = DOCKS[k]; if (d) addNPC(nm, d.boatman[0], d.boatman[1], { tunic: 0x6a5a3a, beard: true, pants: 0x3a3024 }, () => talkFerry(k)); }
  const vl = (L, n) => { for (let i = 0; i < n; i++) { let x, z, t = 0; do { x = L.x + rr(-L.r, L.r); z = L.z + rr(-L.r, L.r); t++; } while (t < 20 && heightAt(x, z) < 1); const line = pick(ISLAND_LINES[L === LOCS.thera ? 'thera' : L === LOCS.seriphos ? 'seriphos' : 'ithaka']); addNPC(pick(['Ariadne', 'Phoibe', 'Demetrios', 'Nikolaos', 'Kostas', 'Eirene']), x, z, { tunic: pick([0xe8e0cc, 0x3a5a8a, 0x9b3b2b]), pants: 0x3a3024, beard: rand() < 0.5 }, function () { talk([{ who: this.name, text: line }]); }, 10); } };
  vl(LOCS.thera, 3); vl(LOCS.seriphos, 3); vl(LOCS.ithaka, 3);
  const Si = LOCS.sirenen;
  for (let i = 0; i < 2; i++) { let x, z, t = 0; do { x = Si.x + rr(-12, 12); z = Si.z + rr(-12, 12); t++; } while (t < 20 && heightAt(x, z) < 1); addNPC('Sirene', x, z, { tunic: 0xbfe6f0, pants: 0x8fbcc8, veil: 0xe0f4ff, skin: 0xe8c8b0, wreath: true }, function () { talk([{ who: 'Sirene', text: pick(['♪ Komm näher, Held … bleib bei uns für immer … ♪', '♪ Wir kennen alle Geheimnisse des Meeres … in der Grotte des Poseidon wartet die Skylla … ♪', '♪ Odysseus band sich an den Mast, um uns zu hören. Und du? ♪']) }]); }, 4); }
  const I = LOCS.ithaka;
  addNPC('Penelope', I.x + 4, I.z - 10, { tunic: 0xe8dcc0, pants: 0xc8bca0, veil: 0x6b2f7a, skin: 0xd9a577 }, function () { talk([{ who: 'Penelope', text: 'Seit zwanzig Jahren webe ich und warte auf Odysseus. Er hat den Zyklopen Polyphem geblendet – nun haust das Ungeheuer in einer Höhle im Westen der Insel. Nimm dich in Acht!' }]); });
  addNPC('Chiron, der Kentaur', ...ll(23.1, 39.33), { model: makeCentaur({ tunic: 0xe8e0cc, beard: true, hair: 0xb8b0a0, body: 0x8a6a4a, weapon: 'staff' }) }, talkChiron);
}
const ISLAND_LINES = {
  thera: ['Der Vulkan grollt jede Nacht. Man sagt, Hephaistos schmiedet darin.', 'Am Hang des Vulkans gibt es einen Eingang – aber nur Narren gehen hinein.', 'Ein bronzener Riese bewacht die Schmiede. Talos heißt er.'],
  seriphos: ['Siehst du die Statuen? Das waren einmal Helden … Medusa hat sie versteinert.', 'Perseus? Ach, der ist lange fort. Und Medusa lebt wieder im Hort im Osten.', 'Wer Medusa besiegt, dem schenken die Götter Pegasus, sagt man.'],
  ithaka: ['Willkommen auf Ithaka! Unser König Odysseus irrt noch immer übers Meer.', 'Hör nicht auf die Sirenen, wenn du nach Osten segelst!', 'In der Höhle im Westen brüllt Polyphem. Ein Riese mit nur einem Auge.'],
};
function talkChiron() {
  const W = 'Chiron';
  const opts = [
    { label: 'Erzähl mir von den Göttern und ihren Schätzen.', fn: () => talk([
      { who: W, text: 'Vier Götter haben ihre Schätze tief unter der Erde verborgen.' },
      { who: W, text: 'Hades: Das Tor zur Unterwelt liegt im Gebirge südlich von Sparta. Kerberos bewacht dort den Helm des Hades.' },
      { who: W, text: 'Hephaistos: Seine Schmiede liegt im Vulkan von Thera. Der Bronzeriese Talos hütet die Flammenklinge.' },
      { who: W, text: 'Poseidon: Auf der Sireneninsel führt eine Grotte hinab zur Skylla. Wer sie besiegt, erhält den Dreizack – und ein Seepferd.' },
      { who: W, text: 'Und auf Seriphos haust Medusa. Aus ihrem Blut wird Pegasus geboren, das geflügelte Pferd. Doch schau ihr nie in die Augen!' },
      { who: W, text: 'Die Fährleute in Piräus bringen dich zu allen Inseln. Oder kauf dir ein eigenes Schiff.' } ]) },
    { label: player.chiron ? 'Training (bereits abgeschlossen)' : 'Trainiere mich (80 Drachmen): +5 Schaden', fn: () => { if (!player.chiron && spend(80)) { player.chiron = true; player.dmg += 5; toast('Chirons Training: Schaden +5', 'gold'); } } },
    { label: 'Leb wohl.', fn: () => { } },
  ];
  if (legendCount() === LEGENDS.length && !player.gear.includes('kentaur')) { talk([
    { who: W, text: 'Du hast es geschafft! Kerberos, Talos, Skylla, Medusa, Polyphem, der Nemeische Löwe und der Kalydonische Eber – alle sieben Ungeheuer sind besiegt!' },
    { who: W, text: 'Kein Sterblicher vor dir hat das vollbracht. Darum gebe ich dir ein Geschenk, das nur ein Kentaur geben kann: unsere Gestalt. Drücke K – und lauf schneller als der Wind!', fn: () => { gainGear('kentaur'); banner('Gestalt des Kentauren', 'K: Verwandle dich und galoppiere durch ganz Hellas!'); } }]); return; }
  opts.unshift({ label: 'Die Prüfung der Kentauren (' + legendCount() + '/7 Ungeheuer)', fn: () => talk([{ who: W, text: 'Besiege die sieben legendären Ungeheuer, dann schenke ich dir die Gestalt der Kentauren. Bisher: ' + LEGENDS.map(([k, n]) => (legendDone(k) ? '✔ ' : '✘ ') + n).join(', ') + '.' }]) });
  talk([{ who: W, text: 'Sei gegrüßt, junger Held. Ich bin Chiron, Lehrer des Achilles und des Herakles. Meine wilden Brüder im Wald östlich von hier sind weniger freundlich …', opts }]);
}

// ---------- Reittiere & Schiff ----------
function makePegasus() {
  const p = makeHorse(0xf4f0ea, false);
  p.wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.4, 1.75, 0.2); p.root.add(w);
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.0), lam(0xffffff)); m.position.set(s * 1.2, 0, 0); m.castShadow = true; w.add(m);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), lam(0xe8eef8)); m2.position.set(s * 2.6, 0, -0.1); w.add(m2);
    p.wings.push(w);
  }
  return p;
}
function makeHippo() {
  const p = makeHorse(0x3a9a9a, false);
  p.legs[2].visible = false; p.legs[3].visible = false; p.tail.visible = false;
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 6), lam(0x2a7a8a)); fin.position.set(0, 1.2, -1.6); fin.rotation.x = -Math.PI / 2; p.root.add(fin);
  const fin2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.6), lam(0x5ac0c0)); fin2.position.set(0, 1.25, -2.5); p.root.add(fin2);
  return p;
}
function makeShip() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(3.6, 1.6, 15), M.darkwood, 0, 0.2, 0);
  add(new THREE.BoxGeometry(3.7, 0.25, 15.2), M.red, 0, 1.0, 0);
  add(new THREE.ConeGeometry(0.5, 2.4, 4), M.bronze, 0, 0.0, 8.4, Math.PI / 2);
  add(new THREE.BoxGeometry(1.2, 2.2, 1.2), M.darkwood, 0, 1.6, -7.2, 0.4);
  add(new THREE.CylinderGeometry(0.15, 0.15, 8, 6), M.wood, 0, 4.8, 0.5);
  add(new THREE.BoxGeometry(6, 4.2, 0.08), M.sail, 0, 5.0, 0.7);
  add(new THREE.BoxGeometry(6.05, 0.6, 0.1), M.red, 0, 6.6, 0.72);
  add(new THREE.BoxGeometry(7, 0.2, 0.2), M.wood, 0, 7.2, 0.6);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.08, 0.08, 3, 5), M.wood, s * 2.5, 0.3, -5 + i * 2, 0, 0, s * 1.2);
  return { root: g };
}
let pegasus, hippo, ship, torch;
function toggleShip() {
  if (curD) return;
  if (player.sailing) {
    const P = player.pos;
    for (let r = 4; r <= 45; r += 2) for (let a = 0; a < 6.28; a += 0.3) { const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (player.realm ? groundAt(x, z) > REALM.Y - 2 : heightAt(x, z) > 0.4) { player.sailing = false; ship.root.visible = false; player.pos.set(x, groundAt(x, z) + 0.3, z); player.vy = 0; toast('Du gehst an Land.'); return; } }
    toast('Kein Land in der Nähe – fahr näher ans Ufer (höchstens 45 m) und tippe dann ⚓.'); return;
  }
  if (!player.hasShip) { toast('Du hast noch kein Schiff. Der Schiffsbauer in Piräus verkauft welche.'); return; }
  if ((player.shipCd || 0) > clock.elapsedTime) { toast('Dein Schiff wird noch geborgen … (' + Math.ceil(player.shipCd - clock.elapsedTime) + ' s)'); return; }
  const P = player.pos;
  for (let r = 0; r <= 14; r += 2) for (let a = 0; a < 6.28; a += 0.4) { const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (player.realm ? groundAt(x, z) < REALM.Y - 5 : heightAt(x, z) < -2.2) {
    if (player.mounted) dismount(); if (player.flying) stopFlying(true);
    player.sailing = true; player.shipSpeed = 0; player.pos.set(x, (player.realm ? REALM.Y - 3.6 : 0) + 0.9, z); ship.root.visible = true; toast(TOUCH.on ? 'An Bord! Joystick steuern, ⚓ zum Anlegen.' : 'An Bord! WASD steuern, B oder E zum Anlegen.'); sfx('quest'); return; } }
  toast('Stell dich ans Ufer, um dein Schiff zu rufen.');
}
function buyShip() { talkShipwright(); }
// ============================================================
// Piraten, Seeschlachten, Entern, Geisterschiff, verfluchte Insel
// ============================================================
const isNight = () => { const h = (S.time || 0) * 24; return h < 5 || h >= 20; };
const SEA_SHIPS = [], ENEMY_SHOTS = [];
function makePirateShip(ghost) {
  const s = makeShip(); const sail = ghost ? lam(0x7affc0, 0x1a6a40) : lam(0x1a1a1a);
  s.root.traverse(o => { if (o.isMesh && o.material === M.sail) o.material = sail; if (ghost && o.isMesh && (o.material === M.darkwood || o.material === M.wood)) o.material = lam(0x2a3a34, 0x061810); });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 1.8), ghost ? lam(0xd0fff0, 0x50a080) : lam(0x111111)); flag.position.set(0, 14, -1); s.root.add(flag);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lam(0xf0f0e0, 0x303030)); skull.position.set(0.05, 14.1, -0.8); s.root.add(skull);
  // ein paar Gestalten an Deck
  for (let i = 0; i < 3; i++) { const c = makeHumanoid(ghost ? { skin: 0xd8e8d8, tunic: 0x3a4a44, pants: 0x2a3430, glow: 0x103020, eyes: 0x60ffb0, weapon: 'sword' } : { tunic: [0x6a1a1a, 0x2a2a3a, 0x5a4a2a][i], veil: 0x9a1a1a, beard: true, weapon: 'sword' }); c.root.position.set(i - 1, 1.1, -3 + i * 2.5); c.root.rotation.y = rand() * 6; s.root.add(c.root); }
  return s;
}
function addSeaShip(lon, lat, r, opt = {}) {
  const [x, z] = ll(lon, lat); const m = makePirateShip(opt.ghost); scene.add(m.root);
  const S2 = { m, x, z, cx: x, cz: z, r, ang: rand() * 6.28, yaw: 0, hp: opt.ghost ? 600 : 320, maxHp: opt.ghost ? 600 : 320, ghost: !!opt.ghost, state: 'patrol', fireCd: 3, sunk: 0, name: opt.ghost ? 'Schiff des Todes' : opt.name || 'Piratenschiff', tilt: 0 };
  SEA_SHIPS.push(S2); return S2;
}
function buildPirates() {
  addSeaShip(25.0, 37.0, 160, { name: 'Piratenschiff „Schwarzer Delfin“' });
  addSeaShip(26.6, 35.95, 120, { name: 'Piratenschiff „Blutige Möwe“' });
  addSeaShip(27.6, 36.4, 150, { name: 'Piratenschiff „Hai von Rhodos“' });
  addSeaShip(23.6, 36.6, 140, { name: 'Piratenschiff „Kretischer Wolf“' });
  GHOST.ship = addSeaShip(27.9, 35.25, 70, { ghost: true });
  // Pirateninsel mit Lager
  const [px, pz] = ll(26.6, 35.75); PIRATE_ISLE.x = px; PIRATE_ISLE.z = pz;
  const f = new Frame(px, pz, 0.3);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28; const [x, z] = f.w(Math.cos(a) * 9, Math.sin(a) * 9); if (heightAt(x, z) < 0.5) continue; const g = new Frame(x, z, a); g.put(G.cone4, lam(0x6a2a1a), 0, 1.6, 0, 0, Math.PI / 4, 0, 4, 3.2, 4); }
  f.put(G.cyl8, M.darkwood, 0, 4, 0, 0, 0, 0, 0.3, 8, 0.3); f.put(G.box, lam(0x111111), 1.1, 7.2, 0, 0, 0, 0, 2.2, 1.4, 0.05);
  campfire(px + 3, pz - 2);
  for (let i = 0; i < 6; i++) { const a = rand() * 6.28, r = rr(4, 14); const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (heightAt(x, z) > 0.6) spawnEnemy('pirat', x, z); }
  PIRATE_ISLE.boss = spawnEnemy('piratenkapitaen', px + 2, pz + 3);
  LOCS.pirateninsel = { x: px, z: pz, r: 22, name: 'Insel der Piraten', sub: 'Hier hausen die Seeräuber der Ägäis', h: heightAt(px, pz) }; LOC_LIST.push(LOCS.pirateninsel);
  // Verfluchte Insel
  const [cx, cz] = ll(27.9, 35.05); GHOST.x = cx; GHOST.z = cz;
  const dead = lam(0x2a2620), ruin = lam(0x6a6a64);
  for (let i = 0; i < 12; i++) { const x = cx + rr(-22, 22), z = cz + rr(-16, 16), h = heightAt(x, z); if (h < 0.8) continue; addStatic(G.cyl8, dead, x, h + 2.2, z, rr(-0.2, 0.2), 0, rr(-0.2, 0.2), 0.3, 4.4, 0.3); addStatic(G.cyl8, dead, x + 0.6, h + 3.6, z, 0, 0, 1, 0.12, 1.6, 0.12); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const x = cx + Math.cos(a) * 7, z = cz + Math.sin(a) * 7, h = heightAt(x, z); addStatic(G.col, ruin, x, h + (i % 2 ? 1.2 : 2.6), z, 0, 0, i % 2 ? 0.3 : 0, 0.8, i % 2 ? 2.4 : 5.2, 0.8); }
  GHOST.chest = { x: cx, z: cz, opened: false };
  addStatic(G.box, lam(0x3a2a1a), cx, heightAt(cx, cz) + 0.5, cz, 0, 0.4, 0, 1.4, 1, 0.9);
  interactables.push({ pos: () => new V3(cx, heightAt(cx, cz), cz), r: 3, active: () => !S.cursedChest, label: () => isNight() ? 'Verfluchte Truhe öffnen' : 'Verfluchte Truhe (nur nachts zu öffnen)', fn: () => {
    if (!isNight()) { toast('Die Truhe ist kalt wie Eis und lässt sich nicht öffnen. Vielleicht in der Nacht …'); return; }
    S.cursedChest = true; addMoney(450); player.potions += 3; gainGear('fluchring'); save();
  } });
  finalizeStatic();
  LOCS.verflucht = { x: cx, z: cz, r: 26, name: 'Nekronesos', sub: 'Die verfluchte Insel', h: heightAt(cx, cz) }; LOC_LIST.push(LOCS.verflucht);
  // Entern & zurück
  interactables.push({ pos: () => { const s = boardableSea(); return s ? new V3(s.x, player.pos.y, s.z) : new V3(1e9, 0, 1e9); }, r: 18, active: () => !!boardableSea(), label: () => 'Entern: ' + boardableSea().name + '!', fn: () => boardSea(boardableSea()) });
  interactables.push({ pos: () => player.pos, r: 5, active: () => !!BOARD.ship && BOARD.done, label: 'Zurück auf dein Schiff', fn: leaveBoarding });
  // Schiffsreparatur beim Schiffsbauer
}
const PIRATE_ISLE = { x: 0, z: 0, boss: null }, GHOST = { x: 0, z: 0, ship: null, t: 0 }, BOARD = { ship: null, crew: [], plat: null, done: false };
function boardableSea() {
  if (!player.sailing || BOARD.ship) return null;
  for (const s of SEA_SHIPS) { if (s.sunk || !s.m.root.visible) continue; if (Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 18 && s.hp < s.maxHp * 0.45) return s; }
  return null;
}
function boardSea(s) {
  BOARD.ship = s; BOARD.done = false; BOARD.home = { x: player.pos.x, z: player.pos.z, yaw: player.yaw };
  s.state = 'boarded'; player.sailing = false; ship.root.visible = true;
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), pts = [[-1.6, -7], [1.6, -7], [-1.6, 7], [1.6, 7]].map(([lx, lz]) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]);
  BOARD.plat = { minX: Math.min(...pts.map(p => p[0])), maxX: Math.max(...pts.map(p => p[0])), minZ: Math.min(...pts.map(p => p[1])), maxZ: Math.max(...pts.map(p => p[1])), top: 1.15 };
  platforms.push(BOARD.plat);
  player.pos.set(s.x - sn * 4, 1.2, s.z - c * 4); player.vy = 0;
  const n = s.ghost ? 7 : 5;
  for (let i = 0; i < n; i++) { const lz = -5 + i * 2.2, lx = (i % 2 ? 0.8 : -0.8); const e = spawnEnemy(s.ghost ? 'skelett' : (i === n - 1 ? 'piratenkapitaen' : 'pirat'), s.x + lx * c + lz * sn, s.z - lx * sn + lz * c, s.ghost ? { name: 'Geisterpirat', hp: 90 } : undefined); e.home = [s.x, s.z]; e.state = 'chase'; e.boarding = true; BOARD.crew.push(e); }
  banner('Entern!', 'Besiege die Mannschaft der ' + s.name + '!'); sfx('quest');
}
function updateBoarding(dt) {
  if (!BOARD.ship || BOARD.done) return;
  if (player.dead) { endBoarding(); return; }
  if (BOARD.crew.every(e => e.dead)) {
    BOARD.done = true; const s = BOARD.ship, loot = s.ghost ? 700 : Math.round(rr(160, 320));
    addMoney(loot); if (rand() < 0.5 || s.ghost) player.potions += 1;
    S.piratesBeaten = (S.piratesBeaten || 0) + 1; if (s.ghost) S.ghostBeaten = true;
    banner(s.ghost ? 'Das Schiff des Todes ist bezwungen!' : 'Schiff gekapert!', loot + ' Drachmen erbeutet. Drücke E, um auf dein Schiff zurückzukehren.'); save();
  }
}
function endBoarding() { for (const e of BOARD.crew) removeEnemy(e); BOARD.crew = []; const i = platforms.indexOf(BOARD.plat); if (i >= 0) platforms.splice(i, 1); if (BOARD.ship) { BOARD.ship.sunk = 1; BOARD.ship.hp = 0; } BOARD.ship = null; BOARD.done = false; }
function leaveBoarding() { const h = BOARD.home; endBoarding(); player.pos.set(h.x, 0.9, h.z); player.yaw = h.yaw; player.sailing = true; player.shipSpeed = 0; toast('Zurück an Bord. Das gekaperte Schiff versinkt in den Wellen.'); }
function shipHpMax() { return 100 + (player.shipTier || 1) * 60; }
function shipFire() {
  if (player.atkCd > 0) return;
  player.atkCd = 1.0; sfx('swing');
  camera.getWorldDirection(_cdir);
  const o = new V3(player.pos.x, 2.6, player.pos.z);
  let tgt = null, best = 0.3;
  for (const s of SEA_SHIPS) { if (s.sunk || !s.m.root.visible) continue; const v = new V3(s.x - camera.position.x, 2 - camera.position.y, s.z - camera.position.z), d = v.length(); if (d > 160) continue; const a = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1)); if (a < best) { best = a; tgt = s; } }
  const T = tgt ? new V3(tgt.x, 2.5, tgt.z) : camera.position.clone().addScaledVector(_cdir, 120); T.y = Math.max(T.y, 1.5);
  const dist = T.distanceTo(o); T.y += dist * dist * 9.8 / (2 * 80 * 80);
  const vel = T.sub(o).normalize().multiplyScalar(80);
  const g = new THREE.Group(); const a = new THREE.Mesh(ARROW_GEO, M.darkwood); a.scale.set(2.6, 2.6, 2.2); g.add(a); const tip = new THREE.Mesh(ARROW_TIP, lam(0xff8a30, 0xff5000)); tip.scale.set(2.6, 2.6, 2.2); g.add(tip);
  g.position.copy(o); scene.add(g); arrows.push({ g, vel, t: 4, stuck: 0, dmg: 45 + playerDamage(), shipShot: true });
}
function shipShotHit(p, dmg) { for (const s of SEA_SHIPS) { if (s.sunk || !s.m.root.visible) continue; if (Math.hypot(s.x - p.x, s.z - p.z) < 7 && p.y < 9) { s.hp -= dmg; s.state = 'chase'; floatText(s.x, 6, s.z, String(Math.round(dmg)), '#ffb070', true); if (s.hp <= s.maxHp * 0.45 && !s.toldBoard) { s.toldBoard = 1; toast('Die ' + s.name + ' ist schwer beschädigt – fahr heran und drücke E zum Entern!', 'gold'); } if (s.hp <= 0) { s.sunk = 1; addMoney(60); toast(s.name + ' sinkt!', 'gold'); } return true; } } return false; }
function updateSeaShips(dt) {
  const P = player.pos, t = clock.elapsedTime, night = isNight();
  for (const s of SEA_SHIPS) {
    if (s.ghost) { const want = night || s.state === 'boarded'; if (!want && !s.sunk) { s.m.root.visible = false; continue; } }
    if (s.sunk) { s.sunk += dt; s.m.root.position.y = -0.2 - s.sunk * 1.2; s.m.root.rotation.z = Math.min(0.8, s.sunk * 0.15); if (s.sunk > 12) { s.m.root.visible = false; } if (s.sunk > 180) { s.sunk = 0; s.hp = s.maxHp; s.toldBoard = 0; s.state = 'patrol'; s.ang = rand() * 6.28; } continue; }
    const d = Math.hypot(s.x - P.x, s.z - P.z); s.m.root.visible = d < 700;
    if (s.state === 'boarded') { s.m.root.position.set(s.x, -0.2, s.z); continue; }
    let tx, tz, sp;
    if (player.sailing && d < (s.ghost ? 90 : 140) && !player.dead) s.state = 'chase'; else if (d > 220) s.state = 'patrol';
    if (s.state === 'chase') { const a = Math.atan2(P.x - s.x, P.z - s.z) + 0.6; tx = P.x - Math.sin(a) * 30; tz = P.z - Math.cos(a) * 30; sp = 24; }
    else { s.ang += dt * 0.05; tx = s.cx + Math.cos(s.ang) * s.r; tz = s.cz + Math.sin(s.ang) * s.r; sp = 12; }
    const want = Math.atan2(tx - s.x, tz - s.z); s.yaw = angLerp(s.yaw, want, Math.min(1, dt * 0.6));
    const nx = s.x + Math.sin(s.yaw) * sp * dt, nz = s.z + Math.cos(s.yaw) * sp * dt;
    if (heightAt(nx + Math.sin(s.yaw) * 8, nz + Math.cos(s.yaw) * 8) < -2) { s.x = nx; s.z = nz; } else s.yaw += dt * 1.2;
    s.m.root.position.set(s.x, Math.sin(t * 1.1 + s.r) * 0.15 - 0.2, s.z); s.m.root.rotation.set(0, s.yaw, Math.sin(t * 0.8 + s.r) * 0.05);
    // Feuern auf den Spieler
    s.fireCd -= dt;
    if (s.state === 'chase' && player.sailing && d < 75 && s.fireCd <= 0) {
      s.fireCd = s.ghost ? 2.2 : 3.0; const o = new V3(s.x, 3, s.z), T = new V3(P.x + rr(-3, 3), 1.5, P.z + rr(-3, 3)); const dist = T.distanceTo(o); T.y += dist * dist * 9.8 / (2 * 55 * 55);
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), s.ghost ? lam(0x7affc0, 0x30c080) : lam(0xff7a20, 0xff4000)); g.position.copy(o); scene.add(g);
      ENEMY_SHOTS.push({ g, vel: T.sub(o).normalize().multiplyScalar(55), t: 4, dmg: s.ghost ? 14 : 10 });
    }
  }
  for (let i = ENEMY_SHOTS.length - 1; i >= 0; i--) {
    const b = ENEMY_SHOTS[i]; b.t -= dt; b.vel.y -= 9.8 * dt; b.g.position.addScaledVector(b.vel, dt);
    const p = b.g.position;
    if (player.sailing && Math.hypot(p.x - P.x, p.z - P.z) < 6 && p.y < 5) { damageOwnShip(b.dmg); scene.remove(b.g); ENEMY_SHOTS.splice(i, 1); continue; }
    if (p.y < -0.5 || b.t <= 0) { scene.remove(b.g); ENEMY_SHOTS.splice(i, 1); }
  }
  // Gruselige Ereignisse auf der verfluchten Insel
  const gd = Math.hypot(P.x - GHOST.x, P.z - GHOST.z);
  if (gd < 120 && !curD) {
    GHOST.t -= dt;
    if (GHOST.t <= 0) {
      GHOST.t = rr(5, 12);
      const ev = rand();
      if (ev < 0.35) floatText(P.x + rr(-6, 6), P.y + 2.5, P.z + rr(-6, 6), pick(['… kehr um …', '… niemand verlässt Nekronesos …', '… wir haben dich gesehen …', '… das Gold gehört uns …']), '#a0ffd0');
      else if (ev < 0.55) { flash = Math.max(flash, 0.5); sfx('zap'); makeBolt(GHOST.x + rr(-30, 30), GHOST.z + rr(-30, 30)); }
      else if (night && ev < 0.85 && enemies.filter(e => e.cursed && !e.dead).length < 5) { const a = rand() * 6.28; const x = GHOST.x + Math.cos(a) * 12, z = GHOST.z + Math.sin(a) * 10; if (heightAt(x, z) > 0.5) { const e = spawnEnemy(rand() < 0.5 ? 'skelett' : 'schatten', x, z); e.cursed = true; e.state = 'chase'; floatText(x, heightAt(x, z) + 2.5, z, 'Ein Untoter erhebt sich!', '#a0ffd0'); } }
    }
  }
  if (player.sailing) { const hpEl = player.shipHp ?? shipHpMax(); player.shipHp = Math.min(shipHpMax(), hpEl + dt * 0.5); }
}
function damageOwnShip(d) {
  player.shipHp = (player.shipHp ?? shipHpMax()) - d; floatText(player.pos.x, 4, player.pos.z, '-' + d + ' Schiff', '#ff9a7a'); sfx('hit');
  $('damageFlash').style.opacity = 0.6; setTimeout(() => $('damageFlash').style.opacity = 0, 120);
  if (player.shipHp <= 0) {
    player.shipHp = shipHpMax() * 0.4; player.sailing = false; ship.root.visible = false; player.pos.y = -1.2; player.shipCd = clock.elapsedTime + 30;
    banner('Dein Schiff ist gesunken!', 'Schwimm ans Ufer. In 30 Sekunden kannst du es wieder rufen (der Schiffsbauer repariert es auch sofort).');
  }
}

// ---------- Mitfahren auf der Trireme (bis zu 10 Helden: Kapitän + 9) ----------
const SHIP_SEATS = 9;
function seatWorld(root, seat, out = new V3()) {
  const sc = root.scale.x, side = seat % 2 ? 1 : -1, row = Math.floor(seat / 2);
  const lx = side * 0.95 * sc, lz = (4.6 - row * 1.9) * sc, ly = 1.15 * sc, ry = root.rotation.y;
  out.set(root.position.x + Math.cos(ry) * lx + Math.sin(ry) * lz, root.position.y + ly, root.position.z - Math.sin(ry) * lx + Math.cos(ry) * lz);
  return out;
}
function boardableShip() {
  if (!NET.online || player.sailing || player.riding || player.flying || player.bird || player.mounted || curD) return null;
  let best = null, bd = 16;
  for (const [id, r] of NET.others) { const s = r.st; if (!s || s.m !== 's' || (s.sh || 0) < 3) continue; const d = Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z); if (d < bd) { bd = d; best = id; } }
  return best;
}
function shipCrew(ownerId) { const used = []; for (const [id, r] of NET.others) if (r.st && r.st.m === 'r' && r.st.r === ownerId) used.push(r.st.se || 0); return used; }
function boardShip() {
  const id = boardableShip(); if (!id) return;
  const used = shipCrew(id); let seat = -1; for (let i = 0; i < SHIP_SEATS; i++) if (!used.includes(i)) { seat = i; break; }
  const r = NET.others.get(id);
  if (seat < 0) { toast('Die Trireme von ' + r.name + ' ist voll (10/10).'); return; }
  player.riding = { id, seat }; player.swimming = false; player.vy = 0; if (player.form) setForm(null);
  toast('Du bist an Bord der Trireme von ' + r.name + ' (Platz ' + (seat + 2) + '/10). E zum Aussteigen.', 'gold'); sfx('quest');
}
function leaveShip(reason) {
  const P = player.pos; player.riding = null;
  for (let rr2 = 4; rr2 <= 30; rr2 += 2) for (let a = 0; a < 6.28; a += 0.4) { const x = P.x + Math.cos(a) * rr2, z = P.z + Math.sin(a) * rr2; if (heightAt(x, z) > 0.4) { P.set(x, groundAt(x, z) + 0.3, z); player.vy = 0; toast(reason || 'Du gehst an Land.'); return; } }
  P.y = -1.2; toast((reason ? reason + ' ' : '') + 'Du springst ins Wasser.');
}
function updateRiding(dt) {
  const R = player.riding, r = NET.others.get(R.id);
  const root = r && r.st && r.st.m === 's' && r.mounts.s ? r.mounts.s.root : null;
  if (!NET.online || !root) { leaveShip('Der Kapitän hat angelegt.'); return; }
  seatWorld(root, R.seat, player.pos); player.yaw = root.rotation.y + (R.seat % 2 ? -0.4 : 0.4); player.vy = 0; player.speedNow = 0;
  hero.root.visible = true; hero.root.position.copy(player.pos); hero.root.rotation.y = player.yaw;
  animateHumanoid(hero, 0, dt, { sitting: true }); hero.armR.rotation.x = -1.0 + Math.sin(clock.elapsedTime * 2.2) * 0.5; hero.armL.rotation.x = -1.0 + Math.sin(clock.elapsedTime * 2.2) * 0.5;
  if (horse) horse.root.visible = false;
}

function sailTo(k, price) {
  if (!spend(price)) return;
  fadeTo(() => { const d = DOCKS[k]; if (player.mounted) dismount(); player.sailing = false; ship.root.visible = false; player.pos.set(d.land[0], groundAt(d.land[0], d.land[1]) + 0.5, d.land[1]); player.vy = 0; camYaw = d.rot + Math.PI; toast('Du erreichst ' + DOCK_TITLES[k] + '.'); });
}
function talkFerry(from) {
  const D = DOCKS[from]; if (!D) return;
  const opts = [];
  for (const k of Object.keys(DOCK_TITLES)) { if (k === from || !DOCKS[k] || (k === 'sirenen' && from === 'piraeus')) continue; opts.push({ label: 'Nach ' + DOCK_TITLES[k] + ' segeln (' + DOCK_PRICE[k] + ' Drachmen)', fn: () => sailTo(k, DOCK_PRICE[k]) }); }
  if (!player.hasShip) opts.push({ label: 'Eigenes Schiff kaufen (Schiffsbauer)', fn: buyShip });
  opts.push({ label: 'Nein danke.', fn: () => { } });
  talk([{ who: 'Fährmann', text: from === 'piraeus' ? 'Meine Schiffe fahren durch die ganze Ägäis: Kreta, Thera, Seriphos, Ithaka, Troja, Rhodos und Ephesos. Zur Sireneninsel fährt niemand freiwillig – dafür brauchst du ein eigenes Schiff!' : 'Wohin soll ich dich bringen, Wanderer?', opts }]);
}
let PEG0 = null, HIPPOM = null;
function toggleFly() {
  if (!player.gear.includes('pegasus') && !player.gear.includes('hippogreif')) { toast('Besiege Medusa auf Seriphos (Pegasus) oder zähme den Hippogreif auf der Insel im Südwesten.'); return; }
  { if (!PEG0) PEG0 = pegasus; const want = player.gear.includes('hippogreif') ? (HIPPOM || (HIPPOM = makeHippogriff(), HIPPOM.root.visible = false, scene.add(HIPPOM.root), HIPPOM)) : PEG0; if (pegasus !== want) { pegasus.root.visible = false; pegasus = want; } }
  if (curD) { toast('Unter der Erde kann Pegasus nicht fliegen.'); return; }
  if (player.flying) { stopFlying(false); return; }
  if (player.mounted) dismount(); if (player.sailing) return;
  player.flying = true; pegasus.root.visible = true; player.vy = 0; player.pos.y += 1;
  toast((pegasus === HIPPOM ? 'Hippogreif' : 'Pegasus') + '! Leertaste: steigen · C: sinken · T: landen'); sfx('quest');
}
function stopFlying(force) {
  const g = Math.max(groundAt(player.pos.x, player.pos.z), -0.5);
  if (!force && player.pos.y - g > 4) { toast('Lande zuerst (C gedrückt halten).'); return; }
  player.flying = false; pegasus.root.visible = false; player.vy = 0;
}
function medusaHead() {
  if (!player.gear.includes('pegasus')) return;
  if (player.medCd > 0) { toast('Das Haupt der Medusa ruht noch … (' + Math.ceil(player.medCd) + ' s)'); return; }
  player.medCd = 20; flash = 0.6; sfx('zap');
  let n = 0;
  for (const e of enemies) if (!e.dead && Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 22) { e.stoned = e.def.boss ? 2.5 : 7; n++; floatText(e.x, e.y + 2.6, e.z, 'Versteinert', '#c8c8c0'); }
  toast(n ? n + ' Feinde versteinert!' : 'Kein Feind in der Nähe.');
}
function gainGear(k) {
  if (player.gear.includes(k)) return;
  player.gear.push(k);
  if (k === 'hephklinge') player.dmg += 25;
  if (k === 'fluchring') player.dmg += 10;
  if (k === 'herakleskeule') player.dmg += 30;
  if (k === 'argosauge') player.dmg += 20;
  if (k === 'ladonschuppe') { player.maxHp += 100; player.hp += 100; }
  if (k === 'olympklinge') { const wi = WEAPONS.findIndex(w => w.olymp); ownWeapons(); if (!player.weapons.includes(wi)) player.weapons.push(wi); player.wTier = wi; player.bowMode = player.blitzMode = player.javMode = false; refreshHeroLook(); }
  if (k === 'poseidon') player.dmg += 15;
  banner(GEAR[k].name, GEAR[k].desc);
  toast('Göttlicher Schatz: ' + GEAR[k].name, 'gold');
  if (WEAPONS.some(w => w.gear === k)) { ownWeapons(); setTimeout(() => toast('⚔ Neue Waffe im Heldenmenü (I → Ausrüstung) – dort kannst du sie ausrüsten.', 'gold'), 1800); }
  refreshHeroLook(); save();
}

// ---------- Mythische Kreaturen (Modelle) ----------
function makeCentaur(o) {
  const hz = makeHorse(o.body ?? 0x7a5230, false, true);
  const hu = makeHumanoid(Object.assign({}, o, { scale: undefined }));
  hu.legL.visible = false; hu.legR.visible = false;
  hu.root.position.set(0, 0.85, 0.75); hz.root.add(hu.root);
  return { root: hz.root, legs: hz.legs, lower: hz.lower, tail: hz.tail, phase: 0, legL: hu.legL, legR: hu.legR, armL: hu.armL, armR: hu.armR, head: hu.head, weapon: hu.weapon, centaur: true };
}
function makeHarpy() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const fe = lam(0x6a4a3a);
  add(new THREE.BoxGeometry(0.5, 0.8, 0.4), fe, 0, 1.2, 0);
  add(new THREE.SphereGeometry(0.2, 10, 8), lam(0xc9a080), 0, 1.8, 0.05);
  add(new THREE.SphereGeometry(0.22, 10, 8, 0, 6.3, 0, 1.8), lam(0x1a1008), 0, 1.84, -0.02);
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.03, 6, 4), lam(0xff3020, 0xff2000), s * 0.07, 1.83, 0.2);
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.06, 0.4, 4), lam(0xd0c080), s * 0.12, 0.65, 0.05).rotation.x = Math.PI;
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.25, 1.5, -0.05); g.add(w); add(new THREE.BoxGeometry(1.6, 0.06, 0.7), fe, s * 0.8, 0, 0, w); wings.push(w); }
  return { root: g, wings, phase: 0 };
}
function makeSkylla() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const sk = lam(0x2f6a6a), dk = lam(0x1a3a3a);
  add(new THREE.SphereGeometry(1, 16, 12), sk, 0, 1.4, 0).scale.set(2.2, 1.5, 2.2);
  const necks = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const n = new THREE.Group(); n.position.set(Math.cos(a) * 1.2, 2.4, Math.sin(a) * 1.2 + 0.6); n.rotation.y = a; g.add(n);
    const neck = add(new THREE.CylinderGeometry(0.22, 0.32, 3, 8), sk, 0, 1.5, 0, n);
    const head = add(new THREE.BoxGeometry(0.5, 0.45, 0.8), dk, 0, 3.1, 0.25, n);
    add(new THREE.BoxGeometry(0.42, 0.08, 0.5), lam(0xf0f0e0), 0, -0.2, 0.25, head);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.06, 6, 4), lam(0xffee40, 0xffcc00), s * 0.16, 0.12, 0.3, head);
    necks.push(n);
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const t = add(new THREE.ConeGeometry(0.3, 2.6, 6), dk, Math.cos(a) * 2.2, 0.3, Math.sin(a) * 2.2); t.rotation.z = Math.cos(a) * 1.3; t.rotation.x = -Math.sin(a) * 1.3; }
  return { root: g, necks, phase: 0 };
}

// ============================================================
// Mehrspieler & Cloud-Speicher (Cloudflare Worker, siehe /server)
// ============================================================
const NET = { ws: null, id: null, others: new Map(), sendT: 0, retry: 2, lastCloud: 0, chatOpen: false, online: false, room: 'lobby-1', max: 30, towns: null, lobbies: [] };
const CAPE_COLORS = [0x1c3a7a, 0x7a1c1c, 0x1c6a3a, 0x6a1c6a, 0x8a6a1c, 0x1c6a7a, 0x3a3a3a, 0xb04a1a];
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
function serverBase() { return (lsGet('hellas-server') || window.HELLAS_SERVER || '').trim().replace(/\/$/, ''); }
function mpEnabled() { return !!serverBase() && !!NET.account && !NET.banned; }
function heroName() { return NET.account ? NET.account.name : (lsGet('hellas-name') || 'Held').slice(0, 20); }
function nameHash(n) { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
function lookForNet() { const l = heroLook(); return { tunic: l.tunic, cape: l.cape, crest: l.crest, armor: l.armor, helmetCol: l.helmetCol || undefined, shieldEmblem: l.shieldEmblem, weapon: l.weapon }; }
function netConnect() {
  if (!mpEnabled() || NET.ws) return;
  let ws;
  try { ws = new WebSocket(serverBase().replace(/^http/, 'ws') + '/ws?room=' + encodeURIComponent(NET.room)); } catch (e) { return; }
  NET.ws = ws;
  ws.onopen = () => { NET.online = true; NET.retry = 2; ws.send(JSON.stringify({ t: 'hello', token: NET.account.token, look: lookForNet() })); updateOnlineBadge(); };
  ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } netHandle(m); };
  ws.onclose = () => {
    const was = NET.online; NET.ws = null; NET.online = false; NET.id = null;
    if (player.sleeping) { player.sleeping = false; sleepUI(); }
    for (const id of [...NET.others.keys()]) removeRemote(id);
    updateOnlineBadge();
    if (NET.banned || NET.noRetry) return;
    if (was) toast('Verbindung zum Server verloren – versuche erneut …');
    if (NET.fullHop) { NET.fullHop = false; NET.retry = 0.5; } else NET.retry = Math.min(60, NET.retry * 2);
    setTimeout(netConnect, NET.retry * 1000);
  };
  ws.onerror = () => { };
}
function netHandle(m) {
  if (m.t === 'welcome') {
    NET.id = m.id; NET.room = m.room; NET.max = m.max || 10;
    for (const p of m.players) addRemote(p);
    NET.towns = m.towns; syncTowns();
    if (m.clock) setNetClock(m.clock);
    toast(lobbyLabel(NET.room) + ': ' + (m.players.length ? m.players.length + ' weitere Helden' : 'du bist der erste Held hier'), 'gold');
  }
  else if (m.t === 'denied' || m.t === 'banned') { NET.noRetry = true; if (m.t === 'banned') { NET.banned = true; banner('Du wurdest gebannt', 'Ein Admin hat dein Konto gesperrt.'); } else toast('Verbindung abgelehnt: ' + m.reason); }
  else if (m.t === 'full') { toast(lobbyLabel(NET.room) + ' ist voll (' + m.max + '/' + m.max + ') – wechsle in die nächste Lobby …'); NET.room = 'lobby-' + (+NET.room.split('-')[1] + 1); NET.fullHop = true; }
  else if (m.t === 'towns') {
    const before = NET.towns || {};
    NET.towns = m.towns;
    for (const [k, T] of Object.entries(m.towns)) { const B = before[k]; if (B && isMine(B) && T && !isMine(T)) banner('Deine Stadt ' + T.name + ' wurde erobert!', 'Von ' + T.ownerName + ' – hol sie dir zurück!'); }
    syncTowns();
    if (m.event) { chatLine('Herold', m.event, false); if (m.by !== NET.id) toast(m.event); }
  }
  else if (m.t === 'clock') {
    setNetClock(m);
    if (m.morning) {
      const was = player.sleeping; player.sleeping = false; sleepUI();
      fadeTo(() => { if (was) { player.hp = player.maxHp; player.stamina = 100; } banner('Ein neuer Tag beginnt', m.n + ' von ' + m.total + ' Helden haben geschlafen – die Nacht ist vorbei.'); });
    }
  }
  else if (m.t === 'sleep') {
    NET.sleepInfo = m; sleepUI();
    if (m.name && m.name !== (NET.account && NET.account.name) && m.on) toast('💤 ' + m.name + ' schläft (' + m.n + '/' + m.need + ' für den Morgen)');
  }
  else if (m.t === 'gift') {
    const n = Math.floor(+m.amount || 0); if (n > 0) { addMoney(n); save(); cloudSave(true); banner('💰 Geschenk!', 'Admin ' + m.from + ' schenkt dir ' + n + ' Drachmen.'); sfx('coin'); }
  }
  else if (m.t === 'demoted') {
    if (NET.account) { NET.account.admin = false; lsSet('hellas-session', JSON.stringify(NET.account)); }
    if (adminOpen) { adminOpen = false; $('adminPanel').classList.add('hidden'); } if (player.adminFly) { player.adminFly = false; player.flying = false; } player.godMode = false; banner('Admin-Rechte entzogen', m.by + ' hat dir die Admin-Rechte weggenommen.');
  }
  else if (m.t === 'join') { addRemote(m); toast(m.name + ' hat Hellas betreten.'); }
  else if (m.t === 'leave') { removeRemote(m.id); toast(m.name + ' hat Hellas verlassen.'); }
  else if (m.t === 'st') { const r = NET.others.get(m.id); if (r) { r.st = m; if (!r.seen) { r.seen = true; r.pos.set(m.x, m.y, m.z); r.yaw = m.yaw; } } }
  else if (m.t === 'look') { const r = NET.others.get(m.id); if (r) { r.look = m.look; rebuildRemote(r); } }
  else if (m.t === 'chat') { chatLine((m.admin ? '★ ' : '') + m.name, m.text, m.id === NET.id); const r = NET.others.get(m.id); if (r) r.bubble = { text: m.text, t: 6 }; }
  updateOnlineBadge();
}
function remoteLook(look) { return Object.assign({ tunic: 0x9b1c1c, armor: 0x7a5a3a, helmet: true, crest: 0xe8c46a, shield: true, shieldCol: 0xb98d3a, shieldEmblem: 0x1c3a7a, weapon: 'sword', cape: 0x1c3a7a, pants: 0x3a2a1e, hair: 0x2a1a0e }, look || {}); }
function addRemote(p) {
  if (!p || p.id === NET.id || NET.others.has(p.id)) return;
  const r = { id: p.id, name: p.name, admin: !!p.admin, look: p.look, h: null, pos: new V3(0, -500, 0), yaw: 0, st: p.st || null, seen: false, mounts: {}, atkT: 0, lastAtk: false, bubble: null };
  if (p.st) { r.pos.set(p.st.x, p.st.y, p.st.z); r.seen = true; }
  rebuildRemote(r);
  NET.others.set(p.id, r);
}
function rebuildRemote(r) { if (r.h) scene.remove(r.h.root); r.h = makeHumanoid(remoteLook(r.look)); scene.add(r.h.root); }
function removeRemote(id) { const r = NET.others.get(id); if (!r) return; scene.remove(r.h.root); for (const m of Object.values(r.mounts)) scene.remove(m.root); NET.others.delete(id); }
function remoteMount(r, kind) {
  if (!r.mounts[kind]) { r.mounts[kind] = kind === 'h' ? makeHorse() : kind === 'p' ? makePegasus() : kind === 'k' ? makeHippo() : makeShip(); scene.add(r.mounts[kind].root); }
  return r.mounts[kind];
}
function updateRemotes(dt) {
  const t = clock.elapsedTime;
  for (const r of NET.others.values()) {
    const s = r.st;
    if (!s) { r.h.root.visible = false; continue; }
    const k = Math.min(1, dt * 10);
    const jump = Math.hypot(s.x - r.pos.x, s.z - r.pos.z) > 60;
    if (jump) r.pos.set(s.x, s.y, s.z); else { r.pos.x = lerp(r.pos.x, s.x, k); r.pos.y = lerp(r.pos.y, s.y, k); r.pos.z = lerp(r.pos.z, s.z, k); }
    r.yaw = angLerp(r.yaw, s.yaw, k);
    const vis = Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z) < 450;
    r.h.root.visible = vis;
    for (const [kind, m] of Object.entries(r.mounts)) m.root.visible = vis && s.m === kind;
    if (!vis) continue;
    if (s.atk && !r.lastAtk) r.atkT = 1; r.lastAtk = s.atk; r.atkT = Math.max(0, r.atkT - dt * 2.6);
    const P = r.pos; let hy = 0, sitting = false;
    if (s.m === 'h' || s.m === 'p') { hy = 1.3; sitting = true; const m = remoteMount(r, s.m); m.root.position.copy(P); m.root.rotation.y = r.yaw; animateQuad(m, s.m === 'h' ? s.sp * 0.6 : 0, dt); if (m.wings) { const f = Math.sin(t * 8) * 0.7; m.wings[0].rotation.z = 0.3 + f; m.wings[1].rotation.z = -0.3 - f; } }
    if (s.m === 'k') { hy = 1.0; sitting = true; const m = remoteMount(r, 'k'); m.root.position.set(P.x, P.y - 0.4, P.z); m.root.rotation.y = r.yaw; }
    if (s.m === 's') { const m = remoteMount(r, 's'); const T = SHIPS[s.sh || 2] || SHIPS[2]; if (m.root.scale.x !== T.scale) { m.root.scale.setScalar(T.scale); m.root.traverse(o => { if (o.isMesh && (o.material === M.sail || o.userData.sail)) { o.material = lam(T.sail); o.userData.sail = true; } }); } m.root.position.set(P.x, -0.2, P.z); m.root.rotation.y = r.yaw; r.h.root.position.set(P.x - Math.sin(r.yaw) * 5.5, P.y + 0.3, P.z - Math.cos(r.yaw) * 5.5); }
    else if (s.m === 'r') {
      const own = s.r === NET.id && player.sailing ? ship.root : (NET.others.get(s.r) && NET.others.get(s.r).mounts.s ? NET.others.get(s.r).mounts.s.root : null);
      if (own) { seatWorld(own, s.se || 0, r.h.root.position); r.yaw = own.rotation.y + ((s.se || 0) % 2 ? -0.4 : 0.4); } else r.h.root.position.set(P.x, P.y, P.z);
      sitting = true;
    }
    else r.h.root.position.set(P.x, P.y + hy + (s.m === 'z' ? 0.3 : 0), P.z);
    r.h.root.rotation.y = r.yaw; r.h.root.rotation.x = s.m === 'z' ? -Math.PI / 2 : 0;
    animateHumanoid(r.h, sitting || s.m === 'z' ? 0 : s.sp, dt, { attack: r.atkT, sitting });
    if (r.bubble) { r.bubble.t -= dt; if (r.bubble.t <= 0) r.bubble = null; }
  }
}
function netSend(dt) {
  if (!NET.ws || NET.ws.readyState !== 1 || !NET.id) return;
  NET.sendT -= dt; if (NET.sendT > 0) return; NET.sendT = 0.12;
  const P = player.pos;
  const m = player.sleeping ? 'z' : player.sailing ? 's' : (player.flying || player.bird) ? 'p' : player.form === 'centaur' ? 'h' : player.form === 'siren' ? 'k' : player.mounted ? 'h' : (player.swimming && player.gear.includes('poseidon')) ? 'k' : '';
  const st = { t: 'st', x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +player.yaw.toFixed(2), sp: +Math.min(60, player.speedNow).toFixed(1), m: player.riding ? 'r' : m, atk: player.atkAnim > 0.5, d: curD ? curD.idx : -1, sh: player.sailing ? (player.shipTier || 0) : 0, r: player.riding ? player.riding.id : '', se: player.riding ? player.riding.seat : 0 };
  const key = JSON.stringify(st), now = performance.now();
  if (key === NET.lastSt && now - (NET.lastStT || 0) < 1000) return;
  NET.lastSt = key; NET.lastStT = now;
  NET.ws.send(key);
}
function netSendLook() { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify({ t: 'look', look: lookForNet() })); }
// ---------- Gemeinsame Tageszeit & Schlafen ----------
function netReady() { return !!(NET.online && NET.ws && NET.ws.readyState === 1 && NET.id); }
function setNetClock(c) { if (c && typeof c.t0 === 'number') NET.clock = { t0: c.t0, off: c.off, skew: (c.now || Date.now()) - Date.now() }; }
function netTime() { const c = NET.clock; return (((c.off + (Date.now() + c.skew - c.t0) / 480000) % 1) + 1) % 1; }
function startSleep(where) {
  if (!isNight()) { toast('Schlafen kannst du nur nachts (ab 20 Uhr).'); return; }
  if (clock.elapsedTime - (player.lastHurt || -99) < 5) { toast('Mitten im Kampf kannst du nicht schlafen.'); return; }
  if (!netReady()) { fadeTo(() => { S.time = 0.27; player.hp = player.maxHp; player.stamina = 100; toast('Gut geschlafen – ein neuer Tag beginnt!', 'gold'); save(); }); return; }
  player.sleeping = true; player.sleepAt = player.pos.clone(); player.speedNow = 0; if (player.vel) player.vel.set(0, 0, 0);
  NET.sleepInfo = null; NET.ws.send(JSON.stringify({ t: 'sleep', on: true })); sleepUI();
  toast('💤 Du legst dich ' + (where === 'Bett' ? 'ins Bett' : 'ans Lagerfeuer') + '. Schläft die Mehrheit der Helden, beginnt der Morgen.');
}
function wakeUp(msg) {
  if (!player.sleeping) return; player.sleeping = false; sleepUI();
  if (netReady()) NET.ws.send(JSON.stringify({ t: 'sleep', on: false }));
  if (msg) toast(msg);
}
function sleepUI() {
  const b = $('sleepBox'); if (!b) return;
  b.style.display = player.sleeping ? 'block' : 'none'; if (!player.sleeping) return;
  const I = NET.sleepInfo, total = NET.others.size + 1, need = I ? I.need : Math.floor(total / 2) + 1, n = I ? I.n : 1;
  $('sleepTxt').textContent = '💤 Du schläfst … ' + n + ' von ' + need + ' Schläfern für den Morgen (' + (I ? I.total : total) + ' Helden in der Lobby)';
}
function updateSleep(dt) {
  if (!player.sleeping) return;
  if (!isNight()) { wakeUp(); return; }
  if (!netReady()) { player.sleeping = false; sleepUI(); return; }
  if (player.dead || clock.elapsedTime - (player.lastHurt || -99) < 0.5) { wakeUp('Du wurdest geweckt!'); return; }
  if (player.sleepAt) player.pos.copy(player.sleepAt);
  player.hp = Math.min(player.maxHp, player.hp + dt * 4);
}
function lobbyLabel(r) { return 'Lobby ' + String(r || '').split('-')[1]; }
function updateOnlineBadge() {
  const b = $('online'); if (!b) return;
  if (!serverBase()) { b.textContent = ''; return; }
  b.textContent = NET.online ? '🌐 ' + lobbyLabel(NET.room) + ' · ' + (NET.others.size + 1) + '/' + NET.max + ' Helden' : (mpEnabled() ? '🌐 Verbinde …' : '');
}
// ---------- Chat ----------
function chatLine(name, text, mine) {
  const box = $('chatLog'); if (!box) return;
  const d = document.createElement('div'); d.className = 'chatline';
  const b = document.createElement('b'); b.textContent = name + ': '; if (mine) b.style.color = '#ffd24a';
  d.appendChild(b); d.appendChild(document.createTextNode(text));
  box.appendChild(d); while (box.children.length > 8) box.firstChild.remove();
  setTimeout(() => d.classList.add('old'), 15000);
}
function openChat() {
  if (!NET.online) { toast('Der Chat ist nur online verfügbar.'); return; }
  NET.chatOpen = true; for (const k in keys) keys[k] = false;
  const inp = $('chatInput'); inp.classList.remove('hidden'); inp.value = ''; inp.focus();
}
function closeChat(send) {
  const inp = $('chatInput'); const text = inp.value.trim();
  if (send && text && NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify({ t: 'chat', text: text.slice(0, 160) }));
  inp.blur(); inp.classList.add('hidden'); NET.chatOpen = false;
}
async function loadLobbies() {
  const sel = $('lobbySel'); sel.classList.remove('hidden');
  try { const j = await (await fetch(serverBase() + '/api/lobbies')).json(); NET.lobbies = j.lobbies || []; NET.max = j.max || 10; } catch (e) { NET.lobbies = []; }
  sel.innerHTML = '';
  const add = (v, t, dis) => { const o = document.createElement('option'); o.value = v; o.textContent = t; o.disabled = !!dis; sel.appendChild(o); };
  add('auto', 'Automatisch – freie Lobby beitreten');
  for (const l of NET.lobbies) add(l.room, lobbyLabel(l.room) + '  (' + l.count + '/' + l.max + ' Helden)' + (l.count >= l.max ? ' – voll' : ''), l.count >= l.max);
  add('new', 'Neue Lobby eröffnen');
}
function chooseRoom() {
  const v = $('lobbySel').value || 'auto';
  const nums = NET.lobbies.map(l => +l.room.split('-')[1]);
  const fresh = () => { let n = 1; while (nums.includes(n)) n++; return 'lobby-' + n; };
  if (v === 'new') return fresh();
  if (v === 'auto') { const free = NET.lobbies.find(l => l.count < l.max); return free ? free.room : fresh(); }
  return v;
}
// ---------- Konto (Name + Passwort), Cloud-Spielstand & Rangliste ----------
function saveKey() { return 'hellas-save' + (NET.account ? '-' + NET.account.name.toLowerCase() : ''); }
async function accCall(body, path = '/api/account') {
  const r = await fetch(serverBase() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: 'Serverfehler' }));
  if (!r.ok || j.error) { const e = new Error(j.error || 'Fehler'); e.banned = j.banned; throw e; }
  return j;
}
function grantAdminGear() {
  if (!NET.account || !NET.account.admin) return;
  let got = false;
  for (const k of ['keraunos', 'blitzvogel']) if (!player.gear.includes(k)) { player.gear.push(k); got = true; }
  if (got && started) setTimeout(() => toast('⚡ Admin: Keraunos (X/V) und Blitzadler (U) freigeschaltet', 'gold'), 2500);
}
function setAccount(j) {
  NET.account = { name: j.name, token: j.token, admin: !!j.admin };
  lsSet('hellas-session', JSON.stringify(NET.account));
  if (j.data) lsSet(saveKey(), JSON.stringify(j.data));
  updateMenuAccount();
  if (started) grantAdminGear();
}
function logout() {
  if (NET.account) accCall({ op: 'logout', token: NET.account.token }).catch(() => { });
  NET.account = null; try { localStorage.removeItem('hellas-session'); } catch (e) { }
  updateMenuAccount();
}
function updateMenuAccount() {
  const acc = NET.account, has = !!serverBase();
  $('loginBox').classList.toggle('hidden', !!acc || !has);
  $('accInfo').classList.toggle('hidden', !acc);
  $('lobbySel').classList.toggle('hidden', !acc);
  if (acc) $('accLabel').textContent = acc.name + (acc.admin ? ' (Admin)' : '');
  $('btnLoad').classList.toggle('hidden', !loadSave());
  $('btnNew').textContent = acc ? 'Neues Spiel (online)' : 'Neues Spiel (offline)';
  $('mpStatus').textContent = !has ? 'Einzelspieler (kein Server eingerichtet)' : acc ? '🌐 Angemeldet – Mehrspieler, Cloud-Speicher und Rangliste aktiv' : 'Melde dich an, um online zu spielen – oder spiel offline.';
  if (acc) loadLobbies();
}
function cloudSave(force) {
  if (!NET.account || !serverBase()) return;
  const now = Date.now(); if (!force && now - NET.lastCloud < 30000) return; NET.lastCloud = now;
  accCall({ op: 'save', token: NET.account.token, data: saveData() }).catch(() => { });
}
async function showLeaderboard() {
  const el = $('leader'); if (!el) return;
  if (!serverBase()) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden'); el.textContent = 'Lade …';
  try {
    const j = await (await fetch(serverBase() + '/api/leaderboard')).json();
    el.textContent = '';
    const h = document.createElement('h3'); h.textContent = 'Heldenrangliste'; el.appendChild(h);
    const ol = document.createElement('ol');
    for (const row of j.top || []) { const li = document.createElement('li'); li.textContent = row.name + ' – ' + row.score; ol.appendChild(li); }
    if (!(j.top || []).length) ol.textContent = 'Noch keine Helden eingetragen.';
    el.appendChild(ol);
    const c = document.createElement('div'); c.className = 'code'; c.textContent = NET.account ? 'Angemeldet als ' + NET.account.name + ' – dein Spielstand wird automatisch in der Cloud gespeichert.' : 'Offline – melde dich an, um in die Rangliste zu kommen.'; el.appendChild(c);
  } catch (e) { el.textContent = 'Server nicht erreichbar.'; }
}
// ---------- Automatische Updates ----------
const UPD = { tags: null, pending: false };
async function fileTags() {
  const out = {};
  for (const f of ['game.js', 'index.html', 'config.js']) {
    const r = await fetch(f + '?check=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
    out[f] = r.headers.get('etag') || r.headers.get('last-modified') || String(r.headers.get('content-length'));
  }
  return out;
}
async function checkForUpdate() {
  if (UPD.pending || location.protocol === 'file:') return;
  try {
    const t = await fileTags();
    if (!UPD.tags) { UPD.tags = t; return; }
    if (Object.keys(t).some(k => t[k] && UPD.tags[k] && t[k] !== UPD.tags[k])) applyUpdate();
  } catch (e) { /* offline – später erneut */ }
}
function applyUpdate() {
  UPD.pending = true;
  if (!started) { location.reload(); return; }
  let n = 10;
  banner('✨ Neue Version verfügbar!', 'Dein Spielstand wird gespeichert – das Spiel aktualisiert sich in 10 Sekunden.');
  const tick = setInterval(() => {
    n--;
    if (n > 0) { if (n <= 5) toast('Update in ' + n + ' …'); return; }
    clearInterval(tick);
    if (curD) { toast('Update wartet, bis du den Dungeon verlässt.'); UPD.pending = false; return; }
    const busy = (TRIAL_FIGHT && !TRIAL_FIGHT.dead) || ARENA.run || BOARD.ship || OLY || race || player.dead || enemies.some(e => !e.dead && e.def.boss && e.state === 'chase' && Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 80);
    if (busy) { toast('Update wartet, bis der Kampf vorbei ist.'); UPD.pending = false; return; }
    save(); cloudSave(true);
    try { sessionStorage.setItem('hellas-autocontinue', '1'); } catch (e) { }
    setTimeout(() => location.reload(), 400);
  }, 1000);
}
function autoContinueAfterUpdate() {
  let flag = null; try { flag = sessionStorage.getItem('hellas-autocontinue'); sessionStorage.removeItem('hellas-autocontinue'); } catch (e) { }
  if (!flag) return;
  const t0 = Date.now();
  const go = () => {
    if (started) return;
    const waitingForLogin = lsGet('hellas-session') && !NET.account && Date.now() - t0 < 5000;
    if (waitingForLogin) { setTimeout(go, 250); return; }
    startGame(!!loadSave());
    setTimeout(() => toast('✨ Spiel aktualisiert – viel Spaß mit der neuen Version!', 'gold'), 1500);
  };
  setTimeout(go, 300);
}
function setupMenuNet() {
  const q = new URLSearchParams(location.search);
  if (q.get('server') !== null) lsSet('hellas-server', q.get('server'));
  const has = !!serverBase();
  $('accName').value = lsGet('hellas-name') || '';
  const doAcc = async (register) => {
    const name = $('accName').value.trim(), password = $('accPw').value;
    if (!name || !password) { $('mpStatus').textContent = '⚠ Bitte Name und Passwort eingeben.'; return; }
    $('mpStatus').textContent = register ? 'Registriere …' : 'Melde an …';
    try { setAccount(await accCall({ op: register ? 'register' : 'login', name, password })); lsSet('hellas-name', name); $('accPw').value = ''; }
    catch (e) { $('mpStatus').textContent = '⚠ ' + e.message; }
  };
  $('btnLogin').onclick = () => doAcc(false);
  $('btnRegister').onclick = () => doAcc(true);
  $('accPw').onkeydown = (e) => { if (e.key === 'Enter') doAcc(false); };
  $('accName').oninput = () => lsSet('hellas-name', $('accName').value.trim().slice(0, 20));
  $('btnLogout').onclick = (e) => { e.preventDefault(); logout(); };
  updateMenuAccount();
  if (!has) return;
  fetch(serverBase() + '/').then(r => r.json()).then(() => {
    let s = null; try { s = JSON.parse(lsGet('hellas-session') || 'null'); } catch (e) { }
    if (s && s.token) accCall({ op: 'session', token: s.token }).then(j => setAccount(Object.assign(j, { token: s.token }))).catch(() => { try { localStorage.removeItem('hellas-session'); } catch (e) { } updateMenuAccount(); });
  }).catch(() => { $('loginBox').classList.add('hidden'); $('mpStatus').textContent = '⚠ Server nicht erreichbar – Einzelspieler'; });
}

// ---------- Admin-Menü ----------
let adminOpen = false;
function toggleAdmin() {
  if (!NET.account || !NET.account.admin) return;
  adminOpen = !adminOpen;
  $('adminPanel').classList.toggle('hidden', !adminOpen);
  if (adminOpen) { for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); renderAdmin(); }
}
function adminBtn(label, fn, cls = '') { const b = document.createElement('button'); b.textContent = label; b.className = 'abtn ' + cls; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; }
async function adminPromote(name) {
  try { const j = await accCall({ op: 'promote', token: NET.account.token, name }, '/api/admin'); toast(j.name + ' ist jetzt Admin (nach neuem Anmelden).', 'gold'); }
  catch (e) { toast('⚠ ' + e.message); }
  renderAdmin();
}
async function adminGive(name) {
  let v = null; try { if (document.pointerLockElement) document.exitPointerLock(); v = window.prompt('Wie viele Drachmen soll ' + name + ' bekommen?', '1000'); } catch (e) { }
  if (v === null) return; const amount = Math.floor(+String(v).replace(/[^0-9]/g, '') || 0);
  if (!(amount > 0)) { toast('Bitte einen Betrag größer als 0 eingeben.'); return; }
  try { const j = await accCall({ op: 'give', token: NET.account.token, name, amount }, '/api/admin'); toast('💰 ' + j.name + ' bekommt ' + j.amount + ' Drachmen.', 'gold'); }
  catch (e) { toast('⚠ ' + e.message); }
}
async function adminDemote(name) {
  if (!confirm(name + ' wirklich die Admin-Rechte wegnehmen?')) return;
  try { const j = await accCall({ op: 'demote', token: NET.account.token, name }, '/api/admin'); toast(j.name + ' ist kein Admin mehr.', 'gold'); }
  catch (e) { toast('⚠ ' + e.message); }
  renderAdmin();
}
async function adminBan(name, ban) {
  try { const j = await accCall({ op: ban ? 'ban' : 'unban', token: NET.account.token, name }, '/api/admin'); toast((ban ? 'Gebannt: ' : 'Entbannt: ') + j.name, 'gold'); }
  catch (e) { toast('⚠ ' + e.message); }
  renderAdmin();
}
let ADMIN_TAB = 'me', ADMIN_SPAWN_N = 5;
function adminSpawn(type, n) {
  if (curD) { toast('In Höhlen und Tempeln kann man keine Kreaturen spawnen.'); return; }
  n = Math.max(1, Math.min(100, n | 0)); const P = player.pos, big = (EDEF[type].hitR || 0) > 1;
  for (let i = 0; i < n; i++) { const a = player.yaw + (i / n - 0.5) * 2.4 + rr(-0.15, 0.15), r = (big ? 16 : 9) + Math.floor(i / 12) * 4 + rr(0, 3); const [x, z] = landNear(P.x + Math.sin(a) * r, P.z + Math.cos(a) * r);
    const e = spawnEnemy(type, x, z); e.adminSpawn = true; e.yaw = Math.atan2(P.x - x, P.z - z); }
  toast('👹 ' + n + ' × ' + EDEF[type].name + ' gespawnt' + (n > 40 ? ' – viele Kreaturen können ruckeln!' : ''), 'gold');
  if (ADMIN_TAB === 'kreaturen' && adminOpen) renderAdmin();
}
async function renderAdmin() {
  const body = $('adminBody'); body.textContent = '';
  const sec = (t) => { const h = document.createElement('h4'); h.textContent = t; body.appendChild(h); };
  const tabs = document.createElement('div'); tabs.className = 'htabs';
  for (const [id, lab] of [['me', '🧍 Ich'], ['events', '⚔ Events'], ['kreaturen', '👹 Kreaturen'], ['orte', '🌍 Orte'], ['spieler', '👥 Spieler']]) tabs.appendChild(adminBtn(lab, () => { ADMIN_TAB = id; renderAdmin(); }, ADMIN_TAB === id ? 'on' : ''));
  body.appendChild(tabs);
  const tab = ADMIN_TAB;
  if (tab === 'me') {
  sec('Bewegung');
  body.appendChild(adminBtn(player.adminFly ? '✈ Fliegen: AN (klicken zum Ausschalten)' : '✈ Fliegen: AUS (klicken zum Einschalten)', () => { player.adminFly = !player.adminFly; if (player.adminFly) { if (player.mounted) dismount(); player.flying = false; player.sailing = false; toast('Admin-Flug: WASD, Leertaste hoch, C runter, Shift schnell'); } else player.vy = 0; renderAdmin(); }, player.adminFly ? 'on' : ''));
  body.appendChild(adminBtn(player.godMode ? '🛡 Unsterblich: AN (klicken zum Ausschalten)' : '🛡 Unsterblich: AUS (klicken zum Einschalten)', () => { player.godMode = !player.godMode; if (player.godMode) { player.hp = player.maxHp; toast('Du bist unsterblich – kein Schaden mehr.', 'gold'); } else toast('Unsterblichkeit aus.'); renderAdmin(); }, player.godMode ? 'on' : ''));
  if (player.realm && !trialState().done) body.appendChild(adminBtn('⚡ Wolkenprüfung: aktuellen Kampf als gewonnen werten', () => { const T = trialState(); if (TRIAL_FIGHT) { removeEnemy(TRIAL_FIGHT); TRIAL_FIGHT = null; } if (T.bosses < 5) { T.bosses++; T.fighting = false; toast('Kampf ' + T.bosses + '/5 als gewonnen gewertet.', 'gold'); } else if (T.sages.length < 4) { T.sages = [0, 1, 2, 3]; toast('Weise als überzeugt gewertet.', 'gold'); } checkTrialDone(); save(); renderAdmin(); }));
  const hint = document.createElement('div'); hint.className = 'ahint'; hint.textContent = 'Im Flug: Leertaste = hoch, C = runter, Shift = schnell. Du bist unverwundbar und unsichtbar für Gegner.'; body.appendChild(hint);
  sec('Geld');
  { const row = document.createElement('div'); row.className = 'arow';
    const inp = document.createElement('input'); inp.className = 'ainp'; inp.type = 'number'; inp.value = '1000'; inp.min = '1'; row.appendChild(inp);
    row.appendChild(adminBtn('Mir geben', () => { const n = Math.max(0, Math.min(1000000, Math.floor(+inp.value || 0))); if (n) { addMoney(n); save(); renderAdmin(); } }));
    body.appendChild(row); }
  }
  if (tab === 'events') {
  sec('⚔ Live-Events (Story in 8 Teilen)');
  { const info = document.createElement('div'); info.className = 'ahint';
    info.textContent = LIVE.at ? 'Event ' + (LIVE.id || 1) + ' „' + EVENT_DEFS[LIVE.id || 1].name + '“ – ' + new Date(LIVE.at).toLocaleString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr (dauert 30 Minuten, für alle Spieler)' + (liveEventOn() ? ' – LÄUFT GERADE' : Date.now() > LIVE.at + INV_WINDOW ? ' – vorbei' : '') : 'Kein Termin festgelegt.';
    body.appendChild(info);
    const sel = document.createElement('select'); sel.className = 'ainp'; sel.style.width = '100%'; for (const id of EVENT_ORDER) { const o = document.createElement('option'); o.value = id; o.textContent = id + '. ' + EVENT_DEFS[id].name + (EVENT_DEFS[id].money ? '' : ' (Invasion)'); if (id === (LIVE.id || 1)) o.selected = true; sel.appendChild(o); } body.appendChild(sel);
    const row = document.createElement('div'); row.className = 'arow';
    const inp = document.createElement('input'); inp.className = 'ainp'; inp.type = 'datetime-local'; inp.style.width = '210px';
    const pad = (n) => String(n).padStart(2, '0'), d0 = new Date(LIVE.at && LIVE.at > Date.now() ? LIVE.at : Date.now() + 3600000); inp.value = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate()) + 'T' + pad(d0.getHours()) + ':' + pad(d0.getMinutes());
    row.appendChild(inp);
    row.appendChild(adminBtn('Termin speichern', async () => { const at = new Date(inp.value).getTime(); if (!(at > 0)) { toast('Bitte Tag und Uhrzeit wählen.'); return; } try { const id = +sel.value; await accCall({ op: 'event', token: NET.account.token, at, id }, '/api/admin'); LIVE.at = at; LIVE.id = id; LIVE.liveShown = null; toast('⚔ Event ' + id + ' „' + EVENT_DEFS[id].name + '“ geplant: ' + new Date(at).toLocaleString('de-DE') + ' Uhr', 'gold'); renderAdmin(); } catch (e) { toast('Fehler: ' + e.message); } }));
    body.appendChild(row);
    if (LIVE.at) body.appendChild(adminBtn('Termin löschen', async () => { try { await accCall({ op: 'event', token: NET.account.token, at: null }, '/api/admin'); LIVE.at = null; toast('Termin gelöscht.'); renderAdmin(); } catch (e) { toast('Fehler: ' + e.message); } }));
    body.appendChild(adminBtn('▶ Ausgewähltes Event jetzt testen (nur für mich)', () => { if (INV || EV) { toast('Es läuft schon ein Event.'); return; } const id = +sel.value; toggleAdmin(); fadeTo(() => { const F = evPos(id); const [x, z] = id === 1 ? [F.x - 60, F.z] : landNear(F.x + 12, F.z + 12); player.pos.set(x, heightAt(x, z) + 0.5, z); startLiveEvent(id, true); }); }));
    sec('▶ Jedes Event einzeln testen (nur für dich)');
    for (const id of EVENT_ORDER) { const r2 = document.createElement('div'); r2.className = 'arow'; const nm = document.createElement('span'); const done = id === 1 ? false : !!(S.evDone || {})[id]; nm.textContent = id + '. ' + EVENT_DEFS[id].name; r2.appendChild(nm);
      r2.appendChild(adminBtn('▶ Testen', () => { if (INV || EV) { toast('Es läuft schon ein Event.'); return; } toggleAdmin(); fadeTo(() => { const F = evPos(id); const [x, z] = id === 1 ? [F.x - 60, F.z] : landNear(F.x + 12, F.z + 12); player.pos.set(x, heightAt(x, z) + 0.5, z); startLiveEvent(id, true); }); }));
      r2.appendChild(adminBtn('📍 Hinreisen', () => { toggleAdmin(); fadeTo(() => { const F = evPos(id); const [x, z] = landNear(F.x + 25, F.z + 25); player.pos.set(x, heightAt(x, z) + 0.5, z); }); }));
      body.appendChild(r2); }
    if (INV || EV) body.appendChild(adminBtn('■ Laufendes Event abbrechen', () => { if (INV) invEnd(); if (EV) evEnd(true); toggleAdmin(); }));
  }
  }
  if (tab === 'kreaturen') {
    sec('👹 Kreaturen spawnen');
    const hint2 = document.createElement('div'); hint2.className = 'ahint'; hint2.textContent = 'Anzahl eingeben und auf eine Kreatur tippen – sie erscheinen rund um dich. Gespawnte Bosse lassen keine einzigartige Beute fallen.'; body.appendChild(hint2);
    const row2 = document.createElement('div'); row2.className = 'arow';
    const lab2 = document.createElement('span'); lab2.textContent = 'Anzahl:'; row2.appendChild(lab2);
    const cnt = document.createElement('input'); cnt.className = 'ainp'; cnt.type = 'number'; cnt.min = '1'; cnt.max = '100'; cnt.value = String(ADMIN_SPAWN_N); cnt.style.width = '90px'; cnt.oninput = () => { ADMIN_SPAWN_N = Math.max(1, Math.min(100, Math.floor(+cnt.value || 1))); }; row2.appendChild(cnt);
    for (const n of [1, 5, 10, 25, 50]) row2.appendChild(adminBtn(String(n), () => { ADMIN_SPAWN_N = n; cnt.value = String(n); }));
    body.appendChild(row2);
    const alive = enemies.filter(e => e.adminSpawn && !e.dead).length;
    body.appendChild(adminBtn('🧹 Alle gespawnten Kreaturen entfernen (' + alive + ')', () => { for (const e of enemies.filter(e => e.adminSpawn)) removeEnemy(e); toast('Gespawnte Kreaturen entfernt.'); renderAdmin(); }, 'danger'));
    const groups = [['Tiere & Wesen', ['wolf', 'eber', 'baer', 'harpyie', 'phoenix', 'dryade', 'satyr', 'zentaur', 'schatten', 'feuergeist', 'sturmgeist', 'skelett', 'triton', 'schlangenkrieger']],
      ['Menschen & Soldaten', ['bandit', 'soldat', 'guard', 'jaeger', 'kopfgeld', 'pirat', 'piratenkapitaen', 'goettersoldat', 'titanwaechter', 'athlet']],
      ['Riesen & Ungeheuer', ['zyklop', 'gigant', 'minotaur', 'eber_boss', 'loewe', 'kerberos', 'medusa', 'hydra', 'skylla', 'chimaera', 'greif', 'talos']],
      ['Götter & Titanen', ['ares', 'apollon', 'argos', 'typhon', 'kronos', 'atlas']]];
    for (const [title, keys] of groups) {
      sec(title); const g = document.createElement('div'); g.className = 'htabs'; body.appendChild(g);
      for (const k of keys) { const D = EDEF[k]; if (!D) continue; g.appendChild(adminBtn(D.name.split(',')[0] + ' · ' + D.hp, () => adminSpawn(k, ADMIN_SPAWN_N))); }
    }
  }
  if (tab === 'orte') {
  { const Gd = DUNGEONS.find(d => d.key === 'gilde'); if (Gd && Gd.at) {
    body.appendChild(adminBtn('🗡 Zum Eingang der Schattengilde teleportieren', () => { if (curD) exitDungeon(); if (player.form) setForm(null); if (player.mounted) dismount(); fadeTo(() => { const [gx, gz] = Gd.at; player.pos.set(gx + 3, heightAt(gx + 3, gz + 3) + 0.5, gz + 3); toggleAdmin(); toast('🗡 Hier ist der geheime Eingang der Schattengilde (auf der Karte rot markiert).', 'gold'); }); }));
    body.appendChild(adminBtn('🗡 Direkt in die Schattengilde', () => { if (player.form) setForm(null); if (player.mounted) dismount(); if (curD) exitDungeon(); toggleAdmin(); enterDungeon(Gd); }));
  } }
  sec('Teleport zu wichtigen Orten');
  for (const [k, lab] of [['athen', 'Athen'], ['olymp', 'Gipfel des Olymp'], ['delphi', 'Delphi'], ['theben', 'Theben'], ['ephesos', 'Ephesos'], ['korinth', 'Korinth'], ['piraeus', 'Piräus']]) { const L = LOCS[k]; if (!L) continue; body.appendChild(adminBtn('📍 ' + lab, () => { toggleAdmin(); if (curD) exitDungeon(); fadeTo(() => { const [x, z] = landNear(L.x + 8, L.z + 8); player.pos.set(x, heightAt(x, z) + 0.5, z); }); })); }
  }
  if (tab === 'spieler') {
  sec('Spieler in dieser Lobby');
  if (!NET.others.size) { const d = document.createElement('div'); d.className = 'ahint'; d.textContent = NET.online ? 'Niemand sonst online.' : 'Nicht verbunden.'; body.appendChild(d); }
  for (const r of NET.others.values()) {
    const row = document.createElement('div'); row.className = 'arow';
    const n = document.createElement('span'); n.textContent = r.name; row.appendChild(n);
    row.appendChild(adminBtn('Hin teleportieren', () => { if (r.st) { player.pos.set(r.pos.x + 2, r.pos.y + 1, r.pos.z); toast('Teleportiert zu ' + r.name); } }));
    row.appendChild(adminBtn('💰 Geld', () => adminGive(r.name)));
    if (r.admin) row.appendChild(adminBtn('Admin wegnehmen', () => adminDemote(r.name), 'danger'));
    row.appendChild(adminBtn('Bannen', () => { if (confirm(r.name + ' wirklich bannen?')) adminBan(r.name, true); }, 'danger'));
    body.appendChild(row);
  }
  sec('Spieler suchen');
  const row = document.createElement('div'); row.className = 'arow';
  const inp = document.createElement('input'); inp.placeholder = 'Spielername'; inp.className = 'ainp'; row.appendChild(inp);
  row.appendChild(adminBtn('Bannen', () => inp.value.trim() && adminBan(inp.value.trim(), true), 'danger'));
  row.appendChild(adminBtn('Entbannen', () => inp.value.trim() && adminBan(inp.value.trim(), false)));
  row.appendChild(adminBtn('💰 Geld geben', () => inp.value.trim() && adminGive(inp.value.trim())));
  row.appendChild(adminBtn('Admin wegnehmen', () => inp.value.trim() && adminDemote(inp.value.trim()), 'danger'));
  row.appendChild(adminBtn('Zum Admin', () => inp.value.trim() && confirm(inp.value.trim() + ' zum Admin machen?') && adminPromote(inp.value.trim())));
  body.appendChild(row);
  sec('Alle Konten');
  const list = document.createElement('div'); list.className = 'alist'; list.textContent = 'Lade …'; body.appendChild(list);
  try {
    const j = await accCall({ op: 'list', token: NET.account.token }, '/api/admin');
    list.textContent = '';
    for (const a of j.accounts) {
      const r = document.createElement('div'); r.className = 'arow';
      const n = document.createElement('span'); n.textContent = a.name + (a.admin ? ' ★ Admin' : '') + (a.banned ? ' – GEBANNT' : ''); if (a.banned) n.style.color = '#ff7a6a'; r.appendChild(n);
      r.appendChild(adminBtn('💰 Geld', () => adminGive(a.name)));
      if (a.admin && a.name !== NET.account.name) r.appendChild(adminBtn('Admin wegnehmen', () => adminDemote(a.name), 'danger'));
      if (!a.admin) { r.appendChild(adminBtn('Zum Admin', () => { if (confirm(a.name + ' wirklich zum Admin machen?')) adminPromote(a.name); })); r.appendChild(a.banned ? adminBtn('Entbannen', () => adminBan(a.name, false)) : adminBtn('Bannen', () => { if (confirm(a.name + ' wirklich bannen?')) adminBan(a.name, true); }, 'danger')); }
      list.appendChild(r);
    }
  } catch (e) { list.textContent = '⚠ ' + e.message; }
  }
}
function updateAdminFly(dt, moving, sprint, canMove) {
  const P = player.pos, sp = sprint ? 160 : 55;
  if (moving) { P.x += _mv.x * sp * dt; P.z += _mv.z * sp * dt; player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * 8)); }
  if (canMove && keys.Space) P.y += sp * 0.6 * dt;
  if (canMove && (keys.KeyC || keys.ControlLeft)) P.y -= sp * 0.6 * dt;
  P.y = Math.max(P.y, curD ? curD.O.y : -30);
  player.speedNow = 0; player.swimming = false; player.vy = 0; player.hp = player.maxHp;
  hero.root.position.set(P.x, P.y, P.z); hero.root.rotation.y = player.yaw;
  animateHumanoid(hero, 0, dt, {});
  pegasus.root.visible = false; hippo.root.visible = false; ship.root.visible = false; horse.root.visible = false;
}

// ============================================================
// Tavernen, Söldner, Kopfgelder, Fahndung, Ställe, Schmiede, Schiffsbauer,
// Mythenwälder und Quiz-Nebenmissionen
// ============================================================
const HORSES = {
  gaul: { name: 'Brauner Ackergaul', cost: 0, speed: [19, 30], col: 0x6b4325 },
  rappe: { name: 'Thessalischer Rappe', cost: 150, speed: [24, 37], col: 0x1e1a18 },
  schimmel: { name: 'Arabischer Schimmel', cost: 300, speed: [28, 43], col: 0xece6dc },
  karren: { name: 'Bauernkarren', cost: 90, speed: [22, 32], col: 0x6b4325, chariot: true, style: 'karren' },
  reisewagen: { name: 'Reisewagen mit Dach', cost: 220, speed: [27, 40], col: 0x8a6a4a, chariot: true, style: 'reise' },
  wagen: { name: 'Streitwagen', cost: 450, speed: [30, 46], col: 0xece6dc, chariot: true, war: true, style: 'streit' },
  wildpferd: { name: 'Gezähmtes Wildpferd', cost: 0, speed: [25, 39], col: 0x8a6a4a, wild: true },
  nisaios: { name: 'Nisäisches Pferd (selten)', cost: 0, speed: [31, 48], col: 0xd8c8a8, wild: true },
  goldmaehne: { name: 'Goldmähne (sehr selten)', cost: 0, speed: [35, 55], col: 0xc8a040, wild: true },
  zuchtpferd: { name: 'Zuchtpferd', cost: 0, speed: [30, 46], col: 0x5a3a22, wild: true },
  hellasblut: { name: 'Hellasblut (Zucht)', cost: 0, speed: [38, 58], col: 0x2a1a12, wild: true },
  prunkwagen: { name: 'Goldener Prunkwagen', cost: 900, speed: [34, 52], col: 0xf4f0ea, chariot: true, war: true, style: 'prunk' },
  skorpion: { name: 'Skorpion (Pfeilgeschütz)', cost: 700, speed: [13, 20], col: 0x5a3a22, chariot: true, siege: 'skorpion', style: 'skorpion' },
  rammbock: { name: 'Rammbock', cost: 550, speed: [11, 18], col: 0x5a3a22, chariot: true, siege: 'rammbock', style: 'rammbock' },
  katapult: { name: 'Katapult (Steinschleuder)', cost: 1200, speed: [10, 15], col: 0x3a2a1e, chariot: true, siege: 'katapult', style: 'katapult' },
};
const WEAPONS = [
  { name: 'Kleiner Dolch', cost: 0, dmg: -6, model: 'dagger', reach: 2.6, cd: 0.4 }, { name: 'Kurzschwert (Bronze)', cost: 40, dmg: 0 }, { name: 'Eisenschwert', cost: 80, dmg: 6 },
  { name: 'Kopis (Hiebschwert)', cost: 180, dmg: 12 }, { name: 'Xiphos des Champions', cost: 350, dmg: 20 },
  { name: 'Speer (große Reichweite)', cost: 120, dmg: 8, model: 'spear', reach: 4.4, cd: 0.6 },
  { name: 'Langschwert', cost: 260, dmg: 16, model: 'longsword', reach: 3.6, cd: 0.7 },
  { name: 'Doppelaxt (Labrys)', cost: 320, dmg: 26, model: 'axe', reach: 3.1, cd: 0.9 },
  { name: 'Kriegshammer (wirft Gegner um)', cost: 480, dmg: 36, model: 'hammer', reach: 3.0, cd: 1.15, knock: true },
  { name: 'Goldenes Schwert (legendär)', cost: 0, dmg: 30, model: 'longsword', reach: 3.5, cd: 0.6, legend: true },
  { name: 'Klinge des Olymp (göttlich)', cost: 0, dmg: 95, model: 'olympblade', reach: 4.2, cd: 0.5, legend: true, olymp: true },
  // gefundene Götterwaffen (zusätzlich zu ihrem dauerhaften Bonus als Relikt)
  { name: 'Keule des Herakles (legendär)', cost: 0, dmg: 34, model: 'hammer', reach: 3.3, cd: 0.95, knock: true, legend: true, gear: 'herakleskeule' },
  { name: 'Klinge des Hephaistos (göttlich)', cost: 0, dmg: 38, model: 'fireSword', reach: 3.6, cd: 0.55, legend: true, gear: 'hephklinge' },
  { name: 'Dreizack des Poseidon (göttlich)', cost: 0, dmg: 30, model: 'trident', reach: 4.6, cd: 0.6, legend: true, gear: 'poseidon' },
  // beim Schmied kaufbar
  { name: 'Harpe (Sichelschwert)', cost: 150, dmg: 10, model: 'sword', reach: 2.8, cd: 0.45, wcol: 0xc89a50 },
  { name: 'Kriegskeule (wirft Gegner um)', cost: 200, dmg: 14, model: 'club', reach: 3.0, cd: 0.9, knock: true },
  { name: 'Dory (Hoplitenspeer)', cost: 280, dmg: 15, model: 'spear', reach: 4.6, cd: 0.6 },
  { name: 'Thrakische Sica', cost: 380, dmg: 19, model: 'sword', reach: 3.0, cd: 0.42, wcol: 0xc0c0c8 },
  { name: 'Rhomphaia', cost: 420, dmg: 22, model: 'longsword', reach: 3.8, cd: 0.7, wcol: 0xb0b8c0 },
  { name: 'Sarissa (sehr lang)', cost: 520, dmg: 24, model: 'spear', reach: 5.3, cd: 0.75 },
  { name: 'Streitaxt der Amazonen', cost: 600, dmg: 32, model: 'axe', reach: 3.2, cd: 0.85, wcol: 0xb08840 },
  { name: 'Damaszener Klinge', cost: 850, dmg: 34, model: 'longsword', reach: 3.7, cd: 0.55, wcol: 0x9aa0b0 },
  // Beute großer Bosse (drop: Gegnertyp)
  { name: 'Eberzahn-Speer (legendär)', cost: 0, dmg: 30, model: 'spear', reach: 4.8, cd: 0.6, legend: true, drop: 'eber_boss', wcol: 0xf0e8d0 },
  { name: 'Löwenklaue (legendär)', cost: 0, dmg: 36, model: 'dagger', reach: 2.8, cd: 0.3, legend: true, drop: 'loewe', wcol: 0xe8c080 },
  { name: 'Labrys des Minotauros (legendär)', cost: 0, dmg: 48, model: 'axe', reach: 3.4, cd: 0.9, knock: true, legend: true, drop: 'minotaur', wcol: 0x7a3020 },
  { name: 'Säbel des Piratenkapitäns (legendär)', cost: 0, dmg: 40, model: 'sword', reach: 3.1, cd: 0.4, legend: true, drop: 'piratenkapitaen', wcol: 0xd0d0d8 },
  { name: 'Skyllas Fangzahn (legendär)', cost: 0, dmg: 44, model: 'spear', reach: 5.0, cd: 0.6, legend: true, drop: 'skylla', wcol: 0x40c0c0, wglow: 0x104040 },
  { name: 'Giftklinge der Hydra (legendär)', cost: 0, dmg: 50, model: 'longsword', reach: 3.7, cd: 0.6, legend: true, drop: 'hydra', wcol: 0x60c040, wglow: 0x1a4a10 },
  { name: 'Schlangenschwert der Gorgo (legendär)', cost: 0, dmg: 50, model: 'sword', reach: 3.2, cd: 0.45, legend: true, drop: 'medusa', wcol: 0x70a070, wglow: 0x1a3a1a },
  { name: 'Höllenklinge des Kerberos (legendär)', cost: 0, dmg: 55, model: 'longsword', reach: 3.7, cd: 0.55, legend: true, drop: 'kerberos', wcol: 0x4060ff, wglow: 0x1a2a90 },
  { name: 'Bronzehammer des Talos (legendär)', cost: 0, dmg: 60, model: 'hammer', reach: 3.3, cd: 1.0, knock: true, legend: true, drop: 'talos', wcol: 0xc08a3a },
  { name: 'Chimärenfeuer (legendär)', cost: 0, dmg: 58, model: 'fireSword', reach: 3.6, cd: 0.55, legend: true, drop: 'chimaera' },
  { name: 'Greifenschwinge (legendär)', cost: 0, dmg: 54, model: 'spear', reach: 5.2, cd: 0.55, legend: true, drop: 'greif', wcol: 0xf0f0e0, wglow: 0x404030 },
  { name: 'Speer des Ares (göttlich)', cost: 0, dmg: 70, model: 'spear', reach: 5.0, cd: 0.55, legend: true, drop: 'ares', wcol: 0xc02020, wglow: 0x500000 },
  { name: 'Sturmklinge des Typhon (legendär)', cost: 0, dmg: 72, model: 'longsword', reach: 3.9, cd: 0.55, legend: true, drop: 'typhon', wcol: 0x90c0ff, wglow: 0x203060 },
  { name: 'Sonnenschwert des Apollon (göttlich)', cost: 0, dmg: 78, model: 'longsword', reach: 4.0, cd: 0.5, legend: true, drop: 'apollon', wcol: 0xffe070, wglow: 0x806010 },
  { name: 'Wächterspeer des Argos (legendär)', cost: 0, dmg: 64, model: 'spear', reach: 5.2, cd: 0.55, legend: true, drop: 'argos', wcol: 0x5080c0, wglow: 0x102040 },
  { name: 'Weltenhammer des Atlas (göttlich)', cost: 0, dmg: 85, model: 'hammer', reach: 3.6, cd: 1.0, knock: true, legend: true, drop: 'atlas', wcol: 0x8a7a6a },
  { name: 'Zeitenaxt des Kronos (göttlich)', cost: 0, dmg: 90, model: 'axe', reach: 3.8, cd: 0.75, legend: true, drop: 'kronos', wcol: 0x8a60c0, wglow: 0x301050 },
  // nur beim Live-Event „Die Invasion“
  { name: 'Zeichenklinge des Siegers (einzigartig)', cost: 0, dmg: 93, model: 'sigilblade', reach: 4.3, cd: 0.42, legend: true, invasion: true },
  // Live-Events 2–8: je eine einzigartige Waffe
  { name: 'Rissspeer des Himmels (einzigartig)', cost: 0, dmg: 80, model: 'spear', reach: 5.2, cd: 0.5, legend: true, ev: 2, wcol: 0xffe28a, wglow: 0x806020 },
  { name: 'Dreizack der Flut (einzigartig)', cost: 0, dmg: 82, model: 'trident', reach: 4.8, cd: 0.55, legend: true, ev: 3 },
  { name: 'Meteoritenhammer (einzigartig)', cost: 0, dmg: 85, model: 'hammer', reach: 3.6, cd: 0.95, knock: true, legend: true, ev: 4, wcol: 0xff7a30, wglow: 0x802000 },
  { name: 'Keule des Brontes (einzigartig)', cost: 0, dmg: 86, model: 'club', reach: 3.4, cd: 0.9, knock: true, legend: true, ev: 5 },
  { name: 'Blitzklinge des Urteils (einzigartig)', cost: 0, dmg: 88, model: 'longsword', reach: 4.0, cd: 0.45, legend: true, ev: 6, wcol: 0xbfe0ff, wglow: 0x305080 },
  { name: 'Schwert des Olymp-Verteidigers (einzigartig)', cost: 0, dmg: 91, model: 'longsword', reach: 4.1, cd: 0.45, legend: true, ev: 7, wcol: 0xfff0c0, wglow: 0x806030 },
  { name: 'Klinge des Schicksals (einzigartig)', cost: 0, dmg: 100, model: 'longsword', reach: 4.4, cd: 0.4, legend: true, ev: 8, wcol: 0xffffff, wglow: 0xc09020 },
];
function gainWeapon(i) {
  const w = WEAPONS[i]; if (!w || ownWeapons().includes(i)) return;
  player.weapons.push(i); save();
  banner('Neue Waffe: ' + w.name.split(' (')[0], (player.dmg + w.dmg + upLvl('dmg') * 3) + ' Schaden · Reichweite ' + (w.reach || 3) + ' – ausrüsten im Heldenmenü (I → Ausrüstung → Waffe)');
  toast('⚔ ' + w.name + ' erbeutet!', 'gold');
}
const ARMORS = [
  { name: 'Keine Rüstung (Tunika)', cost: 0, red: 0, hp: 0 }, { name: 'Leinenpanzer', cost: 70, red: 0.1, hp: 20, col: 0xe8e0cc },
  { name: 'Schuppenpanzer', cost: 160, red: 0.2, hp: 40, col: 0x8a7a5a }, { name: 'Hoplitenrüstung', cost: 320, red: 0.3, hp: 70, col: 0xd8b050 },
  { name: 'Rüstung des Achilles (legendär)', cost: 0, red: 0.45, hp: 130, col: 0xf0c850, legend: true },
  { name: 'Rüstung des Olymp (göttlich)', cost: 0, red: 0.6, hp: 250, col: 0xfff6d8, legend: true, god: true },
  { name: 'Rüstung der Schattengilde (legendär)', cost: 0, red: 0.42, hp: 110, col: 0x24212a, legend: true, shadow: true },
  // beim Schmied kaufbar
  { name: 'Lederrüstung des Jägers', cost: 120, red: 0.15, hp: 30, col: 0x7a5a3a },
  { name: 'Bronzene Glockenrüstung', cost: 450, red: 0.32, hp: 80, col: 0xb8863a },
  { name: 'Spartanische Rüstung', cost: 700, red: 0.35, hp: 95, col: 0xa82020, look: { cape: 0x8e1717, crest: 0xa01818, tunic: 0x7a1010 } },
  { name: 'Linothorax der Makedonen', cost: 950, red: 0.37, hp: 105, col: 0xf0e8d8, look: { tunic: 0x6a2a8a, crest: 0x6a2a8a } },
  { name: 'Kataphrakten-Schuppenpanzer', cost: 1400, red: 0.43, hp: 140, col: 0x6a6a72, look: { helmetCol: 0x5a5a62, cape: 0x3a3a44 } },
  // Beute großer Bosse (drop: Gegnertyp)
  { name: 'Eberhaut-Rüstung (legendär)', cost: 0, red: 0.3, hp: 70, col: 0x5a4030, legend: true, drop: 'eber_boss', look: { cape: 0x4a3020 } },
  { name: 'Fell des Nemeischen Löwen (legendär)', cost: 0, red: 0.45, hp: 120, col: 0xd8a040, legend: true, drop: 'loewe', look: { helmetCol: 0xd8a040, crest: 0xb07020, cape: 0xc08a30 } },
  { name: 'Rüstung des Minotauros (legendär)', cost: 0, red: 0.4, hp: 130, col: 0x5a2a1a, legend: true, drop: 'minotaur', look: { helmetCol: 0x4a2a1a, crest: 0x2a1a10 } },
  { name: 'Rüstung des Piratenkapitäns (legendär)', cost: 0, red: 0.36, hp: 100, col: 0x2a2a2a, legend: true, drop: 'piratenkapitaen', look: { cape: 0x111111, tunic: 0x8a1a1a, crest: 0x111111 } },
  { name: 'Schuppenpanzer der Skylla (legendär)', cost: 0, red: 0.44, hp: 130, col: 0x2a7a7a, legend: true, drop: 'skylla', look: { cape: 0x1a5a5a, crest: 0x3aa0a0 } },
  { name: 'Hydraschuppen-Rüstung (legendär)', cost: 0, red: 0.47, hp: 150, col: 0x3a6a2a, legend: true, drop: 'hydra', look: { cape: 0x2a4a1a, crest: 0x5a9a3a, helmetCol: 0x2a4a20 } },
  { name: 'Gorgonen-Rüstung (legendär)', cost: 0, red: 0.46, hp: 140, col: 0x4a6a4a, legend: true, drop: 'medusa', look: { helmetCol: 0x3a5a3a, crest: 0x7aaa5a, cape: 0x2a3a2a } },
  { name: 'Rüstung der Unterwelt (legendär)', cost: 0, red: 0.48, hp: 150, col: 0x2a2a34, legend: true, drop: 'kerberos', look: { cape: 0x1a1a2a, crest: 0x3a80ff, helmetCol: 0x22222a } },
  { name: 'Bronzepanzer des Talos (legendär)', cost: 0, red: 0.5, hp: 170, col: 0xc08a3a, legend: true, drop: 'talos', look: { helmetCol: 0xc08a3a, crest: 0x8a5a2a } },
  { name: 'Chimären-Panzer (legendär)', cost: 0, red: 0.47, hp: 150, col: 0x8a4a1a, legend: true, drop: 'chimaera', look: { cape: 0xa05a1a, crest: 0xff7a20 } },
  { name: 'Greifenfeder-Rüstung (legendär)', cost: 0, red: 0.45, hp: 140, col: 0xd8c8a0, legend: true, drop: 'greif', look: { cape: 0xf0e0b0, crest: 0xffffff } },
  { name: 'Rüstung des Ares (göttlich)', cost: 0, red: 0.52, hp: 180, col: 0x8a1010, legend: true, drop: 'ares', look: { helmetCol: 0x5a0a0a, crest: 0xff2a2a, cape: 0x5a0a0a } },
  { name: 'Sturmpanzer des Typhon (legendär)', cost: 0, red: 0.53, hp: 190, col: 0x3a4a6a, legend: true, drop: 'typhon', look: { cape: 0x2a3a5a, crest: 0x80c0ff } },
  { name: 'Sonnenrüstung des Apollon (göttlich)', cost: 0, red: 0.54, hp: 200, col: 0xffd050, legend: true, drop: 'apollon', look: { helmetCol: 0xffd050, cape: 0xffe080, crest: 0xffffff } },
  { name: 'Rüstung der hundert Augen (legendär)', cost: 0, red: 0.5, hp: 170, col: 0x3a5a8a, legend: true, drop: 'argos', look: { cape: 0x2a4a7a, crest: 0x80b0ff } },
  { name: 'Titanenpanzer des Atlas (göttlich)', cost: 0, red: 0.57, hp: 240, col: 0x7a6a5a, legend: true, drop: 'atlas', look: { helmetCol: 0x6a5a4a, cape: 0x4a3a2a } },
  { name: 'Rüstung des Kronos (göttlich)', cost: 0, red: 0.58, hp: 230, col: 0x4a3a5a, legend: true, drop: 'kronos', look: { cape: 0x2a1a3a, crest: 0xc0a0ff, helmetCol: 0x3a2a4a } },
  { name: 'Rüstung des Olympioniken (legendär)', cost: 0, red: 0.4, hp: 110, col: 0xffffff, legend: true, olympia: true, look: { crest: 0x5a7a2a, cape: 0xe8c46a } },
  // nur beim Live-Event „Die Invasion“
  { name: 'Rüstung des Draukon-Bezwingers (einzigartig)', cost: 0, red: 0.56, hp: 220, col: 0x15141c, legend: true, invasion: true, look: { tunic: 0x0e0d14, pants: 0x0e0d14, helmetCol: 0xffd34a, crest: 0xfff6d0, cape: 0xd8a820, belt: 0xffd34a, shieldEmblem: 0xffd34a, shieldCol: 0x15141c } },
  // Live-Events 2–8: je eine einzigartige Rüstung
  { name: 'Rüstung des Himmelswächters (einzigartig)', cost: 0, red: 0.5, hp: 180, col: 0xe8f0ff, legend: true, ev: 2, look: { tunic: 0xd8e4f4, helmetCol: 0xbfd8ff, crest: 0xffd34a, cape: 0x4a8ad8, shieldEmblem: 0xffd34a } },
  { name: 'Schuppenrüstung der Tiefe (einzigartig)', cost: 0, red: 0.52, hp: 190, col: 0x1f7a80, legend: true, ev: 3, look: { tunic: 0x0f4a5a, helmetCol: 0x2a9a9a, crest: 0x9affff, cape: 0x0f5a6a, shieldEmblem: 0x9affff } },
  { name: 'Sternenstahl-Rüstung (einzigartig)', cost: 0, red: 0.53, hp: 200, col: 0x5a2a20, legend: true, ev: 4, look: { tunic: 0x2a1410, helmetCol: 0x6a3020, crest: 0xff6a20, cape: 0xc04a10, shieldEmblem: 0xff8a30 } },
  { name: 'Zyklopenpanzer (einzigartig)', cost: 0, red: 0.5, hp: 260, col: 0x6a5a40, legend: true, ev: 5, look: { tunic: 0x4a3a28, helmetCol: 0x5a4a30, crest: 0x9a8a6a, cape: 0x5a4a30 } },
  { name: 'Gewitterrüstung (einzigartig)', cost: 0, red: 0.55, hp: 210, col: 0x2a3a5a, legend: true, ev: 6, look: { tunic: 0x1a2440, helmetCol: 0x3a4a70, crest: 0x9ad0ff, cape: 0x1a2a4a, shieldEmblem: 0x9ad0ff } },
  { name: 'Rüstung der Götterwacht (einzigartig)', cost: 0, red: 0.58, hp: 240, col: 0xf4ecd8, legend: true, ev: 7, look: { tunic: 0xf8f2e4, helmetCol: 0xffd34a, crest: 0xffffff, cape: 0xffd34a, shieldEmblem: 0xffd34a } },
  { name: 'Rüstung des Schicksals (einzigartig)', cost: 0, red: 0.62, hp: 300, col: 0xfff6dc, legend: true, ev: 8, look: { tunic: 0xffffff, helmetCol: 0xffe070, crest: 0xffffff, cape: 0xffe9a0, belt: 0xffd34a, shieldEmblem: 0xffd34a, shieldCol: 0xfff6dc } },
];
function gainArmor(i) {
  const A = ARMORS[i]; if (!A || ownArmors().includes(i)) return;
  player.armors.push(i); save();
  banner('Neue Rüstung: ' + A.name.split(' (')[0], '−' + Math.round(A.red * 100) + ' % Schaden, +' + A.hp + ' Leben – anlegen im Heldenmenü (I → Ausrüstung → Rüstung)');
  toast('🥋 ' + A.name + ' erbeutet!', 'gold');
}
// Rüstungen: wer eine hat, behält sie und kann im Heldenmenü wechseln
function ownArmors() {
  if (!player.armors) { player.armors = []; for (let i = 0; i <= (player.aTier || 0); i++) if (!ARMORS[i].legend) player.armors.push(i); if (S.arenaWon) player.armors.push(ARMORS.findIndex(a => a.name.startsWith('Rüstung des Achilles'))); }
  const cur = player.aTier || 0; if (!player.armors.includes(cur)) player.armors.push(cur);
  return player.armors;
}
function setArmor(i) {
  const old = ARMORS[player.aTier || 0].hp, A = ARMORS[i]; if (!A) return;
  ownArmors(); if (!player.armors.includes(i)) player.armors.push(i);
  player.aTier = i; player.maxHp += A.hp - old; player.hp = Math.min(player.hp, player.maxHp); if (player.hp <= 0) player.hp = 1;
  refreshHeroLook(); save();
}
const SHADOW_LOOK = { tunic: 0x18171c, armor: 0x2a2630, helmetCol: 0x1a1a1e, crest: 0x6a0a0a, cape: 0x3a0a0a, pants: 0x141418, belt: 0x2a1414, shieldEmblem: 0x6a0a0a };
const SHIPS = [
  null, { name: 'Fischerboot', cost: 80, speed: [16, 22], scale: 0.6, sail: 0xd8d0b8 },
  { name: 'Handelsschiff', cost: 200, speed: [22, 30], scale: 0.85, sail: 0xf2ead6 },
  { name: 'Trireme', cost: 400, speed: [28, 40], scale: 1.0, sail: 0xb02020 },
];
const MERCS = {
  speer: { name: 'Speerträger', pl: 'Speerträger', cost: 40, hp: 80, dmg: 9, look: { tunic: 0x6a5a3a, pants: 0x3a3024, weapon: 'spear', shield: true, shieldCol: 0x8a6a3a, hair: 0x2a1a0e, beard: true } },
  hoplit: { name: 'Hoplit', pl: 'Hopliten', cost: 90, hp: 140, dmg: 13, look: { tunic: 0x1c3a7a, armor: 0xb98d3a, helmet: true, crest: 0x1c3a7a, shield: true, shieldEmblem: 0x1c3a7a, weapon: 'spear', greaves: true, pants: 0x2a2a2a } },
  veteran: { name: 'Spartanischer Veteran', pl: 'Spartanische Veteranen', cost: 160, hp: 200, dmg: 19, look: { tunic: 0x8e1717, armor: 0xc99a42, helmet: true, crest: 0xa01818, shield: true, shieldEmblem: 0x8a1a1a, weapon: 'sword', cape: 0x8e1717, greaves: true, pants: 0x3a1414, beard: true } },
  buerger: { name: 'Bürgersoldat', cost: 0, hp: 100, dmg: 11, look: { tunic: 0x5a7a4a, armor: 0x8a7a5a, helmet: true, crest: 0x5a7a4a, shield: true, weapon: 'spear', pants: 0x3a3024 } },
};
const MAX_ALLIES = 100; // insgesamt: Gefolge + Stadtwachen
const guardTotal = () => Object.values(S.guards || {}).reduce((n, g) => n + g.length, 0);
const armySize = () => allies.length + guardTotal();
const allies = [];
const playerDamage = () => (player.form === 'titan' ? 2 : 1) * (player.dmg + WEAPONS[player.wTier || 0].dmg + upLvl('dmg') * 3) * (player.mounted && HORSES[player.horse || 'gaul'].war ? 1.3 : 1) * (clock.elapsedTime < (player.powerUntil || 0) ? 1.2 : 1);

function onTrack(x, z, pad = 0) { if (!SPOTS.raceStart) return false; const [sx, sz] = SPOTS.raceStart, [ex] = SPOTS.raceEnd; return x > sx - 14 - pad && x < ex + 14 + pad && Math.abs(z - sz) < 13 + pad; }
function findSpotNear(L, rMin, rMax, rad) {
  for (let i = 0; i < 400; i++) {
    const a = rand() * 6.283, r = rr(rMin, rMax), x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r;
    if (heightAt(x, z) > 1.2 && isFree(x, z, rad) && roadDist(x, z) > 5 && slopeAt(x, z) < 0.35) return [x, z];
  }
  return null;
}
const TAVERN_NAMES = ['Zum Trojanischen Pferd', 'Zur Sirene', 'Zum Koloss', 'Zur Eule der Athene', 'Zum Goldenen Widder', 'Zum Durstigen Zyklopen', 'Die Lachende Amphore', 'Zum Einäugigen Polyphem', 'Zur Weinrebe des Dionysos', 'Zum Fliegenden Pegasus', 'Die Rostige Lanze', 'Zum Schlafenden Kentauren', 'Die Salzige Möwe', 'Zum Bronzenen Stier'];
const KEEPERS = ['Wirt Glaukos', 'Wirtin Thalia', 'Wirt Nikias', 'Wirtin Eudora', 'Wirt Lysandros', 'Wirtin Agathe', 'Wirt Dorkas', 'Wirtin Myrto', 'Wirt Bion', 'Wirtin Korinna', 'Wirt Phaidon', 'Wirtin Ismene', 'Wirt Kallias', 'Wirtin Nausikaa'];
const RUMORS = [
  'Die Alten sagen: Wer ALLES in Hellas vollbracht hat, dem öffnet sich ein Weg zu den Göttern. Doch niemand hat ihn je gesehen …',
  'Piraten machen die Ägäis unsicher! Schieß ihre Schiffe mit deinem Schiffsgeschütz zusammen und entere sie.',
  'Ganz im Südosten liegt Nekronesos, die verfluchte Insel. Nachts segelt dort das Schiff des Todes …',
  'Zwischen Kreta und Rhodos haben die Piraten ihr Lager auf einer kleinen Insel.',
  'Vor den Toren Athens steht die Arena. Wer fünf Wellen übersteht, bekommt die Rüstung des Achilles!',
  'Ganz im Südwesten, am Rand der bekannten Welt, soll auf einer einsamen Insel ein Hippogreif leben. Verbeuge dich vor ihm, dann lässt er dich vielleicht reiten!',
  'In den Sümpfen von Lerna bei Argos haust die Hydra. Schlägt man ihr einen Kopf ab, wachsen zwei nach – außer man brennt die Wunde mit Feuer aus.',
  'Wildpferde grasen in Thessalien. Wer sich langsam nähert, kann eines zähmen.',
  'Man sagt, im Hain der Dryaden ganz im Norden liegt ein Schatz – aber die Baumgeister verteidigen ihn.',
  'Im Wald von Nemea haust ein Löwe, dessen Fell kein Schwert durchdringt … fast keines.',
  'Ein riesiger Eber verwüstet die Felder bei Kalydon im Westen.',
  'Die Gelehrten im ganzen Land stellen Fragen. Wer klug antwortet, wird belohnt!',
  'Wenn du zu viele Soldaten erschlägst, schicken die Städte Wachen hinter dir her.',
  'Der Wagenbauer Pelops baut Karren, Reisewagen, Streitwagen und sogar einen goldenen Prunkwagen!',
  'Der Schiffsbauer in Piräus baut die besten Triremen der Ägäis.',
  'Kriegsmeister Demetrios verkauft Skorpione, Katapulte und Rammböcke – in Athen, Sparta, Korinth, Rhodos und Troja.',
  'In deiner eigenen Stadt kannst du Bürger zu Soldaten ausbilden lassen.',
];
const TAVERNS = [];
function buildServices() {
  const tavernAt = ['athen', 'sparta', 'theben', 'piraeus', 'olympia', 'delphi', 'kreta', 'thera', 'ithaka', 'seriphos', 'troja', 'rhodos', 'ephesos', 'korkyra'];
  tavernAt.forEach((k, i) => {
    const tv = { name: 'Taverne „' + TAVERN_NAMES[i % TAVERN_NAMES.length] + '“', keeper: KEEPERS[i % KEEPERS.length], loc: k };
    if (buildTavernHall(LOCS[k], i, tv)) TAVERNS.push(tv);
  });
  for (const k of ['athen', 'theben', 'sparta', 'ephesos', 'troja']) {
    const L = LOCS[k]; const sp = findSpotNear(L, 15, L.r * 1.3, 8); if (!sp) continue;
    reserve(sp[0], sp[1], 8);
    const f = new Frame(sp[0], sp[1], Math.round(Math.atan2(L.x - sp[0], L.z - sp[1]) / (Math.PI / 2)) * Math.PI / 2);
    for (const [px, pz] of [[-3.5, -2.5], [3.5, -2.5], [-3.5, 2.5], [3.5, 2.5]]) f.box(M.wood, px, 0, pz, 0.3, 3.4, 0.3, true);
    f.put(G.prism, M.terracotta, 0, 3.4, 0, 0, Math.PI / 2, 0, 6, 1.3, 8);
    for (let i = 0; i < 3; i++) f.put(G.cyl, M.darkwood, -2.6 + i * 1.3, 0.75, -2.2, 0.25, 0, Math.PI / 2, 1.5, 0.14, 1.5);
    f.box(M.wood, 1.6, 0, -1.6, 2.4, 0.9, 1.2, true);
    const show = makeChariot(['karren', 'reise', 'streit', 'prunk'][Math.floor(rand() * 4)]); const [sx2, sz2] = f.w(0.5, 0.8); show.root.position.set(sx2, heightAt(sx2, sz2), sz2); show.root.rotation.y = f.rot + Math.PI / 2; scene.add(show.root);
    const [nx, nz] = f.w(-2, 3.6);
    addNPC('Wagenbauer Pelops', nx, nz, { tunic: 0x7a5a2a, pants: 0x3a2a1a, beard: true, hair: 0x5a4a3a, belt: 0x2a1a0e }, () => talkStable(true)).yaw = f.rot;
  }
  for (const k of ['athen', 'sparta', 'korinth', 'rhodos', 'troja']) {
    const L = LOCS[k]; if (!L) continue; const sp = findSpotNear(L, 18, L.r * 1.4, 9); if (!sp) continue;
    reserve(sp[0], sp[1], 9);
    const f = new Frame(sp[0], sp[1], Math.round(Math.atan2(L.x - sp[0], L.z - sp[1]) / (Math.PI / 2)) * Math.PI / 2);
    for (const [px, pz] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) f.box(M.darkwood, px, 0, pz, 0.35, 3.8, 0.35, true);
    f.put(G.prism, M.roof2, 0, 3.8, 0, 0, Math.PI / 2, 0, 6.6, 1.3, 9);
    for (let i = 0; i < 4; i++) f.put(G.cyl, M.darkwood, -3 + i * 0.5, 0.2, -2.4, 0, 0, Math.PI / 2, 0.15, 3, 0.15);
    const show = makeSiege(['skorpion', 'katapult', 'rammbock'][Math.floor(rand() * 3)]); const [sx2, sz2] = f.w(0.5, 0.3); show.root.position.set(sx2, heightAt(sx2, sz2), sz2); show.root.rotation.y = f.rot + Math.PI / 2; show.root.scale.setScalar(0.8); scene.add(show.root);
    const [nx, nz] = f.w(-2.5, 4.2);
    addNPC('Kriegsmeister Demetrios', nx, nz, { tunic: 0x5a2a1a, armor: 0x8a7a5a, helmet: true, helmetCol: 0x8a6a3a, crest: 0x2a2a2a, beard: true, hair: 0x3a3a3a, greaves: true }, talkWarMaster).yaw = f.rot;
  }
  for (const k of ['athen', 'sparta', 'olympia', 'theben', 'delphi']) {
    const L = LOCS[k]; const sp = findSpotNear(L, 15, L.r * 1.3, 9); if (!sp) continue;
    reserve(sp[0], sp[1], 9);
    const f = new Frame(sp[0], sp[1], Math.atan2(L.x - sp[0], L.z - sp[1]));
    for (const [px, pz] of [[-4, -2.5], [4, -2.5], [-4, 2.5], [4, 2.5]]) f.box(M.wood, px, 0, pz, 0.3, 3.2, 0.3, true);
    f.put(G.prism, M.roof2, 0, 3.2, 0, 0, 0, 0, 9, 1.4, 6);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; f.box(M.wood, Math.cos(a) * 7, 0.6, Math.sin(a) * 7 + 0.5, 3.4, 0.15, 0.12); }
    ['rappe', 'schimmel', 'gaul'].forEach((h, i) => { const hm = makeHorse(HORSES[h].col); const [hx, hz] = f.w(-3 + i * 3, 0); hm.root.position.set(hx, heightAt(hx, hz), hz); hm.root.rotation.y = f.rot + Math.PI / 2; scene.add(hm.root); });
    const [nx, nz] = f.w(0, 4.5);
    addNPC('Stallmeister', nx, nz, { tunic: 0x6a4a2a, pants: 0x3a2a1a, beard: true, hair: 0x4a3a2a }, () => talkStable(false)).yaw = f.rot;
  }
  for (const k of ['athen', 'sparta', 'theben', 'thera', 'olympia']) {
    const L = LOCS[k]; const sp = findSpotNear(L, 12, L.r * 1.2, 6); if (!sp) continue;
    reserve(sp[0], sp[1], 6);
    const f = new Frame(sp[0], sp[1], Math.atan2(L.x - sp[0], L.z - sp[1]));
    f.box(M.stone2, 0, 0, -1.5, 4, 2.4, 2.6, true); f.box(M.stone, 1.2, 2.4, -2.2, 0.9, 2.5, 0.9);
    f.box(M.dark, 0, 0.9, -0.15, 1.6, 1.0, 0.1);
    const fm = new THREE.Mesh(G.cone, M.fire); const [fx, fz] = f.w(0, -0.4); fm.position.set(fx, f.y + 1.2, fz); fm.scale.set(0.6, 0.7, 0.6); scene.add(fm); fires.push(fm);
    f.box(M.black, 1.8, 0, 1.2, 0.6, 0.8, 0.4, true); f.box(M.black, 1.8, 0.8, 1.2, 1.0, 0.2, 0.4);
    for (let i = 0; i < 4; i++) f.put(G.box, lam(0xc8c8c0), -2.4 + i * 0.35, 1.2, 1.2, 0, 0, 0.1, 0.06, 1.6, 0.04);
    const [nx, nz] = f.w(0.2, 2.6);
    addNPC('Schmied Hephaistion', nx, nz, { tunic: 0x4a3a2a, pants: 0x2a2018, beard: true, hair: 0x1a1008, armor: 0x5a4030 }, talkSmith).yaw = f.rot;
  }
  for (const k of ['piraeus', 'kreta', 'ithaka']) {
    const d = DOCKS[k]; if (!d) continue;
    const [dx, dz] = [Math.sin(d.rot), Math.cos(d.rot)];
    const x = d.land[0] - dx * 6 - dz * 4, z = d.land[1] - dz * 6 + dx * 4;
    addNPC('Schiffsbauer Argos', x, z, { tunic: 0x3a5a7a, pants: 0x2a3a4a, beard: true, hair: 0x6a5a4a }, talkShipwright);
  }
}
// ============================================================
// Fischen & Kochen, eigenes Haus, Handel, Überfälle, kleine Quests
// ============================================================
const FISH = [
  { k: 'sardine', name: 'Sardine', p: 0.42, val: 4 }, { k: 'brasse', name: 'Goldbrasse', p: 0.28, val: 8 }, { k: 'tintenfisch', name: 'Tintenfisch', p: 0.15, val: 12 },
  { k: 'thunfisch', name: 'Thunfisch', p: 0.11, val: 20 }, { k: 'goldfisch', name: 'Goldener Fisch des Poseidon', p: 0.04, val: 120 },
];
const DISHES = [
  { k: 'gebraten', name: 'Gebratener Fisch', need: { any: 1 }, heal: 45, desc: '+45 Leben' },
  { k: 'eintopf', name: 'Fischeintopf (Kakavia)', need: { any: 3 }, heal: 100, buff: 'regen', desc: '+100 Leben, schnelle Heilung 2 Min.' },
  { k: 'festmahl', name: 'Festmahl mit Thunfisch', need: { thunfisch: 1, any: 2 }, heal: 999, buff: 'power', desc: 'volle Heilung, +20 % Schaden für 2 Min.' },
];
function fishCount() { return Object.values(S.fish || {}).reduce((a, b) => a + b, 0); }
function waterAhead(turn) { const P = player.pos; for (let d = 1; d <= 7; d += 1.5) { const x = P.x + Math.sin(player.yaw) * d, z = P.z + Math.cos(player.yaw) * d; if (heightAt(x, z) < -0.8) return [x, z]; } for (let a = 0; a < 6.28; a += 0.5) { const x = P.x + Math.sin(a) * 4, z = P.z + Math.cos(a) * 4; if (heightAt(x, z) < -0.8) { if (turn) player.yaw = a; return [x, z]; } } return null; }
const FISHING = { on: false, t: 0, bite: 0, bob: null };
function startFishing() {
  if (!S.rod) { toast('Du brauchst eine Angel – Fischer Nikias in Piräus verkauft eine.'); return; }
  if (FISHING.on) { reelIn(); return; }
  const w = waterAhead(true); if (!w) { toast('Stell dich ans Wasser, um zu angeln.'); return; }
  FISHING.on = true; FISHING.t = rr(2.5, 7); FISHING.bite = 0;
  if (!FISHING.bob) { FISHING.bob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lam(0xd02020)); scene.add(FISHING.bob); }
  FISHING.bob.visible = true; FISHING.bob.position.set(w[0], 0.05, w[1]);
  toast('Angel ausgeworfen … warte auf einen Biss, dann E!');
}
function reelIn() {
  const ok = FISHING.bite > 0; FISHING.on = false; FISHING.bob.visible = false;
  if (!ok) { toast('Zu früh! Der Fisch ist weg.'); return; }
  let r = rand(), f = FISH[0]; for (const x of FISH) { if (r < x.p) { f = x; break; } r -= x.p; }
  S.fish = S.fish || {}; S.fish[f.k] = (S.fish[f.k] || 0) + 1; S.fishCaught = (S.fishCaught || 0) + 1;
  floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, '🐟 ' + f.name + '!', f.k === 'goldfisch' ? '#ffd24a' : '#bfe8ff', f.k === 'goldfisch'); sfx('coin'); save();
}
function updateFishing(dt) {
  if (!FISHING.on) return;
  if (player.speedNow > 1 || player.sailing || dialog) { FISHING.on = false; FISHING.bob.visible = false; return; }
  const t = clock.elapsedTime;
  if (FISHING.bite > 0) { FISHING.bite -= dt; FISHING.bob.position.y = -0.15 + Math.sin(t * 30) * 0.08; if (FISHING.bite <= 0) { FISHING.on = false; FISHING.bob.visible = false; toast('Zu spät – der Fisch hat den Köder gestohlen.'); } return; }
  FISHING.t -= dt; FISHING.bob.position.y = 0.05 + Math.sin(t * 2) * 0.04;
  if (FISHING.t <= 0) { FISHING.bite = 1.3; floatText(player.pos.x, player.pos.y + 2.6, player.pos.z, 'BISS! Jetzt E!', '#ffd24a', true); sfx('block'); }
}
function cookMenu(where) {
  const n = fishCount(); S.food = S.food || {};
  const opts = DISHES.map(d => ({ label: 'Kochen: ' + d.name + ' (' + d.desc + ')', fn: () => cook(d, where) }));
  opts.push({ label: 'Fang verkaufen (' + Object.entries(S.fish || {}).reduce((a, [k, c]) => a + c * FISH.find(f => f.k === k).val, 0) + ' Drachmen)', fn: () => { let m = 0; for (const [k, c] of Object.entries(S.fish || {})) m += c * FISH.find(f => f.k === k).val; S.fish = {}; if (m) addMoney(m); save(); } });
  opts.push({ label: 'Fertig', fn: () => { } });
  talk([{ who: where, text: 'Dein Fang: ' + (n ? Object.entries(S.fish).filter(([, c]) => c).map(([k, c]) => c + '× ' + FISH.find(f => f.k === k).name).join(', ') : 'nichts') + '. Gekochte Speisen: ' + (Object.entries(S.food).filter(([, c]) => c).map(([k, c]) => c + '× ' + DISHES.find(d => d.k === k).name).join(', ') || 'keine') + '. (Essen im Heldenmenü)', opts }]);
}
function takeFish(n, special) {
  const F = S.fish || {}; if (special) { if (!(F[special] > 0)) return false; }
  const total = fishCount() - (special ? 1 : 0); if (total < n) return false;
  if (special) F[special]--;
  for (const f of FISH) { while (n > 0 && F[f.k] > 0) { F[f.k]--; n--; } }
  return true;
}
function cook(d, where) {
  if (!takeFish(d.need.any || 0, d.need.thunfisch ? 'thunfisch' : null)) { toast('Nicht genug Fisch für ' + d.name + '.'); cookMenu(where); return; }
  S.food = S.food || {}; S.food[d.k] = (S.food[d.k] || 0) + 1; toast('Gekocht: ' + d.name, 'gold'); sfx('drink'); save(); cookMenu(where);
}
function eatDish(k) {
  const d = DISHES.find(x => x.k === k); if (!d || !(S.food[k] > 0)) return;
  S.food[k]--; player.hp = Math.min(player.maxHp, player.hp + d.heal); player.stamina = 100;
  if (d.buff === 'regen') player.regenUntil = clock.elapsedTime + 120;
  if (d.buff === 'power') player.powerUntil = clock.elapsedTime + 120;
  toast('Lecker! ' + d.name + ': ' + d.desc, 'gold'); sfx('drink'); save();
}
// ---------- Eigenes Haus in Athen ----------
const FURNITURE = [
  { k: 'bett', name: 'Bett', cost: 80, desc: 'Schlafen: volle Heilung und bis zum Morgen schlafen' }, { k: 'tisch', name: 'Tisch mit Stühlen', cost: 60 },
  { k: 'kamin', name: 'Herdstelle', cost: 150, desc: 'Zuhause kochen' }, { k: 'teppich', name: 'Persischer Teppich', cost: 70 },
  { k: 'waffen', name: 'Waffenständer', cost: 120 }, { k: 'statue', name: 'Statue der Athene', cost: 220 }, { k: 'truhe', name: 'Truhe', cost: 90, desc: 'Ambrosia-Vorrat: holt sich jeden Tag 1 Ambrosia' }, { k: 'pflanzen', name: 'Olivenbäumchen', cost: 40 },
];
const HOME = { def: null, meshes: {} };
function buildHome() {
  const L = LOCS.athen, sp = findSpotNear(L, L.r * 0.7, L.r * 1.15, 7); if (!sp) return;
  const rot = Math.round(Math.atan2(L.x - sp[0], L.z - sp[1]) / (Math.PI / 2)) * Math.PI / 2, f = new Frame(sp[0], sp[1], rot);
  FORCE_BUILD = true; house(sp[0], sp[1], rot, 7, 6, 4.2); FORCE_BUILD = false; reserve(sp[0], sp[1], 7);
  const [dx, dz] = f.w(0, 3.6);
  const def = { key: 'heim', name: 'Dein Haus in Athen', sub: 'Trautes Heim', theme: 'house', rooms: 1, enemies: [], peaceful: true, noChest: true, req: () => !!S.house, reqMsg: 'Das Haus steht zum Verkauf. Makler Eumenes vor der Tür verkauft es für 800 Drachmen.' };
  def.at = [dx, dz];
  buildDungeonInterior(def); def.out = f.w(0, 5.5);
  interactables.push({ pos: () => new V3(dx, heightAt(dx, dz), dz), r: 2.8, label: () => S.house ? 'Dein Haus betreten' : 'Haus zu verkaufen', fn: () => enterDungeon(def) });
  const [mx, mz] = f.w(2.8, 5);
  addNPC('Makler Eumenes', mx, mz, { tunic: 0x5a3a6a, beard: true, hair: 0x6a6a6a, belt: 0xb98d3a }, function () {
    if (S.house) { talk([{ who: this.name, text: 'Wie gefällt dir dein Haus? Möbel kaufst du drinnen.' }]); return; }
    talk([{ who: this.name, text: 'Ein schönes Stadthaus mitten in Athen – mit Platz für Bett, Herd, Statue und mehr. 800 Drachmen.', opts: [{ label: 'Haus kaufen (800 Drachmen)', fn: () => { if (spend(800)) { S.house = true; S.furn = S.furn || []; banner('Dein eigenes Haus!', 'Geh hinein und richte es ein.'); sfx('quest'); save(); } } }, { label: 'Später', fn: () => { } }] }]);
  });
  HOME.def = def;
  const r = def.R[0], y = def.O.y, mk = (k, geo, mat, x, yy, z, sx, sy, sz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(r.x + x, y + yy, r.z + z); m.scale.set(sx, sy, sz); m.rotation.y = ry; m.castShadow = true; m.visible = false; scene.add(m); (HOME.meshes[k] = HOME.meshes[k] || []).push(m); };
  mk('bett', G.box, lam(0x6a4a2a), -6, 0.35, 6, 2.2, 0.7, 4); mk('bett', G.box, lam(0xe8e0cc), -6, 0.8, 6, 2, 0.25, 3.6); mk('bett', G.box, lam(0x9a2a2a), -6, 0.95, 6.8, 2.05, 0.15, 2);
  mk('tisch', G.cyl, lam(0x7a5230), 0, 0.85, 0, 2.4, 0.15, 2.4); mk('tisch', G.cyl8, lam(0x5a3a22), 0, 0.42, 0, 0.3, 0.85, 0.3); for (const a of [0, 1.6, 3.2, 4.7]) mk('tisch', G.box, lam(0x6a4a2a), Math.sin(a) * 1.8, 0.45, Math.cos(a) * 1.8, 0.7, 0.9, 0.7);
  mk('kamin', G.box, M.stone2, 6, 1.0, 6, 3, 2, 1.6); mk('kamin', G.cone, M.fire, 6, 0.8, 5.6, 0.8, 1.0, 0.8);
  mk('teppich', G.box, lam(0x8a2a3a), 0, 0.03, 0, 6, 0.04, 4); mk('teppich', G.box, lam(0xc8a040), 0, 0.04, 0, 5, 0.04, 3);
  mk('waffen', G.box, lam(0x5a3a22), 6.5, 1.2, -3, 0.3, 2.4, 3); mk('waffen', G.box, lam(0xd8d8d0), 6.2, 1.6, -3.8, 0.05, 1.6, 0.12); mk('waffen', G.cyl8, M.wood, 6.2, 1.5, -2.6, 0.06, 2.6, 0.06); mk('waffen', G.cyl, M.bronze, 6.2, 1.4, -3.2, 0.9, 0.08, 0.9, 0);
  mk('statue', G.box, M.marble2, -6, 0.5, -5, 1.4, 1, 1.4); mk('statue', G.cyl, M.marble, -6, 2.0, -5, 0.8, 2, 0.6); mk('statue', G.sphere, M.marble, -6, 3.3, -5, 0.6, 0.7, 0.6); mk('statue', G.cone, M.bronze, -6, 3.85, -5, 0.6, 0.5, 0.6);
  mk('truhe', G.box, lam(0x6a4a2a), 3, 0.45, 7, 1.6, 0.9, 1); mk('truhe', G.box, M.bronze, 3, 0.92, 7, 1.65, 0.08, 1.05);
  for (const [x, z] of [[-7, -1], [7, 2]]) { mk('pflanzen', G.cyl, M.terracotta, x, 0.4, z, 0.8, 0.8, 0.8); mk('pflanzen', G.sphere, lam(0x7b8a4c), x, 1.5, z, 1.3, 1.3, 1.3); }
  interactables.push({ pos: () => new V3(r.x, y, r.z + 3), r: 4, active: () => curD === def, label: 'Haus einrichten', fn: furnishMenu });
  interactables.push({ pos: () => new V3(r.x - 6, y, r.z + 6), r: 2.8, active: () => curD === def && (S.furn || []).includes('bett'), label: 'Schlafen bis zum Morgen', fn: () => { if (netReady()) { startSleep('Bett'); return; } fadeTo(() => { S.time = 0.27; player.hp = player.maxHp; player.stamina = 100; toast('Gut geschlafen – ein neuer Tag beginnt!', 'gold'); save(); }); } });
  interactables.push({ pos: () => new V3(r.x + 6, y, r.z + 5), r: 2.8, active: () => curD === def && (S.furn || []).includes('kamin'), label: 'Am Herd kochen', fn: () => cookMenu('Deine Herdstelle') });
  interactables.push({ pos: () => new V3(r.x + 3, y, r.z + 7), r: 2.5, active: () => curD === def && (S.furn || []).includes('truhe'), label: 'Truhe öffnen', fn: () => { const day = Math.floor(Date.now() / 86400000); if (S.chestDay === day) { toast('Die Truhe ist leer. Morgen liegt wieder Ambrosia darin.'); return; } S.chestDay = day; player.potions += 1; toast('+1 Ambrosia aus deiner Truhe', 'gold'); save(); } });
}
function applyFurniture() { for (const [k, list] of Object.entries(HOME.meshes)) for (const m of list) m.visible = (S.furn || []).includes(k); }
function furnishMenu() {
  S.furn = S.furn || [];
  const opts = FURNITURE.filter(f => !S.furn.includes(f.k)).map(f => ({ label: f.name + ' – ' + f.cost + ' Drachmen' + (f.desc ? ' (' + f.desc + ')' : ''), fn: () => { if (spend(f.cost)) { S.furn.push(f.k); applyFurniture(); toast(f.name + ' aufgestellt!', 'gold'); save(); } furnishMenu(); } }));
  opts.push({ label: 'Fertig', fn: () => { } });
  talk([{ who: 'Dein Haus', text: 'Eingerichtet: ' + (S.furn.map(k => FURNITURE.find(f => f.k === k).name).join(', ') || 'noch nichts') + '.', opts }]);
}
// ---------- Handel zwischen den Städten ----------
const GOODS = [
  { k: 'oel', name: 'Olivenöl', base: 20 }, { k: 'wein', name: 'Wein', base: 26 }, { k: 'keramik', name: 'Keramik', base: 32 },
  { k: 'marmor', name: 'Marmor', base: 45 }, { k: 'gewuerz', name: 'Gewürze', base: 60 }, { k: 'purpur', name: 'Purpurstoff', base: 90 },
];
const MARKETS = {
  athen: { oel: 0.7, keramik: 0.75, marmor: 0.8, gewuerz: 1.35, purpur: 1.3 }, korinth: { keramik: 0.65, wein: 1.2, gewuerz: 1.2 },
  sparta: { oel: 1.3, wein: 0.8, keramik: 1.4, purpur: 1.4 }, rhodos: { wein: 0.7, purpur: 1.2, marmor: 1.3 },
  ephesos: { gewuerz: 0.65, purpur: 0.75, oel: 1.35, marmor: 1.2 }, troja: { gewuerz: 0.8, oel: 1.4, keramik: 1.3 }, kreta: { oel: 0.75, wein: 0.85, marmor: 1.4, gewuerz: 1.1 },
};
function marketPrice(city, g, sell) { const f = (MARKETS[city] || {})[g.k] || 1, day = Math.floor((S.played || 0) / 600), drift = 0.9 + 0.2 * (Math.sin(day * 1.7 + g.base) * 0.5 + 0.5); return Math.max(2, Math.round(g.base * f * drift * (sell ? 0.85 : 1))); }
function cargoCap() { return 8 + (player.horses.some(k => HORSES[k].chariot && !HORSES[k].war && !HORSES[k].siege) ? 12 : 0) + (player.hasShip ? 20 : 0); }
function cargoCount() { return Object.values(S.cargo || {}).reduce((a, b) => a + b, 0); }
function talkTrade(city) {
  S.cargo = S.cargo || {};
  const opts = [];
  for (const g of GOODS) {
    const b = marketPrice(city, g, false), s2 = marketPrice(city, g, true), have = S.cargo[g.k] || 0;
    opts.push({ label: 'Kaufen: ' + g.name + ' für ' + b + ' Dr' + (((MARKETS[city] || {})[g.k] || 1) < 0.9 ? ' (günstig hier!)' : ''), fn: () => { if (cargoCount() >= cargoCap()) { toast('Kein Platz mehr (' + cargoCap() + ' Ladung). Ein Karren oder ein Schiff gibt mehr Platz.'); return; } if (spend(b)) { S.cargo[g.k] = have + 1; save(); } talkTrade(city); } });
    if (have) opts.push({ label: 'Verkaufen: ' + g.name + ' (' + have + ') für je ' + s2 + ' Dr' + (((MARKETS[city] || {})[g.k] || 1) > 1.1 ? ' (gefragt hier!)' : ''), fn: () => { S.cargo[g.k]--; addMoney(s2); S.tradeProfit = (S.tradeProfit || 0) + s2; save(); talkTrade(city); } });
  }
  opts.push({ label: 'Fertig', fn: () => { } });
  talk([{ who: 'Händler in ' + LOCS[city].name, text: 'Kaufe billig, verkaufe teuer! Ladung: ' + cargoCount() + '/' + cargoCap() + '. ' + (Object.entries(S.cargo).filter(([, c]) => c).map(([k, c]) => c + '× ' + GOODS.find(g => g.k === k).name).join(', ') || 'leer'), opts }]);
}
function buildTraders() {
  for (const city of Object.keys(MARKETS)) {
    const L = LOCS[city]; if (!L) continue; const sp = findSpotNear(L, 8, L.r * 0.9, 3); if (!sp) continue; reserve(sp[0], sp[1], 3);
    const f = new Frame(sp[0], sp[1], rand() * 6.28); f.box(M.wood, 0, 0, 0, 3, 0.9, 1.4, true); f.put(G.prism, lam(pick([0xa8302a, 0x2a4d8f, 0x5a7a2a])), 0, 2.6, 0, 0, Math.PI / 2, 0, 1.8, 0.6, 3.4); for (const s of [-1, 1]) f.put(G.cyl8, M.wood, s * 1.4, 1.3, -0.6, 0, 0, 0, 0.1, 2.6, 0.1);
    for (let k = 0; k < 3; k++) f.put(ampGeo, M.terracotta, -0.9 + k * 0.9, 0.9, 0, 0, 0, 0, 0.5, 0.5, 0.5);
    const [nx, nz] = f.w(0, 1.4); addNPC('Händler ' + pick(['Kallias', 'Demeas', 'Hipparchos', 'Lykon', 'Mnason']), nx, nz, { tunic: pick([0x8a6a3a, 0x5a3a6a, 0x3a5a7a]), beard: true, belt: 0xb98d3a }, () => talkTrade(city));
  }
  // Fischer mit Angeln
  const P = LOCS.piraeus; const sp = findSpotNear(P, 6, P.r, 2.5);
  if (sp) addNPC('Fischer Nikias', sp[0], sp[1], { tunic: 0x6a7a8a, pants: 0x3a3024, beard: true, hair: 0x8a8a8a }, function () { talk([{ who: this.name, text: S.rod ? 'Wirf die Angel am Ufer oder auf einem Steg aus (E), und wenn es zappelt – schnell E! Kochen kannst du in Tavernen, am Lagerfeuer oder an deinem Herd.' : 'Willst du angeln lernen? Hier, eine gute Angel aus Schilfrohr.', opts: S.rod ? [{ label: 'Fang verkaufen / kochen', fn: () => cookMenu('Fischer Nikias') }, { label: 'Tschüss', fn: () => { } }] : [{ label: 'Angel kaufen (30 Drachmen)', fn: () => { if (spend(30)) { S.rod = true; toast('Angel gekauft! Am Wasser: E zum Angeln.', 'gold'); save(); } } }, { label: 'Nein danke', fn: () => { } }] }]); });
  interactables.push({ pos: () => { const w = FISHING.on ? null : waterAhead(false); return FISHING.on ? player.pos : w ? new V3((w[0] + player.pos.x * 2) / 3, player.pos.y, (w[1] + player.pos.z * 2) / 3) : new V3(1e9, 0, 1e9); }, r: 3.5, active: () => S.rod && !player.sailing && !curD && !player.mounted && !dialog && (FISHING.on || !!waterAhead(false)), label: () => FISHING.on ? (FISHING.bite > 0 ? 'Einholen!' : 'Angel einholen') : '🎣 Angeln', fn: startFishing });
}
// ---------- Überfälle auf Dörfer ----------
const RAID = { on: null, next: 240 };
function updateRaids(dt) {
  if (curD) return;
  if (RAID.on) {
    const R = RAID.on; R.t -= dt;
    if (R.list.every(e => e.dead)) { addMoney(150); banner(R.L.name + ' ist gerettet!', 'Die Bewohner danken dir – 150 Drachmen.'); S.raidsWon = (S.raidsWon || 0) + 1; for (const e of R.list) removeEnemy(e); RAID.on = null; RAID.next = rr(300, 520); save(); return; }
    if (R.t <= 0) { toast('Die Banditen haben ' + R.L.name + ' geplündert und sind abgezogen.'); for (const e of R.list) removeEnemy(e); RAID.on = null; RAID.next = rr(300, 520); }
    return;
  }
  RAID.next -= dt; if (RAID.next > 0) return;
  RAID.next = 60;
  const P = player.pos; const L = LOC_LIST.find(L => L.city && !L.hidden && L !== LOCS.athen && Math.hypot(L.x - P.x, L.z - P.z) < 180 && Math.hypot(L.x - P.x, L.z - P.z) > 30);
  if (!L) return;
  const list = [];
  for (let i = 0; i < 5; i++) { const a = rand() * 6.28; const x = L.x + Math.cos(a) * L.r * 0.6, z = L.z + Math.sin(a) * L.r * 0.6; if (heightAt(x, z) < 1) continue; const e = spawnEnemy(i === 0 ? 'kopfgeld' : 'bandit', x, z, i === 0 ? { name: 'Anführer der Plünderer' } : undefined); e.raid = true; e.home = [L.x, L.z]; list.push(e); }
  if (!list.length) return;
  RAID.on = { L, list, t: 240 };
  banner('Überfall auf ' + L.name + '!', 'Banditen plündern das Dorf – hilf den Bewohnern!'); sfx('hurt');
}
// ---------- Kleine Quests ----------
const SIDEQ = [
  { id: 'haendler', name: 'Der verschwundene Händler', text: 'Händler Demades ist auf dem Weg nach Delphi verschwunden. Finde ihn!', setup: () => { const L = LOCS.delphi; let x = L.x + 90, z = L.z + 60; for (let k = 0; k < 40 && heightAt(x, z) < 2; k++) { x = L.x + rr(-150, 150); z = L.z + rr(-150, 150); } SQ_POS.haendler = [x, z]; const n = addNPC('Händler Demades', x, z, { tunic: 0x8a6a3a, beard: true, belt: 0xb98d3a }, function () { if (S.sq.haendler === 'active') { S.sq.haendler = 'done'; sqReward('haendler', 180); talk([{ who: this.name, text: 'Den Göttern sei Dank! Wölfe haben mich in diese Senke gejagt. Hier, nimm das als Dank!' }]); } else talk([{ who: this.name, text: 'Ich ruhe mich noch aus, bevor ich weiterziehe.' }]); }); }, done: () => S.sq.haendler === 'done' },
  { id: 'verraeter', name: 'Der Verräter Spartas', text: 'Ein Spion verkauft Spartas Geheimnisse. Er versteckt sich in den Hügeln bei Sparta.', setup: () => { const L = LOCS.sparta; let x = L.x - 80, z = L.z - 70; for (let k = 0; k < 40 && heightAt(x, z) < 2; k++) { x = L.x + rr(-140, 140); z = L.z + rr(-140, 140); } SQ_POS.verraeter = [x, z]; const e = spawnEnemy('kopfgeld', x, z, { name: 'Spion Ephialtes' }); e.sq = 'verraeter'; }, done: () => S.sqKill && S.sqKill.verraeter },
  { id: 'schwert', name: 'Das goldene Schwert', text: 'In den Ruinen von Tiryns soll ein goldenes Schwert liegen.', setup: () => { const r = RUINS.find(r => r.name === 'Ruinen von Tiryns') || RUINS.find(r => r.kind === 'old'); SQ_POS.schwert = [r.x + 2, r.z + 2]; }, pickup: true, done: () => S.sq.schwert === 'done' },
  { id: 'piraten', name: 'Die Insel der Piraten', text: 'Besiege den Piratenkapitän auf der Insel der Piraten zwischen Kreta und Rhodos.', pos: () => [PIRATE_ISLE.x, PIRATE_ISLE.z], done: () => PIRATE_ISLE.boss && PIRATE_ISLE.boss.dead },
  { id: 'kreta', name: 'Das Geheimnis von Kreta', text: 'Dringe in das Labyrinth von Knossos ein und besiege den Minotauros.', pos: () => SPOTS.mazeCenter, done: () => !!S.minoDead },
  { id: 'fluch', name: 'Der Fluch des Tempels', text: 'Öffne nachts die verfluchte Truhe auf Nekronesos.', pos: () => [GHOST.x, GHOST.z], done: () => !!S.cursedChest },
  { id: 'sohn', name: 'Der verlorene Sohn', text: 'Eine Mutter in Athen vermisst ihren Sohn Alexios, der zu den Thermopylen zog.', setup: () => { const L = LOCS.thermopylen; let x = L.x + 20, z = L.z + 10; for (let k = 0; k < 40 && heightAt(x, z) < 2; k++) { x = L.x + rr(-60, 60); z = L.z + rr(-60, 60); } SQ_POS.sohn = [x, z]; addNPC('Soldat Alexios', x, z, { tunic: 0x8a1a1a, armor: 0x9a8a5a, helmet: true, shield: true, weapon: 'spear' }, function () { if (S.sq.sohn === 'active') { S.sq.sohn = 'done'; sqReward('sohn', 200); talk([{ who: this.name, text: 'Meine Mutter sorgt sich? Sag ihr, ich lebe und komme zum Erntefest heim! Hier, für deine Mühe.' }]); } else talk([{ who: this.name, text: 'Wir halten den Pass!' }]); }); }, done: () => S.sq.sohn === 'done' },
  { id: 'arena', name: 'Die Arena von Athen', text: 'Gewinne alle fünf Wellen in der Arena von Athen.', pos: () => [ARENA.x, ARENA.z], done: () => !!S.arenaWon },
  { id: 'todesschiff', name: 'Das Schiff des Todes', text: 'Entere nachts das Schiff des Todes vor Nekronesos.', pos: () => [GHOST.x, GHOST.z], done: () => !!S.ghostBeaten },
  { id: 'poseidon', name: 'Der Zorn des Poseidon', text: 'Poseidon zürnt den Seeräubern. Kapere oder versenke 3 Piratenschiffe.', done: () => (S.piratesBeaten || 0) >= 3 },
  { id: 'grab', name: 'Das Grab des Königs', text: 'Finde das Grab des Agamemnon und öffne seine Grabkammer.', pos: () => { const r = RUINS.find(r => r.name === 'Grab des Agamemnon'); return r ? [r.x, r.z] : null; }, done: () => { const r = RUINS.find(r => r.name === 'Grab des Agamemnon'); return !!(r && r.chest.opened); } },
  { id: 'unterwelt', name: 'Der Wächter der Unterwelt', text: 'Steig in die Unterwelt hinab und besiege Kerberos.', pos: () => [LOCS.hadesTor.x, LOCS.hadesTor.z], done: () => S.bossDead.includes('hades') },
];
const SQ_POS = {};
function sqReward(id, m) { const q = SIDEQ.find(q => q.id === id); addMoney(m); banner('Quest erfüllt: ' + q.name, '+' + m + ' Drachmen'); S.sqDone = S.sqDone || []; if (!S.sqDone.includes(id)) S.sqDone.push(id); sfx('quest'); updateSideText(); save(); }
function acceptSQ(q) { S.sq = S.sq || {}; S.sq[q.id] = 'active'; if (q.setup) q.setup(); toast('Neue Quest: ' + q.name, 'gold'); sfx('quest'); updateSideText(); save(); }
function talkQuestBoard() {
  S.sq = S.sq || {}; S.sqDone = S.sqDone || [];
  const open = SIDEQ.filter(q => !S.sq[q.id] && !S.sqDone.includes(q.id));
  const opts = open.slice(0, 8).map(q => ({ label: '📜 ' + q.name + ' – ' + q.text, fn: () => acceptSQ(q) }));
  opts.push({ label: 'Fertig', fn: () => { } });
  talk([{ who: 'Herold Stentor', text: 'Hört, hört! Aufträge für mutige Helden. Erledigt: ' + S.sqDone.length + '/' + SIDEQ.length + '. Aktiv: ' + (SIDEQ.filter(q => S.sq[q.id] === 'active').map(q => q.name).join(', ') || 'keine') + '.', opts }]);
}
function updateSideQuests() {
  S.sq = S.sq || {}; S.sqDone = S.sqDone || [];
  for (const q of SIDEQ) {
    if (S.sq[q.id] !== 'active' && !(S.sq[q.id] === 'done' && !S.sqDone.includes(q.id))) continue;
    if (q.id === 'schwert' && S.sq.schwert === 'active') { const p = SQ_POS.schwert; if (p && Math.hypot(player.pos.x - p[0], player.pos.z - p[1]) < 3.5) { S.sq.schwert = 'done'; if (!player.weapons.includes(9)) player.weapons.push(9); sqReward('schwert', 100); banner('Das goldene Schwert!', 'Im Heldenmenü ausrüstbar: 30 Schaden.'); } continue; }
    if (q.done() && !S.sqDone.includes(q.id)) { S.sq[q.id] = 'done'; sqReward(q.id, 250); }
  }
}
function updateSideText() { const el = $('sideText'); if (!el) return; const act = SIDEQ.filter(q => (S.sq || {})[q.id] === 'active'); el.textContent = act.length ? '📜 ' + act.map(q => q.name).join(' · ') : ''; }
function sqMarkers() { const out = []; for (const q of SIDEQ) { if ((S.sq || {})[q.id] !== 'active') continue; const p = SQ_POS[q.id] || (q.pos && q.pos()); if (p) out.push([p[0], p[1], q.name]); } return out; }
function buildQuestBoard() {
  const [ax, az] = SPOTS.agora; const x = ax + 6, z = az - 5;
  const f = new Frame(x, z, 0); f.box(M.wood, 0, 0, 0, 2.6, 2.2, 0.25, true); f.box(lam(0xe8dcc0), 0, 1.0, 0.14, 2.2, 1.0, 0.04);
  addNPC('Herold Stentor', x + 1.5, z + 1.5, { tunic: 0xd8c040, cape: 0x2a4d8f, beard: true, weapon: 'staff' }, talkQuestBoard);
}
// ============================================================
// Vollendung: Fortschritt, Portal am Rand der Welt, Wolkentempel, Götterwelt
// ============================================================
const REALM = { X: 12000, Z: 0, Y: 300, CT: [11300, 0], islands: [], bridges: [] };
function completionList() {
  const L = [];
  L.push(['Hauptquest: Held von Hellas', S.stage >= STAGES.length - 1]);
  L.push(['Die Prüfungen des Zeus', (S.zeus || 0) >= 6]);
  for (const q of SIDEQ) L.push(['Nebenquest: ' + q.name, (S.sqDone || []).includes(q.id)]);
  for (const d of DUNGEONS) if (d.boss) L.push(['Boss: ' + ((d.bossOver && d.bossOver.name) || EDEF[d.boss].name), S.bossDead.includes(d.key)]);
  L.push(['Boss: Minotauros', !!S.minoDead], ['Boss: Hydra von Lerna', !!S.hydraDead], ['Boss: Nemeischer Löwe', legendDone('loewe')], ['Boss: Kalydonischer Eber', legendDone('eber_boss')], ['Boss: Champion der Arena', !!S.arenaWon], ['Boss: Schiff des Todes', !!S.ghostBeaten], ['Boss: Piratenkapitän', !!(PIRATE_ISLE.boss && PIRATE_ISLE.boss.dead) || (S.sqDone || []).includes('piraten')]);
  for (const d of DUNGEONS) if (!d.boss && d.key !== 'heim') L.push(['Höhle/Ort: ' + d.name, S.foundD.includes(d.idx)]);
  return L;
}
function completionPct() { const L = completionList(); return Math.floor(L.filter(x => x[1]).length / L.length * 100); }
const isAdminHero = () => !!(NET.account && NET.account.admin);
// ---------- Bosse der Prüfung und der Götterwelt ----------
function makeChimera() {
  const m = makeLion(); const g = m.root;
  const goat = new THREE.Group(); goat.position.set(0.35, 1.9, 0.2); g.add(goat);
  charMesh([[CYL(0.12, 0.18, 0.7, 8), 0x8a7a6a, 0, 0.3, 0, -0.3, 0, 0], [SPH(), 0x9a8a7a, 0, 0.7, 0.15, 0, 0, 0, 0.18, 0.18, 0.28], [cgeo('ghorn', () => new THREE.ConeGeometry(0.06, 0.5, 6)), 0xd8ccb0, -0.1, 0.95, 0, -0.8, 0, 0.2], [cgeo('ghorn', () => new THREE.ConeGeometry(0.06, 0.5, 6)), 0xd8ccb0, 0.1, 0.95, 0, -0.8, 0, -0.2]], 0, goat);
  const tail = taperTube([[0, 1.6, -1.3], [0, 2.2, -2.0], [0, 2.9, -1.7], [0, 3.1, -1.1]], 0.18, 0.08, 14, 7);
  charMesh([[tail.g, 0x3a6a2a, 0, 0, 0], [SPH(), 0x3a6a2a, 0, 3.15, -1.0, 0, 0, 0, 0.18, 0.15, 0.26], [SPH(), 0xffd020, -0.08, 3.2, -0.85, 0, 0, 0, 0.03, 0.03, 0.03], [SPH(), 0xffd020, 0.08, 3.2, -0.85, 0, 0, 0, 0.03, 0.03, 0.03]], 0, g);
  return m;
}
const TRIAL_BOSSES = [
  { type: 'ares', name: 'Ares, Gott des Krieges', god: true }, { type: 'chimaera', name: 'Die Chimära' }, { type: 'apollon', name: 'Apollon, Gott des Lichts', god: true },
  { type: 'greif', name: 'Der Greif' }, { type: 'kronos', name: 'Kronos, Herr der Titanen', god: true },
];
const SAGES = [
  { name: 'Mnemosyne, Göttin der Erinnerung', qs: [0, 5, 10, 15, 20] }, { name: 'Kalliope, Muse der Dichtung', qs: [25, 30, 35, 40, 45] },
  { name: 'Urania, Muse der Sterne', qs: [50, 55, 60, 65, 70] }, { name: 'Themis, Göttin der Ordnung', qs: [75, 80, 85, 90, 95] },
];
function trialState() { S.trial = S.trial || { sages: [], bosses: 0, done: false }; return S.trial; }
// ---------- Bau: Portal, Wolkentempel, Götterwelt ----------
const PORTAL = { x: 0, z: 0, ring: null };
function discPlatform(cx, cz, r, top) { const c = 5; for (let x = -r; x < r; x += c) for (let z = -r; z < r; z += c) { const mx = x + c / 2, mz = z + c / 2; if (Math.hypot(mx, mz) < r - 1) addPlatform(cx + x - 0.1, cx + x + c + 0.1, cz + z - 0.1, cz + z + c + 0.1, top); } }
function palmTree(x, z, y, h = rr(7, 11), lean = rand() * 6.28) {
  const trunk = lam(0x8a6a44), frond = lam(0x4a9a3a), frond2 = lam(0x3a8030), coco = lam(0x5a3a1a);
  let px = x, pz = z, py = y; const segs = 7, bend = rr(0.15, 0.35);
  for (let k = 0; k < segs; k++) { const t = k / segs, tilt = bend * t * 1.6, sl = h / segs; const nx = px + Math.cos(lean) * Math.sin(tilt) * sl, nz = pz + Math.sin(lean) * Math.sin(tilt) * sl, ny = py + Math.cos(tilt) * sl; addStatic(G.cyl8, trunk, (px + nx) / 2, (py + ny) / 2, (pz + nz) / 2, Math.sin(lean) * tilt, 0, -Math.cos(lean) * tilt, 0.55 - t * 0.2, sl + 0.1, 0.55 - t * 0.2); px = nx; pz = nz; py = ny; }
  for (let f = 0; f < 8; f++) { const a = f / 8 * 6.28 + rand() * 0.3; for (let s2 = 0; s2 < 3; s2++) { const d = 1.1 + s2 * 1.3, droop = 0.25 + s2 * 0.35; addStatic(G.box, f % 2 ? frond : frond2, px + Math.cos(a) * d, py + 0.2 - s2 * s2 * 0.35, pz + Math.sin(a) * d, 0, -a, droop, 1.5, 0.08, 0.7 - s2 * 0.15); } }
  for (let c = 0; c < 3; c++) addStatic(G.sphere, coco, px + rr(-0.4, 0.4), py - 0.35, pz + rr(-0.4, 0.4), 0, 0, 0, 0.45, 0.45, 0.45);
  circleCol(x, z, 0.5);
}
function skyIsland(x, z, r, opt = {}) {
  const top = REALM.Y + (opt.dy || 0), cloud = lam(0xf4f6ff, 0x30384a), stone = lam(opt.stone || 0xe8e2d0);
  const grassM = lam(opt.grass || 0x7cc05a), sandM = lam(0xf0e2b0), rockM = lam(0x9a9080), f = new Frame(x, z, 0, top);
  // unregelmäßige Form: Hauptfläche plus Ausbuchtungen (Landzungen, Buchten)
  const lobes = [[0, 0, r]];
  const nl = 4 + Math.floor(rand() * 4);
  for (let k = 0; k < nl; k++) { const a = k / nl * 6.28 + rr(-0.4, 0.4), d = r * rr(0.65, 1.0), lr = r * rr(0.3, 0.55); lobes.push([Math.cos(a) * d, Math.sin(a) * d, lr]); }
  for (const [lx, lz, lr] of lobes) {
    f.put(G.cyl, sandM, lx, -2.6, lz, 0, rand() * 3, 0, (lr + 3.5) * 2, 5, (lr + 3.5) * 2 * rr(0.85, 1.1));
    f.put(G.cyl, opt.marble ? stone : grassM, lx, -2.35, lz, 0, rand() * 3, 0, lr * 2, 5, lr * 2 * rr(0.85, 1.05));
    discPlatform(x + lx, z + lz, lr + 3.5, top);
    // Klippen und Wolken unten am Rand, damit die Insel im Wolkenmeer liegt
    const n = Math.max(4, Math.round(lr / 3));
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rand() * 0.4, rd = lr + 3.5; f.put(G.sphere, cloud, lx + Math.cos(a) * rd, rr(-3.2, -2.2), lz + Math.sin(a) * rd, 0, 0, 0, rr(4, 8), rr(1.8, 3), rr(4, 8)); if (rand() < 0.35) f.put(G.rock, rockM, lx + Math.cos(a) * (rd - 1), -0.4, lz + Math.sin(a) * (rd - 1), rand(), rand(), 0, rr(0.8, 1.8), rr(0.6, 1.4), rr(0.8, 1.8)); }
  }
  if (opt.marble) f.put(G.cyl, stone, 0, -2.3, 0, 0, 0, 0, r * 1.5, 5, r * 1.5);
  // Palmen am Strand, Büsche und Blumen im Inneren
  if (!opt.noPalms) for (const [lx, lz, lr] of lobes) { const np = Math.max(1, Math.round(lr / 9)); for (let i = 0; i < np; i++) { const a = rand() * 6.28, rd = lr + rr(0, 2.5), px = x + lx + Math.cos(a) * rd, pz = z + lz + Math.sin(a) * rd; palmTree(px, pz, top, rr(7, 11), a + rr(-0.5, 0.5)); } }
  if (!opt.marble && !opt.noBush) for (let i = 0; i < Math.round(r / 5); i++) { const a = rand() * 6.28, rd = rr(r * 0.4, r * 0.95), bx = Math.cos(a) * rd, bz = Math.sin(a) * rd; f.put(G.sphere, lam(pick([0x5a9a3a, 0x6aaa48, 0x4a8a30])), bx, 0.3, bz, 0, 0, 0, rr(1.2, 2.4), rr(0.8, 1.4), rr(1.2, 2.4)); if (rand() < 0.5) f.put(G.sphere, lam(pick([0xff6a8a, 0xffd040, 0xffffff, 0xb070ff]), 0x202020), bx + 0.8, 1.0, bz, 0, 0, 0, 0.35, 0.3, 0.35); }
  const ext = Math.max(...lobes.map(([lx, lz, lr]) => Math.hypot(lx, lz) + lr + 3.5));
  REALM.islands.push({ x, z, r, ext, top, name: opt.name || '', lobes: lobes.map(([lx, lz, lr]) => [x + lx, z + lz, lr + 3.5]) });
  return f;
}
function rainbowBridge(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  const s0 = a.r - 2, s1 = len - b.r + 2, rot = Math.atan2(ux, uz), cols = [0xff6a6a, 0xffb050, 0xfff070, 0x80e080, 0x70b0ff, 0xb080ff];
  const f = new Frame(a.x, a.z, rot, REALM.Y);
  for (let k = 0; k < 6; k++) f.put(G.box, lam(cols[k], (cols[k] >> 2) & 0x3f3f3f), -2.5 + k, -0.15, (s0 + s1) / 2, 0, 0, 0, 1, 0.3, s1 - s0);
  for (let d = s0; d < s1; d += 4) { const [x, z] = f.w(0, d + 2); addPlatform(x - 3, x + 3, z - 3, z + 3, REALM.Y); }
  for (const sx of [-1, 1]) for (let d = s0 + 2; d < s1 - 2; d += 2) f.colBox(sx * 3.3, d + 1, 0.4, 2, 1e9);
}
function buildOlympRealm() {
  // Portal am Westrand im Meer
  const [px, pz] = ll(19.15, 38.6); PORTAL.x = px; PORTAL.z = pz;
  const pg = new THREE.Group(); scene.add(pg); PORTAL.g = pg; pg.visible = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 1.1, 12, 48), lam(0xfff0c0, 0xc0a040)); ring.position.set(px, 9, pz); ring.rotation.y = Math.PI / 2; pg.add(ring);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(8.2, 40), new THREE.MeshBasicMaterial({ color: 0x9ad0ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); inner.position.copy(ring.position); inner.rotation.y = Math.PI / 2; pg.add(inner);
  PORTAL.ring = ring; PORTAL.inner = inner;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; const c = new THREE.Mesh(G.col, M.marble); c.position.set(px + Math.cos(a) * 16, 3, pz + Math.sin(a) * 16); c.scale.set(1.6, 10, 1.6); pg.add(c); }
  interactables.push({ pos: () => new V3(px, player.pos.y, pz), r: 20, active: () => PORTAL.open, label: 'Durch das Portal des Olymp gehen', fn: tryPortal });
  // Wolkentempel
  const [cx, cz] = REALM.CT, ct = skyIsland(cx, cz, 50, { marble: true, name: 'Wolkentempel' });
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; ct.put(G.col, M.marble, Math.cos(a) * 44, 6, Math.sin(a) * 44, 0, 0, 0, 1.6, 12, 1.6); const [wx, wz] = ct.w(Math.cos(a) * 44, Math.sin(a) * 44); circleCol(wx, wz, 1); }
  ct.put(G.box, M.gold, 0, 0.1, 0, 0, 0, 0, 30, 0.2, 30); ct.put(G.cyl, lam(0xfff6d0), 0, 0.15, 0, 0, 0, 0, 26, 0.1, 26);
  ct.box(M.marble2, 0, 0, -38, 12, 2, 8, true, 2); ct.platform(0, -38, 12, 8, 2); ct.put(G.box, M.gold, 0, 5, -41, 0, 0, 0, 6, 6, 1.5);
  addNPC('Zeus, Vater der Götter', cx, cz - 37, { skin: 0xe8c8a8, tunic: 0xf2ecdc, cape: 0x2a4d8f, beard: true, beardCol: 0xf0f0f0, hair: 0xf0f0f0, weapon: 'keraunos', wreath: true, glow: 0x302810, scale: 1.8 }, talkZeusTrial);
  SAGES.forEach((sg, i) => { const a = (i + 0.5) / 4 * 6.28 + 0.4; const x = cx + Math.cos(a) * 32, z = cz + Math.sin(a) * 32; ct.put(G.box, M.marble2, Math.cos(a) * 32, 0, Math.sin(a) * 32, 0, 0, 0, 3, 0.6, 3); addNPC(sg.name, x, z, { tunic: [0xe8e0f0, 0xd8c8f0, 0xc8d8f0, 0xf0e0c8][i], veil: 0xf4f0e8, glow: 0x201830, weapon: 'staff' }, () => talkSage(i)); });
  // Tor in die Götterwelt (öffnet nach den Prüfungen) und Rückweg
  interactables.push({ pos: () => new V3(cx, REALM.Y, cz + 40), r: 6, label: () => trialState().done ? 'Tor zur Götterwelt' : 'Tor zur Götterwelt (versiegelt)', fn: () => { if (!trialState().done && !isAdminHero()) { toast('Erst wenn du alle Prüfungen des Zeus bestanden hast, öffnet sich dieses Tor.'); return; } realmTeleport(REALM.X, REALM.Z + 20, 'Die Götterwelt', 'Über dem Wolkenmeer'); } });
  interactables.push({ pos: () => new V3(cx + 40, REALM.Y, cz), r: 6, label: 'Zurück nach Hellas', fn: leaveRealm });
  const gate = new THREE.Mesh(new THREE.TorusGeometry(4, 0.5, 10, 32), lam(0xffe890, 0xc0a040)); gate.position.set(cx, REALM.Y + 4.2, cz + 40); scene.add(gate); REALM.gate = gate;
  const back = new THREE.Mesh(new THREE.TorusGeometry(3, 0.4, 10, 32), lam(0x9ad0ff, 0x4080c0)); back.position.set(cx + 40, REALM.Y + 3.2, cz); back.rotation.y = Math.PI / 2; scene.add(back);
  // ---------- Götterwelt ----------
  const X = REALM.X, Z = REALM.Z;
  const spawn = skyIsland(X, Z + 20, 30, { name: 'Tor des Olymp', cloud: true });
  const city = skyIsland(X, Z - 110, 62, { name: 'Olympia Celestis – Stadt der Götter', cloud: true, noBush: true });
  const forge = skyIsland(X + 150, Z - 60, 40, { name: 'Himmelsschmiede des Hephaistos', stone: 0x6a5a50, marble: true });
  const hesp = skyIsland(X - 150, Z - 70, 45, { name: 'Gärten der Hesperiden', grass: 0x7ab860 });
  const storm = skyIsland(X + 130, Z + 110, 42, { name: 'Sturminsel', cloud: true });
  const titan = skyIsland(X - 140, Z + 110, 48, { name: 'Arena der Titanen', marble: true, stone: 0xb8a888 });
  const I = REALM.islands.slice(-6);
  // Stadt der Götter: Paläste, Tempel, Götter
  temple(new Frame(X, Z - 140, 0, REALM.Y), 18, 28, 6, 9, 9, { tier: 2, colMat: M.gold });
  for (const [dx, dz, rot] of [[-38, -100, Math.PI / 2], [38, -100, -Math.PI / 2], [-30, -70, Math.PI / 2], [30, -70, -Math.PI / 2]]) temple(new Frame(X + dx, Z + dz, rot, REALM.Y), 10, 14, 4, 5, 6, { tier: 1 });
  fountain(X, Z - 95);
  const god = (name, x, z, look, fn) => addNPC(name, x, z, Object.assign({ glow: 0x201810 }, look), fn);
  god('Hermes, Händler der Götter', X + 12, Z - 85, { tunic: 0xf2ecdc, helmet: true, helmetCol: 0xe8c46a, crest: 0xffffff, cape: 0xe8c46a, weapon: 'staff' }, talkGodShop);
  god('Hera, Königin des Olymp', X - 12, Z - 120, { tunic: 0x6b2f7a, veil: 0xe8c46a, wreath: true }, function () { talk([{ who: this.name, text: 'Ein Sterblicher in der Götterstadt! Zeus hält große Stücke auf dich. Hier oben gibt es zwölf goldene Äpfel zu finden – und Titanen, die nur auf einen Helden warten.' }]); });
  god('Athene, Göttin der Weisheit', X + 14, Z - 125, { tunic: 0xd8d8e8, helmet: true, helmetCol: 0xe8c46a, shield: true, weapon: 'spear' }, function () { talk([{ who: this.name, text: 'Im Westen liegen die Gärten der Hesperiden – der Drache Ladon bewacht sie. Im Südosten tobt die Sturminsel mit Argos, dem Hundertäugigen. Und in der Arena der Titanen trägt Atlas den Himmel. Besiege sie alle!' }]); });
  god('Hephaistos, Schmied der Götter', X + 150, Z - 75, { tunic: 0x5a3a2a, armor: 0x6a5a4a, beard: true, weapon: 'hammer' }, talkGodSmith);
  campfire(X + 156, Z - 62);
  // Gegner und Bosse
  const sp = (type, isl, n, over) => { for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = rr(6, isl.r - 8); const e = spawnEnemy(type, isl.x + Math.cos(a) * r, isl.z + Math.sin(a) * r, over); e.realm = true; } };
  sp('goettersoldat', I[2], 4); sp('sturmgeist', I[4], 6); sp('titanwaechter', I[5], 3); sp('phoenix', I[3], 3); sp('goettersoldat', I[3], 3);
  const boss = (type, isl, over) => { const e = spawnEnemy(type, isl.x, isl.z, over); e.realm = true; e.key = type; return e; };
  REALM.ladon = boss('hydra', I[3], { name: 'Ladon, Drache der Hesperiden', hp: 2600, dmg: 40, money: [800, 800] }); REALM.ladon.heads = 9; REALM.ladon.ladon = true;
  REALM.argos = boss('argos', I[4]); REALM.atlas = boss('atlas', I[5]);
  // Goldene Äpfel
  REALM.apples = [];
  for (let i = 0; i < 12; i++) { const isl = I[1 + (i % 5)], a = rand() * 6.28, r = rr(8, isl.r - 6), x = isl.x + Math.cos(a) * r, z = isl.z + Math.sin(a) * r; const m = new THREE.Mesh(G.sphere, lam(0xffd040, 0xa07000)); m.position.set(x, REALM.Y + 0.6, z); m.scale.setScalar(0.9); scene.add(m); fires.push(m); const ap = { x, z, m, i }; REALM.apples.push(ap); }
  // Wolkenmeer
  const sea = new THREE.Mesh(new THREE.CircleGeometry(1400, 48), new THREE.MeshLambertMaterial({ color: 0xc8dcf4, emissive: 0x24344c, transparent: true, opacity: 0.95 })); sea.rotation.x = -Math.PI / 2; sea.position.set(X - 300, REALM.Y - 3.6, Z); scene.add(sea); REALM.sea = sea;
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(G.sphere, new THREE.MeshLambertMaterial({ color: 0xeaf2ff, emissive: 0x2a3448, transparent: true, opacity: 0.92 })); m.position.set(X - 300 + rr(-900, 900), REALM.Y - 4 + rr(-1, 1.5), Z + rr(-900, 900)); m.scale.set(rr(20, 60), rr(3, 7), rr(20, 60)); scene.add(m); REALM.puffs = (REALM.puffs || []).concat([m]); }
  // Weiße Kuppelhäuser in der Götterstadt
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, x = X + Math.cos(a) * 48, z = Z - 110 + Math.sin(a) * 48; if (Math.abs(Math.cos(a)) < 0.25 && Math.sin(a) > 0) continue; const hf = new Frame(x, z, -a + Math.PI / 2, REALM.Y); hf.put(G.cyl, lam(0xf8f4ec), 0, 1.4, 0, 0, 0, 0, 6, 2.8, 6); hf.put(cgeo('dome', () => new THREE.SphereGeometry(1, 14, 8, 0, 6.29, 0, Math.PI / 2)), lam(0xffffff), 0, 2.8, 0, 0, 0, 0, 3.1, 2.4, 3.1); hf.box(lam(0x6a4a2a), 0, 0, 3.0, 1.2, 1.9, 0.1); hf.put(G.sphere, lam(0x9ad0ff, 0x204060), 0, 5.3, 0, 0, 0, 0, 0.4, 0.4, 0.4); circleCol(x, z, 3.1); }
  // Riesenbäume im Urwald der Hesperiden
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3, x = X - 150 + Math.cos(a) * 30, z = Z - 70 + Math.sin(a) * 28, tf = new Frame(x, z, 0, REALM.Y); tf.put(G.cyl8, lam(0x6a4a2a), 0, 14, 0, 0, 0, 0, 2.6, 28, 2.6); for (let k = 0; k < 4; k++) tf.put(G.sphere, lam([0x4a8a3a, 0x5a9a40, 0x3a7a30][k % 3]), rr(-5, 5), 27 + k * 2.5, rr(-5, 5), 0, 0, 0, rr(9, 14), rr(5, 8), rr(9, 14)); circleCol(x, z, 1.5); }
  // Die Himmelsranke: eine riesige Bohnenranke, an der sich ein Pfad nach oben windet
  const vx = X + 70, vz = Z + 40, vIsl = skyIsland(vx, vz, 16, { name: 'Fuß der Himmelsranke', cloud: true });
  const vine = taperTube([[0, 0, 0], [3, 20, 2], [-2, 40, -2], [2, 60, 1], [0, 72, 0]], 3.2, 1.6, 40, 12), vg = new THREE.Group(); vg.position.set(vx, REALM.Y, vz); scene.add(vg);
  charMesh([[vine.g, 0x4a8a2a, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0.3], ...Array.from({ length: 16 }, (_, k) => { const p = vine.curve.getPointAt(k / 16); return [SPH(), 0x6aa83a, p.x + Math.cos(k * 2.4) * 3.5, p.y, p.z + Math.sin(k * 2.4) * 3.5, 0, k, 0, 2.6, 0.5, 1.6]; })], 0, vg);
  const spiral = new THREE.Group(); scene.add(spiral); const stepM = lam(0x7ab048);
  for (let k = 0; k < 150; k++) { const a = k * 0.21, y = REALM.Y + 0.4 + k * 0.46, rr2 = 7.5, x = vx + Math.cos(a) * rr2, z = vz + Math.sin(a) * rr2; const st = new THREE.Mesh(G.box, stepM); st.position.set(x, y - 0.25, z); st.scale.set(3.2, 0.5, 2.4); st.rotation.y = -a; spiral.add(st); addPlatform(x - 1.7, x + 1.7, z - 1.7, z + 1.7, y); }
  const topY = REALM.Y + 0.4 + 149 * 0.46;
  { const tf = new Frame(vx, vz, 0, topY); tf.put(G.cyl, lam(0xffffff, 0x8890a8), 0, -1.5, 0, 0, 0, 0, 36, 3, 36); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; tf.put(G.sphere, lam(0xf4f6ff, 0x8a90a8), Math.cos(a) * 18, -1.2, Math.sin(a) * 18, 0, 0, 0, 5, 2.5, 5); } discPlatform(vx, vz, 18, topY);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; tf.put(G.col, lam(0xe8c46a, 0x3a2a00), Math.cos(a) * 9, 3 - (i % 2) * 1.2, Math.sin(a) * 9, 0, 0, i % 2 ? 0.3 : 0, 1.2, 6 - (i % 2) * 2.4, 1.2); }
    tf.box(lam(0xe8c46a, 0x3a2a00), 0, 0, 0, 3, 7, 3, true); tf.put(cgeo('bell', () => new THREE.CylinderGeometry(0.9, 2.2, 3.2, 16, 1, true)), lam(0xffd040, 0x806000), 0, 9.2, 0, 0, 0, 0, 1, 1, 1); tf.put(G.box, lam(0xe8c46a, 0x3a2a00), 0, 11, 0, 0, 0, 0, 5, 0.6, 0.6); }
  REALM.islands.push({ x: vx, z: vz, r: 18, top: topY, name: 'Insel der Goldenen Glocke' });
  interactables.push({ pos: () => new V3(vx, topY, vz + 3), r: 5, label: () => S.bellRung ? 'Die Goldene Glocke' : 'Die Goldene Glocke läuten', fn: () => { if (S.bellRung) { toast('Ihr Klang hallt noch über die Wolken.'); return; } S.bellRung = true; flash = 0.8; sfx('quest'); addMoney(3000); player.potions += 5; banner('Die Goldene Glocke erklingt!', 'Ihr Klang ist bis ans Ende der Welt zu hören. +3000 Drachmen, +5 Ambrosia'); save(); } });
  // Rückkehr-Portal auf der Startinsel
  interactables.push({ pos: () => new V3(X + 18, REALM.Y, Z + 20), r: 5, label: 'Zurück nach Hellas', fn: leaveRealm });
  const bp = new THREE.Mesh(new THREE.TorusGeometry(3, 0.4, 10, 32), lam(0x9ad0ff, 0x4080c0)); bp.position.set(X + 18, REALM.Y + 3.2, Z + 20); bp.rotation.y = Math.PI / 2; scene.add(bp);
  finalizeStatic();
  for (const isl of REALM.islands) { LOCS['realm_' + isl.name] = { x: isl.x, z: isl.z, r: isl.r, name: isl.name, sub: isl.name === 'Wolkentempel' ? 'Hier prüft Zeus die Helden' : 'Die Götterwelt', h: isl.top, hidden: false, realm: true }; LOC_LIST.push(LOCS['realm_' + isl.name]); }
}
function drawRealmMap(ctx, W, sc, cx, cz, mini) {
  ctx.fillStyle = '#c8d4ea'; ctx.fillRect(0, 0, W, W);
  const M2 = (x, z) => [W / 2 + (x - cx) * sc, W / 2 + (z - cz) * sc];
  ctx.strokeStyle = 'rgba(255,200,120,.8)'; ctx.lineWidth = Math.max(2, 4 * sc);
  const I = REALM.islands.slice(-6); const link = (a, b) => { const [x1, y1] = M2(a.x, a.z), [x2, y2] = M2(b.x, b.z); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  for (const isl of REALM.islands) { const [x, y] = M2(isl.x, isl.z); for (const [lx, lz, lr] of (isl.lobes || [[isl.x, isl.z, isl.r]])) { const [qx, qy] = M2(lx, lz); ctx.fillStyle = '#f0e2b0'; ctx.beginPath(); ctx.arc(qx, qy, lr * sc, 0, 7); ctx.fill(); } for (const [lx, lz, lr] of (isl.lobes || [[isl.x, isl.z, isl.r]])) { const [qx, qy] = M2(lx, lz); ctx.fillStyle = isl.name === 'Wolkentempel' ? '#f4efe0' : '#8cc86a'; ctx.beginPath(); ctx.arc(qx, qy, Math.max(1, lr - 3.5) * sc, 0, 7); ctx.fill(); } if ((!mini || sc > 0.5) && isl.top < REALM.Y + 10) { ctx.fillStyle = '#3a2a1a'; ctx.font = (mini ? '600 9px' : '700 15px') + ' Alegreya Sans, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(isl.name.split(' – ')[0], x, y - isl.r * sc - 4); } }
  for (const ap of REALM.apples || []) { if ((S.apples || []).includes(ap.i)) continue; const [x, y] = M2(ap.x, ap.z); ctx.fillStyle = '#e0a000'; ctx.beginPath(); ctx.arc(x, y, mini ? 2 : 4, 0, 7); ctx.fill(); }
  for (const b of [REALM.ladon, REALM.argos, REALM.atlas]) { if (!b || b.dead) continue; const [x, y] = M2(b.x, b.z); ctx.fillStyle = '#c02020'; ctx.beginPath(); ctx.arc(x, y, mini ? 4 : 7, 0, 7); ctx.fill(); }
  const [px, py] = M2(player.pos.x, player.pos.z); ctx.fillStyle = '#1a3a8a'; ctx.beginPath(); ctx.arc(px, py, mini ? 4 : 7, 0, 7); ctx.fill();
  if (!mini) { ctx.fillStyle = '#3a2a1a'; ctx.font = '700 22px Cinzel, serif'; ctx.textAlign = 'left'; ctx.fillText('DIE GÖTTERWELT', 20, 36); ctx.font = '15px Alegreya Sans, sans-serif'; ctx.fillText('Goldene Äpfel: ' + (S.apples || []).length + '/12 · rote Punkte: Titanen und Drachen · [M] schließen', 20, 58); }
}
function tryPortal() {
  const pct = completionPct();
  if (pct < 100 && !isAdminHero()) {
    const miss = completionList().filter(x => !x[1]).slice(0, 8).map(x => '• ' + x[0]).join('\n');
    talk([{ who: 'Portal des Olymp', text: 'Ein Licht aus einer anderen Welt … doch es lässt dich nicht hindurch. Fortschritt: ' + pct + ' %. Es fehlt noch:\n' + miss + (completionList().filter(x => !x[1]).length > 8 ? '\n… und mehr (siehe Heldenmenü → Inventar)' : '') }]); return;
  }
  if (allies.length) toast('Deine Soldaten bleiben am Portal zurück – nur du darfst hindurch.');
  realmTeleport(REALM.CT[0], REALM.CT[1] + 28, 'Der Wolkentempel', 'Zeus erwartet dich');
}
function realmTeleport(x, z, title, sub) {
  fadeTo(() => {
    if (player.mounted) dismount(); if (player.sailing) { player.sailing = false; ship.root.visible = false; } if (player.flying) stopFlying(true); if (player.bird) toggleBird(); if (player.riding) player.riding = null;
    if (player.form) setForm(null);
    player.realm = true; player.pos.set(x, REALM.Y + 0.5, z); player.vy = 0; if (player.vel) player.vel.set(0, 0, 0);
    REALM.safe = [x, z]; showLoc({ name: title, sub }); sfx('quest');
    if (title === 'Der Wolkentempel' && !trialState().met) { trialState().met = true; setTimeout(talkZeusTrial, 900); }
  });
}
function leaveRealm() { fadeTo(() => { player.realm = false; player.pos.set(PORTAL.x + 30, 0.9, PORTAL.z); const s = shoreNear(PORTAL.x, PORTAL.z); if (s) player.pos.set(s[0], groundAt(s[0], s[1]) + 0.3, s[1]); else if (player.hasShip) { player.sailing = true; } player.vy = 0; toast('Zurück in Hellas.'); save(); }); }
function shoreNear(x, z) { for (let r = 20; r < 400; r += 10) for (let a = 0; a < 6.28; a += 0.2) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (heightAt(px, pz) > 1) return [px, pz]; } return null; }
// ---------- Zeus und die Prüfungen ----------
function talkZeusTrial() {
  const T = trialState();
  if (T.done) { talk([{ who: 'Zeus', text: 'Du hast dich bewiesen, Held. Das Tor zur Götterwelt steht dir offen – geh und entdecke das Reich der Götter!' }]); return; }
  const opts = [];
  const alive = TRIAL_FIGHT && !TRIAL_FIGHT.dead && enemies.includes(TRIAL_FIGHT);
  if (alive) opts.push({ label: '🔄 Ich finde ' + TRIAL_FIGHT.def.name + ' nicht – hol ihn zu mir', fn: () => { const e = TRIAL_FIGHT; const fx = player.pos.x - Math.sin(player.yaw) * -10, fz = player.pos.z - Math.cos(player.yaw) * -10; e.x = fx; e.z = fz; e.home = [fx, fz]; e.state = 'chase'; e.m.root.visible = true; toast(e.def.name + ' steht vor dir!', 'gold'); } });
  else if (T.bosses < TRIAL_BOSSES.length) opts.push({ label: '⚔ Kampf ' + (T.bosses + 1) + '/5: ' + TRIAL_BOSSES[T.bosses].name + (T.fighting ? ' (neu starten)' : ''), fn: () => { T.fighting = false; TRIAL_FIGHT = null; startTrialFight(); } });
  if (T.bosses >= TRIAL_BOSSES.length && T.sages.length < 4) opts.unshift({ label: '📜 Welche Weisen fehlen noch?', fn: () => talk([{ who: 'Zeus', text: 'Alle fünf Kämpfe hast du gewonnen! Es fehlen noch die Weisen: ' + SAGES.filter((_, i) => !T.sages.includes(i)).map(sg => sg.name).join(', ') + '. Sie stehen im Kreis um die goldene Mitte des Tempels.', opts: [{ label: 'Zurück', fn: talkZeusTrial }] }]) });
  opts.push({ label: 'Was muss ich tun?', fn: () => talk([{ who: 'Zeus', text: 'Beantworte die Fragen der vier Weisen in diesem Tempel – mindestens 4 von 5 richtig. Und besiege fünf Gegner, allein: Götter und Ungeheuer aus der Urzeit. Deine Soldaten können dir hier nicht helfen.', opts: [{ label: 'Verstanden', fn: talkZeusTrial }] }]) });
  opts.push({ label: 'Später', fn: () => { } });
  talk([{ who: 'Zeus, Vater der Götter', text: (T.bosses === 0 && T.sages.length === 0 ? 'Ich habe deinen Weg verfolgt, Sterblicher – vom ersten Olivenzweig bis zu den Tiefen der Unterwelt. Doch bevor du die Welt der Götter betrittst, musst du dich noch einmal beweisen. ' : '') + 'Weise überzeugt: ' + T.sages.length + '/4 · Kämpfe gewonnen: ' + T.bosses + '/5.', opts }]);
}
function talkSage(i) {
  const T = trialState(), sg = SAGES[i];
  if (T.sages.includes(i)) { talk([{ who: sg.name, text: 'Du hast mich bereits überzeugt. Zeus wird zufrieden sein.' }]); return; }
  const q = { name: sg.name, id: 'sage' + i, qs: sg.qs.map(n => n % QUIZ.length), onDone: (c) => { if (c >= 4) { T.sages.push(i); toast('Weise überzeugt: ' + T.sages.length + '/4', 'gold'); sfx('quest'); checkTrialDone(); save(); } else toast('Nur ' + c + ' von 5 – versuche es noch einmal.'); } };
  talk([{ who: sg.name, text: 'Nur wer Wissen besitzt, darf zu den Göttern. Beantworte mir fünf Fragen – mindestens vier müssen richtig sein.', opts: [{ label: 'Ich bin bereit', fn: () => askQuiz(q, 0, 0) }, { label: 'Später', fn: () => { } }] }]);
}
let TRIAL_FIGHT = null;
function startTrialFight() {
  const T = trialState(); if (TRIAL_FIGHT && !TRIAL_FIGHT.dead && enemies.includes(TRIAL_FIGHT)) { toast('Der Kampf läuft bereits!'); return; }
  const B = TRIAL_BOSSES[T.bosses]; const [cx, cz] = REALM.CT;
  if (player.form) setForm(null); if (player.bird) toggleBird(); if (player.flying) stopFlying(true); if (player.mounted) dismount();
  for (const old of enemies.filter(o => o.trial)) removeEnemy(old);
  player.pos.set(cx, REALM.Y + 0.5, cz + 10); player.vy = 0;
  const e = spawnEnemy(B.type, cx, cz - 6); e.realm = true; e.trial = true; e.state = 'chase'; e.home = [cx, cz]; TRIAL_FIGHT = e; T.fighting = true; save();
  camYaw = 0; camPitch = 0.2;
  banner(B.name, B.god ? 'Ein Gott fordert dich heraus!' : 'Ein Ungeheuer aus der Urzeit!'); sfx('hurt');
}
function trialBossKilled(e) {
  const T = trialState(); T.bosses++; T.fighting = false; TRIAL_FIGHT = null; save();
  setTimeout(() => { banner('Sieg ' + T.bosses + '/5', T.bosses < 5 ? 'Sprich mit Zeus für den nächsten Kampf.' : 'Alle Kämpfe gewonnen!'); checkTrialDone(); }, 1200);
}
function checkTrialDone() {
  const T = trialState(); if (T.done || T.sages.length < 4 || T.bosses < 5) return;
  T.done = true; save();
  setTimeout(() => { gainGear('olympklinge'); setTimeout(() => gainGear('olympdrache'), 2500); setTimeout(() => talk([{ who: 'Zeus', text: 'Du hast alle Prüfungen bestanden! Nimm die Klinge des Olymp – die stärkste Waffe, die je geschmiedet wurde – und die Gestalt des Drachen des Olymp, schnell in Wasser, an Land und in der Luft. Das Tor zur Götterwelt steht dir nun offen.' }]), 5500); }, 800);
}
// ---------- Götterwelt: Händler, Schmied, Äpfel, Tod durch Absturz ----------
function talkGodShop() {
  const opts = [
    { label: 'Nektar der Götter ×5 (Ambrosia) – 300 Drachmen', fn: () => { if (spend(300)) { player.potions += 5; toast('+5 Ambrosia', 'gold'); } } },
    { label: 'Flügelsandalen: +25 % Lauftempo – 2500 Drachmen', fn: () => { if (player.gear.includes('fluegelsandalen')) { toast('Die trägst du schon.'); return; } if (spend(2500)) gainGear('fluegelsandalen'); } },
    { label: 'Auf Wiedersehen', fn: () => { } },
  ];
  talk([{ who: 'Hermes', text: 'Willkommen im Laden des Götterboten! Hier gibt es Dinge, die es unten nicht gibt.', opts }]);
}
function talkGodSmith() {
  const best = ARMORS.length - 1, A = ARMORS[best];
  const opts = [];
  if (!A.god) {} 
  if (!ownArmors().includes(ARMORS.findIndex(a => a.god))) opts.push({ label: 'Rüstung des Olymp (−60 % Schaden, +250 Leben) – 6000 Drachmen', fn: () => { const gi = ARMORS.findIndex(a => a.god); if (spend(6000)) { const old = ARMORS[player.aTier || 0].hp; player.aTier = gi; player.maxHp += ARMORS[gi].hp - old; player.hp = player.maxHp; refreshHeroLook(); banner('Rüstung des Olymp', 'Die beste Rüstung aller Welten.'); save(); } } });
  opts.push({ label: 'Auf Wiedersehen', fn: () => { } });
  talk([{ who: 'Hephaistos', text: 'Hier oben schmiede ich mit dem Feuer der Sterne.', opts }]);
}
function updateRealm(dt) {
  const t = clock.elapsedTime;
  if ((PORTAL.chk = (PORTAL.chk || 0) - dt) <= 0) { PORTAL.chk = 2; const open = completionPct() >= 100 || isAdminHero(); if (open && !PORTAL.open && completionPct() >= 100 && !S.portalSeen) { S.portalSeen = true; banner('Ein Portal ist erschienen!', 'Du hast alles in Hellas vollbracht. Am Westrand der Welt, draußen im Meer, öffnet sich das Portal des Olymp.'); sfx('quest'); save(); } PORTAL.open = open; if (PORTAL.g) PORTAL.g.visible = open; }
  if (PORTAL.ring) { PORTAL.ring.rotation.x += dt * 0.3; PORTAL.inner.material.opacity = 0.45 + Math.sin(t * 2) * 0.15; PORTAL.inner.material.color.setHSL((t * 0.05) % 1, 0.6, 0.75); }
  if (REALM.gate) { REALM.gate.rotation.z += dt; REALM.gate.material.emissive.setHex(trialState().done ? 0xc0a040 : 0x302810); }
  if (TRIAL_FIGHT && !TRIAL_FIGHT.dead) { const e = TRIAL_FIGHT; if (!enemies.includes(e)) { TRIAL_FIGHT = null; trialState().fighting = true; } else if (Math.hypot(e.x - REALM.CT[0], e.z - REALM.CT[1]) > 45 || !isFinite(e.y) || e.y < REALM.Y - 2) { e.x = REALM.CT[0]; e.z = REALM.CT[1]; e.y = REALM.Y; e.state = 'chase'; } else if (player.realm && Math.hypot(player.pos.x - e.x, player.pos.z - e.z) < 300) { e.m.root.visible = true; if (e.state !== 'chase' && !player.dead) e.state = 'chase'; } }
  if (inTrialTemple() && (player.form || player.bird)) { if (player.bird) toggleBird(); else { const f = player.form; player.form = null; hero.root.visible = true; if (sirenM) sirenM.root.visible = false; if (centM) centM.root.visible = false; if (DRAGONS) for (const k in DRAGONS) DRAGONS[k].root.visible = false; if (f) toast('Im Wolkentempel musst du dich ohne Verwandlung beweisen.'); } }
  { const T = trialState(); if (player.realm && T.fighting && !TRIAL_FIGHT && !player.dead && Math.hypot(player.pos.x - REALM.CT[0], player.pos.z - REALM.CT[1]) < 60) { T.fighting = false; startTrialFight(); toast('Der Kampf geht weiter!', 'gold'); } }
  if (REALM.sea) { REALM.sea.visible = player.realm; for (const pf of REALM.puffs || []) pf.visible = player.realm; }
  if (trialState().done && !player.gear.includes('olympdrache') && (REALM.gchk = (REALM.gchk || 0) + 1) % 120 === 0) gainGear('olympdrache');
  if (!player.realm) return;
  const P = player.pos;
  // Absturz ins Wolkenmeer
  if (P.y < REALM.Y - 12) { const s = REALM.safe || [REALM.X, REALM.Z + 20]; player.pos.set(s[0], REALM.Y + 1, s[1]); player.vy = 0; hurtPlayer(15, { x: P.x, z: P.z }); toast('Du stürzt durch die Wolken … und findest dich am Tor wieder.'); }
  if (groundAt(P.x, P.z) > REALM.Y - 2 && player.onGround) { for (const isl of REALM.islands) if (Math.hypot(P.x - isl.x, P.z - isl.z) < isl.r - 4) { REALM.safe = [P.x, P.z]; break; } }
  for (const ap of REALM.apples) { if (ap.taken || (S.apples || []).includes(ap.i)) { ap.m.visible = false; continue; } ap.m.rotation.y += dt; if (Math.hypot(P.x - ap.x, P.z - ap.z) < 2) { S.apples = S.apples || []; S.apples.push(ap.i); ap.taken = true; player.maxHp += 10; player.hp += 10; toast('Goldener Apfel! +10 Leben (' + S.apples.length + '/12)', 'gold'); sfx('coin'); if (S.apples.length === 12) { addMoney(2000); banner('Alle goldenen Äpfel!', '+2000 Drachmen'); } save(); } }
}
// ---------- Drache des Olymp: schnell im Wasser, an Land und in der Luft ----------
let dragonM = null, DRAGONS = null;
// ---------- Drache des Olymp: ein realistischer Wyvern (Flügel als Vorderbeine) ----------
function makeDragon() {
  const g = new THREE.Group(), C = 0x6e6458, DK = 0x4a4238, BL = 0x948a78, SP = 0xc8c0b0, MEM = 0x8a6e54;
  const memMat = new THREE.MeshLambertMaterial({ color: MEM, side: THREE.DoubleSide }), boneMat = lam(0x5a4e42);
  // Rumpf, Bauch, Schwanz
  const body = taperTube([[0, 2.25, 1.6], [0, 2.4, 0.5], [0, 2.3, -0.8], [0, 2.05, -2.0]], 0.62, 0.42, 24, 12);
  const tail = taperTube([[0, 2.05, -2.0], [0.3, 1.8, -3.6], [-0.3, 1.5, -5.2], [0.4, 1.3, -6.8], [0, 1.2, -8.4]], 0.42, 0.05, 36, 10);
  const neck = taperTube([[0, 2.5, 1.5], [0, 3.0, 2.4], [0, 3.6, 3.15], [0, 3.85, 3.9]], 0.4, 0.24, 20, 10);
  const parts = [[body.g, C, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0.45], [SPH(), BL, 0, 1.85, 0.2, 0, 0, 0, 0.45, 0.28, 1.5], [SPH(), C, 0, 2.45, 1.2, 0, 0, 0, 0.75, 0.6, 0.7, 0.3]];
  const spikesOn = (curve, t0, t1, n, r0, r1, sz) => { for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * k / (n - 1), p = curve.getPointAt(t), r = lerp(r0, r1, t); parts.push([cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, p.x, p.y + r * 0.9, p.z, -0.5, 0, 0, sz * (1 - t * 0.5), sz * (1 - t * 0.5), sz * (1 - t * 0.5)]); } };
  spikesOn(body.curve, 0.05, 0.95, 7, 0.62, 0.42, 0.75);
  charMesh(parts, 0x080604, g);
  // Schwanz aus Gliedern, die sich wellenartig bewegen
  const tailSegs = []; let parent = g, pos = [0, 2.05, -2.0];
  for (let k = 0; k < 6; k++) {
    const seg = new THREE.Group(); seg.position.set(pos[0], pos[1], pos[2]); seg.rotation.x = k === 0 ? 0.1 : 0.04; parent.add(seg);
    const r0 = 0.42 * (1 - k / 6) + 0.05, r1 = 0.42 * (1 - (k + 1) / 6) + 0.04, len = 1.25;
    const tp = [[CYL(r1, r0, len + 0.15, 9), C, 0, 0, -len / 2, Math.PI / 2, 0, 0, 1, 1, 1], [SPH(), C, 0, 0, 0, 0, 0, 0, r0 * 1.02, r0 * 1.02, r0 * 1.02], [cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, 0, r0 * 0.9, -len * 0.4, -0.5, 0, 0, Math.max(0.25, r0 * 1.3), Math.max(0.25, r0 * 1.3), Math.max(0.25, r0 * 1.3)]];
    if (k === 5) for (let q = 0; q < 3; q++) tp.push([cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, (q - 1) * 0.15, 0, -len - 0.1, -1.4, 0, (q - 1) * 0.5, 0.5, 0.9, 0.5]);
    charMesh(tp, 0x080604, seg); tailSegs.push(seg); parent = seg; pos = [0, 0, -len];
  }
  // Hals mit Kopf, beweglich
  const neckG = new THREE.Group(); neckG.position.set(0, 2.5, 1.5); g.add(neckG);
  const neck2 = taperTube([[0, 0, 0], [0, 0.5, 0.9], [0, 1.1, 1.65], [0, 1.35, 2.4]], 0.4, 0.24, 20, 10);
  const np = [[neck2.g, C, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0.35]];
  for (let q = 0; q < 5; q++) { const tq = 0.1 + q * 0.2, p2 = neck2.curve.getPointAt(tq), r = lerp(0.4, 0.24, tq); np.push([cgeo('hspike', () => new THREE.ConeGeometry(0.22, 0.9, 5)), SP, p2.x, p2.y + r * 0.9, p2.z, -0.5, 0, 0, 0.5, 0.5, 0.5]); }
  charMesh(np, 0x080604, neckG);
  // Kopf mit Stachelkrone
  const head = new THREE.Group(); head.position.set(0, 1.4, 2.5); neckG.add(head);
  const hp = [[SPH(), C, 0, 0.05, 0, 0, 0, 0, 0.36, 0.32, 0.5, 0.35], [BOXG(), C, 0, -0.02, 0.6, 0.08, 0, 0, 0.32, 0.22, 0.9], [BOXG(), DK, 0, 0.14, 0.45, 0, 0, 0, 0.5, 0.08, 0.6],
    [SPH(), 0x111111, -0.12, 0.05, 1.02, 0, 0, 0, 0.04, 0.035, 0.03], [SPH(), 0x111111, 0.12, 0.05, 1.02, 0, 0, 0, 0.04, 0.035, 0.03]];
  for (let k = 0; k < 18; k++) { const a = -Math.PI * 0.9 + k / 17 * Math.PI * 1.8, len = 0.6 + (1 - Math.abs(k - 8.5) / 8.5) * 0.8; hp.push([cgeo('crown', () => new THREE.ConeGeometry(0.07, 1, 5)), SP, Math.sin(a) * 0.38, 0.22 + Math.cos(a) * 0.2, -0.25 - Math.abs(Math.cos(a)) * 0.1, -1.1 - Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.9, 1, len, 1]); }
  for (const x of [-0.13, 0, 0.13]) hp.push([cgeo('htooth', () => new THREE.ConeGeometry(0.035, 0.14, 4)), 0xf0ead8, x, -0.18, 0.95, Math.PI, 0, 0]);
  charMesh(hp, 0x080604, head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(cgeo('deye', () => new THREE.SphereGeometry(0.06, 8, 6)), lam(0xffa020, 0xc06000)); e.position.set(s * 0.25, 0.14, 0.42); head.add(e); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.1); head.add(jaw); charMesh([[BOXG(), BL, 0, -0.05, 0.45, 0, 0, 0, 0.36, 0.12, 0.8]], 0, jaw);
  // Hinterbeine mit Krallen
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.5, 1.95, -1.3); g.add(hip);
    charMesh([[SPH(), C, 0, -0.2, 0.1, 0, 0, 0, 0.36, 0.6, 0.5], [CYL(0.24, 0.16, 0.95, 9), C, 0, -0.75, 0.25, 0.4, 0, 0]], 0, hip);
    const knee = new THREE.Group(); knee.position.set(0, -1.15, 0.45); hip.add(knee);
    charMesh([[CYL(0.14, 0.1, 0.85, 8), C, 0, -0.38, -0.15, -0.45, 0, 0], ...[-0.18, 0, 0.18].map(x => [cgeo('hclaw', () => new THREE.ConeGeometry(0.08, 0.4, 5)), SP, x, -0.78, 0.0, Math.PI / 2 - 0.3, 0, 0]), [SPH(), DK, 0, -0.75, -0.25, 0, 0, 0, 0.3, 0.12, 0.35]], 0, knee);
    legs.push({ hip, knee });
  }
  // Flügel: Oberarm, Unterarm, vier Fingerknochen, geschwungene Flughaut mit Adern
  const memMat2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
  const MC = new THREE.Color(0x8a6c50), MV = new THREE.Color(0x5a4232), ME = new THREE.Color(0xa88a68);
  const membrane = (pts, tris, colKinds) => { const P = [], Cc = []; for (const [a, b, c] of tris) for (const idx of [a, b, c]) { P.push(...pts[idx]); const col = colKinds[idx] === 'v' ? MV : colKinds[idx] === 'e' ? ME : MC; Cc.push(col.r, col.g, col.b); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, memMat2); m.castShadow = true; return m; };
  const bone = (parent, a, b, r0, r1) => { const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz); const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 7), lam(0x5e5246)); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.rotation.set(0, -Math.atan2(dz, dx), Math.PI / 2); m.castShadow = true; parent.add(m); const j2 = new THREE.Mesh(cgeo('wjoint', () => new THREE.SphereGeometry(1, 8, 6)), lam(0x5e5246)); j2.position.set(...b); j2.scale.setScalar(r1 * 1.4); parent.add(j2); };
  const wings = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.55, 2.6, 0.9); sh.scale.x = s; g.add(sh);
    charMesh([[CYL(0.22, 0.14, 2.3, 9), 0x5e5246, 1.15, 0, 0, 0, 0, Math.PI / 2], [SPH(), 0x5e5246, 0, 0, 0, 0, 0, 0, 0.3, 0.3, 0.3], [SPH(), 0x5e5246, 2.3, 0, 0, 0, 0, 0, 0.2, 0.2, 0.2]], 0, sh);
    // innere Flughaut: Körper bis Ellbogen, Hinterkante geschwungen
    sh.add(membrane([[0, 0, 0], [2.3, 0, 0], [2.25, 0, -2.4], [1.2, 0, -1.9], [0.1, 0, -2.9], [-0.5, -0.1, -2.9]], [[0, 1, 3], [1, 2, 3], [0, 3, 4], [0, 4, 5]], ['v', 'v', 'v', 'e', 'e', 'v']));
    const el = new THREE.Group(); el.position.set(2.3, 0, 0); sh.add(el);
    charMesh([[CYL(0.15, 0.1, 2.7, 8), 0x5e5246, 1.35, 0, 0, 0, 0, Math.PI / 2], [SPH(), 0x5e5246, 2.7, 0, 0, 0, 0, 0, 0.17, 0.17, 0.17], [cgeo('hclaw', () => new THREE.ConeGeometry(0.08, 0.4, 5)), SP, 2.85, 0.12, 0.25, -0.6, 0, 0], [CYL(0.06, 0.04, 0.45, 6), 0x5e5246, 2.75, 0.06, 0.15, -0.6, 0, 0]], 0, el);
    const Wr = [2.7, 0, 0], tips = [[6.1, 0.05, -0.9], [5.3, 0.03, -2.6], [4.0, 0, -3.7], [2.6, -0.02, -4.1]];
    // Finger: leicht gebogen (zwei Glieder)
    const knuckles = tips.map(t => [Wr[0] + (t[0] - Wr[0]) * 0.5 + 0.15, 0.02, (t[2]) * 0.5 + 0.1]);
    tips.forEach((t, q) => { bone(el, Wr, knuckles[q], 0.07, 0.05); bone(el, knuckles[q], t, 0.05, 0.025); });
    // Flughaut zwischen den Fingern mit nach innen geschwungener Kante
    const pts = [Wr, ...tips, ...knuckles], kinds = ['v', 'e', 'e', 'e', 'e', 'v', 'v', 'v', 'v'], tris = [];
    const scal = (a, b) => { const m = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]; const dx = m[0] - Wr[0], dz = m[2] - Wr[2], l = Math.hypot(dx, dz); return [m[0] - dx / l * 0.55, -0.04, m[2] - dz / l * 0.55]; };
    for (let q = 0; q < 3; q++) { const si = pts.length; pts.push(scal(tips[q], tips[q + 1])); kinds.push('e');
      tris.push([0, 5 + q, 5 + q + 1], [5 + q, 1 + q, si], [5 + q, si, 5 + q + 1], [si, 1 + q + 1, 5 + q + 1]); }
    // letzter Abschnitt vom kleinen Finger zurück zum Ellbogen/Körper
    const backIdx = pts.length; pts.push([-0.2, 0, -2.4]); kinds.push('v'); const sb = pts.length; pts.push(scal(tips[3], [-0.2, 0, -2.4])); kinds.push('e');
    tris.push([0, 8, backIdx], [8, 4, sb], [8, sb, backIdx]);
    el.add(membrane(pts, tris, kinds));
    wings.push({ sh, el, s });
  }
  g.scale.setScalar(1.15);
  return { root: g, legs, wings, head, jaw, neck: neckG, tail: tailSegs, phase: 0 };
}
function poseDragon(M2, mode, t, sp, dt) {
  const k = Math.min(1, dt * 8), L = (o, prop, v) => { o.rotation[prop] = lerp(o.rotation[prop], v, k); };
  if (M2.mode !== mode) { M2.mode = mode; M2.modeT = 0; } M2.modeT = (M2.modeT || 0) + dt;
  const settle = Math.min(1, M2.modeT * 3), S2 = (o, prop, v) => { o.rotation[prop] = lerp(o.rotation[prop], v, settle < 1 ? k : 1); };
  const moving = sp > 1.5;
  if (mode === 'air') {
    // Flügelschlag wie beim Blitzadler: kräftig beim Steigen und langsam, Gleiten mit gelegentlichen Schlägen im schnellen Flug
    const climbing = keys.Space || sp < 8;
    M2.flapT = (M2.flapT || 0) + dt * (climbing ? 6.5 : 4.5);
    const glide = climbing ? 0 : clamp(Math.sin(t * 0.7) * 2 - 0.6, 0, 1);
    const ph = M2.flapT, f = Math.sin(ph) * 0.55 * (1 - glide) + 0.06 * glide, fo = Math.sin(ph - 0.9) * 0.4 * (1 - glide) - 0.05 * glide;
    for (const w of M2.wings) { S2(w.sh, 'z', (f) * w.s); S2(w.sh, 'y', (0.05) * w.s); S2(w.sh, 'x', 0); S2(w.el, 'z', fo); S2(w.el, 'y', 0); }
    M2.root.position.y += -Math.sin(ph) * 0.12 * (1 - glide);
    for (const l of M2.legs) { L(l.hip, 'x', 1.25); L(l.knee, 'x', 0.35); }
  } else if (mode === 'water') {
    // Brustschwimmen: beide Flügel ziehen gleichzeitig durchs Wasser, die Beine paddeln wie ein Frosch
    M2.swimT = (M2.swimT || 0) + dt * (moving ? 2.4 + Math.min(2, sp * 0.02) : 1.1);
    const ph = M2.swimT, pull = (Math.sin(ph) + 1) / 2, rec = Math.max(0, Math.cos(ph));
    for (const w of M2.wings) { S2(w.sh, 'z', (-0.3 + rec * 0.25) * w.s); S2(w.sh, 'y', (0.55 - pull * 0.85) * w.s); S2(w.sh, 'x', 0.05); S2(w.el, 'z', -0.15 + rec * 0.4); S2(w.el, 'y', -0.7 - pull * 0.35); }
    for (const [i, l] of M2.legs.entries()) { const kp = ph * 2 + i * Math.PI; S2(l.hip, 'x', 0.95 + Math.sin(kp) * 0.45); S2(l.knee, 'x', 0.45 + Math.max(0, Math.cos(kp)) * 0.7); }
    M2.root.position.y += Math.sin(ph * 2) * 0.13 - 0.25; M2.root.rotation.x += Math.sin(ph) * 0.05 - 0.04;
    if (moving && (M2.splashT = (M2.splashT || 0) - dt) <= 0) { M2.splashT = 0.12; const P = player.pos, fy = Math.sin(player.yaw), fz = Math.cos(player.yaw); for (const [ox, oz] of [[0, 5.2], [2.6, 1.2], [-2.6, 1.2]]) { const x = P.x + fy * oz + fz * ox, z = P.z + fz * oz - fy * ox; const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xf4faff, transparent: true, opacity: 0.7, depthWrite: false })); m.position.set(x, M2.root.position.y + 1.25 + rand() * 0.3, z); m.scale.set(rr(0.8, 1.6), rr(0.3, 0.6), rr(0.8, 1.6)); scene.add(m); bolts.push({ line: m, t: 0.35 }); } }
  } else {
    // Gehen auf den Flügelknöcheln: diagonale Schrittfolge wie ein Vierbeiner
    M2.walkT = (M2.walkT || 0) + dt * (moving ? 2.2 + sp * 0.05 : 0);
    const ph = M2.walkT, amp = moving ? 1 : 0;
    for (const [i, w] of M2.wings.entries()) {
      const p = ph + i * Math.PI, sw = Math.sin(p) * amp, lift = Math.max(0, Math.cos(p)) * amp;
      S2(w.sh, 'z', (0.25 + lift * 0.35) * w.s); S2(w.sh, 'y', (-0.55 + sw * 0.55) * w.s); S2(w.sh, 'x', 0); S2(w.el, 'z', -1.95 + lift * 0.45); S2(w.el, 'y', -0.35 - sw * 0.2);
    }
    for (const [i, l] of M2.legs.entries()) { const p = ph + i * Math.PI + Math.PI, sw = Math.sin(p) * amp; S2(l.hip, 'x', sw * 0.6); S2(l.knee, 'x', Math.max(0, -Math.cos(p)) * 0.9 * amp); }
    M2.root.position.y += Math.abs(Math.sin(ph)) * 0.12 * amp;
    M2.root.rotation.z = Math.sin(ph) * 0.04 * amp;
  }
  for (const w of M2.wings) { const fold = mode === 'air' ? 1 : mode === 'water' ? 0.45 : 0.32; w.sh.scale.z = lerp(w.sh.scale.z, fold, k); w.el.scale.z = lerp(w.el.scale.z, mode === 'air' ? 1 : 0.65, k); }
  // Schwanz schlängelt sich
  const boosting = (player.boostUntil || 0) > clock.elapsedTime, tw = mode === 'air' ? (boosting ? 0.06 : 0.14) : mode === 'water' ? (sp > 1.5 ? 0.42 : 0.22) : 0.18 + Math.min(0.15, sp * 0.002);
  M2.tail.forEach((sg, i) => { sg.rotation.y = Math.sin(t * (mode === 'water' ? 4 : 2.2) - i * 0.7) * tw; sg.rotation.x = (i === 0 ? 0.1 : 0.04) + (mode === 'air' ? -0.03 : 0.02) + Math.sin(t * 1.3 - i * 0.5) * 0.03; });
  // Hals: manchmal weit nach vorne gestreckt, beim Feueratem immer
  M2.reachT = (M2.reachT ?? rr(3, 7)) - dt; if (M2.reachT < -2.2) M2.reachT = rr(4, 9);
  const reach = player.atkAnim > 0 || boosting || (M2.reachT < 0 && M2.reachT > -2.2) ? 1 : 0;
  M2.reach = lerp(M2.reach || 0, reach, Math.min(1, dt * 4));
  M2.neck.rotation.x = lerp(mode === 'air' ? 0.35 : mode === 'water' ? -0.25 + Math.sin(t * 2) * 0.05 : Math.sin(t * 1.1) * 0.06, mode === 'water' ? 0.2 : 0.75, M2.reach); M2.neck.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - M2.reach);
  M2.head.rotation.x = lerp(mode === 'air' ? -0.2 : mode === 'water' ? 0.25 : Math.sin(t * 1.3) * 0.06, -0.55, M2.reach);
  M2.jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 0.9)) * 0.15 + (player.atkAnim > 0 ? player.atkAnim * 0.6 : 0) + M2.reach * 0.15;
  if (boosting && mode === 'air') for (const w of M2.wings) { w.sh.rotation.y = lerp(w.sh.rotation.y, -0.7 * w.s, k); w.sh.rotation.z *= 0.4; }
}
const BOOSTFX = {};
// Querneigung in Kurven wie bei einem Flugzeug
function flightBank(dt, on = true) {
  const y = player.yaw, py = player._bankYaw ?? y; let d = y - py; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  player._bankYaw = y; const rate = dt > 0 ? d / dt : 0;
  const target = on ? clamp(-rate * 0.45, -0.7, 0.7) : 0;
  player.bank = lerp(player.bank || 0, target, Math.min(1, dt * 4));
  return player.bank;
}
function updateDragon(dt, moving, sprint, canMove) {
  const P = player.pos, t = clock.elapsedTime;
  if (!DRAGONS) { DRAGONS = { one: makeDragon() }; scene.add(DRAGONS.one.root); }
  hero.root.visible = false;
  const seaY = player.realm ? REALM.Y - 3.6 : -1.0;
  const g = groundAt(P.x, P.z), water = g < seaY - 0.3, floor = water ? seaY : g;
  if (canMove && keys.Space) player.dflyUp = true;
  let vy = 0; if (canMove && keys.Space) vy = 22; if (canMove && (keys.KeyC || keys.ControlLeft)) vy = -26;
  const air = P.y - floor > 1.2 || vy > 0;
  const boosting = (player.boostUntil || 0) > t;
  const sp = (air ? (sprint ? 160 : 95) : water ? (sprint ? 130 : 80) : (sprint ? 110 : 65)) * (boosting ? 2.2 : 1);
  const v = player.vel || (player.vel = new V3()), k = 1 - Math.exp(-dt * (boosting ? 6 : moving ? 3 : 2));
  if (boosting && !moving) { _mv.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)); moving = true; }
  if (boosting && (BOOSTFX.t = (BOOSTFX.t || 0) - dt) <= 0) { BOOSTFX.t = 0.07; const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: rand() < 0.5 ? 0xffa030 : 0xff6010, transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(P.x - Math.sin(player.yaw) * 6, P.y + 2.2, P.z - Math.cos(player.yaw) * 6); m.scale.setScalar(rr(1, 2)); scene.add(m); bolts.push({ line: m, t: 0.35 }); }
  v.x += ((moving ? _mv.x * sp : 0) - v.x) * k; v.z += ((moving ? _mv.z * sp : 0) - v.z) * k;
  P.x += v.x * dt; P.z += v.z * dt;
  if (moving) player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * 5));
  if (!player.realm) { P.x = clamp(P.x, -HALF + 10, HALF - 10); P.z = clamp(P.z, -HALF + 10, HALF - 10); }
  if (vy) P.y += vy * dt; // in der Luft hält der Drache seine Höhe
  const nf = (() => { const g2 = groundAt(P.x, P.z); return g2 < seaY - 0.3 ? seaY : g2; })();
  if (P.y < nf) P.y = nf; if (P.y > (player.realm ? REALM.Y + 200 : 420)) P.y = player.realm ? REALM.Y + 200 : 420;
  player.speedNow = Math.hypot(v.x, v.z); player.swimming = false; player.vy = 0; player.onGround = !air;
  dragonM = DRAGONS.one; dragonM.root.visible = true;
  const M2 = dragonM; M2.root.position.set(P.x, P.y + (water && !air ? -1.35 : 0), P.z); M2.root.rotation.set(air && moving ? 0.1 : 0, player.yaw, (air ? Math.sin(t * 0.9) * 0.04 : 0) + flightBank(dt, air));
  poseDragon(M2, air ? 'air' : water ? 'water' : 'land', t, player.speedNow, dt);
  if (!player.dead && t - player.lastHurt > 4 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + dt * 10);
}
let breathCd = 0;
function dragonBreath() {
  if (breathCd > clock.elapsedTime) return; breathCd = clock.elapsedTime + 0.9; sfx('zap'); player.atkAnim = 1;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), P = player.pos;
  for (let i = 1; i <= 8; i++) { const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffa020 : 0xff5010, transparent: true, opacity: 0.85, depthWrite: false })); m.position.set(P.x + fx * (3 + i * 2.2), P.y + 3.6 - i * 0.15, P.z + fz * (3 + i * 2.2)); m.scale.setScalar(1.2 + i * 0.45); scene.add(m); bolts.push({ line: m, t: 0.35 }); }
  for (const e of enemies) { if (e.dead) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d < 22 + (e.def.hitR || 0) && (dx * fx + dz * fz) / (d || 1) > 0.55 && Math.abs(e.y - P.y) < 14) { damageEnemy(e, 160 + playerDamage() * 1.2); if (!e.dead && !e.def.boss) e.stunT = 1; } }
  for (const s of SEA_SHIPS) { if (s.sunk) continue; if (Math.hypot(s.x - P.x, s.z - P.z) < 24) shipShotHit({ x: s.x, y: 2, z: s.z }, 120); }
}
// Feuerkugeln des Drachen: fliegen aus dem Maul, zielen automatisch auf Gegner vor dir und explodieren mit Flächenschaden
const FIREBALLS = [];
function dragonFireball() {
  const t = clock.elapsedTime;
  if (player.form !== 'drache') return;
  if ((player.fbCd || 0) > t) return; player.fbCd = t + 0.45;
  const M2 = dragonM, P = player.pos, o = new V3();
  if (M2) { M2.root.updateMatrixWorld(true); M2.head.getWorldPosition(o); } else o.set(P.x, P.y + 3.5, P.z);
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  o.x += fx * 1.5; o.z += fz * 1.5;
  // Ziel: nächster Gegner im Blickkegel, sonst geradeaus (in der Luft leicht nach unten)
  let best = null, bd = 1e9;
  for (const e of enemies) { if (e.dead) continue; const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz); if (d < 110 && d > 2 && (dx * fx + dz * fz) / d > 0.82 && d < bd) { bd = d; best = e; } }
  const dir = new V3();
  if (best) dir.set(best.x - o.x, (best.y + 1.5 + (best.def.hitR || 0) * 0.4) - o.y, best.z - o.z).normalize();
  else dir.set(fx, player.onGround ? 0.02 : -0.22, fz).normalize();
  const g = new THREE.Group();
  const core = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xfff0a0 })); core.scale.setScalar(0.75); g.add(core);
  const mid = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xff9a20, transparent: true, opacity: 0.85, depthWrite: false })); mid.scale.setScalar(1.25); g.add(mid);
  const out = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xff4a08, transparent: true, opacity: 0.4, depthWrite: false })); out.scale.setScalar(1.9); g.add(out);
  g.position.copy(o); scene.add(g);
  FIREBALLS.push({ g, mid, out, v: dir.multiplyScalar(105), life: 2.6, trailT: 0 });
  sfx('zap'); player.atkAnim = 1;
}
function fireballBoom(x, y, z) {
  const b = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.9, depthWrite: false }));
  b.position.set(x, y, z); scene.add(b); FIREBALLS.push({ boom: b, t: 0 });
  sfx('hit'); flash = Math.max(flash, 0.15);
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - x, e.z - z, (e.y + 1) - y); if (d < 7 + (e.def.hitR || 0)) { damageEnemy(e, Math.round((140 + playerDamage()) * (d < 3 + (e.def.hitR || 0) ? 1 : 0.6))); if (!e.dead && !e.def.boss) e.stunT = Math.max(e.stunT || 0, 0.6); } }
  for (const s of SEA_SHIPS) { if (s.sunk) continue; if (Math.hypot(s.x - x, s.z - z) < 14 && y < 12) shipShotHit({ x: s.x, y: 2, z: s.z }, 90); }
}
function updateFireballs(dt) {
  for (let i = FIREBALLS.length - 1; i >= 0; i--) {
    const f = FIREBALLS[i];
    if (f.boom) { f.t += dt; const k = f.t / 0.45; f.boom.scale.setScalar(1.5 + k * 8); f.boom.material.opacity = 0.9 * (1 - k); if (k >= 1) { scene.remove(f.boom); f.boom.material.dispose(); FIREBALLS.splice(i, 1); } continue; }
    if (f.puff) { f.t -= dt; f.puff.material.opacity = Math.max(0, f.t / 0.4) * 0.6; f.puff.scale.multiplyScalar(1 + dt * 1.5); f.puff.position.y += dt * 1.5; if (f.t <= 0) { scene.remove(f.puff); f.puff.material.dispose(); FIREBALLS.splice(i, 1); } continue; }
    f.life -= dt; const p = f.g.position; p.addScaledVector(f.v, dt); f.v.y -= dt * 4;
    const fl = 1 + Math.sin(clock.elapsedTime * 40 + i) * 0.12; f.mid.scale.setScalar(1.25 * fl); f.out.scale.setScalar(1.9 / fl);
    if ((f.trailT -= dt) <= 0) { f.trailT = 0.03; const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xff8a20 : 0x60402a, transparent: true, opacity: 0.6, depthWrite: false })); m.position.copy(p); m.scale.setScalar(0.9); scene.add(m); FIREBALLS.push({ puff: m, t: 0.4 }); }
    let hit = f.life <= 0;
    if (!hit) for (const e of enemies) { if (e.dead) continue; if (Math.hypot(e.x - p.x, e.z - p.z) < 1.6 + (e.def.hitR || 0) && p.y > e.y - 1 && p.y < e.y + 3.5 + (e.def.hitR || 0) * 1.5) { hit = true; break; } }
    const floor = curD ? -1e9 : Math.max(groundAt(p.x, p.z), player.realm ? REALM.Y - 3.6 : -1);
    if (!hit && p.y <= floor + 0.4) hit = true;
    if (hit) { scene.remove(f.g); for (const c of f.g.children) c.material.dispose(); FIREBALLS.splice(i, 1); fireballBoom(p.x, p.y, p.z); }
  }
}
function dragonBoost() {
  const t = clock.elapsedTime;
  if ((player.boostCd || 0) > t) { toast('Boost lädt noch … (' + Math.ceil(player.boostCd - t) + ' s)'); return; }
  player.boostUntil = t + 2.6; player.boostCd = t + 7; sfx('zap'); flash = Math.max(flash, 0.3);
  floatText(player.pos.x, player.pos.y + 4, player.pos.z, 'BOOST!', '#ffb040', true);
}
// Göttliche Gestalten: eigener Knopf für Drache (Y / 🐉) und Titan (0 / 🗿) – kein Auswahlmenü mehr
function mightyForm(kind) {
  if (player.form === kind) { setForm(null); return; }
  const gk = kind === 'drache' ? 'olympdrache' : 'titanform';
  if (!player.gear.includes(gk)) { toast(kind === 'drache' ? 'Den Drachen des Olymp verleiht Zeus nach seinen Prüfungen.' : 'Die Gestalt der Titanen bekommst du, wenn du Atlas in der Götterwelt besiegst.'); return; }
  if (player.form) setForm(null);
  setForm(kind);
}
function chooseMightyForm() { mightyForm('drache'); }
function talkTavern(tv) {
  const W = tv.keeper, opts = [
    { label: 'Essen und ein Bett (10 Drachmen) – volle Heilung', fn: () => { if (spend(10)) { player.hp = player.maxHp; player.stamina = 100; for (const a of allies) a.hp = a.maxHp; toast('Gut gegessen und geschlafen – Leben voll!', 'gold'); sfx('drink'); } } },
    { label: '🍲 Speisekarte – antikes griechisches Essen', fn: () => talkFood(tv) },
    ...(fishCount() ? [{ label: '🐟 Fang kochen oder verkaufen', fn: () => cookMenu(tv.keeper) }] : []),
    { label: 'Söldner anheuern (' + armySize() + '/' + MAX_ALLIES + ')', fn: () => talkHire(tv) },
    { label: 'Kopfgeldbrett ansehen', fn: () => talkBounties(tv) },
  ];
  if (player.wanted > 0) opts.push({ label: 'Das Kopfgeld auf dich bezahlen (' + wantedCost() + ' Drachmen)', fn: () => { if (spend(wantedCost())) { setWanted(0); toast('Die Wachen suchen dich nicht mehr.', 'gold'); } } });
  opts.push({ label: 'Gerüchte hören', fn: () => talk([{ who: W, text: pick(RUMORS) }]) }, { label: 'Tschüss', fn: () => { } });
  talk([{ who: W, text: 'Willkommen in der ' + tv.name + '! Ein Krug Wein, ein warmes Bett – oder suchst du Arbeit?', opts }]);
}
function hireMany(k, n) {
  const m = MERCS[k]; n = Math.floor(n);
  if (!(n > 0)) return;
  const free = MAX_ALLIES - armySize();
  if (free <= 0) { toast('Du hast schon ' + MAX_ALLIES + ' Soldaten (Gefolge + Stadtwachen).'); return; }
  if (n > free) { toast('Du kannst nur noch ' + free + ' Kämpfer aufnehmen (höchstens ' + MAX_ALLIES + ' Soldaten inkl. Stadtwachen).'); return; }
  const total = n * m.cost;
  if (player.money < total) { toast('Nicht genug Geld: ' + n + ' × ' + m.cost + ' = ' + total + ' Drachmen, du hast ' + player.money + '.'); return; }
  player.money -= total; for (let i = 0; i < n; i++) spawnAlly(k);
  banner(n + ' × ' + (n > 1 ? (m.pl || m.name) : m.name), 'Für ' + total + ' Drachmen angeheuert. Soldaten: ' + armySize() + '/' + MAX_ALLIES); sfx('coin'); save();
}
function askHire(k, tv) {
  const m = MERCS[k], free = MAX_ALLIES - armySize(), can = Math.max(0, Math.min(free, Math.floor(player.money / m.cost)));
  let v = null;
  try { if (document.pointerLockElement) document.exitPointerLock(); v = window.prompt('Wie viele ' + (m.pl || m.name) + ' möchtest du anheuern?\nPreis: ' + m.cost + ' Drachmen pro Kämpfer · Du hast ' + player.money + ' Drachmen · Platz im Gefolge: ' + free + '\nDu kannst dir höchstens ' + can + ' leisten.', String(Math.max(1, can))); } catch (e) { }
  if (v === null) { talkHire(tv); return; }
  const n = parseInt(String(v).trim(), 10);
  if (!(n > 0)) { toast('Bitte eine Zahl größer als 0 eingeben.'); talkHire(tv); return; }
  hireMany(k, n);
}
function talkHire(tv) {
  const opts = Object.entries(MERCS).filter(([k]) => k !== 'buerger').map(([k, m]) => ({ label: m.name + ' anheuern – ' + m.cost + ' Dr pro Kopf (' + m.hp + ' Leben, ' + m.dmg + ' Schaden) – Anzahl wählen', fn: () => askHire(k, tv) }));
  if (allies.length) opts.push({ label: 'Alle Söldner entlassen', fn: () => { while (allies.length) removeAlly(allies[0]); toast('Deine Söldner ziehen weiter.'); save(); } });
  opts.push({ label: 'Zurück', fn: () => talkTavern(tv) });
  talk([{ who: tv.keeper, text: 'Hier sitzen genug Kämpfer, die Arbeit suchen. Sag mir, wie viele du willst – solange dein Geld reicht. Soldaten: ' + armySize() + '/' + MAX_ALLIES + (guardTotal() ? ' (davon ' + guardTotal() + ' als Stadtwache)' : '') + ', du hast ' + player.money + ' Drachmen.', opts }]);
}

// ---------- Söldner / Gefolge ----------
function spawnAlly(type, hp) {
  const M2 = MERCS[type], h = makeHumanoid(M2.look);
  const a = Math.random() * 6.28, x = player.pos.x + Math.cos(a) * 3, z = player.pos.z + Math.sin(a) * 3;
  h.root.position.set(x, groundAt(x, z), z); scene.add(h.root);
  const al = { type, def: M2, m: h, x, z, y: groundAt(x, z), yaw: 0, hp: hp || M2.hp, maxHp: M2.hp, cd: 0, atk: 0, speedNow: 0, lastHit: -99 };
  allies.push(al); return al;
}
// ---------- Stadtwache: Soldaten in der eigenen Stadt stationieren ----------
// S.guards[site] = [{ type, hp }] – die Wachen stehen rund um die Stadt und greifen Feinde in der Nähe an
const GUARD_RT = {};
function guardCount(site) { return ((S.guards || {})[site] || []).length; }
function stationGuards(site, n) {
  const T = townsState()[site]; if (!T || !isMine(T)) { toast('Wachen kannst du nur in deinen eigenen Städten stationieren.'); return; }
  n = Math.min(n, allies.length); if (n <= 0) { toast('Du hast kein Gefolge, das du stationieren könntest.'); return; }
  S.guards = S.guards || {}; const g = S.guards[site] = S.guards[site] || [];
  for (let k = 0; k < n; k++) { const a = allies[allies.length - 1]; g.push({ type: a.type, hp: a.hp }); removeAlly(a); }
  despawnGuards(site); townAction(site, 'guards', { n: g.length }); { const T2 = townsState()[site]; if (T2) T2.guards = g.length; }
  banner('Stadtwache von ' + T.name, n + ' Soldaten bewachen jetzt die Stadt (insgesamt ' + g.length + ').'); sfx('quest'); save(); cloudSave(true);
}
function recallGuards(site, n) {
  const g = (S.guards || {})[site] || []; n = Math.min(n, g.length); if (n <= 0) { toast('In dieser Stadt sind keine Wachen stationiert.'); return; }
  for (let k = 0; k < n; k++) { const w = g.pop(); if (MERCS[w.type]) spawnAlly(w.type, w.hp); }
  if (!g.length) delete S.guards[site];
  despawnGuards(site); townAction(site, 'guards', { n: g.length }); { const T2 = townsState()[site]; if (T2) T2.guards = g.length; }
  toast('📯 ' + n + ' Soldaten aus der Stadtwache folgen dir wieder.', 'gold'); save(); cloudSave(true);
}
function askGuards(site, recall) {
  const T = townsState()[site], have = guardCount(site), max = recall ? have : allies.length;
  if (!max) { toast(recall ? 'In ' + T.name + ' sind keine Wachen stationiert.' : 'Du hast kein Gefolge. Söldner gibt es in Tavernen.'); return; }
  let v = null;
  try { if (document.pointerLockElement) document.exitPointerLock(); v = window.prompt(recall ? 'Wie viele Wachen sollen aus ' + T.name + ' zurück in dein Gefolge? (höchstens ' + max + ')' : 'Wie viele Soldaten sollen ' + T.name + ' beschützen?\nGefolge: ' + allies.length + ' · schon in der Stadt: ' + have, String(max)); } catch (e) { }
  if (v === null) return;
  const n = parseInt(String(v).trim(), 10);
  if (!(n > 0)) { toast('Bitte eine Zahl größer als 0 eingeben.'); return; }
  if (n > max) toast('Nur ' + max + ' möglich – es werden ' + max + '.');
  if (recall) recallGuards(site, n); else stationGuards(site, n);
}
function despawnGuards(site) { for (const a of GUARD_RT[site] || []) scene.remove(a.m.root); delete GUARD_RT[site]; }
function updateGuards(dt) {
  // online erst arbeiten, wenn die Städte vom Server da sind – sonst sähe es so aus, als gäbe es deine Stadt nicht
  if (mpEnabled() && !NET.towns) return;
  S.guards = S.guards || {};
  const G2 = S.guards, TS = townsState(), P = player.pos;
  // eigene Wachen mit dem Server abgleichen (holt z. B. verlorene Wachen zurück)
  for (const s2 of TOWN_SITES) { const T = TS[s2.key]; if (!T || !isMine(T)) continue; const want = T.guards || 0, have = (G2[s2.key] || []).length;
    if (want > have && armySize() + (want - have) <= MAX_ALLIES) { G2[s2.key] = (G2[s2.key] || []).concat(Array.from({ length: want - have }, () => ({ type: 'veteran' }))); save(); }
    else if (have > want && NET.towns && !(G2[s2.key].synced)) { G2[s2.key].synced = true; townAction(s2.key, 'guards', { n: have }); } }
  // was angezeigt wird: eigene Wachen + Wachen der Städte, in denen du Bürger bist (die siehst du auch)
  const show = {};
  for (const [site, list] of Object.entries(G2)) {
    const T = TS[site];
    if (T && !isMine(T)) { despawnGuards(site); delete G2[site]; banner('Stadtwache verloren', 'Deine Wachen in ' + T.name + ' sind gefallen – die Stadt gehört jetzt ' + T.ownerName + '.'); save(); continue; }
    if (!T) { delete G2[site]; continue; }
    if (list.length) show[site] = list;
  }
  for (const s2 of TOWN_SITES) { const T = TS[s2.key]; if (T && isMember(T) && (T.guards || 0) > 0) show[s2.key] = Array.from({ length: Math.min(100, T.guards) }, () => ({ type: 'veteran' })); }
  for (const site of Object.keys(GUARD_RT)) if (!show[site]) despawnGuards(site);
  for (const [site, list] of Object.entries(show)) {
    const T = TS[site], L = LOCS[site];
    if (!L) continue;
    const near = !curD && !player.realm && Math.hypot(P.x - L.x, P.z - L.z) < 380;
    if (!near) { despawnGuards(site); continue; }
    let rt = GUARD_RT[site];
    if (!rt || rt.length !== list.length) {
      despawnGuards(site); rt = GUARD_RT[site] = [];
      list.forEach((w, i) => { const M2 = MERCS[w.type] || MERCS.hoplit, h = makeHumanoid(M2.look); const ang = i / list.length * Math.PI * 2, r = 9 + (i % 4) * 4.5; const x = L.x + Math.cos(ang) * r, z = L.z + Math.sin(ang) * r;
        const a = { def: M2, m: h, x, z, y: groundAt(x, z), yaw: ang, hx: x, hz: z, cd: 0, atk: 0, speedNow: 0, animDt: 0 }; h.root.position.set(x, a.y, z); scene.add(h.root); rt.push(a); });
    }
    const foes = enemies.filter(e => !e.dead && !e.oly && !(e.stoned > 0) && e.site !== site && Math.hypot(e.x - L.x, e.z - L.z) < 55);
    rt.forEach((a, i) => {
      a.cd -= dt; a.atk = Math.max(0, a.atk - dt * 2.6);
      let tgt = null, best = 1e9; for (const e of foes) { const d = Math.hypot(e.x - a.x, e.z - a.z); if (d < best) { best = d; tgt = e; } }
      let tx = a.hx, tz = a.hz, spd = 0;
      if (tgt) { tx = tgt.x; tz = tgt.z; const reach = 2.2 + (tgt.def.hitR || 0.3); if (best > reach) spd = 8; else if (a.cd <= 0) { a.cd = 1.2; a.atk = 1; damageEnemy(tgt, a.def.dmg * rr(0.85, 1.15)); } }
      const dd = Math.hypot(tx - a.x, tz - a.z);
      if (!tgt && dd > 0.6) spd = Math.min(6, 2 + dd);
      if (spd > 0 && dd > 0.01) { const q = { x: a.x + (tx - a.x) / dd * spd * dt, z: a.z + (tz - a.z) / dd * spd * dt }; resolveCollisions(q, 0.45); a.speedNow = Math.hypot(q.x - a.x, q.z - a.z) / dt; a.x = q.x; a.z = q.z; a.yaw = angLerp(a.yaw, Math.atan2(tx - a.x, tz - a.z), Math.min(1, dt * 8)); }
      else { a.speedNow = 0; a.yaw = angLerp(a.yaw, Math.atan2(a.hx - L.x, a.hz - L.z), Math.min(1, dt * 2)); }
      a.y = groundAt(a.x, a.z); a.m.root.position.set(a.x, a.y, a.z); a.m.root.rotation.y = a.yaw;
      a.animDt += dt; if (rt.length < 30 || (i + (updateAllies.frame || 0)) % 2 === 0) { animateHumanoid(a.m, a.speedNow, Math.min(0.1, a.animDt), { attack: a.atk }); a.animDt = 0; }
    });
  }
}
function removeAlly(a) { scene.remove(a.m.root); const i = allies.indexOf(a); if (i >= 0) allies.splice(i, 1); }
function hurtAlly(a, dmg) {
  a.hp -= dmg; a.lastHit = clock.elapsedTime;
  floatText(a.x, a.y + 2.4, a.z, String(Math.round(dmg)), '#ff9a7a');
  if (a.hp <= 0) { toast(a.def.name + ' ist gefallen.'); removeAlly(a); save(); }
}
function updateAllies(dt) {
  const P = player.pos, t = clock.elapsedTime;
  const hidden = player.sailing || player.flying || player.adminFly || player.bird || (player.realm && !trialState().done);
  // große Armeen: breitere Formation, und ab 40 Soldaten wird nur jeder zweite pro Bild animiert (spart Leistung auf dem iPad)
  const cols = Math.max(5, Math.ceil(Math.sqrt(allies.length * 1.6))), many = allies.length > 40;
  updateAllies.frame = (updateAllies.frame || 0) + 1;
  allies.forEach((a, i) => {
    a.m.root.visible = !hidden;
    if (hidden) return;
    a.cd -= dt; a.atk = Math.max(0, a.atk - dt * 2.6);
    if (t - a.lastHit > 6) a.hp = Math.min(a.maxHp, a.hp + dt * 3);
    let tgt = null, best = 18;
    const anchor = ARMY.mode === 'halten' && ARMY.hold ? ARMY.hold : P, range = ARMY.mode === 'angriff' ? 70 : ARMY.mode === 'halten' ? 20 : 30;
    if (ARMY.mode === 'angriff') best = 70;
    for (const e of enemies) { if (e.dead || e.stoned > 0 || e.oly || (e.site && isMember(townsState()[e.site]))) continue; const d = Math.hypot(e.x - a.x, e.z - a.z); if (d < best && Math.hypot(e.x - anchor.x, e.z - anchor.z) < range) { best = d; tgt = e; } }
    let tx, tz, spd = 0;
    if (tgt) {
      tx = tgt.x; tz = tgt.z;
      const reach = 2.2 + (tgt.def.hitR || 0.3);
      if (best > reach) spd = 8;
      else if (a.cd <= 0) { a.cd = 1.2; a.atk = 1; damageEnemy(tgt, a.def.dmg * rr(0.85, 1.15)); }
    } else {
      const row = Math.floor(i / cols), col = i % cols - (cols - 1) / 2, fy = player.yaw, bx = ARMY.mode === 'halten' && ARMY.hold ? ARMY.hold.x : P.x - Math.sin(fy) * (3 + row * 1.8), bz = ARMY.mode === 'halten' && ARMY.hold ? ARMY.hold.z : P.z - Math.cos(fy) * (3 + row * 1.8);
      tx = bx + Math.cos(fy) * col * 1.6 - (ARMY.mode === 'halten' ? Math.sin(fy) * row * 1.8 : 0); tz = bz - Math.sin(fy) * col * 1.6 - (ARMY.mode === 'halten' ? Math.cos(fy) * row * 1.8 : 0);
      const d = Math.hypot(tx - a.x, tz - a.z);
      if (d > 1.2) spd = Math.min(player.mounted ? 26 : 13, 4 + d * 1.5);
    }
    const dd = Math.hypot(tx - a.x, tz - a.z);
    if (ARMY.mode !== 'halten' && Math.hypot(P.x - a.x, P.z - a.z) > (ARMY.mode === 'angriff' ? 110 : 60)) { a.x = P.x - Math.sin(player.yaw) * 3 + (i - 1.5); a.z = P.z - Math.cos(player.yaw) * 3; }
    else if (spd > 0 && dd > 0.01) {
      const q = { x: a.x + (tx - a.x) / dd * spd * dt, z: a.z + (tz - a.z) / dd * spd * dt };
      resolveCollisions(q, 0.45); if (!(player.realm && groundAt(q.x, q.z) < REALM.Y - 3)) { a.speedNow = Math.hypot(q.x - a.x, q.z - a.z) / dt; a.x = q.x; a.z = q.z; } else a.speedNow = 0;
    } else a.speedNow = 0;
    a.yaw = angLerp(a.yaw, Math.atan2(tx - a.x, tz - a.z), Math.min(1, dt * 8));
    const g = groundAt(a.x, a.z);
    a.y = g < -1.4 ? -1.35 - 0.85 : g;
    a.m.root.position.set(a.x, a.y, a.z); a.m.root.rotation.y = a.yaw;
    a.animDt = (a.animDt || 0) + dt;
    if (!many || i < 20 || (i + updateAllies.frame) % 2 === 0) { animateHumanoid(a.m, a.speedNow, Math.min(0.1, a.animDt), { attack: a.atk }); a.animDt = 0; }
  });
}

// ---------- Fahndung ----------
function wantedCost() { return player.wanted * 60; }
function setWanted(n) {
  const old = player.wanted || 0;
  player.wanted = clamp(n, 0, 5); player.wantedT = 0;
  if (player.wanted > old) { toast('Du wirst gesucht! ' + '★'.repeat(player.wanted), 'gold'); sfx('hurt'); }
  if (player.wanted === 0) for (const e of enemies.filter(e => e.def.hunter)) removeEnemy(e);
}
function addCrime(n) { setWanted((player.wanted || 0) + n); player.lastCrime = clock.elapsedTime; }
let hunterT = 20;
function updateWanted(dt) {
  if (!player.wanted || curD || player.dead) return;
  player.wantedT = (player.wantedT || 0) + dt;
  const hunters = enemies.filter(e => e.def.hunter && !e.dead);
  const near = hunters.some(e => Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 60);
  if (player.wantedT > 100 && !near) { player.wanted--; player.wantedT = 0; toast(player.wanted ? 'Die Fahndung lässt nach: ' + '★'.repeat(player.wanted) : 'Niemand sucht mehr nach dir.'); if (!player.wanted) setWanted(0); }
  hunterT -= dt;
  if (hunterT <= 0 && hunters.length < 8 && !player.sailing) {
    hunterT = Math.max(25, 70 - player.wanted * 9);
    const n = Math.min(1 + player.wanted, 8 - hunters.length);
    for (let tries = 0; tries < 30; tries++) {
      const a = player.yaw + Math.PI + rr(-1, 1), r = rr(55, 75), x = player.pos.x + Math.sin(a) * r, z = player.pos.z + Math.cos(a) * r;
      if (heightAt(x, z) < 1) continue;
      for (let k = 0; k < n; k++) { const e = spawnEnemy('jaeger', x + rr(-4, 4), z + rr(-4, 4), { name: player.wanted >= 3 ? 'Elite-Kopfgeldjäger' : 'Stadtwache', hp: 85 + player.wanted * 15 }); e.state = 'chase'; }
      toast('Wachen sind hinter dir her!'); break;
    }
  }
  for (const e of hunters) if (Math.hypot(e.x - player.pos.x, e.z - player.pos.z) > 260) removeEnemy(e);
}

// ---------- Kopfgelder ----------
const BOUNTY_NAMES = ['Lykos der Schlächter', 'Drakon der Grausame', 'Kleitos Einauge', 'Phobos der Brandstifter', 'Nikandros der Verräter', 'Agrios der Wilde', 'Thrasos Blutbart', 'Melas der Schwarze', 'Kerkyon der Ringer', 'Skiron vom Felsen', 'Prokrustes der Strecker', 'Sinis der Fichtenbeuger'];
function talkBounties(tv) {
  if (S.bounty) { talk([{ who: tv.keeper, text: 'Du jagst schon ' + S.bounty.name + '. Bring das erst zu Ende! (Rotes Zeichen auf der Karte)', opts: [{ label: 'Auftrag aufgeben', fn: () => { cancelBounty(); toast('Kopfgeld aufgegeben.'); } }, { label: 'Zurück', fn: () => talkTavern(tv) }] }]); return; }
  const offers = [];
  for (let i = 0; i < 40 && offers.length < 3; i++) {
    const a = Math.random() * 6.28, r = 120 + Math.random() * 320, x = tv.x + Math.cos(a) * r, z = tv.z + Math.sin(a) * r;
    if (Math.abs(x) > 950 || Math.abs(z) > 950 || heightAt(x, z) < 2 || inCity(x, z, 1.3)) continue;
    const name = BOUNTY_NAMES[Math.floor(Math.random() * BOUNTY_NAMES.length)];
    if (offers.some(o => o.name === name)) continue;
    offers.push({ name, x, z, reward: Math.round(60 + r * 0.45 + Math.random() * 40) });
  }
  talk([{ who: 'Kopfgeldbrett', text: 'Gesucht – tot oder lebendig! Wähle ein Ziel:', opts: offers.map(o => ({ label: o.name + ' – ' + o.reward + ' Drachmen (' + Math.round(Math.hypot(o.x - player.pos.x, o.z - player.pos.z)) + ' m)', fn: () => acceptBounty(o) })).concat([{ label: 'Zurück', fn: () => talkTavern(tv) }]) }]);
}
function acceptBounty(o) { S.bounty = o; spawnBounty(); toast('Kopfgeld angenommen: ' + o.name, 'gold'); sfx('quest'); updateQuestText(); save(); }
function spawnBounty() {
  const o = S.bounty; if (!o) return;
  for (const e of enemies.filter(e => e.bountyOf)) removeEnemy(e);
  const boss = spawnEnemy('kopfgeld', o.x, o.z, { name: o.name }); boss.bountyOf = o.name; boss.isBountyBoss = true;
  for (let i = 0; i < 3; i++) { const e = spawnEnemy('bandit', o.x + rr(-6, 6), o.z + rr(-6, 6)); e.bountyOf = o.name; }
}
function cancelBounty() { S.bounty = null; for (const e of enemies.filter(e => e.bountyOf)) removeEnemy(e); updateQuestText(); save(); }

// ---------- Stall, Schmied, Schiffsbauer ----------
function talkStable(wagons) {
  const opts = Object.entries(HORSES).filter(([k, h]) => !!h.chariot === !!wagons && !h.siege && (!h.wild || player.horses.includes(k))).map(([k, h]) => {
    const own = player.horses.includes(k);
    return { label: (own ? (player.horse === k ? '✔ ' : 'Reiten: ') : 'Kaufen: ') + h.name + ' – Tempo ' + h.speed[1] + (own ? '' : ' (' + h.cost + ' Drachmen)'), fn: () => {
      if (!own) { if (!spend(h.cost)) return; player.horses.push(k); toast(h.name + ' gehört jetzt dir!', 'gold'); }
      player.horse = k; setHorseModel(); save(); talkStable(wagons);
    } };
  });
  if (!wagons) opts.push({ label: S.foalAt ? '🐴 Fohlen kommt in ' + Math.max(0, Math.ceil((S.foalAt - Date.now()) / 1000)) + ' s' : '🐴 Zwei deiner Pferde züchten (300 Drachmen)', fn: () => { breedHorses(); } });
  if (!wagons) opts.push({ label: 'Wo finde ich seltene Pferde?', fn: () => talk([{ who: 'Stallmeister', text: 'In den Ebenen Thessaliens um Larissa grasen Wildpferde – manchmal sogar das edle Nisäische Pferd oder eine Goldmähne. Nähere dich langsam zu Fuß und drücke E, um eines zu zähmen. Wer zwei Pferde hat, kann bei mir züchten.', opts: [{ label: 'Zurück', fn: () => talkStable(false) }] }]) });
  opts.push({ label: 'Auf Wiedersehen', fn: () => { } });
  talk([{ who: wagons ? 'Wagenbauer Pelops' : 'Stallmeister', text: (wagons ? 'Räder, Achsen, Pferde – ich baue die schnellsten Wagen von Hellas! Streit- und Prunkwagen geben dir im Kampf +30 % Schaden.' : 'Die besten Pferde von Hellas!') + ' Dein aktuelles Gefährt: ' + HORSES[player.horse].name + '. (R zum Rufen)', opts }]);
}
// ---------- Kriegsgeräte: Skorpion, Katapult, Rammbock ----------
const SIEGE_INFO = {
  skorpion: 'Pfeilgeschütz mit Torsionsfedern. Schießt schwere Bolzen sehr weit und sehr genau.',
  katapult: 'Wirft Felsbrocken im hohen Bogen. Trifft ganze Gruppen auf einmal – langsam nachzuladen.',
  rammbock: 'Ein überdachter Widder mit Bronzekopf. Rammt alles vor dir mit gewaltiger Wucht zur Seite.',
};
function makeSiege(style) {
  const g = new THREE.Group(), horsesM = [], wheels = [];
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m; };
  const wood = addDetail(new THREE.MeshLambertMaterial({ color: 0x7a5a38 }), 0.3, 2.5), dark = addDetail(new THREE.MeshLambertMaterial({ color: 0x4a3420 }), 0.3, 2.5), rope = lam(0xc8b080), bronze = M.bronze;
  const out = { root: g, horses: horsesM, wheels, legs: null, tail: null, phase: 0, chariot: true, siege: style, riderZ: -1.2, riderY: 1.0 };
  const wheel = (x, z, r = 0.6) => { const w = add(new THREE.CylinderGeometry(r, r, 0.16, 14), dark, x, r, z, 0, 0, Math.PI / 2); add(new THREE.TorusGeometry(r, 0.04, 5, 16), lam(0x5a5a5a), 0, 0.085, 0, Math.PI / 2, 0, 0, w); for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(r * 1.9, 0.18, 0.06), wood, 0, 0, 0, 0, k * Math.PI / 3, 0, w); wheels.push(w); };
  if (style !== 'rammbock') {
    for (const s of [-0.55, 0.55]) { const h = makeHorse(style === 'katapult' ? 0x3a2a1e : 0x5a3a22, false); h.root.position.set(s, 0, 2.0); g.add(h.root); horsesM.push(h); }
    out.legs = horsesM[0].legs; out.tail = horsesM[0].tail;
    add(new THREE.BoxGeometry(0.12, 0.12, 2.6), wood, 0, 1.0, 0.6);
    add(new THREE.BoxGeometry(1.9, 0.18, 3.4), wood, 0, 0.95, -1.9);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.12, 0.35, 3.4), dark, s * 0.95, 1.15, -1.9);
    wheel(-1.08, -0.9); wheel(1.08, -0.9); wheel(-1.08, -2.9); wheel(1.08, -2.9);
  }
  if (style === 'skorpion') {
    const top = new THREE.Group(); top.position.set(0, 1.05, -2.6); g.add(top); out.top = top;
    add(new THREE.CylinderGeometry(0.12, 0.2, 1.1, 8), dark, 0, 0.55, 0, 0, 0, 0, top);
    const head = new THREE.Group(); head.position.set(0, 1.2, 0); top.add(head); out.aim = head;
    add(new THREE.BoxGeometry(0.22, 0.18, 2.4), wood, 0, 0, 0.3, 0, 0, 0, head);
    add(new THREE.BoxGeometry(1.0, 0.5, 0.3), dark, 0, 0.05, 1.0, 0, 0, 0, head);
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), rope, s * 0.35, 0.05, 1.0, 0, 0, 0, head); const arm = add(new THREE.BoxGeometry(0.85, 0.08, 0.1), wood, s * 0.85, 0.05, 0.9, 0, s * 0.35, 0, head); arm.castShadow = true; }
    add(new THREE.BoxGeometry(2.3, 0.015, 0.015), rope, 0, 0.05, 0.45, 0, 0, 0, head);
    const bolt = add(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), wood, 0, 0.13, 0.9, Math.PI / 2, 0, 0, head); add(new THREE.ConeGeometry(0.08, 0.25, 6), bronze, 0, 0.9, 0, 0, 0, 0, bolt); out.bolt = bolt;
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), bronze, 0.2, 0, -0.8, 0, 0, Math.PI / 2, head);
  }
  if (style === 'katapult') {
    const fr = new THREE.Group(); fr.position.set(0, 1.05, -2.0); g.add(fr);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.2, 0.25, 2.8), dark, s * 0.6, 0.15, 0, 0, 0, 0, fr); add(new THREE.BoxGeometry(0.18, 1.4, 0.18), wood, s * 0.6, 0.85, 0.45, -0.25, 0, 0, fr); }
    add(new THREE.BoxGeometry(1.4, 0.2, 0.25), wood, 0, 1.55, 0.6, 0, 0, 0, fr);
    add(new THREE.BoxGeometry(1.0, 0.25, 0.3), rope, 0, 0.55, 0.0, 0, 0, 0, fr);
    add(new THREE.CylinderGeometry(0.22, 0.22, 1.25, 10), rope, 0, 0.35, -0.6, 0, 0, Math.PI / 2, fr);
    const arm = new THREE.Group(); arm.position.set(0, 0.35, -0.6); fr.add(arm); out.arm = arm;
    add(new THREE.BoxGeometry(0.16, 0.16, 2.6), wood, 0, 0, -1.2, 0, 0, 0, arm);
    const cup = add(new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), dark, 0, 0.1, -2.45, 0, 0, 0, arm);
    out.stone = add(cgeo('stone', () => new THREE.DodecahedronGeometry(0.3, 0)), lam(0x8a8478), 0, 0.15, 0, 0, 0, 0, cup);
    arm.rotation.x = -0.15; // gespannt (nach hinten unten)
  }
  if (style === 'rammbock') {
    out.riderZ = -3.4; out.riderY = 0;
    wheel(-1.2, 1.0, 0.55); wheel(1.2, 1.0, 0.55); wheel(-1.2, -1.6, 0.55); wheel(1.2, -1.6, 0.55);
    for (const [x, z] of [[-1.05, 1.6], [1.05, 1.6], [-1.05, -2.2], [1.05, -2.2], [-1.05, -0.3], [1.05, -0.3]]) add(new THREE.BoxGeometry(0.2, 2.4, 0.2), wood, x, 1.4, z);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.14, 0.2, 4.0), dark, s * 1.05, 0.6, -0.3);
    for (const s of [-1, 1]) { const r = add(new THREE.BoxGeometry(1.5, 0.12, 4.4), addDetail(new THREE.MeshLambertMaterial({ color: 0x8a6a40 }), 0.5, 4), s * 0.62, 2.85, -0.3, 0, 0, s * -0.62); r.receiveShadow = true; }
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(2.2, 0.06, 0.18), dark, 0, 2.62, 1.4 - k * 1.2);
    const ram = new THREE.Group(); ram.position.set(0, 1.55, -0.3); g.add(ram); out.ram = ram;
    add(new THREE.CylinderGeometry(0.22, 0.26, 5.6, 10), dark, 0, 0, 0.6, Math.PI / 2, 0, 0, ram);
    add(new THREE.SphereGeometry(0.42, 10, 8), bronze, 0, 0, 3.4, 0, 0, 0, ram).scale.set(1, 0.9, 1.2);
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.12, 0.5, 6), bronze, s * 0.3, 0.28, 3.3, 0.5, 0, s * 0.6, ram);
    for (const z of [1.6, -0.6]) { add(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 4), rope, -0.15, 0.55, z, 0, 0, 0.2); add(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 4), rope, 0.15, 0.55, z, 0, 0, -0.2); }
    // zwei Helfer, die schieben
    out.crew = [];
    for (const s of [-0.55, 0.55]) { const c = makeHumanoid({ tunic: 0x6a5a3a, helmet: true, helmetCol: 0x6a5030, crest: 0x6a5030, skin: 0xb8865a }); c.root.position.set(s, 0, -2.4); c.root.scale.setScalar(0.95); g.add(c.root); out.crew.push(c); }
  }
  return out;
}
function animateSiege(H, speed, dt) {
  if (H.crew) for (const c of H.crew) { animateHumanoid(c, speed * 0.35, dt); c.armL.rotation.x = -1.4; c.armR.rotation.x = -1.4; }
  if (H.arm) { const tg = H.armT ?? -0.15; H.arm.rotation.x = lerp(H.arm.rotation.x, tg, Math.min(1, dt * (tg > 1 ? 16 : 1.0))); if (tg > 1 && H.arm.rotation.x > 1.35) H.armT = -0.15; if (H.stone) H.stone.visible = H.arm.rotation.x < 0.05; }
  if (H.ram) { H.ramT = Math.max(0, (H.ramT || 0) - dt * 2.2); H.ram.position.z = -0.3 + Math.sin(Math.min(1, H.ramT) * Math.PI) * 1.4; }
  if (H.aim) { H.aim.rotation.x = lerp(H.aim.rotation.x, -0.08 - camPitch * 0.3, Math.min(1, dt * 6)); if (H.bolt) H.bolt.visible = player.atkCd <= 0.2; }
}
let camShake = 0;
function siegeExplode(p, dmg) {
  const R = 7;
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < R && Math.abs(e.y - p.y) < 6) { damageEnemy(e, dmg * (1 - d / (R * 1.4))); if (!e.dead && !e.def.boss) { const k = 3 / (d || 1); e.kb = { x: (e.x - p.x) * k * 4, z: (e.z - p.z) * k * 4, t: 0.25 }; } } }
  const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xb8a888, transparent: true, opacity: 0.7, depthWrite: false })); m.position.copy(p); m.scale.setScalar(R * 0.5); scene.add(m);
  bolts.push({ line: m, t: 0.35 });
  floatText(p.x, p.y + 2, p.z, 'KRACH!', '#e8c46a', true); sfx('hit');
  if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < 60) camShake = 0.4;
}
function siegeFire() {
  const H = HORSES[player.horse], kind = H.siege;
  if (player.atkCd > 0) return;
  camera.getWorldDirection(_cdir);
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  const pick = (maxD, cone) => { let best = null, bs = cone; for (const e of enemies) { if (e.dead) continue; const v = new V3(e.x - camera.position.x, e.y + 1 - camera.position.y, e.z - camera.position.z), d = v.length(); if (d > maxD) continue; const a = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1)); if (a < bs) { bs = a; best = e; } } return best; };
  if (kind === 'skorpion') {
    player.atkCd = 1.1; sfx('swing');
    const o = new V3(player.pos.x - Math.sin(player.yaw) * 2.6, player.pos.y + 2.3, player.pos.z - Math.cos(player.yaw) * 2.6);
    const t = pick(140, 0.12); const tgt = t ? new V3(t.x, t.y + (t.def.top || 2) * 0.55, t.z) : camera.position.clone().addScaledVector(_cdir, 120);
    const dist = tgt.distanceTo(o); tgt.y += dist * dist * 9.8 / (2 * 95 * 95);
    const vel = tgt.sub(o).normalize().multiplyScalar(95);
    const g = new THREE.Group(); const a = new THREE.Mesh(ARROW_GEO, M.darkwood); a.scale.set(2.4, 2.4, 2); g.add(a); const tip = new THREE.Mesh(ARROW_TIP, M.bronze); tip.scale.set(2.4, 2.4, 2); g.add(tip);
    g.position.copy(o); scene.add(g);
    arrows.push({ g, vel, t: 5, stuck: 0, dmg: 70 + playerDamage() * 1.5 });
  } else if (kind === 'katapult') {
    player.atkCd = 3.2; sfx('swing'); horse.armT = 1.55;
    const o = new V3(player.pos.x - Math.sin(player.yaw) * 2, player.pos.y + 3.2, player.pos.z - Math.cos(player.yaw) * 2);
    const t = pick(160, 0.2); let tgt;
    if (t) tgt = new V3(t.x, t.y, t.z); else { const d = clamp(40 + camPitch * -60, 25, 150); tgt = new V3(player.pos.x + fx * d, 0, player.pos.z + fz * d); tgt.y = groundAt(tgt.x, tgt.z); }
    const dx = tgt.x - o.x, dz = tgt.z - o.z, dh = Math.hypot(dx, dz), T = 0.9 + dh / 34;
    const vel = new V3(dx / T, (tgt.y - o.y + 0.5 * 9.8 * T * T) / T, dz / T);
    const g = new THREE.Group(); const st = new THREE.Mesh(cgeo('stone', () => new THREE.DodecahedronGeometry(0.3, 0)), lam(0x8a8478)); st.scale.setScalar(1.6); st.castShadow = true; g.add(st);
    g.position.copy(o); scene.add(g);
    arrows.push({ g, vel, t: 9, stuck: 0, dmg: 150 + playerDamage() * 2, stone: true });
  } else {
    player.atkCd = 1.6; horse.ramT = 1; sfx('block');
    setTimeout(() => {
      let n = 0;
      for (const e of enemies) {
        if (e.dead) continue;
        const dx = e.x - player.pos.x, dz = e.z - player.pos.z, d = Math.hypot(dx, dz);
        const fy = Math.sin(player.yaw), fzz = Math.cos(player.yaw);
        if (d < 6.5 + (e.def.hitR || 0.3) && (dx * fy + dz * fzz) / (d || 1) > 0.45) { damageEnemy(e, 130 + playerDamage() * 2); n++; if (!e.dead && !e.def.boss) { e.kb = { x: fy * 22, z: fzz * 22, t: 0.3 }; e.stunT = 1.5; } }
      }
      camShake = n ? 0.35 : 0.15;
    }, 220);
  }
}
function ownedSieges() { return Object.keys(HORSES).filter(k => HORSES[k].siege && player.horses.includes(k)); }
function summonSiege(k) {
  if (!k) {
    if (player.mounted && HORSES[player.horse].siege) { dismount(); return; }
    const own = ownedSieges();
    if (!own.length) { toast('Du hast noch kein Kriegsgerät. Kriegsmeister Demetrios verkauft welche (Athen, Sparta, Korinth, Rhodos, Troja).'); return; }
    if (own.length === 1) { summonSiege(own[0]); return; }
    talk([{ who: 'Kriegsgerät', text: 'Welches Kriegsgerät willst du rufen?', opts: own.map(x => ({ label: HORSES[x].name, fn: () => summonSiege(x) })).concat([{ label: 'Abbrechen', fn: () => { } }]) }]);
    return;
  }
  if (player.flying || player.sailing) return;
  if (player.mounted) dismount();
  if (!HORSES[player.horse].siege) player.prevRide = player.horse;
  player.horse = k; setHorseModel(); mount();
  if (player.mounted) toast(HORSES[k].name + ' bereit! Zielen mit der Kamera, ⚔ zum Feuern.', 'gold');
  save();
}
function talkWarMaster() {
  const opts = Object.entries(HORSES).filter(([, h]) => h.siege).map(([k, h]) => {
    const own = player.horses.includes(k);
    return { label: (own ? (player.horse === k ? '✔ ' : 'Nehmen: ') : 'Kaufen: ') + h.name + (own ? '' : ' (' + h.cost + ' Drachmen)'), fn: () => {
      if (!own) { if (!spend(h.cost)) return; player.horses.push(k); banner(h.name + ' gehört dir!', SIEGE_INFO[h.siege] + ' Mit N oder dem 🪨-Knopf rufen, mit Angriff abfeuern.'); }
      player.horse = k; setHorseModel(); save(); talkWarMaster();
    } };
  });
  opts.push({ label: 'Was können die Geräte?', fn: () => talk([{ who: 'Kriegsmeister Demetrios', text: 'Skorpion: ' + SIEGE_INFO.skorpion + ' Katapult: ' + SIEGE_INFO.katapult + ' Rammbock: ' + SIEGE_INFO.rammbock + ' Ruf dein Gerät mit N (oder 🪨), ziel mit der Kamera und greif an, um zu feuern. Ideal, um Städte zu belagern!', opts: [{ label: 'Zurück', fn: () => talkWarMaster() }] }]) });
  opts.push({ label: 'Auf Wiedersehen', fn: () => { } });
  talk([{ who: 'Kriegsmeister Demetrios', text: 'Mit Schwertern allein erobert man keine Mauern! Ich baue echte Kriegsgeräte – wie sie die Belagerer von Rhodos benutzt haben. Deine Geräte: ' + (ownedSieges().map(k => HORSES[k].name).join(', ') || 'keine') + '.', opts }]);
}
function makeChariot(style = 'streit') {
  if (SIEGE_INFO[style]) return makeSiege(style);
  const g = new THREE.Group(), horsesM = [];
  const one = style === 'karren', hc = style === 'prunk' ? 0xf4f0ea : style === 'streit' ? 0xece6dc : style === 'reise' ? 0x3a2a1a : 0x6b4325;
  for (const s of (one ? [0] : [-0.5, 0.5])) { const h = makeHorse(hc, false); h.root.position.set(s, 0, 1.6); g.add(h.root); horsesM.push(h); }
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const trim = style === 'prunk' ? lam(0xffd24a, 0x5a3a00) : style === 'streit' ? M.gold : M.wood;
  add(new THREE.BoxGeometry(1.6, 0.15, 1.4), style === 'prunk' ? M.gold : M.wood, 0, 0.95, -1.3);
  add(new THREE.BoxGeometry(1.6, 0.8, 0.12), trim, 0, 1.4, -0.65);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.1, 0.6, 1.4), trim, s * 0.8, 1.25, -1.3);
  if (style === 'reise') { for (const [x, z] of [[-0.75, -0.65], [0.75, -0.65], [-0.75, -1.95], [0.75, -1.95]]) add(new THREE.BoxGeometry(0.08, 1.8, 0.08), M.wood, x, 1.9, z); add(new THREE.BoxGeometry(1.8, 0.1, 1.6), M.red, 0, 2.85, -1.3); }
  if (style === 'karren') { for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.22, 8, 6), M.terracotta, -0.4 + k * 0.4, 1.25, -1.6); }
  if (style === 'prunk') { add(new THREE.ConeGeometry(0.25, 0.6, 8), trim, -0.8, 1.9, -0.65); add(new THREE.ConeGeometry(0.25, 0.6, 8), trim, 0.8, 1.9, -0.65); }
  const wheels = [];
  for (const s of [-1, 1]) wheels.push(add(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 14), style === 'prunk' ? trim : M.darkwood, s * 0.95, 0.65, -1.3, 0, 0, Math.PI / 2));
  add(new THREE.BoxGeometry(0.1, 0.1, 2.6), M.wood, 0, 1.0, 0.4);
  return { root: g, legs: horsesM[0].legs, horses: horsesM, wheels, tail: horsesM[0].tail, phase: 0, chariot: true };
}
function setHorseModel() {
  const vis = horse ? horse.root.visible : false;
  if (horse) scene.remove(horse.root);
  const H = HORSES[player.horse || 'gaul'];
  horse = H.chariot ? makeChariot(H.style) : makeHorse(H.col);
  horse.root.visible = vis; scene.add(horse.root);
}
function ownWeapons() { if (!player.weapons) player.weapons = Array.from({ length: Math.min(4, player.wTier || 0) + 1 }, (_, i) => i); if (!player.weapons.includes(player.wTier || 0)) player.weapons.push(player.wTier || 0); WEAPONS.forEach((w, i) => { if (w.gear && (player.gear || []).includes(w.gear) && !player.weapons.includes(i)) player.weapons.push(i); }); return player.weapons; }
// ---------- Arena von Athen ----------
const ARENA = { x: 0, z: 0, R: 22, run: null };
const ARENA_WAVES = [
  [['bandit', 4]], [['soldat', 3], ['wolf', 2]], [['satyr', 2], ['zentaur', 2]], [['baer', 2], ['zyklop', 1]], [['kopfgeld', 1, { name: 'Champion der Arena', hp: 900, dmg: 26 }], ['soldat', 2]],
];
function buildArena() {
  const L = LOCS.athen; let sp = null, bestV = 1e9;
  for (let k = 0; k < 500; k++) { const a = rand() * 6.283, r = rr(L.r * 1.3, L.r * 3.2), x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r, h0 = heightAt(x, z); if (h0 < 2 || !isFree(x, z, 30) || roadDist(x, z) < 30) continue; let v = 0; for (let q = 0; q < 12; q++) { const b = q / 12 * 6.283; for (const rad of [12, 26]) v = Math.max(v, Math.abs(heightAt(x + Math.cos(b) * rad, z + Math.sin(b) * rad) - h0)); } if (v < bestV) { bestV = v; sp = [x, z]; } }
  if (!sp) return;
  reserve(sp[0], sp[1], 30); ARENA.x = sp[0]; ARENA.z = sp[1];
  let top = heightAt(sp[0], sp[1]); for (let q = 0; q < 24; q++) { const b = q / 24 * 6.283; for (const rad of [6, 12, 18, 23]) top = Math.max(top, heightAt(sp[0] + Math.cos(b) * rad, sp[1] + Math.sin(b) * rad)); }
  const f = new Frame(sp[0], sp[1], 0, top + 0.15), R = ARENA.R, sand = lam(0xd8c08a);
  f.put(G.cyl, sand, 0, -2.5, 0, 0, 0, 0, R * 2 + 1, 5, R * 2 + 1); f.platform(0, 0, R * 1.9, R * 1.9, 0.02);
  for (const sx of [-1, 1]) { f.put(G.box, M.stone2, 0, -1.2, sx * (R + 3), 0, 0, 0, 5, 2.4, 6); f.platform(0, sx * (R + 3), 5, 6, 0.02); }
  for (const sx of [-1, 1]) { const [ex, ez] = f.w(0, sx * (R + 16)), hE = heightAt(ex, ez), dh = f.y - hE; if (dh <= 0.5) continue; const N2 = Math.ceil(dh / 0.45); for (let k = 0; k < N2; k++) { const zz = sx * (R + 6 + k * 10 / N2), yy = -(k + 1) * dh / (N2 + 1); f.put(G.box, M.stone2, 0, yy - 1.2, zz, 0, 0, 0, 5, 2.4, 10 / N2 + 0.1); f.platform(0, zz, 5, 10 / N2 + 0.1, yy + 0.02); } }
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, gate = i === 0 || i === n / 2; const cx = Math.sin(a) * R, cz = Math.cos(a) * R, w = 2 * Math.PI * R / n + 0.3;
    if (!gate) { f.put(G.box, M.stone, cx, 1.6, cz, 0, a, 0, w, 3.2, 1.0); const [wx, wz] = f.w(cx, cz); circleCol(wx, wz, 1.6); }
    for (let k = 1; k <= 3; k++) { const rr2 = R + 0.6 + k * 1.5; if (!gate) f.put(G.box, M.marble2, Math.sin(a) * rr2, 2.6 + k * 0.9, Math.cos(a) * rr2, 0, a, 0, 2 * Math.PI * rr2 / n + 0.3, 1.0, 1.5); }
    if (i % 2 === 0 && !gate) f.put(G.col, M.marble, Math.sin(a) * (R + 6), 3.5 + 3.5, Math.cos(a) * (R + 6), 0, 0, 0, 0.8, 7, 0.8);
  }
  for (const sx of [-1, 1]) { f.put(G.col, M.marble, sx * 2.6, 3, R, 0, 0, 0, 0.9, 6, 0.9); f.put(G.box, M.marble, 0, 6.3, R, 0, 0, 0, 6.6, 0.7, 1.2); }
  f.put(G.box, M.red, 0, 7.2, R, 0, 0, 0, 2.4, 1.4, 0.1);
  const [nx, nz] = f.w(4, R + 4);
  addNPC('Arenameister Kallikles', nx, nz, { tunic: 0x8a1a1a, armor: 0xc99a42, helmet: true, crest: 0xe8c46a, beard: true, cape: 0x6a1010, greaves: true }, talkArena);
  LOCS.arena = { x: sp[0], z: sp[1], r: R + 6, name: 'Arena von Athen', sub: 'Kämpfe um Ruhm und Gold', h: f.y }; LOC_LIST.push(LOCS.arena);
}
function talkArena() {
  if (ARENA.run) { talk([{ who: 'Arenameister Kallikles', text: 'Kämpfe! Das Volk will Blut sehen! Welle ' + (ARENA.run.wave + 1) + ' von 5.', opts: [{ label: 'Aufgeben', fn: () => arenaEnd(false, 'Du hast aufgegeben.') }, { label: 'Weiter', fn: () => { } }] }]); return; }
  const best = S.arenaBest || 0;
  talk([{ who: 'Arenameister Kallikles', text: 'Willkommen in der Arena von Athen! Fünf Wellen von Gegnern – Banditen, Soldaten, Kentauren, Bären, ein Zyklop und zuletzt der Champion. ' + (S.arenaWon ? 'Du bist bereits Champion – aber Gold gibt es jedes Mal!' : 'Wer alle fünf übersteht, erhält die legendäre Rüstung des Achilles!') + ' Bestleistung: Welle ' + best + '/5.', opts: [
    { label: '⚔ Kampf beginnen (20 Drachmen Startgeld)', fn: () => { if (spend(20)) arenaStart(); } }, { label: 'Später', fn: () => { } }] }]);
}
function arenaStart() {
  ARENA.run = { wave: 0, list: [], pause: 1.5 };
  player.pos.set(ARENA.x, groundAt(ARENA.x, ARENA.z - 10), ARENA.z - 10); if (player.mounted) dismount();
  banner('Die Arena tobt!', 'Welle 1 von 5 – bleib in der Arena!'); sfx('quest');
}
function arenaSpawnWave() {
  const R = ARENA.run, def = ARENA_WAVES[R.wave];
  for (const [type, n, over] of def) for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = rr(6, 14); const e = spawnEnemy(type, ARENA.x + Math.sin(a) * r, ARENA.z + Math.cos(a) * r + 6, over); e.arena = true; e.state = 'chase'; e.home = [ARENA.x, ARENA.z]; R.list.push(e); }
  toast('Welle ' + (R.wave + 1) + ': ' + def.map(([t, n, o]) => n + '× ' + ((o && o.name) || EDEF[t].name)).join(', '), 'gold');
}
function arenaEnd(win, msg) {
  const R = ARENA.run; if (!R) return; ARENA.run = null;
  for (const e of R.list) removeEnemy(e);
  S.arenaBest = Math.max(S.arenaBest || 0, R.wave + (win ? 0 : 0));
  if (win) {
    S.arenaBest = 5; addMoney(600);
    if (!S.arenaWon) { S.arenaWon = true; const old = ARMORS[player.aTier || 0].hp; player.aTier = ARMORS.findIndex(a => a.name.startsWith('Rüstung des Achilles')); player.maxHp += ARMORS[player.aTier].hp - old; player.hp = player.maxHp; refreshHeroLook(); banner('Champion der Arena!', 'Du erhältst die legendäre Rüstung des Achilles und 600 Drachmen!'); }
    else banner('Champion der Arena!', '600 Drachmen Preisgeld!');
    sfx('quest');
  } else toast(msg || 'Die Arena ist verloren.');
  save();
}
function updateArena(dt) {
  const R = ARENA.run; if (!R) return;
  if (player.dead) { arenaEnd(false, 'Du bist in der Arena gefallen.'); return; }
  if (Math.hypot(player.pos.x - ARENA.x, player.pos.z - ARENA.z) > ARENA.R + 4) { arenaEnd(false, 'Du hast die Arena verlassen – Kampf verloren.'); return; }
  if (R.pause > 0) { R.pause -= dt; if (R.pause <= 0) arenaSpawnWave(); return; }
  for (const e of R.list) if (!e.dead) { e.state = 'chase'; e.home = [ARENA.x, ARENA.z]; }
  if (R.list.length && R.list.every(e => e.dead)) {
    const reward = 40 * (R.wave + 1); addMoney(reward); S.arenaBest = Math.max(S.arenaBest || 0, R.wave + 1);
    for (const e of R.list) removeEnemy(e); R.list = [];
    R.wave++;
    if (R.wave >= ARENA_WAVES.length) { arenaEnd(true); return; }
    banner('Welle geschafft!', '+' + reward + ' Drachmen – Welle ' + (R.wave + 1) + ' von 5 folgt …'); R.pause = 4;
  }
}
function talkSmith() {
  const opts = [];
  ownWeapons();
  WEAPONS.map((w, i) => [w, i]).filter(([w, i]) => !ownWeapons().includes(i) && !w.legend && w.cost > 0).sort((x, y) => x[0].cost - y[0].cost).forEach(([w, i]) => { opts.push({ label: 'Waffe: ' + w.name + ' – ' + (player.dmg + w.dmg) + ' Schaden' + (w.reach ? ', Reichweite ' + w.reach : '') + ' – ' + w.cost + ' Drachmen', fn: () => { if (spend(w.cost)) { player.weapons.push(i); player.wTier = i; player.bowMode = player.blitzMode = player.javMode = false; refreshHeroLook(); toast('Neue Waffe: ' + w.name + ' (im Heldenmenü wechselbar)', 'gold'); save(); } talkSmith(); } }); });
  if (!(player.bows || []).includes('komposit')) opts.push({ label: 'Bogen: Kompositbogen (+40 % Bogenschaden) – 220 Drachmen', fn: () => { if (spend(220)) { player.bows = (player.bows || []).concat(['komposit']); player.bowEq = 'komposit'; refreshHeroLook(); toast('Kompositbogen! Im Ausrüstungsmenü auswählbar.', 'gold'); save(); } talkSmith(); } });
  opts.push({ label: 'Wurfspeere: 10 Stück – 60 Drachmen (du hast ' + (player.javelins || 0) + ')', fn: () => { if (spend(60)) { player.javelins = (player.javelins || 0) + 10; toast('10 Wurfspeere! X wechselt zu den Wurfspeeren.', 'gold'); save(); } talkSmith(); } });
  if ((player.shieldTier || 0) < 1) opts.push({ label: 'Schild: Holzschild (Blocken möglich) – 40 Drachmen', fn: () => { if (spend(40)) { player.shieldTier = 1; player.shieldEq = 1; toast('Holzschild! Rechte Maustaste / 🛡 zum Blocken', 'gold'); refreshHeroLook(); save(); } talkSmith(); } });
  if ((player.shieldTier || 0) < 2) opts.push({ label: 'Schild: Bronzeschild (blockt deutlich mehr) – 150 Drachmen', fn: () => { if (spend(150)) { player.shieldTier = 2; player.shieldEq = 2; toast('Bronzeschild angelegt!', 'gold'); refreshHeroLook(); save(); } talkSmith(); } });
  ARMORS.map((a, i) => [a, i]).filter(([a, i]) => !a.legend && a.cost > 0 && !ownArmors().includes(i)).sort((x, y) => x[0].cost - y[0].cost).forEach(([a, i]) => { opts.push({ label: 'Rüstung: ' + a.name + ' (−' + Math.round(a.red * 100) + ' % Schaden, +' + a.hp + ' Leben) – ' + a.cost + ' Drachmen', fn: () => { if (spend(a.cost)) { setArmor(i); player.hp = player.maxHp; toast('Neue Rüstung: ' + a.name + ' (im Heldenmenü wechselbar)', 'gold'); refreshHeroLook(); save(); } talkSmith(); } }); });
  opts.push({ label: 'Auf Wiedersehen', fn: () => { } });
  talk([{ who: 'Schmied Hephaistion', text: 'Klirr, klirr! Deine Waffe: ' + WEAPONS[player.wTier || 0].name + ', deine Rüstung: ' + ARMORS[player.aTier || 0].name + ', dein Schild: ' + ['keiner', 'Holzschild', 'Bronzeschild'][player.shieldTier || 0] + '.' + (opts.length === 1 ? ' Du trägst schon das Beste, was ich schmieden kann!' : ' Was soll ich dir schmieden?'), opts }]);
}
function talkShipwright() {
  const opts = [];
  SHIPS.forEach((s, i) => { if (s && i !== player.shipTier) opts.push({ label: (i < player.shipTier ? 'Tauschen gegen: ' : 'Kaufen: ') + s.name + ' – Tempo ' + s.speed[1] + ' (' + s.cost + ' Drachmen)', fn: () => { if (spend(s.cost)) { player.shipTier = i; player.hasShip = true; setShipModel(); banner('Dein neues Schiff: ' + s.name, 'Drücke B am Ufer, um damit in See zu stechen.'); save(); } } }); });
  if (player.hasShip && ((player.shipHp ?? shipHpMax()) < shipHpMax() || (player.shipCd || 0) > clock.elapsedTime)) opts.push({ label: 'Schiff reparieren (30 Drachmen) – Rumpf ' + Math.round(player.shipHp ?? shipHpMax()) + '/' + shipHpMax(), fn: () => { if (spend(30)) { player.shipHp = shipHpMax(); player.shipCd = 0; toast('Dein Schiff ist wieder wie neu!', 'gold'); } } });
  opts.push({ label: 'Auf Wiedersehen', fn: () => { } });
  talk([{ who: 'Schiffsbauer Argos', text: player.shipTier ? 'Dein Schiff: ' + SHIPS[player.shipTier].name + '. Willst du ein anderes?' : 'Ein eigenes Schiff gefällig? Damit segelst du, wohin du willst! (Taste B am Ufer)', opts }]);
}
function setShipModel() {
  const vis = ship ? ship.root.visible : false;
  if (ship) scene.remove(ship.root);
  ship = makeShip(); const T = SHIPS[player.shipTier || 2];
  ship.root.scale.setScalar(T.scale);
  ship.root.traverse(o => { if (o.isMesh && o.material === M.sail) o.material = lam(T.sail); });
  ship.root.visible = vis; scene.add(ship.root);
}

// ---------- Mythenwälder ----------
const MYTH_FORESTS = [
  { name: 'Hain der Dryaden', x: MYTH_SPOTS.dryaden[0], z: MYTH_SPOTS.dryaden[1], r: 80, guards: ['dryade', 'dryade', 'satyr', 'dryade'], roam: ['satyr', 'dryade', 'satyr', 'dryade'] },
  { name: 'Wald von Nemea', x: MYTH_SPOTS.nemea[0], z: MYTH_SPOTS.nemea[1], r: 80, guards: ['loewe', 'satyr', 'satyr'], roam: ['satyr', 'eber', 'satyr'] },
  { name: 'Kalydonischer Wald', x: MYTH_SPOTS.kalydon[0], z: MYTH_SPOTS.kalydon[1], r: 80, guards: ['eber_boss', 'eber', 'eber'], roam: ['eber', 'satyr', 'eber'] },
];
function buildMythForests() {
  for (const F of MYTH_FORESTS) {
    const f = new Frame(F.x, F.z, 0);
    reserve(F.x, F.z, 9);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; f.put(G.rock, lam(0x8a8478), Math.cos(a) * 7, 0.8, Math.sin(a) * 7, rand(), rand(), 0, 0.9, 1.8, 0.9); }
    f.put(G.cyl, lam(0x6a8a5a), 0, 0.2, 0, 0, 0, 0, 5, 0.4, 5);
    const glow = new THREE.Mesh(G.sphere, lam(0x9aff9a, 0x40a040)); glow.position.set(F.x, f.y + 3.5, F.z); glow.scale.setScalar(0.8); scene.add(glow); fires.push(glow);
    const ch = addChest(F.x, f.y + 0.4, F.z + 1.5, 0, 2, RUINS.length);
    RUINS.push({ x: F.x, z: F.z, name: F.name, chest: ch, y: f.y, kind: 'forest', discR: F.r * 0.8, guards: F.guards.map((t, i) => { const a = i / F.guards.length * 6.28; return [F.x + Math.cos(a) * 5, F.z + Math.sin(a) * 5]; }), guardTypes: F.guards });
  }
}
function makeBoar(col, big) {
  const w = makeWolf(col);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 5), lam(0xf0ead8)); t.position.set(s * 0.12, -0.08, 0.45); t.rotation.x = -0.9; w.head.add(t); }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 1.1), lam(0x2a1a10)); mane.position.set(0, 1.1, 0); w.root.add(mane);
  w.root.scale.setScalar(big ? 2.6 : 1.25);
  return w;
}
function makeLion() {
  const w = makeWolf(0xc9a050);
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), lam(0x7a4a1a)); mane.position.set(0, 0, -0.05); mane.scale.set(1.2, 1.2, 0.8); w.head.add(mane);
  w.root.scale.setScalar(2.2);
  return w;
}

// ---------- Quiz-Nebenmissionen ----------
const QUIZ = [
  ['Wie heißt die Hauptstadt von Griechenland?', 'Athen', 'Sparta', 'Rom'],
  ['Wer ist der Göttervater?', 'Zeus', 'Hermes', 'Ares'],
  ['Wie heißt der höchste Berg Griechenlands?', 'Olymp', 'Vesuv', 'Matterhorn'],
  ['Wo fanden die ersten Olympischen Spiele statt?', 'In Olympia', 'In Paris', 'In Troja'],
  ['Welches Meer liegt östlich von Griechenland?', 'Die Ägäis', 'Die Nordsee', 'Die Ostsee'],
  ['Wer ist die Göttin der Weisheit?', 'Athene', 'Aphrodite', 'Hera'],
  ['Wer ist der Gott des Meeres?', 'Poseidon', 'Hades', 'Apollon'],
  ['Welcher berühmte Tempel steht auf der Akropolis?', 'Der Parthenon', 'Das Kolosseum', 'Die Pyramide'],
  ['Auf welcher Insel war das Labyrinth des Minotauros?', 'Kreta', 'Sizilien', 'Island'],
  ['Welcher Held irrte zehn Jahre lang heim nach Ithaka?', 'Odysseus', 'Herakles', 'Perseus'],
  ['Was ist eine Amphore?', 'Ein Krug', 'Ein Schild', 'Ein Helm'],
  ['Welche Stadt war berühmt für ihre harten Krieger?', 'Sparta', 'Delphi', 'Olympia'],
  ['Was ist Pegasus?', 'Ein geflügeltes Pferd', 'Eine Schlange', 'Ein Löwe'],
  ['Wie viele Köpfe hat Kerberos?', 'Drei', 'Zwei', 'Sieben'],
  ['Welche Frucht wächst in Griechenland besonders viel?', 'Oliven', 'Bananen', 'Ananas'],
  ['Welche Sprache sprachen die alten Griechen?', 'Griechisch', 'Latein', 'Englisch'],
  ['Wo saß das berühmte Orakel?', 'In Delphi', 'In Sparta', 'In Rom'],
  ['Wer ist der Gott der Unterwelt?', 'Hades', 'Zeus', 'Dionysos'],
  ['Wer ist die Göttin der Liebe?', 'Aphrodite', 'Artemis', 'Athene'],
  ['Wer verwandelte Menschen mit ihrem Blick zu Stein?', 'Medusa', 'Eine Sirene', 'Ein Zyklop'],
  ['Wie viele Augen hat ein Zyklop?', 'Eins', 'Zwei', 'Drei'],
  ['Was ist ein Hoplit?', 'Ein Soldat', 'Ein Tempel', 'Ein Fisch'],
  ['Wie gelangten die Griechen heimlich in die Stadt Troja?', 'Mit einem hölzernen Pferd', 'Mit einem Tunnel', 'Mit einem Ballon'],
  ['Wer war ein berühmter Philosoph aus Athen?', 'Sokrates', 'Caesar', 'Napoleon'],
  ['Wie hieß das Geld im alten Griechenland?', 'Drachme', 'Euro', 'Dollar'],
  ['Was ist eine Polis?', 'Ein Stadtstaat', 'Ein Schiff', 'Ein Tier'],
  ['Welcher Gott schleudert Blitze?', 'Zeus', 'Poseidon', 'Hermes'],
  ['Wie heißt der erste Buchstabe des griechischen Alphabets?', 'Alpha', 'Omega', 'Zeta'],
  ['Welche Farbe haben die Häuser auf griechischen Inseln oft?', 'Weiß', 'Schwarz', 'Lila'],
  ['Wo wohnen die griechischen Götter?', 'Auf dem Olymp', 'Auf dem Mond', 'Im Wald'],
  ['Wer ist der Götterbote mit Flügelschuhen?', 'Hermes', 'Ares', 'Hades'],
  ['Wer ist der Gott des Krieges?', 'Ares', 'Apollon', 'Hermes'],
  ['Wer ist der Gott des Weines?', 'Dionysos', 'Poseidon', 'Zeus'],
  ['Wer ist die Göttin der Jagd?', 'Artemis', 'Hera', 'Demeter'],
  ['Wer ist die Frau von Zeus?', 'Hera', 'Athene', 'Medusa'],
  ['Welcher Held war unglaublich stark und vollbrachte zwölf Taten?', 'Herakles', 'Odysseus', 'Ikarus'],
  ['Wer flog mit Flügeln aus Wachs zu nah an die Sonne?', 'Ikarus', 'Achilles', 'Perseus'],
  ['Welche Körperstelle war bei Achilles verwundbar?', 'Die Ferse', 'Die Nase', 'Das Ohr'],
  ['Wer besiegte Medusa?', 'Perseus', 'Theseus', 'Jason'],
  ['Wer besiegte den Minotauros?', 'Theseus', 'Herakles', 'Odysseus'],
  ['Wie hieß der berühmte Dichter der Ilias?', 'Homer', 'Goethe', 'Shakespeare'],
  ['Welcher Gott ist der Schmied der Götter?', 'Hephaistos', 'Hermes', 'Apollon'],
  ['Was trugen Sieger in Olympia auf dem Kopf?', 'Einen Olivenkranz', 'Eine Krone aus Gold', 'Einen Helm'],
  ['Wofür war ein griechisches Theater da?', 'Für Schauspiele', 'Ein Hafen', 'Ein Gefängnis'],
  ['Welches Tier ist ein Symbol der Göttin Athene?', 'Die Eule', 'Der Hai', 'Das Krokodil'],
  ['Auf welchem Kontinent liegt Griechenland?', 'Europa', 'Asien', 'Afrika'],
  ['Welches Getränk mischten die Griechen gern mit Wasser?', 'Wein', 'Kaffee', 'Cola'],
  ['Woraus bestanden viele griechische Tempel?', 'Aus Marmor', 'Aus Plastik', 'Aus Glas'],
  ['Wer sang so schön, dass Seeleute ins Verderben fuhren?', 'Die Sirenen', 'Die Zyklopen', 'Die Kentauren'],
  ['Was ist ein Kentaur?', 'Halb Mensch, halb Pferd', 'Halb Fisch, halb Vogel', 'Ein Drache'],
  ['Wie hieß der Gott der Sonne und Musik?', 'Apollon', 'Hades', 'Ares'],
  ['Wer brachte den Menschen das Feuer?', 'Prometheus', 'Zeus', 'Hermes'],
  ['Wie viele Götter wohnten auf dem Olymp?', 'Zwölf', 'Zwei', 'Hundert'],
  ['Wer war der Lehrer von Alexander dem Großen?', 'Aristoteles', 'Odysseus', 'Herakles'],
  ['Welches Schiff hatte die Argonauten an Bord?', 'Die Argo', 'Die Titanic', 'Die Arche'],
  ['Was suchten Jason und die Argonauten?', 'Das Goldene Vlies', 'Einen Schatz aus Silber', 'Ein Einhorn'],
  ['Wie heißt ein Ruderkriegsschiff der Griechen?', 'Trireme', 'U-Boot', 'Floß'],
  ['Wie heißt der Marktplatz einer griechischen Stadt?', 'Agora', 'Arena', 'Basar'],
  ['Wer ist die Göttin der Ernte und des Getreides?', 'Demeter', 'Aphrodite', 'Athene'],
  ['Wie hieß der dreiköpfige Hund der Unterwelt?', 'Kerberos', 'Bello', 'Pegasus'],
];
QUIZ.push(
  ['Wie heißt die griechische Hauptstadt der Insel Kreta in der Antike?', 'Knossos', 'Sparta', 'Rom'],
  ['Wer schrieb den Satz des Pythagoras auf?', 'Pythagoras', 'Homer', 'Zeus'],
  ['Wie lautet der Satz des Pythagoras?', 'a² + b² = c²', 'a + b = c', 'a · b = 1'],
  ['Welcher Arzt gilt als Vater der Medizin?', 'Hippokrates', 'Sokrates', 'Leonidas'],
  ['Wer rief „Heureka!“ in der Badewanne?', 'Archimedes', 'Platon', 'Hermes'],
  ['Wie viele Spartaner kämpften bei den Thermopylen?', '300', '3', '3000000'],
  ['Wie lang ist ein Marathonlauf ungefähr?', 'Etwa 42 Kilometer', 'Etwa 1 Kilometer', 'Etwa 500 Kilometer'],
  ['Welche Stadt belagerten die Griechen zehn Jahre lang?', 'Troja', 'Athen', 'Delphi'],
  ['Wer schrieb die Odyssee?', 'Homer', 'Platon', 'Hermes'],
  ['Was war der Koloss von Rhodos?', 'Eine riesige Statue', 'Ein Schiff', 'Ein Berg'],
  ['Zu den sieben Weltwundern gehörte der Tempel der …', 'Artemis in Ephesos', 'Medusa in Paris', 'Hera in London'],
  ['Wer war der Lehrer von Platon?', 'Sokrates', 'Herakles', 'Zeus'],
  ['Was bedeutet das griechische Wort „Demokratie“?', 'Herrschaft des Volkes', 'Herrschaft der Tiere', 'Herrschaft des Meeres'],
  ['In welcher Stadt entstand die Demokratie?', 'Athen', 'Sparta', 'Troja'],
  ['Was bedeutet das griechische Wort „auto“?', 'Selbst', 'Pferd', 'Rad'],
  ['Was ist ein Mosaik?', 'Ein Bild aus kleinen Steinchen', 'Ein Lied', 'Ein Schwert'],
  ['Welcher Gott trägt einen Dreizack?', 'Poseidon', 'Apollon', 'Hermes'],
  ['Wer ist die Göttin des Herdfeuers?', 'Hestia', 'Medusa', 'Nike'],
  ['Wer ist die Siegesgöttin, nach der heute Turnschuhe heißen?', 'Nike', 'Hera', 'Gaia'],
  ['Wie hieß der Sohn des Zeus mit großer Kraft (römisch: Herkules)?', 'Herakles', 'Ares', 'Hades'],
  ['Wer öffnete die Büchse mit allen Übeln der Welt?', 'Pandora', 'Penelope', 'Sappho'],
  ['Wie hieß die treue Frau von Odysseus?', 'Penelope', 'Medusa', 'Helena'],
  ['Wegen welcher schönen Frau begann der Trojanische Krieg?', 'Helena', 'Athene', 'Kassandra'],
  ['Wie hieß der griechische Held mit der verwundbaren Ferse?', 'Achilles', 'Odysseus', 'Perseus'],
  ['Wie heißt der letzte Buchstabe des griechischen Alphabets?', 'Omega', 'Alpha', 'Gamma'],
  ['Welche Zahl schrieben die Griechen als Π (Pi) berühmt?', 'Etwa 3,14', 'Genau 10', 'Etwa 100'],
  ['Wie nennt man ein griechisches Gefäß für Wein und Öl mit zwei Henkeln?', 'Amphore', 'Helm', 'Amulett'],
  ['Welches Tier zog den Wagen des Sonnengottes?', 'Pferde', 'Hühner', 'Katzen'],
  ['Wo lebte der Philosoph Diogenes angeblich?', 'In einer Tonne', 'In einem Palast', 'Auf dem Mond'],
  ['Welches Getreide aßen die Griechen sehr oft?', 'Gerste', 'Reis', 'Mais'],
  ['Wer war Alexander der Große?', 'Ein König aus Makedonien', 'Ein Gott des Meeres', 'Ein Fisch'],
  ['Welches Meer liegt westlich von Griechenland?', 'Das Ionische Meer', 'Die Nordsee', 'Der Pazifik'],
  ['Auf welcher Insel lebte die Dichterin Sappho?', 'Lesbos', 'Kreta', 'Rhodos'],
  ['Was ist ein Orakel?', 'Ein Ort für Weissagungen', 'Ein Kriegsschiff', 'Ein Kuchen'],
  ['Wer half Theseus mit einem Faden aus dem Labyrinth?', 'Ariadne', 'Medusa', 'Hera'],
  ['Welcher Bote der Götter hat einen geflügelten Helm?', 'Hermes', 'Hades', 'Ares'],
  ['Was trugen griechische Soldaten am Arm, um sich zu schützen?', 'Einen Schild', 'Ein Kissen', 'Eine Amphore'],
  ['Was ist die Akropolis?', 'Ein Burgberg mit Tempeln', 'Ein Fluss', 'Ein Gericht'],
  ['Woher kommt das Wort „Olympiade“?', 'Von Olympia', 'Von Oliven', 'Von Omega'],
  ['Welches Tier ist Pegasus’ Mutter Medusa NICHT?', 'Ein Pferd', 'Eine Gorgone', 'Ein Ungeheuer'],
  ['Welcher Berg war das Zuhause der Musen?', 'Der Helikon', 'Der Mount Everest', 'Der Vesuv'],
  ['Was ist eine Trireme?', 'Ein Schiff mit drei Ruderreihen', 'Ein Tempel mit drei Säulen', 'Ein Pferd mit drei Beinen'],
  ['Was bedeutet das griechische Wort „Philosophie“?', 'Liebe zur Weisheit', 'Liebe zum Essen', 'Angst vor Spinnen'],
  ['Wer erfand der Sage nach die Flügel für sich und Ikarus?', 'Dädalus', 'Zeus', 'Perikles'],
  ['Welches Insekt machte den Honig, den die Griechen liebten?', 'Die Biene', 'Die Ameise', 'Die Mücke'],
);
const QUIZ_SPECIAL = [
  ['Sokrates', 'athen', 'Ich weiß, dass ich nichts weiß! Aber DU weißt vielleicht etwas …'],
  ['Platon', 'athen', 'Willkommen an meiner Akademie! Lass uns denken.'],
  ['Pythagoras', 'samos', 'a² + b² = c²! Alles ist Zahl, mein Freund!'],
  ['Thales', 'milet', 'Ich habe eine Sonnenfinsternis vorhergesagt. Kannst du meine Fragen vorhersagen?'],
  ['Heraklit', 'ephesos', 'Alles fließt! Auch diese Fragen.'],
  ['Hippokrates', 'kos', 'Ich bin Arzt. Ein kluger Kopf ist die beste Medizin!'],
  ['Sappho', 'chalkis', 'Ich dichte Lieder hier auf Lesbos. Kennst du die Antworten?'],
  ['Homer', 'chios', 'Ich habe die Ilias und die Odyssee gedichtet. Hör gut zu!'],
  ['Herodot', 'halikarnassos', 'Ich bin der Vater der Geschichtsschreibung. Prüfe dein Wissen!'],
  ['Aristoteles', 'stagira', 'Ich bin der Lehrer Alexanders des Großen. Und jetzt deiner!'],
  ['Alexander', 'lebadeia', 'Ich bin Alexander von Makedonien! Eines Tages erobere ich die Welt. Aber erst: Fragen!'],
  ['Diogenes', 'korinth', 'Geh mir aus der Sonne! … Na gut, ein paar Fragen.'],
  ['Archimedes', 'rhodos', 'Heureka! Ich hab’s! Hast du es auch?'],
  ['Pindar', 'theben', 'Ich besinge die Sieger von Olympia. Wirst du auch ein Sieger?'],
  ['Hesiod', 'theben', 'Ich habe aufgeschrieben, wie die Götter entstanden sind.'],
  ['Xenophon', 'sparta', 'Ich habe bei den Spartanern gelebt. Sie reden wenig – du hoffentlich mehr.'],
  ['Solon', 'piraeus', 'Ich habe Athen gute Gesetze gegeben. Kennst du dich aus?'],
  ['Phidias', 'olympia', 'Ich habe die große Zeusstatue in Olympia gebaut!'],
  ['Aspasia', 'milet', 'Selbst Perikles fragt mich um Rat. Nun frage ich dich.'],
  ['Demokrit', 'stagira', 'Alles besteht aus winzigen Teilchen – Atomen! Und aus Fragen.'],
  ['Euklid', 'kreta', 'Geometrie ist schön! Und Geschichte auch.'],
  ['Sophokles', 'athen', 'Ich schreibe Theaterstücke. Bist du bereit für deinen Auftritt?'],
  ['Äsop', 'samos', 'Kennst du die Fabel vom Fuchs und den Trauben? Ich habe sie erfunden!'],
  ['Thukydides', 'korkyra', 'Ich beschreibe den großen Krieg zwischen Athen und Sparta.'],
];
const QUIZ_MORE = ['Platon', 'Aristoteles', 'Thales', 'Pythagoras', 'Heraklit', 'Demokrit', 'Hypatia', 'Sappho', 'Herodot', 'Thukydides', 'Euklid', 'Archimedes', 'Hippokrates', 'Diogenes', 'Anaxagoras', 'Zenon', 'Epikur', 'Empedokles', 'Parmenides', 'Aspasia', 'Theano', 'Äsop', 'Homer', 'Hesiod', 'Pindar', 'Solon', 'Kleisthenes', 'Xenophon', 'Protagoras', 'Euripides', 'Aischylos', 'Aristophanes', 'Menander', 'Demosthenes', 'Theophrast', 'Eratosthenes', 'Aristarch', 'Hipparch', 'Anaximander', 'Anaximenes', 'Xenophanes', 'Gorgias', 'Prodikos', 'Antisthenes', 'Praxiteles', 'Myron', 'Iktinos', 'Kallikrates', 'Apelles', 'Lykurg', 'Pittakos', 'Bias', 'Chilon', 'Kleobulos', 'Periander', 'Theognis', 'Simonides', 'Bakchylides', 'Korinna', 'Telesilla'];
const QUIZ_TOTAL = 64;

const QUIZ_NAMES = ['Sokrates', 'Platon', 'Aristoteles', 'Thales', 'Pythagoras', 'Heraklit', 'Demokrit', 'Hypatia', 'Sappho', 'Herodot', 'Thukydides', 'Euklid', 'Archimedes', 'Hippokrates', 'Diogenes', 'Anaxagoras', 'Zenon', 'Epikur', 'Empedokles', 'Parmenides', 'Aspasia', 'Theano', 'Äsop', 'Homer', 'Hesiod', 'Pindar', 'Solon', 'Kleisthenes', 'Xenophon', 'Protagoras'];
const QUIZZERS = [];
function buildQuizNPCs() {
  const makeQ = (x, z, name, intro) => {
    const id = QUIZZERS.length, qr = mulberry32(5000 + id * 97), qs = [];
    while (qs.length < 5) { const k = Math.floor(qr() * QUIZ.length); if (!qs.includes(k)) qs.push(k); }
    const q = { id, x, z, name, qs, intro };
    reserve(x, z, 2);
    const f = new Frame(x, z, rand() * 6.28); f.box(M.marble2, 0, -0.3, -1.2, 1.4, 0.8, 0.5, true);
    q.npc = addNPC(name + ', der Gelehrte', x, z, { tunic: 0xf2ecdc, pants: 0xd8d0c0, beard: !['Sappho', 'Hypatia', 'Aspasia', 'Theano', 'Korinna', 'Telesilla'].includes(name), hair: pick([0xb8b0a0, 0x6a5a4a, 0x2a1a0e]), cape: pick([0x3a5a8a, 0x6b2f7a, 0x2a6a4a]), weapon: 'staff', wreath: id % 2 === 0 }, () => talkQuiz(q));
    QUIZZERS.push(q);
  };
  for (const [name, loc, intro] of QUIZ_SPECIAL) { const L = LOCS[loc]; const sp = findSpotNear(L, 10, L.r + 35, 2.5); if (sp) makeQ(sp[0], sp[1], name, intro); }
  const used = new Set(QUIZZERS.map(q => q.name));
  const names = QUIZ_MORE.filter(n => !used.has(n));
  let tries = 0, ni = 0;
  while (QUIZZERS.length < QUIZ_TOTAL && tries < 40000) {
    tries++;
    const x = rr(-HALF + 70, HALF - 70), z = rr(-HALF + 70, HALF - 70), h = heightAt(x, z);
    if (h < 2 || h > 90 || slopeAt(x, z) > 0.45 || !isFree(x, z, 3) || inCity(x, z, 0.9)) continue;
    if (QUIZZERS.some(q => Math.hypot(q.x - x, q.z - z) < (tries < 20000 ? 120 : 70))) continue;
    makeQ(x, z, names[ni++ % names.length] + (ni > names.length ? ' der Jüngere' : ''), null);
  }
}
GEAR.aigis = { name: 'Aigis der Athene', desc: '+100 Leben, 40 % weniger Schaden, jeder Block wird zur Parade' };
function athenaReward() {
  if (player.gear.includes('aigis') && player.gear.includes('sirene')) return;
  if (player.gear.includes('aigis')) { gainGear('sirene'); return; }
  flash = 1.2; sfx('zap');
  talk([
    { who: 'Athene, Göttin der Weisheit', text: 'Ich habe dich beobachtet, Sterblicher. Du hast ALLE Gelehrten von Hellas überzeugt – kein Held vor dir war so klug!' },
    { who: 'Athene, Göttin der Weisheit', text: 'Nimm meine Aigis, den Schild der Götter. Kein Schwert, kein Pfeil, kein Ungeheuer wird dich mehr leicht verletzen.', fn: () => { player.maxHp += 100; player.hp = player.maxHp; gainGear('aigis'); } },
    { who: 'Athene, Göttin der Weisheit', text: 'Und weil Wissen wie das Meer ist – tief und weit –, schenke ich dir die Gestalt der Sirene. Drücke J, und das Meer gehört dir!', fn: () => { gainGear('sirene'); banner('Gestalt der Sirene', 'J: Verwandle dich und schwimme schneller als jedes Schiff!'); } }]);
}
function quizItemReward(correct) {
  const n = S.quiz.length + 1, r = [];
  const give = (txt) => { r.push(txt); };
  if ((player.wTier || 0) < 2 && n % 3 === 1) { player.wTier = (player.wTier || 0) + 1; ownWeapons(); give('Waffe: ' + WEAPONS[player.wTier].name); }
  else if ((player.shieldTier || 0) < 1 && n % 3 === 2) { player.shieldTier = 1; give('Holzschild'); }
  else if ((player.aTier || 0) < 1 && n % 3 === 0) { player.maxHp += ARMORS[1].hp; player.hp = player.maxHp; player.aTier = 1; give('Rüstung: Leinenpanzer'); }
  else {
    const pool = [
      () => { player.potions += 2; give('2 × Ambrosia'); },
      () => { const ks = Object.keys(UPGRADES).filter(k => upLvl(k) < 5); if (!ks.length) return false; const k = pick(ks); player.up[k] = upLvl(k) + 1; if (k === 'hp') { player.maxHp += 15; player.hp += 15; } give('Schriftrolle: ' + UPGRADES[k].name + ' Stufe ' + player.up[k]); },
      () => { const sk = SKINS.filter(x => x.cost && !player.skins.includes(x.id)); if (!sk.length || n % 5) return false; const x = pick(sk); player.skins.push(x.id); give('Skin: ' + x.name); },
      () => { if (n % 6) return false; const own = ownWeapons(), nx = WEAPONS.findIndex((w, i) => !w.legend && !own.includes(i)); if (nx < 0) return false; own.push(nx); give('Waffe: ' + WEAPONS[nx].name + ' (im Heldenmenü ausrüstbar)'); },
      () => { player.dmg += 1; give('Amulett der Stärke (+1 Schaden)'); },
      () => { player.maxHp += 8; player.hp += 8; give('Lorbeerkranz (+8 Leben)'); },
    ];
    for (let t = 0; t < 10 && !r.length; t++) pick(pool)();
    if (!r.length) { player.potions += 2; give('2 × Ambrosia'); }
  }
  if (correct === 5) { player.potions += 1; }
  refreshHeroLook();
  setTimeout(() => toast('🎁 Belohnung: ' + r.join(', '), 'gold'), 600);
}
function talkQuiz(q) {
  const W = q.name;
  if (S.quiz.includes(q.id)) { talk([{ who: W, text: 'Du hast meine Fragen schon gelöst. ' + (QUIZZERS.length - S.quiz.length > 0 ? 'Es gibt noch ' + (QUIZZERS.length - S.quiz.length) + ' andere Gelehrte in Hellas!' : 'Du hast ALLE Gelehrten überzeugt!') }]); return; }
  talk([{ who: W, text: (q.intro ? q.intro + ' ' : '') + 'Chaire! Ich bin ' + W + '. Beantworte mir 5 Fragen über Griechenland – für jede richtige Antwort gibt es Drachmen, und wer mindestens 3 schafft, bekommt ein Geschenk!', opts: [
    { label: 'Ich bin bereit!', fn: () => askQuiz(q, 0, 0) }, { label: 'Später', fn: () => { } }] }]);
}
function askQuiz(q, i, correct) {
  const W = q.name;
  if (i >= 5 && q.onDone) { talk([{ who: W, text: correct + ' von 5 richtig! ' + (correct >= 4 ? 'Du hast mich überzeugt.' : 'Das reicht noch nicht.'), fn: () => q.onDone(correct) }]); return; }
  if (i >= 5) {
    const reward = correct * 12 + (correct === 5 ? 40 : 0);
    const pages = [{ who: W, text: correct + ' von 5 richtig! ' + (correct === 5 ? 'Perfekt – du bist ein wahrer Weiser!' : correct >= 3 ? 'Gut gemacht!' : 'Komm wieder, wenn du mehr weißt.'), fn: () => {
      if (reward) addMoney(reward);
      if (correct === 5) { player.potions++; toast('+1 Ambrosia', 'gold'); }
      if (correct >= 3) quizItemReward(correct);
      if (correct >= 3) { S.quiz.push(q.id); toast('Rätsel gelöst: ' + S.quiz.length + '/' + QUIZZERS.length + ' Gelehrte', 'gold'); if (S.quiz.length >= QUIZZERS.length) setTimeout(athenaReward, 1500); }
      save();
    } }];
    talk(pages); return;
  }
  const [question, right, w1, w2] = QUIZ[q.qs[i]];
  const opts = [right, w1, w2].map(v => ({ v, r: Math.random() })).sort((a, b) => a.r - b.r).map(o => o.v);
  talk([{ who: W + ' – Frage ' + (i + 1) + '/5', text: question, opts: opts.map(o => ({ label: o, fn: () => {
    const ok = o === right; sfx(ok ? 'coin' : 'block');
    talk([{ who: W, text: ok ? 'Richtig! ✔' : 'Leider falsch. Richtig ist: ' + right + '.', fn: () => askQuiz(q, i + 1, correct + (ok ? 1 : 0)) }]);
  } })) }]);
}

function spawnMythCreatures() {
  const put = (type, x, z) => { if (heightAt(x, z) > 1.2) spawnEnemy(type, x, z); };
  for (const [lo, la] of [[23.0, 39.45], [23.05, 39.38], [22.98, 39.4], [22.1, 37.6], [22.15, 37.55], [21.5, 39.45]]) put('zentaur', ...ll(lo, la));
  for (const [lo, la] of [[20.62, 38.36], [22.95, 36.27], [26.9, 39.5]]) put('zyklop', ...ll(lo, la));
  const Si = LOCS.sirenen;
  for (let i = 0; i < 4; i++) put('harpyie', Si.x + rr(-35, 35), Si.z + rr(-35, 35));
  for (let i = 0; i < 3; i++) put('harpyie', LOCS.delphi.x - 40 + rr(-30, 30), LOCS.delphi.z - 60 + rr(-30, 30));
  for (let i = 0; i < 3; i++) put('skelett', LOCS.seriphos.x + rr(20, 60), LOCS.seriphos.z + rr(-60, -20));
  for (const F of MYTH_FORESTS) for (const t of F.roam) put(t, F.x + rr(-F.r * 0.7, F.r * 0.7), F.z + rr(-F.r * 0.7, F.r * 0.7));
}

// ============================================================
// Eingabe
// ============================================================
addEventListener('keydown', (e) => {
  if (!started) return;
  const k = e.code;
  if (NET.chatOpen) { if (k === 'Enter' || e.key === 'Enter') closeChat(true); if (k === 'Escape' || e.key === 'Escape') closeChat(false); return; }
  if (k === 'Enter' && !dialog) { e.preventDefault(); openChat(); return; }
  keys[k] = true;
  if (k === 'KeyE') { if (dialog) advanceDialog(); else interact(); }
  if (dialog && k === 'Escape') { dialog = null; renderDialog(); return; }
  if (dialog && /^Digit[1-9]$/.test(k)) chooseOpt(+k.slice(5) - 1);
  if (dialog) return;
  if (k === 'KeyR' && !player.flying && !player.sailing) { if (player.mounted) dismount(); else { if (HORSES[player.horse].siege) { player.horse = player.prevRide && player.horses.includes(player.prevRide) ? player.prevRide : 'gaul'; setHorseModel(); } mount(); } }
  if (k === 'KeyN' && !player.flying && !player.sailing) summonSiege();
  if (k === 'KeyF') { if (player.potions > 0 && player.hp < player.maxHp) { player.potions--; player.hp = Math.min(player.maxHp, player.hp + 60); sfx('drink'); floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, '+60', '#7aff8a'); } else if (player.potions <= 0) toast('Keine Ambrosia mehr. Kleon in Athen verkauft welche.'); }
  if (k === 'KeyQ') { if (player.form === 'drache') dragonFireball(); else zeusBolt(); }
  if (k === 'KeyP') toggleAdmin();
  if (k === 'KeyI' || (k === 'Escape' && heroOpen)) { toggleHero(); return; }
  if (adminOpen || heroOpen) return;
  if (k === 'KeyX') cycleWeapon();
  if (k === 'KeyV') throwBlitz(false);
  if (k === 'KeyU') toggleBird();
  if (k === 'KeyJ') setForm('siren');
  if (k === 'KeyK') setForm('centaur');
  if (k === 'KeyY' || k === 'KeyZ') mightyForm('drache');
  if (k === 'Digit0') mightyForm('titan');
  if (k === 'KeyT') toggleFly();
  if (k === 'KeyB') toggleShip();
  if (k === 'KeyG') medusaHead();
  if (k === 'KeyH') townTravelMenu();
  if (k === 'KeyO') armyCommand();
  if (k === 'KeyL') openEquip();
  if (k === 'KeyC' && !player.flying && !player.bird && !player.adminFly) dodge();
  if (k === 'KeyM') { mapOpen = !mapOpen; $('bigmap').classList.toggle('hidden', !mapOpen); if (mapOpen) { showLeaderboard(); $('mapTown').style.display = myTownSites().length ? '' : 'none'; } }
  if (k === 'Space') { e.preventDefault(); sirenTap(); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('mousedown', (e) => {
  if (!started) return;
  if (TOUCH.on && e.pointerType === 'touch') return;
  if (document.pointerLockElement !== canvas) { canvas.requestPointerLock && canvas.requestPointerLock(); }
  if (e.button === 0) { mouse.left = true; if (dialog) { if (!dialog.pages[dialog.i].opts) advanceDialog(); } else playerAttack(); }
  if (e.button === 2) mouse.right = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (!started) return;
  const locked = document.pointerLockElement === canvas;
  if (locked || mouse.left) { const mx = e.movementX || 0, my = e.movementY || 0; if (Math.abs(mx) > 300 || Math.abs(my) > 300) return; camYaw -= mx * 0.0026; camPitch = clamp(camPitch + my * 0.0022, -0.35, 1.25); }
});
addEventListener('wheel', (e) => { camZoom = clamp(camZoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 2.2); }, { passive: true });
document.addEventListener('pointerlockchange', () => { paused = started && document.pointerLockElement !== canvas && !dialog && !mapOpen && !adminOpen && !heroOpen && !NET.chatOpen && !TOUCH.on; $('pause').classList.toggle('hidden', !paused); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); resizeOverlay(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate(); else flushSave(); });
window.addEventListener('pagehide', () => flushSave());
// Beim Verlassen/Wegwischen sofort lokal und in der Cloud speichern, damit nichts verloren geht
function flushSave() {
  try { if (!started) return; save(); } catch (e) { return; }
  if (!NET.account || !serverBase()) return;
  try { NET.lastCloud = Date.now(); fetch(serverBase() + '/api/account', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'save', token: NET.account.token, data: saveData() }) }).catch(() => cloudSave(true)); } catch (e) { cloudSave(true); }
}
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.left = mouse.right = false; });

// ============================================================
// Heldenmenü (Upgrades, Skins, Ausrüstung), Bogen, Schild, Olympische Spiele
// ============================================================
const UPGRADES = {
  hp: { name: 'Lebenskraft', desc: '+15 maximales Leben', base: 60 },
  dmg: { name: 'Stärke', desc: '+3 Nahkampfschaden', base: 70 },
  st: { name: 'Ausdauer', desc: '−10 % Ausdauerverbrauch beim Sprinten', base: 50 },
  spd: { name: 'Schnelligkeit', desc: '+4 % Laufgeschwindigkeit', base: 60 },
  bow: { name: 'Bogenschießen', desc: '+5 Pfeilschaden', base: 60 },
  shield: { name: 'Schildkunde', desc: 'Blocken hält mehr ab und kostet weniger Ausdauer', base: 50 },
};
const SKINS = [
  { id: 'standard', name: 'Held von Athen', cost: 0, look: {} },
  { id: 'athen', name: 'Athener Blau', cost: 120, look: { tunic: 0x1c3a7a, cape: 0xe8e0cc, crest: 0x1c3a7a, shieldEmblem: 0xe8e0cc } },
  { id: 'sparta', name: 'Spartaner', cost: 120, look: { tunic: 0x8e1717, cape: 0x8e1717, crest: 0xa01818, shieldEmblem: 0x8a1a1a, beard: true } },
  { id: 'meer', name: 'Meereswächter', cost: 250, look: { tunic: 0x1a6a7a, armor: 0x3a9a9a, cape: 0x1a4a6a, crest: 0x60d0ff, shieldCol: 0x3a9a9a, shieldEmblem: 0x1a4a6a } },
  { id: 'schatten', name: 'Schattenkrieger', cost: 300, look: { tunic: 0x1a1a22, armor: 0x2a2a34, helmetCol: 0x1a1a22, cape: 0x0a0a10, crest: 0x6a1a8a, shieldCol: 0x2a2a34, shieldEmblem: 0x6a1a8a, pants: 0x101014 } },
  { id: 'gold', name: 'Goldener Held', cost: 450, look: { tunic: 0xf2ecdc, armor: 0xe8c46a, helmetCol: 0xe8c46a, cape: 0xe8c46a, crest: 0xffffff, shieldCol: 0xe8c46a, shieldEmblem: 0xffffff } },
  { id: 'olympia', name: 'Olympiasieger', unlock: 'Gewinne in Olympia alle 5 Goldmedaillen', look: { tunic: 0xffffff, cape: 0xe8c46a, crest: 0x5a7a2a, armor: 0xf2ecdc, shieldEmblem: 0x5a7a2a } },
  { id: 'assassine', name: 'Meister der Schatten', unlock: 'Erfülle alle 6 Aufträge der Schattengilde', look: { tunic: 0x1a1a1e, armor: 0x2a2228, helmetCol: 0x1a1a1e, cape: 0x3a0a0a, crest: 0x6a0a0a, shieldCol: 0x2a2228, shieldEmblem: 0x8a1010, pants: 0x101014 } },
  { id: 'hades', name: 'Herr der Unterwelt', unlock: 'Besiege Kerberos in der Unterwelt', look: { tunic: 0x1a1a1a, armor: 0x2a2a34, helmetCol: 0x2a2a34, cape: 0x1a3a2a, crest: 0x40ff90, shieldEmblem: 0x40ff90 } },
];
function skinUnlocked(sk) { if (sk.id === 'assassine') return (S.contractN || 0) >= CONTRACTS.length; if (sk.id === 'olympia') return OLY_EVENTS.every(e => (S.olympia[e.id] || 0) === 3); if (sk.id === 'hades') return player.gear.includes('hadeshelm'); return true; }
const upLvl = (k) => (player.up && player.up[k]) || 0;
const bowDamage = (k) => (12 + upLvl('bow') * 5 + Math.max(0, WEAPONS[player.wTier || 0].dmg) * 0.5) * (player.gear.includes('hydragift') ? 1.6 : 1) * BOWS[k || curBow()].mult;

let heroOpen = false, heroTab = 'equip';

// ---------- Ausrüstung: Waffe, Bogen, Schild ----------
const SHIELDS = { 0: { name: 'Kein Schild', icon: '✋', desc: 'Kein Blocken möglich' }, 1: { name: 'Holzschild', col: 0x8a6a3a, emb: 0x1c3a7a, mult: 0.35, icon: '🛡', desc: 'Blockt 65 % Schaden' }, 2: { name: 'Bronzeschild', col: 0xb98d3a, emb: 0x1c3a7a, mult: 0.2, icon: '🛡', desc: 'Blockt 80 % Schaden' }, aigis: { name: 'Aigis der Athene', col: 0xe8c46a, emb: 0x5a7a2a, mult: 0.12, icon: '🌟', desc: 'Jeder Block ist eine Parade, blockt 88 %' } };
const BOWS = { jagd: { name: 'Jagdbogen', mult: 1, col: 0x4a321e, desc: 'Der einfache Bogen' }, komposit: { name: 'Kompositbogen', mult: 1.4, col: 0x6a3a1a, cost: 220, desc: '+40 % Bogenschaden' }, mond: { name: 'Silberbogen der Selene', mult: 1.8, col: 0xdfe8ff, desc: '+80 % Bogenschaden (aus dem Mondtempel)' } };
function ownedShields() { const o = [0]; if ((player.shieldTier || 0) >= 1) o.push(1); if ((player.shieldTier || 0) >= 2) o.push(2); if (player.gear.includes('aigis')) o.push('aigis'); return o; }
function curShield() { const o = ownedShields(); if (player.shieldEq !== undefined && player.shieldEq !== null && o.includes(player.shieldEq)) return player.shieldEq; return o[o.length - 1]; }
function ownedBows() { const o = ['jagd']; if ((player.bows || []).includes('komposit')) o.push('komposit'); if (player.gear.includes('mondbogen')) o.push('mond'); return o; }
function curBow() { const o = ownedBows(); return o.includes(player.bowEq) ? player.bowEq : o[o.length - 1]; }
function openEquip() { heroTab = 'equip'; if (!heroOpen) toggleHero(); else renderHero(); }
function renderTowns(body) {
  const TS = townsState(), list = TOWN_SITES.map(s => ({ s, T: TS[s.key] }));
  const h = document.createElement('div'); h.className = 'ahint'; h.textContent = NET.towns ? 'Städte in deiner Lobby – auch die anderer Spieler. Als Bürger kämpfen die Soldaten der Stadt für dich, und du kannst jederzeit hinreisen.' : 'Offline-Spiel: Hier siehst du die Städte von Hellas. Im Mehrspieler-Modus erscheinen auch die Städte anderer Spieler.'; body.appendChild(h);
  const grid = document.createElement('div'); grid.className = 'eqgrid'; body.appendChild(grid);
  for (const { s, T } of list) {
    const card = document.createElement('div'); card.className = 'eqcard towncard'; grid.appendChild(card);
    const L = LOCS[s.key];
    const title = !T ? '🚩 Freier Siedlungsplatz' : '🏛 ' + T.name;
    const sub = !T ? 'bei ' + ({ heimat: 'Pylos', eleusis: 'Larissa', lebadeia: 'Pella', chalkis: 'Lesbos (Insel)' }[s.key] || 'Hellas') + ' · hier kannst du eine Stadt gründen' : (isMine(T) ? 'Deine Stadt' : 'Gehört ' + (T.owner === 'npc' ? 'den ' : '') + T.ownerName) + ' · ' + TOWN_LEVELS[T.lvl].name + ' · ' + (T.members || []).length + ' Bürger' + (isMember(T) ? ' · du bist Bürger' : '');
    card.innerHTML = '<span class="ic"></span><span class="nm"></span><span class="sb"></span><span class="tbtns"></span>'; card.children[0].textContent = !T ? '🚩' : isMine(T) ? '👑' : isMember(T) ? '🤝' : '🏛'; card.children[1].textContent = title; card.children[2].textContent = sub;
    const btns = card.children[3], mk = (lab, fn) => { const b = document.createElement('button'); b.className = 'invmini'; b.textContent = lab; b.onclick = fn; btns.appendChild(b); };
    if (T && !isMine(T) && !isMember(T)) mk('Beitreten (50 Dr)', () => { if ((T.members || []).length >= 30) { toast('Diese Stadt hat schon 30 Bürger.'); return; } if (!spend(50)) return; townAction(s.key, 'join'); banner('Bürger von ' + T.name, 'Die Soldaten der Stadt sind jetzt deine Verbündeten. Im Städte-Menü kannst du hinreisen.'); sfx('quest'); setTimeout(renderHero, 600); });
    if (T && (isMine(T) || isMember(T))) mk('Hinreisen', () => travelToTown(s.key));
    if (T && isMine(T)) { mk('🛡 Wache stationieren' + (guardCount(s.key) ? ' (' + guardCount(s.key) + ')' : ''), () => { askGuards(s.key, false); renderHero(); }); if (guardCount(s.key)) mk('📯 Wache holen', () => { askGuards(s.key, true); renderHero(); }); }
    if (T && isMember(T)) mk('Verlassen', () => { townAction(s.key, 'leave'); toast('Du bist kein Bürger von ' + T.name + ' mehr.'); setTimeout(renderHero, 600); });
    if (!T) mk('Auf der Karte zeigen', () => { toggleHero(); mapOpen = true; $('bigmap').classList.remove('hidden'); const c = $('bigmapCanvas'), k = c.width / N; MAPV.cx = w2m(L.x) * k; MAPV.cy = w2m(L.z) * k; MAPV.z = 2.5; clampMapView(c.width); });
  }
}
function renderEquip(body) {
  const sec = (title) => { const h = document.createElement('div'); h.className = 'eqhead'; h.textContent = title; body.appendChild(h); const g = document.createElement('div'); g.className = 'eqgrid'; body.appendChild(g); return g; };
  const card = (g, icon, name, sub, on, fn) => { const b = document.createElement('button'); b.className = 'eqcard' + (on ? ' on' : ''); b.innerHTML = '<span class="ic"></span><span class="nm"></span><span class="sb"></span>'; b.children[0].textContent = icon; b.children[1].textContent = name + (on ? ' ✔' : ''); b.children[2].textContent = sub; b.onclick = fn; g.appendChild(b); };
  const melee = !player.bowMode && !player.blitzMode && !player.javMode;
  const icons = { dagger: '🗡', spear: '🔱', axe: '🪓', hammer: '🔨', longsword: '⚔', fireSword: '🔥', trident: '🔱', olympblade: '✨', club: '🪵', sigilblade: '🔺' };
  const gw = sec('⚔ WAFFE');
  for (const i of ownWeapons().slice().sort((a, b) => a - b)) { const w = WEAPONS[i]; card(gw, icons[w.model] || '⚔', w.name.split(' (')[0], (player.dmg + w.dmg + upLvl('dmg') * 3) + ' Schaden · Reichweite ' + (w.reach || 3) + (w.knock ? ' · wirft um' : ''), melee && i === player.wTier, () => { player.wTier = i; setWeapon('sword'); save(); renderHero(); }); }
  if (player.gear.includes('keraunos')) card(gw, '⚡', 'Keraunos', 'Blitzschlag des Zeus', player.blitzMode, () => { setWeapon('blitz'); renderHero(); });
  if (player.javelins > 0) card(gw, '🎯', 'Wurfspeere ×' + player.javelins, 'werfen', player.javMode, () => { setWeapon('jav'); renderHero(); });
  const gb = sec('🏹 BOGEN');
  for (const k of ownedBows()) { const B = BOWS[k]; card(gb, '🏹', B.name, B.desc + ' · ' + Math.round(bowDamage(k)) + ' pro Pfeil', curBow() === k && player.bowMode, () => { player.bowEq = k; setWeapon('bow'); save(); renderHero(); }); }
  if (!ownedBows().includes('komposit')) { const h = document.createElement('div'); h.className = 'ahint'; h.textContent = 'Den Kompositbogen verkauft der Schmied (220 Drachmen). Den Silberbogen findest du im Mondtempel.'; body.appendChild(h); }
  const gs = sec('🛡 SCHILD');
  for (const k of ownedShields()) { const SD = SHIELDS[k]; card(gs, SD.icon, SD.name, SD.desc, curShield() === k, () => { player.shieldEq = k; refreshHeroLook(); save(); renderHero(); toast(k === 0 ? 'Schild abgelegt' : SD.name + ' angelegt', 'gold'); }); }
  if (ownedShields().length === 1) { const h = document.createElement('div'); h.className = 'ahint'; h.textContent = 'Schilde verkauft der Schmied (Holz 40, Bronze 150 Drachmen).'; body.appendChild(h); }
  const ga = sec('🥋 RÜSTUNG');
  for (const i of ownArmors().slice().sort((a, b) => a - b)) { const A = ARMORS[i]; card(ga, A.shadow ? '🗡' : A.god ? '✨' : A.legend ? '🏆' : i ? '🥋' : '👕', A.name.split(' (')[0], '−' + Math.round(A.red * 100) + ' % Schaden · +' + A.hp + ' Leben' + (A.shadow ? ' · Gegner bemerken dich später' : ''), (player.aTier || 0) === i, () => { setArmor(i); renderHero(); toast(A.name.split(' (')[0] + ' angelegt', 'gold'); }); }
}
function toggleHero() {
  heroOpen = !heroOpen;
  $('heroPanel').classList.toggle('hidden', !heroOpen);
  if (heroOpen) { for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); renderHero(); }
}
function renderHero() {
  const body = $('heroBody'); body.textContent = '';
  const tabs = document.createElement('div'); tabs.className = 'htabs';
  for (const [id, lab] of [['equip', '⚔ Ausrüstung'], ['gear', 'Inventar'], ['towns', '🏛 Städte'], ['up', 'Upgrades'], ['skin', 'Skins'], ['oly', 'Olympia']]) tabs.appendChild(adminBtn(lab, () => { heroTab = id; renderHero(); }, heroTab === id ? 'on' : ''));
  body.appendChild(tabs);
  const info = document.createElement('div'); info.className = 'ahint'; info.textContent = '⚱ ' + player.money + ' Drachmen'; body.appendChild(info);
  const row = (label, btn) => { const r = document.createElement('div'); r.className = 'arow'; const s = document.createElement('span'); s.textContent = label; r.appendChild(s); if (btn) r.appendChild(btn); body.appendChild(r); };
  if (heroTab === 'equip') { renderEquip(body); return; }
  if (heroTab === 'towns') { renderTowns(body); return; }
  if (heroTab === 'up') {
    for (const [k, u] of Object.entries(UPGRADES)) {
      const l = upLvl(k), cost = u.base * (l + 1);
      row(u.name + ' ' + '▰'.repeat(l) + '▱'.repeat(5 - l) + ' – ' + u.desc, l >= 5 ? null : adminBtn('Stufe ' + (l + 1) + ': ' + cost + ' Dr', () => {
        if (!spend(cost)) return;
        player.up[k] = l + 1;
        if (k === 'hp') { player.maxHp += 15; player.hp += 15; }
        toast(u.name + ' Stufe ' + (l + 1) + '!', 'gold'); save(); renderHero();
      }));
    }
  } else if (heroTab === 'skin') {
    for (const sk of SKINS) {
      const own = player.skins.includes(sk.id), unl = skinUnlocked(sk), active = player.skin === sk.id;
      let btn;
      if (active) btn = adminBtn('✔ Angelegt', () => { }, 'on');
      else if (own || (sk.unlock && unl)) btn = adminBtn('Anlegen', () => { if (!player.skins.includes(sk.id)) player.skins.push(sk.id); player.skin = sk.id; refreshHeroLook(); save(); renderHero(); });
      else if (sk.unlock) btn = adminBtn('🔒 gesperrt', () => toast(sk.unlock));
      else btn = adminBtn('Kaufen: ' + sk.cost + ' Dr', () => { if (spend(sk.cost)) { player.skins.push(sk.id); player.skin = sk.id; refreshHeroLook(); toast('Neuer Skin: ' + sk.name, 'gold'); save(); renderHero(); } });
      row(sk.name + (sk.unlock && !unl ? ' – ' + sk.unlock : ''), btn);
    }
  } else if (heroTab === 'gear') {
    const cur = player.bowMode ? 'bow' : player.blitzMode ? 'blitz' : player.javMode ? 'jav' : 'sword';
    const grid = document.createElement('div'); grid.className = 'invgrid'; body.appendChild(grid);
    const left = document.createElement('div'), right = document.createElement('div'); right.className = 'invweapons'; grid.appendChild(left); grid.appendChild(right);
    const lrow = (label) => { const r = document.createElement('div'); r.className = 'arow'; const sp = document.createElement('span'); sp.textContent = label; r.appendChild(sp); left.appendChild(r); };
    const wh = document.createElement('div'); wh.className = 'invhead'; wh.textContent = 'Waffen'; right.appendChild(wh);
    const weapons = [['sword', '⚔', WEAPONS[player.wTier || 0].name, Math.round(playerDamage()) + ' Schaden'], ['bow', '🏹', 'Bogen', Math.round(bowDamage()) + ' pro Pfeil']];
    if (player.gear.includes('keraunos')) weapons.push(['blitz', '⚡', 'Keraunos', 'Blitze werfen und schlagen']);
    if (ownWeapons().length > 1) { const sel = document.createElement('div'); sel.className = 'invsel'; for (const i of player.weapons.slice().sort((a, b) => a - b)) { const b = document.createElement('button'); b.className = 'invmini' + (i === player.wTier && cur === 'sword' ? ' on' : ''); b.textContent = WEAPONS[i].name.split(' (')[0]; b.onclick = () => { player.wTier = i; player.bowMode = player.blitzMode = player.javMode = false; document.body.classList.remove('bow'); refreshHeroLook(); save(); renderHero(); }; sel.appendChild(b); } right.appendChild(sel); }
    if (player.javelins > 0) weapons.push(['jav', '🎯', 'Wurfspeere ×' + player.javelins, 'werfen']);
    for (const [w, ic, name, sub] of weapons) {
      const b = document.createElement('button'); b.className = 'invw' + (cur === w ? ' on' : '');
      b.innerHTML = '<span class="ic"></span><span class="nm"></span><span class="sb"></span>';
      b.children[0].textContent = ic; b.children[1].textContent = name + (cur === w ? ' ✔' : ''); b.children[2].textContent = sub;
      b.onclick = () => { setWeapon(w); renderHero(); }; right.appendChild(b);
    }
    if (player.shieldTier > 0 || player.gear.includes('aigis')) { const b = document.createElement('div'); b.className = 'invw pass'; b.innerHTML = '<span class="ic">🛡</span><span class="nm"></span><span class="sb">Blocken</span>'; b.children[1].textContent = player.gear.includes('aigis') ? 'Aigis' : ['', 'Holzschild', 'Bronzeschild'][player.shieldTier]; right.appendChild(b); }
    if (ownedSieges().length) { const sb2 = document.createElement('button'); sb2.className = 'invw'; sb2.innerHTML = '<span class="ic">🪨</span><span class="nm">Kriegsgerät rufen</span><span class="sb"></span>'; sb2.children[2].textContent = ownedSieges().map(k => HORSES[k].name.split(' ')[0]).join(', ') + ' – Taste N'; sb2.onclick = () => { toggleHero(); summonSiege(); }; right.appendChild(sb2); }
    if (myTownSites().length) { const tb = document.createElement('button'); tb.className = 'invw'; tb.innerHTML = '<span class="ic">🏛</span><span class="nm">Zur eigenen Stadt reisen</span><span class="sb">Teleport, auch Taste H</span>'; tb.onclick = () => townTravelMenu(); right.appendChild(tb); }
    for (const d of DISHES) if ((S.food || {})[d.k] > 0) { const fb = document.createElement('button'); fb.className = 'invw'; fb.innerHTML = '<span class="ic">🍲</span><span class="nm"></span><span class="sb"></span>'; fb.children[1].textContent = d.name + ' ×' + S.food[d.k]; fb.children[2].textContent = 'Essen: ' + d.desc; fb.onclick = () => { eatDish(d.k); renderHero(); }; right.appendChild(fb); }
    if (fishCount() || cargoCount()) lrow('Fang: ' + fishCount() + ' Fische · Handelsware: ' + cargoCount() + '/' + cargoCap());
    { const pct = completionPct(), b = document.createElement('button'); b.className = 'invw'; b.innerHTML = '<span class="ic">🏛</span><span class="nm"></span><span class="sb"></span>'; b.children[1].textContent = 'Fortschritt: ' + pct + ' %'; b.children[2].textContent = pct >= 100 ? 'Das Portal des Olymp ist offen!' : 'Tippen: was noch fehlt'; b.onclick = () => { toggleHero(); talk([{ who: 'Fortschritt ' + pct + ' %', text: completionList().filter(x => !x[1]).map(x => '• ' + x[0]).join('\n') || 'Alles erledigt! Das Portal am Westrand der Welt erwartet dich.' }]); }; right.appendChild(b); }
    lrow('Rüstung: ' + ARMORS[player.aTier || 0].name + ' (−' + Math.round(ARMORS[player.aTier || 0].red * 100) + ' % Schaden)');
    lrow('Leben: ' + Math.ceil(player.hp) + ' / ' + player.maxHp);
    lrow('Reittier: ' + HORSES[player.horse || 'gaul'].name + (player.shipTier ? ' · Schiff: ' + SHIPS[player.shipTier].name : ''));
    lrow('Relikte: ' + (player.relics.length ? player.relics.map(k => RELICS[k].name).join(', ') : 'keine'));
    lrow('Göttliche Schätze: ' + (player.gear.length ? player.gear.map(k => GEAR[k].name).join(', ') : 'keine'));
    lrow('Gefolge: ' + (allies.length ? allies.map(a => a.def.name).join(', ') : 'niemand'));
  } else {
    for (const ev of OLY_EVENTS) row(ev.name + ': ' + MEDALS[S.olympia[ev.id] || 0] + ' – ' + ev.goal);
    row('Alle 5 Gold schalten den Skin „Olympiasieger“ frei. Melde dich beim Kampfrichter im Stadion von Olympia.');
  }
}

// ---------- Bogen ----------
const arrows = [];
const ARROW_GEO = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5); ARROW_GEO.rotateX(Math.PI / 2);
const ARROW_TIP = new THREE.ConeGeometry(0.06, 0.18, 5); ARROW_TIP.rotateX(Math.PI / 2); ARROW_TIP.translate(0, 0, 0.5);
function toggleBow() {
  if (player.sailing) return;
  player.bowMode = !player.bowMode; if (player.bowMode) player.blitzMode = false; refreshHeroLook();
  document.body.classList.toggle('bow', player.bowMode);
  toast(player.bowMode ? '🏹 Bogen bereit – zielen mit der Kamera, Angriff zum Schießen' : '⚔ Schwert gezogen');
}
const _cdir = new V3(), _cr = new V3();
function shootArrow() {
  if (player.atkCd > 0) return;
  if (OLY && OLY.ev === 'bogen') { if (OLY.arrows <= 0) return; OLY.arrows--; }
  player.atkCd = 0.6; player.atkAnim = 1; sfx('swing');
  camera.getWorldDirection(_cdir);
  _cr.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  const o = new V3(player.pos.x, player.pos.y + (player.mounted ? 2.9 : 1.6), player.pos.z).addScaledVector(_cr, 0.3);
  let target = camera.position.clone().addScaledVector(_cdir, 80);
  let best = 0.087;
  for (const e of enemies) {
    if (e.dead || e.oly === false) continue;
    const c = new V3(e.x, e.y + (e.def.top || 2) * 0.6, e.z), v = c.clone().sub(camera.position), d = v.length();
    if (d > 70) continue;
    const ang = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1));
    if (ang < best) { best = ang; target = c; }
  }
  if (OLY && OLY.ev === 'bogen') { let bt = 0.05; for (const tg of OLY.targets) { const c = new V3(tg.x, tg.y, tg.z), v = c.clone().sub(camera.position); const ang = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1)); if (ang < bt) { bt = ang; target = c.add(new V3(0, (c.x - o.x) * (c.x - o.x) * 9.8 / (2 * 58 * 58), 0)); } } }
  const vel = target.sub(o).normalize().multiplyScalar(58);
  player.yaw = Math.atan2(vel.x, vel.z);
  const g = new THREE.Group(); g.add(new THREE.Mesh(ARROW_GEO, M.wood)); g.add(new THREE.Mesh(ARROW_TIP, lam(0xd8d8d0)));
  g.position.copy(o); scene.add(g);
  arrows.push({ g, vel, t: 4, stuck: 0, dmg: bowDamage() });
}
const _ap = new V3();
function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    if (a.stuck > 0) { a.stuck -= dt; if (a.stuck <= 0) { scene.remove(a.g); arrows.splice(i, 1); } continue; }
    a.t -= dt; _ap.copy(a.g.position);
    if (!a.blitz) a.vel.y -= 9.8 * dt; a.g.position.addScaledVector(a.vel, dt);
    a.g.quaternion.setFromUnitVectors(new V3(0, 0, 1), a.vel.clone().normalize());
    const p = a.g.position;
    let hit = false;
    if (OLY && OLY.ev === 'bogen') for (const tg of OLY.targets) {
      if (_ap.x < tg.x && p.x >= tg.x) {
        const k = (tg.x - _ap.x) / (p.x - _ap.x), yy = _ap.y + (p.y - _ap.y) * k, zz = _ap.z + (p.z - _ap.z) * k;
        const off = Math.hypot(yy - tg.y, zz - tg.z);
        if (off < 1.3) { const pts = Math.round((off < 0.35 ? 10 : off < 0.8 ? 6 : 3) * tg.mul); OLY.score += pts; floatText(tg.x, tg.y + 1.8, tg.z, '+' + pts, off < 0.35 ? '#ffd24a' : '#fff', off < 0.35); sfx('coin'); p.set(tg.x - 0.1, yy, zz); hit = true; }
      }
    }
    if (a.shipShot && !hit && shipShotHit(p, a.dmg)) { scene.remove(a.g); arrows.splice(i, 1); continue; }
    if (!hit) for (const e of enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < (e.def.hitR || 0.3) + (a.blitz ? 1 : 0.45) && p.y > e.y - 0.2 && p.y < e.y + (e.def.top || 2.2)) { if (a.blitz) blitzExplode(p); else if (a.stone) { siegeExplode(p, a.dmg); scene.remove(a.g); arrows.splice(i, 1); hit = true; break; } else damageEnemy(e, a.dmg * rr(0.9, 1.1)); hit = true; scene.remove(a.g); arrows.splice(i, 1); break; }
    }
    if (hit && arrows[i] === a) { a.stuck = 3; continue; }
    if (hit) continue;
    if (p.y < groundAt(p.x, p.z) || a.t <= 0) { if (a.stone) { siegeExplode(p, a.dmg); scene.remove(a.g); arrows.splice(i, 1); continue; } if (a.blitz) { if (a.t > 0) blitzExplode(p); scene.remove(a.g); arrows.splice(i, 1); continue; } a.stuck = 4; }
  }
}

// ---------- Schild ----------
function shieldBash() {
  if (player.atkCd > 0 || player.stamina < 12) return;
  player.atkCd = 0.9; player.stamina -= 12; sfx('block');
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  let n = 0;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.pos.x, dz = e.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > 2.8 + (e.def.hitR || 0.3) || (d > 0.8 && (dx * fx + dz * fz) / d < 0.3)) continue;
    damageEnemy(e, 4 + upLvl('shield') * 2); n++;
    if (!e.def.boss) { e.stunT = 1.3; floatText(e.x, e.y + 2.6, e.z, 'Betäubt', '#9ad0ff'); const k = 3 / (d || 1); const q = { x: e.x + dx * k, z: e.z + dz * k }; if (groundAt(q.x, q.z) > -0.5) { resolveCollisions(q, e.def.r); e.x = q.x; e.z = q.z; } }
  }
  floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, n ? 'Schildstoß!' : 'Schildstoß', '#e8c46a');
}

// ---------- Olympische Spiele ----------
const MEDALS = ['–', '🥉 Bronze', '🥈 Silber', '🥇 Gold'];
const OLY_EVENTS = [
  { id: 'lauf', name: 'Stadionlauf', goal: 'Hin und zurück: Gold unter 25 s, Silber unter 28 s, Bronze unter 32 s', medal: (t) => t <= 25 ? 3 : t <= 28 ? 2 : t <= 32 ? 1 : 0 },
  { id: 'wagen', name: 'Wagenrennen', goal: '2 Runden im Streitwagen: Gold unter 17 s, Silber unter 21 s, Bronze unter 26 s', medal: (t) => t <= 17 ? 3 : t <= 21 ? 2 : t <= 26 ? 1 : 0 },
  { id: 'speer', name: 'Speerwurf', goal: '3 Würfe: Gold ab 85 m, Silber ab 70 m, Bronze ab 50 m', medal: (d) => d >= 85 ? 3 : d >= 70 ? 2 : d >= 50 ? 1 : 0 },
  { id: 'bogen', name: 'Bogenschießen', goal: '8 Pfeile auf 3 Scheiben: Gold ab 100, Silber ab 65, Bronze ab 35 Punkten', medal: (p) => p >= 100 ? 3 : p >= 65 ? 2 : p >= 35 ? 1 : 0 },
  { id: 'ringen', name: 'Pankration', goal: 'Besiege den Champion: Gold mit über 60 % Leben, Silber über 30 %', medal: (h) => h >= 0.6 ? 3 : h >= 0.3 ? 2 : 1 },
];
let OLY = null;
function stadium() { const [sx, sz] = SPOTS.raceStart, [ex] = SPOTS.raceEnd; return { sx, sz, ex, cx: (sx + ex) / 2 }; }
function talkJudge() {
  const W = 'Kampfrichter';
  if (race || OLY) { talk([{ who: W, text: 'Ein Wettkampf läuft gerade! Gib alles!', opts: [{ label: 'Wettkampf abbrechen', fn: () => olyAbort('Abgebrochen.') }, { label: 'Weiter', fn: () => { } }] }]); return; }
  talk([{ who: W, text: 'Willkommen bei den Olympischen Spielen! Zeig, was in dir steckt – für jede Medaille gibt es Drachmen und Ruhm. Gesamt: ' + OLY_EVENTS.filter(e => S.olympia[e.id] === 3).length + '/5 Gold.', opts: OLY_EVENTS.map(ev => ({ label: ev.name + ' – ' + MEDALS[S.olympia[ev.id] || 0], fn: () => talk([{ who: W, text: ev.name + ': ' + ev.goal + '.', opts: [{ label: 'Los geht\'s!', fn: () => olyStart(ev.id) }, { label: 'Zurück', fn: talkJudge }] }]) })).concat([{ label: 'Auf Wiedersehen', fn: () => { } }]) }]);
}
function olyStart(id) {
  const st = stadium();
  if (player.flying) stopFlying(true);
  if (id !== 'wagen' && player.mounted) dismount();
  player.pos.set(st.sx + 1, groundAt(st.sx + 1, st.sz), st.sz); player.vy = 0; player.yaw = Math.PI / 2; camYaw = -Math.PI / 2; camPitch = 0.2;
  player.stamina = 100; player.hp = player.maxHp;
  if (id === 'lauf' || id === 'wagen') {
    const legs = id === 'lauf' ? [SPOTS.raceEnd, SPOTS.raceStart] : [SPOTS.raceEnd, SPOTS.raceStart, SPOTS.raceEnd, SPOTS.raceStart];
    race = { t: 0, legs, leg: 0, limit: id === 'lauf' ? 40 : 35, ev: id, mount: id === 'wagen' };
    if (id === 'wagen') { race.prevHorse = player.horse; player.horse = 'wagen'; setHorseModel(); mount(); }
    toast(id === 'lauf' ? 'Los! Zum Ostende und zurück!' : 'Los! Zwei Runden – Ostende, Start, Ostende, Start!', 'gold'); sfx('quest');
    return;
  }
  OLY = { ev: id, t: 0 };
  if (id === 'speer') { Object.assign(OLY, { tries: 3, best: 0, m: 0, dir: 1, jav: null, lock: true }); toast('Tippe/klicke Angriff, wenn die Kraftanzeige voll ist!', 'gold'); }
  if (id === 'bogen') {
    Object.assign(OLY, { arrows: 8, score: 0, lock: true, targets: [] });
    if (!player.bowMode) toggleBow();
    [[20, -4, 1], [35, 3, 1.5], [50, -2, 2]].forEach(([dx, dz, mul]) => {
      const x = st.sx + dx, z = st.sz + dz, y = groundAt(x, z) + 1.6, g = new THREE.Group();
      const disc = (r, col, off) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.1, 24), lam(col)); m.rotation.z = Math.PI / 2; m.position.x = off; g.add(m); };
      disc(1.3, 0xf2ecdc, 0); disc(0.8, 0xb02020, -0.03); disc(0.35, 0xe8c46a, -0.06);
      const post = new THREE.Mesh(G.cyl8, M.wood); post.scale.set(0.15, 1.6, 0.15); post.position.set(0.1, -0.8, 0); g.add(post);
      g.position.set(x, y, z); scene.add(g);
      OLY.targets.push({ x: x - 0.06, y, z, mul, g });
    });
    toast('8 Pfeile, 3 Scheiben – weiter entfernte bringen mehr Punkte!', 'gold');
  }
  if (id === 'ringen') {
    player.pos.set(st.cx - 4, groundAt(st.cx - 4, st.sz), st.sz); camYaw = -Math.PI / 2;
    if (player.bowMode) toggleBow();
    const foe = spawnEnemy('athlet', st.cx + 4, st.sz); foe.oly = true; foe.state = 'chase'; OLY.foe = foe;
    toast('Pankration! Besiege den Champion – ohne zu fallen!', 'gold');
  }
  sfx('quest');
}
function olyCleanup() {
  if (!OLY) return;
  if (OLY.targets) for (const t of OLY.targets) scene.remove(t.g);
  if (OLY.jav) scene.remove(OLY.jav.m);
  if (OLY.foe && enemies.includes(OLY.foe)) removeEnemy(OLY.foe);
  OLY = null;
}
function olyAbort(msg) {
  if (race) { if (race.mount) { dismount(); player.horse = race.prevHorse || 'gaul'; setHorseModel(); } race = null; }
  olyCleanup(); toast(msg);
}
function olyResult(id, value, text) {
  const ev = OLY_EVENTS.find(e => e.id === id), medal = ev.medal(value), prev = S.olympia[id] || 0;
  banner(medal ? MEDALS[medal] + ' – ' + ev.name : ev.name + ': keine Medaille', text);
  if (medal > prev) {
    const prize = [0, 25, 45, 80], gain = prize[medal] - prize[prev];
    S.olympia[id] = medal; addMoney(gain); sfx('quest');
    if (OLY_EVENTS.every(e => S.olympia[e.id] === 3) && S.zeus === 1) setTimeout(() => setZeus(2), 9000);
    if (OLY_EVENTS.every(e => S.olympia[e.id] === 3)) { setTimeout(() => banner('OLYMPIASIEGER!', 'Alle 5 Goldmedaillen – der Skin „Olympiasieger“ ist freigeschaltet!'), 4500); setTimeout(() => gainArmor(ARMORS.findIndex(a => a.olympia)), 9000); }
  }
  save();
}
function updateOly(dt) {
  const hud = $('olyHud');
  if (race && race.ev) {
    hud.textContent = (race.ev === 'lauf' ? '🏃 Stadionlauf' : '🐎 Wagenrennen') + ' · ' + race.t.toFixed(1) + ' s · Etappe ' + Math.min(race.leg + 1, race.legs.length) + '/' + race.legs.length;
    return;
  }
  if (!OLY) { if (hud.textContent) hud.textContent = ''; return; }
  OLY.t += dt;
  if (OLY.ev === 'speer') {
    if (!OLY.jav) { OLY.m += OLY.dir * dt * 1.5; if (OLY.m > 1) { OLY.m = 1; OLY.dir = -1; } if (OLY.m < 0) { OLY.m = 0; OLY.dir = 1; } }
    else {
      const j = OLY.jav; j.v.y -= 9.8 * dt; j.m.position.addScaledVector(j.v, dt); j.m.quaternion.setFromUnitVectors(new V3(0, 0, 1), j.v.clone().normalize());
      if (j.m.position.y <= groundAt(j.m.position.x, j.m.position.z)) {
        const d = j.m.position.x - stadium().sx;
        OLY.best = Math.max(OLY.best, d); floatText(j.m.position.x, j.m.position.y + 1.5, j.m.position.z, d.toFixed(1) + ' m', '#ffd24a', true);
        OLY.tries--; const m = j.m; setTimeout(() => scene.remove(m), 2500); OLY.jav = null;
        if (OLY.tries <= 0) { const b = OLY.best; olyCleanup(); olyResult('speer', b, 'Bester Wurf: ' + b.toFixed(1) + ' m'); return; }
      }
    }
    const n = 20, f = Math.round(OLY.m * n);
    hud.textContent = '🗡 Speerwurf · Würfe: ' + OLY.tries + ' · Bester: ' + OLY.best.toFixed(1) + ' m · Kraft ' + '█'.repeat(f) + '░'.repeat(n - f);
  } else if (OLY.ev === 'bogen') {
    hud.textContent = '🏹 Bogenschießen · Pfeile: ' + OLY.arrows + ' · Punkte: ' + OLY.score;
    if (OLY.arrows <= 0 && !arrows.some(a => a.stuck <= 0)) { OLY.endT = (OLY.endT || 0) + dt; if (OLY.endT > 1) { const sc = OLY.score; olyCleanup(); olyResult('bogen', sc, sc + ' Punkte'); } }
  } else if (OLY.ev === 'ringen') {
    hud.textContent = '🤼 Pankration · Champion: ' + Math.max(0, Math.ceil(OLY.foe.hp)) + ' · Du: ' + Math.ceil(player.hp) + '/' + player.maxHp;
  }
}
function throwJavelin() {
  if (!OLY || OLY.jav || OLY.tries <= 0) return;
  player.atkAnim = 1; sfx('swing');
  const q = OLY.m, v = 14 + q * 18, a = 40 * Math.PI / 180;
  const m = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), M.wood); shaft.rotation.x = Math.PI / 2; m.add(shaft);
  const tip = new THREE.Mesh(G.cone, lam(0xd8d8d0)); tip.scale.set(0.1, 0.3, 0.1); tip.rotation.x = Math.PI / 2; tip.position.z = 1.4; m.add(tip);
  m.position.set(player.pos.x + 0.5, player.pos.y + 1.8, player.pos.z); scene.add(m);
  OLY.jav = { m, v: new V3(Math.cos(a) * v, Math.sin(a) * v, 0) };
  floatText(player.pos.x, player.pos.y + 2.6, player.pos.z, Math.round(q * 100) + ' % Kraft', q > 0.9 ? '#ffd24a' : '#fff');
}

// ============================================================
// Nebenquest-Reihe: Die Prüfungen des Zeus – Keraunos & Blitzadler
// ============================================================
GEAR.keraunos = { name: 'Keraunos – Blitz des Zeus', desc: 'X: Blitzwaffe wählen (Schlag mit Kettenblitz) · V: Blitz werfen' };
GEAR.blitzvogel = { name: 'Gestalt des Blitzadlers', desc: 'U: Verwandle dich in den Blitzadler – fliege und schleudere Blitze' };
// ============================================================
// Geheime Orte: Mondtempel, Schatzkammer, unterirdische Stadt, Assassinen-Gilde
// ============================================================
THEMES.moon = { wall: 0x3a4a6a, floor: 0x2a3450, col: 0xc8d8ff, fire: 0xb0d0ff, light: 0xe0ecff, H: 11, pool: 0x6a8aff };
THEMES.gold = { wall: 0x7a6230, floor: 0x5a4a28, col: 0xe8c46a, fire: 0xffd040, light: 0xffe890, H: 10, pool: 0xffc830 };
THEMES.city = { wall: 0x6a5a48, floor: 0x5a4c3c, col: 0x9a8a70, fire: 0xffb060, light: 0xffd8a0, H: 13, pool: 0x4a8aa0 };
THEMES.guild = { wall: 0x4a4250, floor: 0x3a3440, col: 0x6a6070, fire: 0xff3a3a, light: 0xff7070, H: 7, pool: 0x5a1010 };
function findSecretSpot(lon, lat, range, minH, maxH = 140) {
  const [cx, cz] = ll(lon, lat);
  for (let k = 0; k < 3000; k++) {
    const x = cx + rr(-range, range), z = cz + rr(-range, range), h = heightAt(x, z), sl = slopeAt(x, z);
    if (h < minH || h > maxH || sl > 0.9 || inCity(x, z, 1.2) || roadDist(x, z) < 10 || !isFree(x, z, 10)) continue;
    const r = downhillRot(x, z); if (heightAt(x + Math.sin(r) * 6, z + Math.cos(r) * 6) < 1.5) continue;
    return [x, z];
  }
  return null;
}
// Versteckter Eingang: nur ein Spalt im Fels mit Ranken – nicht auf der Karte, bis man ihn findet
function buildHiddenEntrance(def) {
  const [x, z] = def.at, rot = downhillRot(x, z), f = new Frame(x, z, rot);
  const rk = lam(0x7a7064), ivy = lam(0x3f5f2a);
  f.put(G.rock, rk, -1.8, 1.2, 0, 0.3, 0.2, 0, 2.2, 2.8, 2); f.put(G.rock, rk, 1.8, 1.0, 0.2, 0.5, 0.4, 0, 2, 2.4, 2); f.put(G.rock, rk, 0, 2.6, -0.4, 0.2, 0.1, 0, 2.6, 1.2, 1.8);
  f.box(lam(0x050505), 0, 0, -0.6, 1.1, 2.2, 0.4);
  for (let k = 0; k < 5; k++) f.put(G.sphere, ivy, rr(-1.6, 1.6), rr(1.4, 3.2), 0.6, 0, 0, 0, rr(0.6, 1.1), rr(0.4, 0.8), 0.4);
  for (const s of [-1, 1]) { const [wx, wz] = f.w(s * 1.8, 0); circleCol(wx, wz, 1.4); }
  def.out = f.w(0, 4); reserve(x, z, 6);
  const [ix, iz] = f.w(0, 1.4);
  interactables.push({ pos: () => new V3(ix, heightAt(ix, iz), iz), label: () => S.foundD.includes(def.idx) ? 'Betreten: ' + def.name : 'Ein verborgener Spalt im Fels … hineinkriechen', r: 3, fn: () => { if (!S.foundD.includes(def.idx)) { toast('Du hast einen geheimen Ort entdeckt: ' + def.name + '!', 'gold'); sfx('quest'); } enterDungeon(def); } });
}
const CONTRACTS = [
  { name: 'Lysias der Verräter', at: 'theben', reward: 200, text: 'Lysias verkauft Spartas Pläne an die Perser. Er versteckt sich bei Theben.' },
  { name: 'Der Giftmischer Phokion', at: 'korinth', reward: 260, text: 'Phokion hat drei Ratsherren vergiftet. Er lauert vor Korinth.' },
  { name: 'Kleon der Sklavenhändler', at: 'olympia', reward: 320, text: 'Kleon entführt Kinder aus den Dörfern. Er lagert nahe Olympia.' },
  { name: 'Die Spionin Melitta', at: 'delphi', reward: 380, text: 'Melitta fälscht die Sprüche des Orakels. Sie wartet bei Delphi.' },
  { name: 'Hauptmann Brasidas', at: 'sparta', reward: 450, text: 'Ein bestechlicher Hauptmann, der Hunger über ganze Dörfer bringt. Er ist bei Sparta.' },
  { name: 'Archon Theramenes', at: 'troja', reward: 600, text: 'Der Strippenzieher hinter allem. Er hat sich in Troja verschanzt. Dies ist dein letzter Auftrag.' },
];
function talkGuild() {
  const n = S.contractN || 0;
  if (S.bounty && S.bounty.contract) { talk([{ who: 'Meisterin der Schatten', text: 'Dein Ziel ist ' + S.bounty.name + '. Kehre erst zurück, wenn der Auftrag erledigt ist. Sein Versteck ist auf deiner Karte mit ☠ markiert.', opts: [{ label: 'Auftrag abbrechen', fn: () => cancelBounty() }, { label: 'Ich gehe', fn: () => { } }] }]); return; }
  const si = ARMORS.findIndex(a => a.shadow), hasShadow = ownArmors().includes(si);
  if (n >= CONTRACTS.length) {
    if (!hasShadow) { setArmor(si); banner('Rüstung der Schattengilde', 'Schwarzes Leder und dunkler Stahl: −42 % Schaden, +110 Leben, Gegner bemerken dich erst spät.'); talk([{ who: 'Meisterin der Schatten', text: 'Du hast alle Aufträge erfüllt. Nimm die Rüstung der Schattengilde – sie ist leicht wie ein Schatten und hart wie Stahl. Du kannst sie im Heldenmenü unter Ausrüstung wechseln.' }]); return; }
    talk([{ who: 'Meisterin der Schatten', text: 'Du bist jetzt einer von uns – ein Meister der Schatten. Das Gewand der Gilde steht dir zu (Heldenmenü → Skins), und die Rüstung der Schattengilde trägst du bereits bei dir.' }]); return;
  }
  const buyArmor = !hasShadow && n >= 1 ? [{ label: '🗡 Rüstung der Schattengilde kaufen – 2500 Drachmen (nach allen 6 Aufträgen gratis)', fn: () => { if (spend(2500)) { setArmor(si); banner('Rüstung der Schattengilde', '−42 % Schaden, +110 Leben, Gegner bemerken dich erst spät.'); } } }] : [];
  const C = CONTRACTS[n];
  talk([{ who: 'Meisterin der Schatten', text: (n === 0 ? 'Niemand findet uns, außer wir wollen es. Du hast uns gefunden – also bist du nützlich. ' : '') + 'Auftrag ' + (n + 1) + ' von ' + CONTRACTS.length + ': ' + C.text + ' Belohnung: ' + C.reward + ' Drachmen.', opts: [
    { label: 'Auftrag annehmen', fn: () => { if (S.bounty) { toast('Erledige zuerst dein offenes Kopfgeld.'); return; } const L = LOCS[C.at]; const a = rand() * 6.28; let x = L.x + Math.cos(a) * (L.r + 40), z = L.z + Math.sin(a) * (L.r + 40); for (let k = 0; k < 40 && heightAt(x, z) < 2; k++) { x = L.x + rr(-120, 120); z = L.z + rr(-120, 120); } acceptBounty({ name: C.name, x, z, reward: C.reward, contract: true }); } },
    ...buyArmor,
    { label: 'Nicht jetzt', fn: () => { } }] }]);
}
// ======================================================================
// LIVE-EVENT: Die Invasion von Pierien (nördlich des Olymp)
// Admins legen Tag und Uhrzeit fest; dann läuft das Event 30 Minuten für alle Spieler.
// ======================================================================
const LIVE = { at: null, id: 1, fetchT: 0, announced: 0, liveShown: null };
const INV_WINDOW = 30 * 60 * 1000;
function fetchLiveEvent() {
  if (!serverBase()) return;
  fetch(serverBase() + '/api/event').then(r => r.json()).then(j => { const at = j && j.event ? j.event.at : null, id = j && j.event ? (j.event.id || 1) : 1; if (at !== LIVE.at || id !== LIVE.id) { LIVE.at = at; LIVE.id = id; LIVE.liveShown = null; } }).catch(() => { });
}
function invField() { const O = LOCS.olymp; return { x: O.x + 70, z: O.z - 290, O }; }
function liveEventOn() { const now = Date.now(); return !!(LIVE.at && now >= LIVE.at && now < LIVE.at + INV_WINDOW); }
function invKey() { return LIVE.at || 'test'; }
let INV = null;
// --- Massenheere als InstancedMesh (tausende Krieger bei wenig Leistung) ---
function soldierGeo(c) {
  return colored([
    [new THREE.BoxGeometry(0.36, 0.8, 0.22), c.legs, 0, 0.4, 0],
    [new THREE.BoxGeometry(0.5, 0.72, 0.3), c.armor, 0, 1.16, 0, 0, 0, 0, 1, 1, 1, 0.3],
    [new THREE.SphereGeometry(1, 6, 4), 0xc8946a, 0, 1.66, 0.02, 0, 0, 0, 0.15, 0.17, 0.15],
    [new THREE.SphereGeometry(1, 6, 4), c.helm, 0, 1.74, 0, 0, 0, 0, 0.18, 0.15, 0.19],
    [new THREE.BoxGeometry(0.06, 0.2, 0.38), c.crest, 0, 1.93, -0.02],
    [new THREE.CylinderGeometry(0.44, 0.44, 0.06, 10), c.shield, -0.33, 1.12, 0.18, Math.PI / 2, 0, 0.15],
    [new THREE.CylinderGeometry(0.025, 0.025, 2.6, 4), 0x6a4a2a, 0.34, 1.45, 0.1, 0.3, 0, 0],
    [new THREE.ConeGeometry(0.05, 0.25, 4), 0xd0d0c8, 0.34, 2.68, 0.5, 0.3, 0, 0],
  ]);
}
const ARMY_COL = {
  feind: { legs: 0x1e1a22, armor: 0x2e2434, helm: 0x241c2a, crest: 0x8a1010, shield: 0x3a2a4a },
  troja: { legs: 0x4a3a24, armor: 0xb08a40, helm: 0xa07a30, crest: 0x2a5a9a, shield: 0x2a4a7a },
  athen: { legs: 0x3a3a3a, armor: 0xd8c8a0, helm: 0xc0c0b8, crest: 0x1c3a7a, shield: 0x1c3a7a },
  sparta: { legs: 0x5a2a1a, armor: 0xc99a42, helm: 0xb88a30, crest: 0xa01818, shield: 0x8e1717 },
};
function makeCrowd(kind, n, cols, sp) {
  const im = new THREE.InstancedMesh(soldierGeo(ARMY_COL[kind]), CHAR_MAT, n); im.frustumCulled = false; im.castShadow = false; im.count = 0; scene.add(im);
  const C = { kind, im, n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), ox: new Float32Array(n), oz: new Float32Array(n), ph: new Float32Array(n), fall: new Float32Array(n), fallAt: new Float32Array(n), ax: 0, az: 0, yaw: 0, speed: 8, mode: 'march', shown: 0 };
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols); C.oz[i] = (c - (cols - 1) / 2) * sp + rr(-0.25, 0.25); C.ox[i] = -r * sp + rr(-0.25, 0.25); C.ph[i] = rand() * 6.28; C.fallAt[i] = rand(); }
  C.depth = rows * sp; C.width = cols * sp;
  return C;
}
const _im4 = new THREE.Matrix4(), _imq = new THREE.Quaternion(), _ime = new THREE.Euler(), _imp = new V3(), _ims = new V3(1, 1, 1);
function crowdTarget(C, i) { const f = C.yaw; // Formation: ox entlang Blickrichtung, oz quer
  const fx = Math.sin(f), fz = Math.cos(f); return [C.ax + fx * C.ox[i] + fz * C.oz[i], C.az + fz * C.ox[i] - fx * C.oz[i]]; }
function updateCrowd(C, dt, t) {
  const n = C.shown;
  for (let i = 0; i < n; i++) {
    const [tx, tz] = crowdTarget(C, i);
    let dx = tx - C.x[i], dz = tz - C.z[i]; const d = Math.hypot(dx, dz), mv = C.speed * (0.85 + (C.ph[i] % 1) * 0.3) * dt;
    let moving = false;
    if (C.fall[i] <= 0 && d > 0.15) { const k = Math.min(1, mv / d); C.x[i] += dx * k; C.z[i] += dz * k; moving = d > 0.5; C.y[i] = heightAt(C.x[i], C.z[i]); }
    let bob = 0, lean = 0, yaw = C.yaw;
    if (C.mode === 'fight' && C.fall[i] <= 0) { const s = Math.sin(t * 7 + C.ph[i] * 3); bob = Math.abs(s) * 0.08; lean = Math.max(0, s) * 0.35; yaw += Math.sin(t * 2 + C.ph[i]) * 0.5; if (C.ox[i] > -6) { const push = Math.max(0, s) * 0.9; C.x[i] += Math.sin(C.yaw) * push * dt * 3; C.z[i] += Math.cos(C.yaw) * push * dt * 3; } }
    else if (moving) { bob = Math.abs(Math.sin(t * 11 + C.ph[i])) * 0.14; lean = 0.18; }
    else if (C.mode === 'cheer') { bob = Math.max(0, Math.sin(t * 6 + C.ph[i])) * 0.35; }
    const CL = (INV && INV.clear) || (EV && EV.clear); if (CL) { const cx = C.x[i] - CL.x, cz = C.z[i] - CL.z, cd = Math.hypot(cx, cz); if (cd < CL.r && cd > 0.01) { C.x[i] = CL.x + cx / cd * CL.r; C.z[i] = CL.z + cz / cd * CL.r; C.y[i] = heightAt(C.x[i], C.z[i]); } }
    const fl = C.fall[i];
    _ime.set(lean + fl * -1.45, yaw, 0); _imq.setFromEuler(_ime);
    _imp.set(C.x[i], C.y[i] + bob - fl * 0.25, C.z[i]);
    _im4.compose(_imp, _imq, _ims); C.im.setMatrixAt(i, _im4);
  }
  C.im.count = n; C.im.instanceMatrix.needsUpdate = true;
}
function removeCrowd(C) { if (!C) return; scene.remove(C.im); C.im.geometry.dispose(); }
// --- goldenes Zeichen: Dreieck, Kreis und Linie ---
function makeSigil() {
  const g = new THREE.Group(), s = 18, h = s * 0.866;
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd34a }), glow = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.35, depthWrite: false });
  const bar = (x1, y1, x2, y2, w, mat) => { const L = Math.hypot(x2 - x1, y2 - y1), m = new THREE.Mesh(new THREE.BoxGeometry(L, w, w), mat); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); g.add(m); };
  for (const [w, mat] of [[0.55, gold], [1.4, glow]]) {
    bar(-s / 2, 0, s / 2, 0, w, mat); bar(-s / 2, 0, 0, h, w, mat); bar(s / 2, 0, 0, h, w, mat); bar(0, 0, 0, h, w, mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(h / 3, w / 2, 8, 56), mat); ring.position.set(0, h / 3, 0); g.add(ring);
  }
  g.children.forEach(m => m.position.y -= h / 2);
  g.scale.setScalar(0.01); scene.add(g); return g;
}
// --- Zwischensequenzen: Kamera, schwarze Balken und Untertitel ---
function cineUI(on, text) {
  let el = $('cineSub');
  if (!el) { el = document.createElement('div'); el.id = 'cineSub'; document.body.appendChild(el); const t = document.createElement('div'); t.id = 'cineTop'; document.body.appendChild(t); const b = document.createElement('div'); b.id = 'cineBot'; document.body.appendChild(b); }
  document.body.classList.toggle('cine', !!on);
  if (on && text !== el.textContent) { bannerTimer = Math.min(bannerTimer, 0.01); }
  el.textContent = text || '';
}
function invCam(pos, look) { INV.camPos = pos; INV.camLook = look; }
function invStart(test) {
  if (INV) return;
  if (player.form) setForm(null); if (player.mounted) dismount(); if (player.flying) toggleFly(); if (player.bird) toggleBird();
  const F = invField(), O = F.O;
  INV = { phase: 'landing', t: 0, T: 0, test: !!test, key: test ? 'test' : invKey(), ships: [], lock: true };
  // Flotte in der Bucht
  for (let i = 0; i < 12; i++) { const s = makeShip(); s.root.scale.setScalar(1.1); scene.add(s.root);
    const sx = O.x + 120 + (i % 4) * 30, sz = O.z - 20 - Math.floor(i / 4) * 18, ex = O.x + 112 + (i % 4) * 16, ez = O.z - 150 - Math.floor(i / 4) * 9;
    s.root.position.set(sx, -0.3, sz); s.root.rotation.y = Math.atan2(ex - sx, ez - sz); INV.ships.push({ s, sx, sz, ex, ez, d: rand() * 0.15 }); }
  // feindliches Heer: 3000 Krieger, Front nach Westen
  const E = INV.enemy = makeCrowd('feind', 3000, 75, 1.5); E.yaw = -Math.PI / 2; E.ax = O.x + 235; E.az = F.z; E.speed = 7;
  const shore = { x: O.x + 140, z: O.z - 200 };
  for (let i = 0; i < E.n; i++) { E.x[i] = shore.x + rr(-14, 14); E.z[i] = shore.z + rr(-10, 10); E.y[i] = heightAt(E.x[i], E.z[i]); }
  // König
  const K = INV.king = makeHumanoid({ skin: 0xb88a6a, tunic: 0x2a1a30, armor: 0x3a2a40, helmet: true, helmetCol: 0xffd040, crest: 0xffd040, cape: 0x6a0a1a, shield: true, shieldCol: 0x3a2a4a, shieldEmblem: 0xffd040, weapon: 'longsword', wcol: 0x9a8aa8, beard: true, scale: 1.35 });
  K.root.visible = false; scene.add(K.root);
  // verbündete Heere
  INV.allies = [['troja', 0, -150, -46], ['athen', -140, 30, 0], ['sparta', -170, -40, 46]].map(([k, sx, sz, oz]) => { const C = makeCrowd(k, 600, 30, 1.5); C.yaw = Math.PI / 2; C.ax = O.x - 66; C.az = F.z + oz; C.speed = 12; C.oz0 = oz;
    for (let i = 0; i < C.n; i++) { C.x[i] = C.ax + sx + rr(-15, 15) + C.ox[i] * 0.6; C.z[i] = F.z + sz + oz + rr(-15, 15); C.y[i] = heightAt(C.x[i], C.z[i]); } C.shown = C.n; C.im.visible = false; return C; });
  cineUI(true, 'Eine fremde Flotte erreicht die Küste von Pierien …');
  banner('⚔ LIVE-EVENT: Die Invasion', '3000 Krieger des Königs Draukon landen nördlich des Olymp!'); sfx('quest');
}
function invEnd() {
  if (!INV) return;
  for (const sh of INV.ships) scene.remove(sh.s.root);
  removeCrowd(INV.enemy); for (const C of INV.allies) removeCrowd(C);
  if (INV.king) scene.remove(INV.king.root); if (INV.sigil) scene.remove(INV.sigil);
  cineUI(false); INV = null;
}
function updateInvasion(dt) {
  // Admins bekommen die einzigartige Invasions-Ausrüstung direkt
  if (started && isAdminHero() && !LIVE.adminGift) { LIVE.adminGift = true;
    let n = 0; WEAPONS.forEach((w, i) => { if ((w.invasion || w.ev) && !ownWeapons().includes(i)) { ownWeapons().push(i); n++; } }); ARMORS.forEach((a, i) => { if ((a.invasion || a.ev) && !ownArmors().includes(i)) { ownArmors().push(i); n++; } });
    if (n) { save(); setTimeout(() => toast('★ Admin: Alle einzigartigen Rüstungen und Waffen der Live-Events liegen in deinem Heldenmenü (I → Ausrüstung).', 'gold'), 2500); } }
  // Termin abrufen / ankündigen
  if (started && serverBase() && (LIVE.fetchT -= dt) <= 0) { LIVE.fetchT = 60; fetchLiveEvent(); }
  const now = Date.now();
  const lid = LIVE.id || 1, LD = EVENT_DEFS[lid];
  if (!INV && !EV && LIVE.at && now < LIVE.at && LIVE.at - now < 15 * 60000 && now - LIVE.announced > 5 * 60000) { LIVE.announced = now; toast('⚔ Live-Event ' + lid + ' „' + LD.name + '“ beginnt in ' + Math.ceil((LIVE.at - now) / 60000) + ' Minuten!', 'gold'); }
  if (!INV && !EV && liveEventOn() && !evDoneFor(lid) && LIVE.liveShown !== LIVE.at) { LIVE.liveShown = LIVE.at; banner('⚔ LIVE-EVENT ' + lid + ': ' + LD.name, LD.tagline + ' – der Ort ist rot auf der Karte markiert.'); sfx('quest'); }
  if (!INV && !EV && liveEventOn() && !evDoneFor(lid) && !curD && !player.realm && !player.sailing && !player.dead) { const F = evPos(lid); if (Math.hypot(player.pos.x - F.x, player.pos.z - F.z) < 230) startLiveEvent(lid, false); }
  if (!INV) return;
  INV.t += dt; INV.T += dt;
  const t = clock.elapsedTime, F = invField(), O = F.O, E = INV.enemy, P = player.pos;
  const ease = (a) => a < 0 ? 0 : a > 1 ? 1 : a * a * (3 - 2 * a);
  if (INV.phase === 'landing') {
    const k = ease(INV.t / 7);
    for (const sh of INV.ships) { const kk = ease((INV.t - sh.d * 6) / 7); sh.s.root.position.x = lerp(sh.sx, sh.ex, kk); sh.s.root.position.z = lerp(sh.sz, sh.ez, kk); sh.s.root.position.y = -0.3 + Math.sin(t * 1.2 + sh.sx) * 0.12; sh.s.root.rotation.z = Math.sin(t * 0.9 + sh.sz) * 0.03; }
    if (INV.t < 6.5) invCam(new V3(O.x + 260 - k * 40, 70 - k * 25, O.z - 30 - k * 60), new V3(O.x + 140, 2, O.z - 130 - k * 30));
    else { E.shown = Math.min(E.n, Math.floor((INV.t - 6.5) / 6 * E.n)); E.mode = 'march'; invCam(new V3(O.x + 95, 38, O.z - 235), new V3(O.x + 150, 10, O.z - 215)); if (INV.t > 7) cineUI(true, '3000 Krieger des Königs Draukon gehen an Land. Sie wollen den Olymp erobern!'); }
    updateCrowd(E, dt, t);
    if (INV.t > 13) { E.shown = E.n; INV.phase = 'allies'; INV.t = 0; for (const C of INV.allies) C.im.visible = true;
      player.pos.set(O.x - 60, heightAt(O.x - 60, F.z) + 0.3, F.z); player.yaw = Math.PI / 2; camYaw = -Math.PI / 2; camPitch = 0.28;
      allies.forEach((a, i) => { a.x = O.x - 64 - Math.floor(i / 8) * 1.6; a.z = F.z + (i % 8 - 3.5) * 1.6; a.y = heightAt(a.x, a.z); }); }
  } else if (INV.phase === 'allies') {
    E.speed = 9; updateCrowd(E, dt, t); for (const C of INV.allies) updateCrowd(C, dt, t);
    const shot = INV.t < 4.5 ? 0 : INV.t < 9 ? 1 : 2, C = INV.allies[shot], c0 = C.x[Math.floor(C.n / 2)], z0 = C.z[Math.floor(C.n / 2)];
    invCam(new V3(c0 + 22, heightAt(c0, z0) + 16, z0 + (shot === 0 ? -30 : 30)), new V3(c0, heightAt(c0, z0) + 2, z0));
    cineUI(true, ['Die Trojaner eilen herbei – 600 Speerträger!', 'Athen schickt seine Hopliten!', 'Und Sparta – 600 Spartaner, die niemals weichen!'][shot]);
    if (INV.t > 13.5) {
      // ans Ziel setzen
      for (const A of [E, ...INV.allies]) for (let i = 0; i < A.n; i++) { const [tx, tz] = crowdTarget(A, i); A.x[i] = tx; A.z[i] = tz; A.y[i] = heightAt(tx, tz); }
      player.up = player.up || {}; const had = upLvl('spd'); player.up.spd = 5;
      INV.phase = 'charge'; INV.t = 0; INV.lock = false; cineUI(false);
      banner('⚔ ANGRIFF!', (had < 5 ? 'Hermes schenkt dir maximale Schnelligkeit! ' : '') + 'Stürm mit deinem Heer auf den Feind zu!'); sfx('quest'); save();
    }
  } else if (INV.phase === 'charge') {
    // Verbündete laufen mit dem Spieler, der Feind stürmt entgegen
    for (const C of INV.allies) { C.ax = Math.max(C.ax, P.x - 4); C.az = F.z + C.oz0 + (P.z - F.z) * 0.6; C.speed = 13; C.mode = 'march'; updateCrowd(C, dt, t); }
    if (INV.t > 1.2) { E.ax -= dt * 8; E.az += (P.z - E.az) * Math.min(1, dt * 0.4); }
    E.speed = 9; updateCrowd(E, dt, t);
    if (INV.t < 4) cineUI(false); 
    if (E.ax - P.x < 7) {
      INV.phase = 'battle'; INV.t = 0; INV.lock = true;
      E.ax = P.x + 2.5; E.mode = 'fight'; for (const C of INV.allies) { C.ax = P.x + 4.5; C.mode = 'fight'; } INV.clear = { x: P.x + 1.6, z: P.z, r: 7.5 };
      const K = INV.king; K.root.visible = true; K.root.position.set(P.x + 3.2, heightAt(P.x + 3.2, P.z), P.z); K.root.rotation.y = -Math.PI / 2; player.yaw = Math.PI / 2;
      cineUI(true, 'Die Heere prallen aufeinander!'); camShake = 0.6; sfx('hit');
    }
  } else if (INV.phase === 'battle') {
    E.speed = 4; for (const C of INV.allies) { C.speed = 4; updateCrowd(C, dt, t); } updateCrowd(E, dt, t);
    const K = INV.king, T2 = INV.t, kp = K.root.position;
    if (INV.clear) for (const a of allies) { const cx = a.x - INV.clear.x, cz = a.z - INV.clear.z, cd = Math.hypot(cx, cz); if (cd < INV.clear.r && cd > 0.01) { a.x = INV.clear.x + cx / cd * INV.clear.r; a.z = INV.clear.z + cz / cd * INV.clear.r; a.y = heightAt(a.x, a.z); a.m.root.position.set(a.x, a.y, a.z); } }
    K.root.position.y = heightAt(kp.x, kp.z); player.yaw = Math.PI / 2;
    if (T2 < 5) invCam(new V3(P.x - 25, P.y + 32, P.z + 45), new V3(P.x + 10, P.y, P.z));
    else if (T2 < 13.5) {
      if (T2 > 5 && !INV.duel) { INV.duel = true; cineUI(true, 'König Draukon fordert dich zum Zweikampf!'); }
      if (T2 > 7.5) cineUI(true, 'Schlag auf Schlag – der König weicht zurück!');
      INV.hitT = (INV.hitT || 0) - dt;
      if (INV.hitT <= 0) { INV.hitT = 0.75; INV.turn = !INV.turn; if (INV.turn) { player.atkAnim = 1; floatText(kp.x, kp.y + 3.2, kp.z, String(Math.round(60 + rand() * 80)), '#ffd24a', true); sfx('hit'); camShake = 0.2; } else { INV.kAtk = 1; sfx('block'); } }
      INV.kAtk = Math.max(0, (INV.kAtk || 0) - dt * 2.6); animateHumanoid(K, 0, dt, { attack: INV.kAtk });
      const side = Math.sin(T2 * 0.5) * 0.6;
      invCam(new V3(P.x + 1.6 + side, P.y + 2.6, P.z + 6.5), new V3(P.x + 1.6, P.y + 1.5, P.z));
    } else if (T2 < 16.5) {
      if (!INV.clap) { INV.clap = true; cineUI(true, 'Mit dem letzten Schlag faltest du die Hände …'); }
      const k = ease((T2 - 13.5) / 0.8);
      hero.armL.rotation.x = -1.45 * k; hero.armR.rotation.x = -1.45 * k; hero.armL.rotation.z = 0.55 * k; hero.armR.rotation.z = -0.55 * k; if (hero.foreL) hero.foreL.rotation.x = -0.4 * k; if (hero.foreR) hero.foreR.rotation.x = -0.4 * k;
      animateHumanoid(K, 0, dt, {});
      invCam(new V3(P.x + 4.2, P.y + 1.9, P.z + 1.2), new V3(P.x, P.y + 1.5, P.z));
    } else {
      hero.armL.rotation.x = -1.45; hero.armR.rotation.x = -1.45; hero.armL.rotation.z = 0.55; hero.armR.rotation.z = -0.55;
      if (!INV.sigil) { INV.sigil = makeSigil(); flash = 1; camShake = 1; sfx('zap'); cineUI(true, 'Ein goldenes Zeichen erscheint am Himmel – das Heer des Königs fällt!'); }
      const S3 = INV.sigil, k = ease((T2 - 16.5) / 1.6);
      S3.position.set(P.x + 10, P.y + 13 + k * 3, P.z); S3.quaternion.copy(camera.quaternion); S3.scale.setScalar(0.05 + k);
      S3.children.forEach((m, i) => { if (m.material.transparent) m.material.opacity = 0.25 + Math.sin(t * 6 + i) * 0.12; });
      const fallK = (T2 - 17) / 3;
      for (let i = 0; i < E.n; i++) if (E.fallAt[i] < fallK) E.fall[i] = Math.min(1, E.fall[i] + dt * 3);
      K.root.rotation.x = Math.max(-1.5, K.root.rotation.x - dt * 1.2 * (T2 > 17 ? 1 : 0));
      invCam(new V3(P.x - 26 - k * 8, P.y + 6 + k * 8, P.z + 26), new V3(P.x + 8, P.y + 11, P.z));
      if (T2 > 22) {
        INV.phase = 'victory'; INV.t = 0; INV.lock = false; cineUI(false);
        for (const C of INV.allies) C.mode = 'cheer'; E.mode = 'fallen'; INV.clear = null;
        const reward = 5000; addMoney(reward); if (!INV.test) S.invDone = INV.key;
        const wi = WEAPONS.findIndex(w => w.invasion), ai = ARMORS.findIndex(a => a.invasion), newW = !ownWeapons().includes(wi), newA = !ownArmors().includes(ai);
        if (newW) ownWeapons().push(wi); if (newA) ownArmors().push(ai); save(); cloudSave(true);
        banner('🏆 SIEG! Pierien ist gerettet', 'König Draukon ist besiegt – ' + reward + ' Drachmen Belohnung!'); sfx('quest');
        if (newW || newA) setTimeout(() => { banner('Einzigartige Beute!', (newA ? 'Rüstung des Draukon-Bezwingers' : '') + (newA && newW ? ' und ' : '') + (newW ? 'Zeichenklinge des Siegers' : '') + ' – nur bei der Invasion zu bekommen. Anlegen im Heldenmenü (I → Ausrüstung).'); sfx('quest'); }, 5500);
      }
    }
  } else if (INV.phase === 'victory') {
    for (const C of INV.allies) updateCrowd(C, dt, t); updateCrowd(E, dt, t);
    if (INV.sigil) { const S3 = INV.sigil; S3.quaternion.copy(camera.quaternion); S3.position.y += dt * 1.5; S3.children.forEach(m => { m.material.transparent = true; m.material.opacity = Math.max(0, (m.material.opacity || 1) - dt * 0.2); }); }
    if (INV.t > 25) invEnd();
  }
}

// ======================================================================
// LIVE-EVENTS 2–8: die Geschichte geht weiter (Event 1 = Die Invasion oben)
// Jedes Event: Zwischensequenzen, ein Teil zum Selberspielen, eine Überraschung am Ende und einzigartige Beute.
// ======================================================================
let EV = null;
const VV = (x, y, z) => new V3(x, y, z);
ARMY_COL.dunkel = { legs: 0x100e14, armor: 0x1c1624, helm: 0x120e18, crest: 0x7a2aaa, shield: 0x2a1a3a };
function landNear(x, z) { if (heightAt(x, z) > 1.2) return [x, z]; for (let r = 8; r < 200; r += 8) for (let a = 0; a < 6.28; a += 0.4) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (heightAt(X, Z) > 1.2) return [X, Z]; } return [x, z]; }
function evMesh(m) { scene.add(m); EV.objs.push(m); return m; }
function evGiant(look, scale) { const h = makeHumanoid(Object.assign({}, look, { scale })); scene.add(h.root); EV.objs.push(h.root); return h; }
function evSpawn(type, x, z, over) { const e = spawnEnemy(type, x, z, over); e.ev = true; e.state = 'chase'; EV.foes.push(e); return e; }
function evBoss(type, x, z, over, scale, look) {
  const e = evSpawn(type, x, z, over);
  if (look) { scene.remove(e.m.root); e.m = makeHumanoid(look); scene.add(e.m.root); e.m.root.position.set(e.x, e.y, e.z); e.baseScale = e.m.root.scale.x; }
  else { e.m.root.scale.setScalar(e.baseScale * scale); e.baseScale *= scale; }
  return e;
}
function evStrike(x, z, dmg, col) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 28), new THREE.MeshBasicMaterial({ color: col || 0x6ab0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, groundAt(x, z) + 0.1, z); scene.add(ring); STRIKES.push({ x, z, t: 1.3, ring, dmg, nolight: true });
}
function evStrikeRain(E, dt, every, dmg, col, n = 2) { E.data.sr = (E.data.sr || 0) - dt; if (E.data.sr > 0) return; E.data.sr = every; const P = player.pos; for (let i = 0; i < n; i++) evStrike(P.x + (i ? rr(-8, 8) : rr(-1.5, 1.5)), P.z + (i ? rr(-8, 8) : rr(-1.5, 1.5)), dmg, col); }
function evLightning(E, dt, cx, cz, r, every) { E.data.lt = (E.data.lt || 0) - dt; if (E.data.lt > 0) return; E.data.lt = every * rr(0.6, 1.4); const nb = bolts.length; makeBolt(cx + rr(-r, r), cz + rr(-r, r)); for (let q = bolts.length - 1; q >= nb; q--) if (bolts[q].line.isLight) { scene.remove(bolts[q].line); bolts.splice(q, 1); } flash = Math.max(flash, 0.35); sfx('zap'); }
function evBeam(a, b, color) { const d = new V3().subVectors(b, a), L = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, L, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false })); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return evMesh(m); }
function evMeteor(x, z, big) {
  const g = new THREE.Group(), r = big ? 9 : 2.6;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: big ? 0x6a2a10 : 0xffb040 })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5010, transparent: true, opacity: 0.45, depthWrite: false })));
  const y = heightAt(x, z); g.position.set(x + (big ? 260 : 50), y + (big ? 240 : 110), z - (big ? 160 : 30)); evMesh(g);
  (EV.data.meteors = EV.data.meteors || []).push({ g, x, z, y, t: 0, T: big ? 2.6 : 1.1, sx: g.position.x, sy: g.position.y, sz: g.position.z, big });
}
function evTint(a, col) { let el = $('evTint'); if (!el) { el = document.createElement('div'); el.id = 'evTint'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;transition:opacity .4s'; document.body.appendChild(el); } el.style.background = col || 'rgba(8,8,24,1)'; el.style.opacity = a; }
function evHud(text) { let el = $('evHud'); if (!el) { el = document.createElement('div'); el.id = 'evHud'; document.body.appendChild(el); } el.textContent = text || ''; el.style.display = text ? 'block' : 'none'; }
function evSub(st, t) { if (!st.subs) return; let txt = ''; for (const [tt, s] of st.subs) if (t >= tt) txt = s; if (txt !== EV.lastSub) { EV.lastSub = txt; cineUI(true, txt); } }
function evStart(id, test) {
  if (EV || INV) return;
  if (player.form) setForm(null); if (player.mounted) dismount(); if (player.flying) toggleFly(); if (player.bird) toggleBird();
  const D = EVENT_DEFS[id];
  EV = { id, D, i: -1, t: 0, test: !!test, key: test ? 'test' : LIVE.at, objs: [], foes: [], crowds: [], marks: [], lock: false, p: D.pos(), data: {}, waterY: 0 };
  banner('⚔ LIVE-EVENT ' + id + ': ' + D.name, D.tagline); sfx('quest');
  evNext();
}
function evNext() {
  if (!EV) return;
  EV.i++; EV.t = 0; EV.lastSub = null;
  const st = EV.D.steps[EV.i];
  if (!st) { evFinish(); return; }
  EV.lock = !!st.cine; evHud('');
  if (st.cine) cineUI(true, st.sub || ''); else { cineUI(false); if (st.hudStart) toast(st.hudStart, 'gold'); }
  if (st.enter) st.enter(EV);
}
function evFinish() {
  const E = EV, D = E.D;
  const wi = WEAPONS.findIndex(w => w.ev === E.id), ai = ARMORS.findIndex(a => a.ev === E.id), nw = wi >= 0 && !ownWeapons().includes(wi), na = ai >= 0 && !ownArmors().includes(ai);
  if (nw) ownWeapons().push(wi); if (na) ownArmors().push(ai);
  addMoney(D.money); if (!E.test) { S.evDone = S.evDone || {}; S.evDone[E.id] = E.key; }
  save(); cloudSave(true);
  evEnd(true);
  banner('🏆 ' + D.name + ' – geschafft!', D.money + ' Drachmen' + (na ? ' · ' + ARMORS[ai].name.split(' (')[0] : '') + (nw ? ' · ' + WEAPONS[wi].name.split(' (')[0] : '') + ' (nur bei diesem Event)'); sfx('quest');
  if (D.after) setTimeout(() => toast(D.after, 'gold'), 5000);
}
function evEnd(ok) {
  if (!EV) return;
  for (const o of EV.objs) scene.remove(o);
  for (const e of EV.foes) removeEnemy(e);
  for (const C of EV.crowds) removeCrowd(C);
  EV = null; evTint(0); evHud(''); cineUI(false);
  if (!ok) toast('Das Event ist gescheitert – geh zurück zum Ort des Events und versuch es noch einmal!', '');
}
function evCrowd(kind, n, cols, ax, az, yaw, speed) { const C = makeCrowd(kind, n, cols, 1.5); C.ax = ax; C.az = az; C.yaw = yaw; C.speed = speed || 8; for (let i = 0; i < n; i++) { const [tx, tz] = crowdTarget(C, i); C.x[i] = tx; C.z[i] = tz; C.y[i] = heightAt(tx, tz); } C.shown = n; EV.crowds.push(C); return C; }
function updateEV(dt) {
  if (!EV) return;
  const E = EV, st = E.D.steps[E.i]; if (!st) return;
  E.t += dt;
  if (player.dead && !E.lock) { evEnd(false); return; }
  if (st.cine) evSub(st, E.t);
  const done = st.update ? st.update(E, dt, E.t) : false;
  if (!EV) return;
  if (st.cam) { const c = st.cam(E, E.t); E.camPos = c[0]; E.camLook = c[1]; }
  const t = clock.elapsedTime;
  for (const C of E.crowds) updateCrowd(C, dt, t);
  if (E.data.meteors) for (let i = E.data.meteors.length - 1; i >= 0; i--) { const m = E.data.meteors[i]; m.t += dt; const k = Math.min(1, m.t / m.T); m.g.position.set(lerp(m.sx, m.x, k), lerp(m.sy, m.y, k), lerp(m.sz, m.z, k));
    if (k >= 1) { E.data.meteors.splice(i, 1); scene.remove(m.g); const b = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.9, depthWrite: false })); b.position.set(m.x, m.y, m.z); scene.add(b); FIREBALLS.push({ boom: b, t: m.big ? -0.6 : 0 }); if (m.big) { flash = 1; camShake = 1.4; } else camShake = Math.max(camShake, 0.2); sfx('hit'); } }
  if (done === true || (st.dur && E.t >= st.dur)) evNext();
}
const evFoesAlive = (E, f) => E.foes.filter(e => !e.dead && (!f || f(e))).length;
const EVENT_DEFS = {
  1: { name: 'Die Ankunft der 3000', tagline: 'Eine feindliche Flotte landet nördlich des Olymp!', pos: () => invField() },
  // ---------------- 2: Der Riss im Himmel ----------------
  2: { name: 'Der Riss im Himmel', tagline: 'Über Athen öffnet sich ein goldener Riss!', money: 4000, pos: () => ({ x: 0, z: 0 }), after: 'Nächstes Event: Poseidons Zorn',
    steps: [
      { cine: true, dur: 10, subs: [[0, 'Über Athen reißt der Himmel auf – ein goldener Riss!'], [5, 'Blitze schlagen ein, die Erde bebt. Eine unbekannte Macht will in unsere Welt eindringen …']],
        enter(E) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(38, 2.4, 10, 64), new THREE.MeshBasicMaterial({ color: 0xffd34a })));
          g.add(new THREE.Mesh(new THREE.CircleGeometry(36, 48), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })));
          const core = new THREE.Mesh(new THREE.CircleGeometry(21, 40), new THREE.MeshBasicMaterial({ color: 0x14081c, side: THREE.DoubleSide })); core.position.z = 0.4; g.add(core);
          g.position.set(0, 135, -70); g.scale.setScalar(0.01); evMesh(g); E.data.rift = g; },
        update(E, dt, t) { E.data.rift.scale.setScalar(Math.min(1, 0.01 + t / 5)); E.data.rift.rotation.z += dt * 0.3; evLightning(E, dt, 0, 0, 90, 0.45); camShake = Math.max(camShake, 0.25); },
        cam: (E, t) => [VV(70 - t * 3, 28 + t, 115), VV(0, 70 + t * 4, -40)] },
      { cine: true, dur: 6, sub: 'Die Priesterinnen rufen: »Aktiviert die vier Schutzsteine der Athene!«',
        enter(E) { E.data.stones = [45, 135, 225, 315].map(d => { const a = d * Math.PI / 180, [x, z] = landNear(Math.cos(a) * 80, Math.sin(a) * 80), y = heightAt(x, z), g = new THREE.Group();
            const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 1.6), lam(0x9a9488)); st.position.y = 3.5; const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshBasicMaterial({ color: 0x5a5a6a })); cr.position.y = 8.4; g.add(st, cr); g.position.set(x, y, z); evMesh(g);
            E.marks.push({ x, z, label: 'Schutzstein' }); return { x, z, y, g, cr, on: false }; }); },
        update(E, dt) { E.data.rift.rotation.z += dt * 0.3; evLightning(E, dt, 0, 0, 90, 0.8); },
        cam: (E) => { const s = E.data.stones[0]; return [VV(s.x + 14, s.y + 8, s.z + 14), VV(s.x, s.y + 6, s.z)]; } },
      { hudStart: '🛡 Lauf zu den vier Schutzsteinen (Karte) und aktiviere sie!',
        update(E, dt, t) { const P = player.pos; E.data.rift.rotation.z += dt * 0.3; evStrikeRain(E, dt, 2.4, 18, 0xffd34a);
          E.data.sp = (E.data.sp || 4) - dt; if (E.data.sp <= 0 && evFoesAlive(E) < 6) { E.data.sp = 8; for (let k = 0; k < 2; k++) evSpawn('schatten', P.x + rr(-22, 22), P.z + rr(-22, 22)); }
          for (const s of E.data.stones) if (!s.on && Math.hypot(P.x - s.x, P.z - s.z) < 5) { s.on = true; s.cr.material.color.setHex(0x6ad0ff); evBeam(VV(s.x, s.y + 8.4, s.z), E.data.rift.position.clone(), 0x8ad8ff); floatText(s.x, s.y + 10, s.z, 'Schutzstein aktiviert!', '#9ad8ff', true); sfx('quest'); E.marks = E.marks.filter(m => m.x !== s.x || m.z !== s.z); }
          const n = E.data.stones.filter(s => s.on).length; evHud('🛡 Schutzsteine aktiviert: ' + n + ' / 4'); return n === 4; } },
      { cine: true, dur: 12, subs: [[0, 'Die Schutzsteine leuchten – ihr Licht drängt den Riss zurück!'], [4.5, '»Ihr habt mich nur aufgehalten …« flüstert eine Stimme aus der Dunkelheit.'], [8.5, 'Weit draußen auf dem Meer zieht sich das Wasser zurück …']],
        enter(E) { for (const e of E.foes) if (!e.dead) killEnemy(e); const eye = new THREE.Group(); eye.add(new THREE.Mesh(new THREE.SphereGeometry(7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0d0 }))); const pu = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 10), new THREE.MeshBasicMaterial({ color: 0xc01010 })); pu.position.z = 5; eye.add(pu); eye.position.copy(E.data.rift.position); eye.position.z += 2; eye.visible = false; evMesh(eye); E.data.eye = eye; },
        update(E, dt, t) { const g = E.data.rift; g.scale.setScalar(Math.max(0.05, 1 - t / 8)); E.data.eye.visible = t > 4.2 && t < 8.2; E.data.eye.scale.setScalar(Math.max(0.05, 1 - t / 9)); if (t > 8.5) E.waterY = -Math.min(1, (t - 8.5) / 2) * 2.5; },
        cam: (E, t) => t < 8.5 ? [VV(40, 40, 120), VV(0, 105, -60)] : [VV(-30, 25, 110), VV(-30, 0, 420)] },
    ] },
  // ---------------- 3: Poseidons Zorn ----------------
  3: { name: 'Poseidons Zorn', tagline: 'Das Meer zieht sich zurück – eine Riesenwelle kommt!', money: 4500, pos: () => ({ x: -30, z: 82 }), after: 'Nächstes Event: Der Fall der Sterne',
    steps: [
      { cine: true, dur: 10, subs: [[0, 'Am Hafen von Piräus wird es plötzlich still …'], [3, 'Das Meer zieht sich zurück!'], [6, 'Am Horizont türmt sich eine gigantische Wasserwand auf!']],
        enter(E) { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.BoxGeometry(1400, 36, 18), new THREE.MeshPhongMaterial({ color: 0x1f6f9a, specular: 0x99bbcc, shininess: 60, transparent: true, opacity: 0.9 }))); const f = new THREE.Mesh(new THREE.BoxGeometry(1400, 4, 22), lam(0xf4fbff)); f.position.y = 18; w.add(f); w.position.set(-30, -45, 520); evMesh(w); E.data.wave = w; },
        update(E, dt, t) { E.waterY = -Math.min(1, t / 4) * 3.5; if (t > 5) E.data.wave.position.y = lerp(E.data.wave.position.y, 0, dt * 1.2); },
        cam: (E, t) => [VV(-30, 16, 70), VV(-30, t > 5 ? 16 : 2, 300)] },
      { cine: true, dur: 9, subs: [[0, 'Poseidon erhebt sich aus dem Meer!'], [3.5, '»Ihr Sterblichen habt die Götter vergessen! Spürt meinen Zorn!«'], [6.5, 'Flieh auf die Akropolis – den höchsten Ort der Stadt!']],
        enter(E) { const P2 = evGiant({ skin: 0x3a8a8a, tunic: 0x1a5a6a, pants: 0x1a4a5a, beard: true, beardCol: 0x2a6a6a, hair: 0x2a6a6a, weapon: 'trident', wreath: true, eyes: 0x9affff, glow: 0x103030 }, 26); P2.root.position.set(-30, -80, 330); P2.root.rotation.y = Math.PI; E.data.pos = P2; },
        update(E, dt, t) { const P2 = E.data.pos; P2.root.position.y = lerp(-80, -12, Math.min(1, t / 3.5)); P2.armR.rotation.x = -1.3 - Math.sin(t * 2) * 0.25; },
        cam: () => [VV(-30, 22, 150), VV(-30, 45, 330)] },
      { hudStart: '🌊 Flieh auf die Akropolis (Karte)!',
        enter(E) { E.marks.push({ x: 0, z: -35, label: 'Akropolis' }); },
        update(E, dt, t) { const P = player.pos, left = 50 - t; E.data.wave.position.z = lerp(520, 125, Math.min(1, t / 50)); E.data.pos.root.position.z = lerp(330, 260, Math.min(1, t / 50));
          evHud('🌊 Rette dich auf die Akropolis! Die Welle trifft in ' + Math.max(0, Math.ceil(left)) + ' s'); if (left <= 0) { E.data.ok = Math.hypot(P.x, P.z + 35) < 34 && P.y > 13; return true; } } },
      { cine: true, dur: 12, subs: [[0, 'Die Welle bricht über die Küste – doch die Akropolis bleibt verschont!'], [4, 'Poseidon: »Ihr habt überlebt … doch nicht ich bin eure größte Gefahr.«'], [8, '»Seht zum Himmel!« – Ein roter Stern rast auf Griechenland zu …']],
        enter(E) { if (!E.data.ok) { banner('Die Welle hat dich erfasst!', 'Du bist nicht hoch genug gekommen – versuch es noch einmal.'); evEnd(false); return; } const st = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff3010 })); st.position.set(260, 300, -520); st.visible = false; evMesh(st); E.data.star = st; },
        update(E, dt, t) { const w = E.data.wave; w.position.z = lerp(w.position.z, 40, dt * 1.5); if (t > 2) w.position.y -= dt * 14; E.waterY = Math.min(0, E.waterY + dt * 1.2); E.data.pos.root.position.y -= t > 7 ? dt * 10 : 0; E.data.star.visible = t > 7.5; E.data.star.scale.setScalar(1 + (t - 7.5) * 0.4); },
        cam: (E, t) => t < 7.5 ? [VV(-10, heightAt(0, -35) + 30, -10), VV(-30, 4, 140)] : [VV(-10, heightAt(0, -35) + 30, -10), VV(260, 300, -520)] },
    ] },
  // ---------------- 4: Der Fall der Sterne ----------------
  4: { name: 'Der Fall der Sterne', tagline: 'Feuerbälle fallen auf Theben – ein Meteorit schlägt ein!', money: 5000, after: 'Nächstes Event: Die Rückkehr der Monster',
    pos: () => { const L = LOCS.theben; const [x, z] = landNear(L.x + 40, L.z - 110); return { x, z }; },
    steps: [
      { cine: true, dur: 9, subs: [[0, 'Über Theben glüht der Himmel rot …'], [3, 'Feuerbälle stürzen vom Himmel!']],
        update(E, dt) { E.data.mt = (E.data.mt || 0) - dt; if (E.data.mt <= 0) { E.data.mt = 0.35; evMeteor(E.p.x + rr(-80, 80), E.p.z + rr(-80, 60)); } },
        cam: (E, t) => [VV(E.p.x - 70, heightAt(E.p.x, E.p.z) + 40, E.p.z + 80), VV(E.p.x, heightAt(E.p.x, E.p.z) + 15, E.p.z)] },
      { cine: true, dur: 9, subs: [[0, 'Ein riesiger Meteorit rast herab …'], [3, 'Er schlägt ein – und reißt einen uralten Tempel aus der Erde!']],
        enter(E) { evMeteor(E.p.x, E.p.z, true); },
        update(E, dt, t) { const y0 = heightAt(E.p.x, E.p.z);
          if (t > 2.6 && !E.data.temple) { const g = new THREE.Group(); const cr = new THREE.Mesh(new THREE.RingGeometry(9, 18, 32), new THREE.MeshBasicMaterial({ color: 0x2a1a14, side: THREE.DoubleSide })); cr.rotation.x = -Math.PI / 2; cr.position.y = 0.15; g.add(cr);
            const st = lam(0x6a5a50, 0x401000); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 7, 8), st); c.position.set((i % 3 - 1) * 4, 3.5, (i < 3 ? -1 : 1) * 3); g.add(c); }
            const rf = new THREE.Mesh(new THREE.BoxGeometry(11, 1, 8), st); rf.position.y = 7.4; g.add(rf); const glow = new THREE.Mesh(new THREE.BoxGeometry(7, 5.5, 5), new THREE.MeshBasicMaterial({ color: 0x1a0604 })); glow.position.y = 3; g.add(glow);
            g.position.set(E.p.x, y0 - 9, E.p.z); evMesh(g); E.data.temple = g; }
          if (E.data.temple) E.data.temple.position.y = Math.min(y0, E.data.temple.position.y + dt * 4); },
        cam: (E) => [VV(E.p.x + 32, heightAt(E.p.x, E.p.z) + 18, E.p.z + 32), VV(E.p.x, heightAt(E.p.x, E.p.z) + 4, E.p.z)] },
      { hudStart: '☄ Kämpf dich durch den Feuerregen zum Krater (Karte)!',
        enter(E) { E.marks.push({ x: E.p.x, z: E.p.z, label: 'Krater' }); E.data.phase = 'reach'; },
        update(E, dt, t) { const P = player.pos;
          if (E.data.phase === 'reach') { evStrikeRain(E, dt, 1.7, 22, 0xff6a20, 2); E.data.mt = (E.data.mt || 0) - dt; if (E.data.mt <= 0) { E.data.mt = 0.8; evMeteor(P.x + rr(-60, 60), P.z + rr(-60, 60)); }
            evHud('☄ Erreiche den Krater: ' + Math.round(Math.hypot(P.x - E.p.x, P.z - E.p.z)) + ' m');
            if (Math.hypot(P.x - E.p.x, P.z - E.p.z) < 22) { E.data.phase = 'fight'; E.marks = []; E.data.boss = evBoss('gigant', E.p.x + 6, E.p.z + 10, { name: 'Wächter des Sterns', hp: 2400, dmg: 30, money: [400, 400] }, 1.15); banner('Wächter des Sterns', 'Ein Riese aus Sternenstein stellt sich dir entgegen!'); } }
          else { const b = E.data.boss; evHud('⚔ Besiege den Wächter des Sterns: ' + Math.max(0, Math.round(b.hp / b.maxHp * 100)) + ' %'); return b.dead; } } },
      { cine: true, dur: 11, subs: [[0, 'Der Wächter zerfällt zu Staub …'], [3, 'Tief im Tempel öffnen sich zwei glühende Augen.'], [7, 'Ein Brüllen hallt durch ganz Griechenland – die alten Monster erwachen!']],
        enter(E) { const g = new THREE.Group(); for (const s of [-1, 1]) { const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd020 })); e2.position.set(s * 1.1, 0, 0); g.add(e2); } g.position.set(E.p.x, heightAt(E.p.x, E.p.z) + 3.4, E.p.z + 2.6); g.scale.setScalar(0.01); evMesh(g); E.data.eyes = g; },
        update(E, dt, t) { E.data.eyes.scale.setScalar(t > 3 ? Math.min(1, (t - 3) / 1.2) : 0.01); if (t > 6.5) camShake = Math.max(camShake, 0.8); },
        cam: (E, t) => { const y = heightAt(E.p.x, E.p.z); return t < 3 ? [VV(E.p.x + 18, y + 9, E.p.z + 22), VV(E.p.x, y + 3, E.p.z)] : [VV(E.p.x + 1, y + 3.4, E.p.z + 11 - Math.min(3, t - 3)), VV(E.p.x, y + 3.4, E.p.z + 2.6)]; } },
    ] },
  // ---------------- 5: Die Rückkehr der Monster ----------------
  5: { name: 'Die Rückkehr der Monster', tagline: 'Ein Riesenzyklop greift Athen an!', money: 5500, pos: () => ({ x: -110, z: -140 }), after: 'Nächstes Event: Zeus’ Urteil',
    steps: [
      { cine: true, dur: 11, subs: [[0, 'In ganz Griechenland kriechen Ungeheuer aus Höhlen und Meeren …'], [4, 'Ein riesiger Zyklop marschiert auf Athen zu!'], [7.5, 'Brontes, der größte aller Zyklopen – er will die Hauptstadt zertrampeln!']],
        enter(E) { const G2 = evGiant({ skin: 0x9a8a6a, tunic: 0x5a4a3a, pants: 0x4a3a2a, hair: 0x3a2a1a, cyclops: true, beard: true, weapon: 'club' }, 9); G2.root.position.set(-320, heightAt(-320, -140), -140); G2.root.rotation.y = Math.PI / 2; E.data.g = G2; },
        update(E, dt, t) { const G2 = E.data.g, x = lerp(-320, -170, Math.min(1, t / 11)); G2.root.position.set(x, heightAt(x, -140), -140); animateHumanoid(G2, 5, dt, {}); if (Math.sin(t * 5) > 0.97) camShake = Math.max(camShake, 0.5); },
        cam: (E, t) => { const r = E.data.g.root.position; return t < 4 ? [VV(10, 40, -40), VV(-250, 40, -140)] : [VV(r.x + 55, r.y + 14, r.z + 45), VV(r.x, r.y + 12, r.z)]; } },
      { hudStart: '⚔ Besiege Brontes, bevor er Athen erreicht!',
        enter(E) { scene.remove(E.data.g.root); const z = -140; E.data.boss = evBoss('zyklop', -150, z, { name: 'Brontes, der Riesenzyklop', hp: 3200, dmg: 34, hitR: 3.4, top: 13, range: 6.5, money: [600, 600] }, 2.6);
          for (const [t2, n] of [['zyklop', 2], ['wolf', 4], ['satyr', 2]]) for (let k = 0; k < n; k++) evSpawn(t2, -140 + rr(-25, 25), z + rr(-20, 20)); E.marks.push({ x: -150, z, label: 'Brontes' }); },
        update(E) { const b = E.data.boss; E.marks[0] && (E.marks[0].x = b.x, E.marks[0].z = b.z); evHud('👁 Brontes: ' + Math.max(0, Math.round(b.hp / b.maxHp * 100)) + ' %  ·  weitere Monster: ' + evFoesAlive(E, e => e !== b)); return b.dead; } },
      { cine: true, dur: 10, subs: [[0, 'Brontes stürzt zu Boden – Athen ist gerettet!'], [3.5, 'Doch plötzlich verdunkelt sich der Himmel …'], [6.5, '»GENUG!« – die Stimme des Zeus donnert über ganz Griechenland.']],
        update(E, dt, t) { if (t > 3.5) evTint(Math.min(0.55, (t - 3.5) * 0.2)); if (t > 6) evLightning(E, dt, 0, -60, 120, 0.4); if (t > 6.5) camShake = Math.max(camShake, 0.6); },
        cam: (E, t) => [VV(20, 30, -60), VV(-150, 120 + t * 4, -600)] },
    ] },
  // ---------------- 6: Zeus' Urteil ----------------
  6: { name: 'Zeus’ Urteil', tagline: 'Zeus erscheint über dem Olymp – besteh seine Prüfung!', money: 6000, pos: () => invField(), after: 'Nächstes Event: Der Krieg um den Olymp',
    steps: [
      { cine: true, dur: 12, subs: [[0, 'Der Himmel über dem Olymp wird schwarz …'], [3, 'Zeus erscheint – größer als die Berge!'], [7, '»Ihr Menschen seid eine Gefahr für die Götter geworden. Besteht mein Urteil – oder vergeht!«']],
        enter(E) { const O = LOCS.olymp, Z2 = evGiant({ skin: 0xe8d0b0, tunic: 0xf4f0e6, beard: true, beardCol: 0xf0f0f0, hair: 0xf0f0f0, wreath: true, eyes: 0x9ad0ff, glow: 0x30304a, weapon: 'keraunos' }, 70); Z2.root.position.set(O.x, heightAt(O.x, O.z) - 90, O.z + 40); Z2.root.rotation.y = Math.PI; E.data.z = Z2; },
        update(E, dt, t) { evTint(Math.min(0.6, t * 0.15)); const O = LOCS.olymp; E.data.z.root.position.y = lerp(heightAt(O.x, O.z) - 90, heightAt(O.x, O.z) - 20, Math.min(1, t / 5)); E.data.z.armR.rotation.x = -2.6; evLightning(E, dt, E.p.x, E.p.z, 120, 0.5); },
        cam: (E) => { const F = E.p, O = LOCS.olymp; return [VV(F.x, heightAt(F.x, F.z) + 12, F.z - 40), VV(O.x, heightAt(O.x, O.z) + 60, O.z)]; } },
      { hudStart: '⚡ Überlebe das Urteil des Zeus – weich den Blitzen aus!',
        update(E, dt, t) { const left = 60 - t; evStrikeRain(E, dt, Math.max(0.45, 1.3 - t * 0.015), 22, 0x9ad0ff, 3); evLightning(E, dt, player.pos.x, player.pos.z, 60, 1.2); evHud('⚡ Überlebe das Urteil des Zeus: ' + Math.max(0, Math.ceil(left)) + ' s'); return left <= 0; } },
      { cine: true, dur: 11, subs: [[0, 'Zeus senkt die Hand. »Ihr habt bestanden …«'], [4, 'Doch am Horizont im Norden marschiert eine dunkle Armee auf den Olymp zu!'], [8, 'Selbst die Götter sind in Gefahr …']],
        enter(E) { E.data.dark = evCrowd('dunkel', 1500, 60, E.p.x, E.p.z - 330, 0, 4); },
        update(E, dt, t) { evTint(Math.max(0, 0.6 - t * 0.08)); E.data.dark.az += dt * 4; E.data.z.armR.rotation.x = lerp(E.data.z.armR.rotation.x, -0.2, dt * 2); },
        cam: (E, t) => t < 4 ? [VV(E.p.x, heightAt(E.p.x, E.p.z) + 12, E.p.z - 40), VV(LOCS.olymp.x, heightAt(LOCS.olymp.x, LOCS.olymp.z) + 60, LOCS.olymp.z)] : [VV(E.p.x + 30, heightAt(E.p.x, E.p.z) + 30, E.p.z - 150), VV(E.p.x, heightAt(E.p.x, E.p.z - 300), E.p.z - 300)] },
    ] },
  // ---------------- 7: Der Krieg um den Olymp ----------------
  7: { name: 'Der Krieg um den Olymp', tagline: 'Eine dunkle Armee greift den Olymp an!', money: 7000, pos: () => invField(), after: 'Nächstes Event: Das Ende der Götter',
    steps: [
      { cine: true, dur: 12, subs: [[0, 'Die dunkle Armee erreicht den Fuß des Olymp!'], [4, 'Die Götter steigen herab: Zeus und Athene ziehen in den Krieg!'], [8.5, 'Kämpfe an ihrer Seite – besiege die dunklen Champions!']],
        enter(E) { const F = E.p; E.data.dark = evCrowd('dunkel', 2500, 70, F.x, F.z - 130, 0, 5);
          E.data.al = [evCrowd('athen', 600, 30, F.x - 30, F.z + 8, Math.PI, 7), evCrowd('sparta', 600, 30, F.x + 30, F.z + 8, Math.PI, 7)];
          E.data.zeus = evGiant({ skin: 0xe8d0b0, tunic: 0xf4f0e6, beard: true, beardCol: 0xf0f0f0, hair: 0xf0f0f0, wreath: true, eyes: 0x9ad0ff, glow: 0x30304a, weapon: 'keraunos' }, 18); E.data.zeus.root.position.set(F.x - 45, heightAt(F.x - 45, F.z + 40), F.z + 40); E.data.zeus.root.rotation.y = Math.PI;
          E.data.ath = evGiant({ skin: 0xe0c0a0, tunic: 0xd8d8e8, armor: 0xc8c8d8, helmet: true, helmetCol: 0xe8c46a, crest: 0x1c3a7a, shield: true, shieldCol: 0xe8c46a, shieldEmblem: 0x1c3a7a, weapon: 'spear' }, 16); E.data.ath.root.position.set(F.x + 45, heightAt(F.x + 45, F.z + 40), F.z + 40); E.data.ath.root.rotation.y = Math.PI;
          player.pos.set(F.x, heightAt(F.x, F.z) + 0.3, F.z); player.yaw = Math.PI; camYaw = 0; camPitch = 0.3; },
        update(E, dt, t) { E.data.dark.az = Math.min(E.data.dark.az + dt * 6, E.p.z - 22); for (const C of E.data.al) C.az = Math.max(C.az - dt * 4, E.p.z - 18); },
        cam: (E, t) => { const F = E.p, y = heightAt(F.x, F.z); return t < 4 ? [VV(F.x + 60, y + 45, F.z - 40), VV(F.x, y, F.z - 100)] : t < 8.5 ? [VV(F.x, y + 20, F.z + 110), VV(F.x, y + 25, F.z + 40)] : [VV(F.x + 20, y + 14, F.z + 30), VV(F.x, y + 4, F.z - 20)]; } },
      { hudStart: '⚔ Besiege die dunklen Champions!',
        enter(E) { E.data.kills = 0; E.data.wave = 0; for (const C of [E.data.dark, ...E.data.al]) C.mode = 'fight'; E.data.dark.az = E.p.z - 26; for (const C of E.data.al) C.az = E.p.z - 22; },
        update(E, dt, t) { const P = player.pos; const champs = E.foes.filter(e => e.champ);
          if (!champs.some(e => !e.dead) && E.data.wave < 2) { E.data.wave++; for (let k = 0; k < 3; k++) { const e = evSpawn('soldat', P.x + rr(-12, 12), P.z - 16 + rr(-6, 6), { name: 'Dunkler Champion', hp: 320, dmg: 18, col: 0x2a1a3a, money: [40, 60] }); e.champ = true; } }
          const dead = E.foes.filter(e => e.champ && e.dead).length; for (const G2 of [E.data.zeus, E.data.ath]) { G2.armR.rotation.x = -1.4 + Math.sin(t * 2.5) * 0.9; }
          evLightning(E, dt, E.p.x, E.p.z - 40, 40, 1.1); evHud('⚔ Dunkle Champions besiegt: ' + dead + ' / 6'); return dead >= 6; } },
      { cine: true, dur: 13, subs: [[0, 'Aus den Schatten tritt eine riesige Gestalt …'], [3.5, 'Ein schwarzer Blitz trifft Zeus – der Göttervater stürzt!'], [7, 'Das goldene Symbol wird ihm entrissen …'], [10, '»Mit diesem Symbol gehört mir die Welt!« – Erebos, der Schattenkönig, verschwindet.']],
        enter(E) { const F = E.p, EB = evGiant({ skin: 0x1a1420, tunic: 0x0e0a14, armor: 0x1a1424, eyes: 0xb060ff, cape: 0x2a0a3a, helmet: true, helmetCol: 0x0e0a14, crest: 0x6a2a9a, glow: 0x200830, weapon: 'sigilblade' }, 22); EB.root.position.set(F.x + 10, heightAt(F.x + 10, F.z - 110), F.z - 110); E.data.eb = EB; E.data.sig = makeSigil(); E.objs.push(E.data.sig); },
        update(E, dt, t) { const Z2 = E.data.zeus.root, EB = E.data.eb.root, sg = E.data.sig;
          if (t > 3.5 && !E.data.beam) { E.data.beam = evBeam(VV(EB.position.x, EB.position.y + 34, EB.position.z), VV(Z2.position.x, Z2.position.y + 22, Z2.position.z), 0x9a30ff); flash = 1; camShake = 1; sfx('zap'); }
          if (E.data.beam) E.data.beam.material.opacity = Math.max(0, 0.75 - (t - 3.5) * 0.4);
          if (t > 4) { Z2.rotation.x = Math.max(-0.5, Z2.rotation.x - dt * 0.6); Z2.position.y = lerp(Z2.position.y, heightAt(Z2.position.x, Z2.position.z) - 4, dt); }
          const k = Math.max(0, Math.min(1, (t - 7) / 3)); sg.position.set(lerp(Z2.position.x, EB.position.x + 12, k), lerp(Z2.position.y + 40, EB.position.y + 26, k), lerp(Z2.position.z, EB.position.z, k)); sg.scale.setScalar(t > 6.5 ? 0.6 : 0.01); sg.quaternion.copy(camera.quaternion);
          if (k > 0.5) sg.children.forEach(m => m.material.color && m.material.color.lerp(new THREE.Color(0x3a1060), dt * 2));
          if (t > 10.5) { const f = Math.max(0.01, 1 - (t - 10.5) / 2); EB.scale.setScalar(22 * f); sg.scale.setScalar(0.6 * f); } },
        cam: (E, t) => { const F = E.p, y = heightAt(F.x, F.z); return t < 7 ? [VV(F.x - 10, y + 40, F.z + 110), VV(F.x - 15, y + 30, F.z - 40)] : [VV(F.x + 70, y + 35, F.z - 10), VV(F.x + 5, y + 35, F.z - 70)]; } },
    ] },
  // ---------------- 8: Das Ende der Götter ----------------
  8: { name: 'Das Ende der Götter', tagline: 'Der Schattenkönig kehrt zurück – ganz Griechenland kämpft!', money: 10000, pos: () => invField(), after: 'Die Geschichte der Live-Events ist zu Ende – danke, Held!',
    steps: [
      { cine: true, dur: 12, subs: [[0, 'Der Himmel brennt. Erebos, der Schattenkönig, kehrt zurück!'], [4, 'In seiner Hand: das gestohlene goldene Symbol – schwarz vor dunkler Macht.'], [8, 'Ganz Griechenland kämpft gemeinsam – Troja, Athen, Sparta und du!']],
        enter(E) { const F = E.p; evTint(0.4, 'rgba(60,8,20,1)');
          const EB = evGiant({ skin: 0x1a1420, tunic: 0x0e0a14, armor: 0x1a1424, eyes: 0xb060ff, cape: 0x2a0a3a, helmet: true, helmetCol: 0x0e0a14, crest: 0x6a2a9a, glow: 0x200830, weapon: 'sigilblade' }, 22); EB.root.position.set(F.x + 30, heightAt(F.x + 30, F.z - 90), F.z - 90); E.data.eb = EB;
          const sg = makeSigil(); E.objs.push(sg); sg.children.forEach(m => m.material.color && m.material.color.setHex(0x3a1060)); E.data.sig = sg;
          E.data.dark = evCrowd('dunkel', 1500, 60, F.x, F.z - 60, 0, 5);
          E.data.al = [evCrowd('troja', 600, 30, F.x - 50, F.z + 20, Math.PI, 7), evCrowd('athen', 600, 30, F.x, F.z + 24, Math.PI, 7), evCrowd('sparta', 600, 30, F.x + 50, F.z + 20, Math.PI, 7)];
          player.pos.set(F.x, heightAt(F.x, F.z) + 0.3, F.z); player.yaw = Math.PI; camYaw = 0; camPitch = 0.3; },
        update(E, dt, t) { const EB = E.data.eb.root, sg = E.data.sig; sg.position.set(EB.position.x + 14, EB.position.y + 30, EB.position.z); sg.scale.setScalar(0.7); sg.quaternion.copy(camera.quaternion); evLightning(E, dt, E.p.x, E.p.z - 60, 80, 0.6); },
        cam: (E, t) => { const F = E.p, y = heightAt(F.x, F.z); return t < 8 ? [VV(F.x - 40, y + 25, F.z + 50), VV(F.x + 30, y + 30, F.z - 90)] : [VV(F.x + 70, y + 40, F.z + 60), VV(F.x, y, F.z - 10)]; } },
      { hudStart: '⚔ Besiege Erebos, den Schattenkönig!',
        enter(E) { const F = E.p; scene.remove(E.data.eb.root);
          E.data.boss = evBoss('gigant', F.x + 10, F.z - 30, { name: 'Erebos, der Schattenkönig', hp: 6500, dmg: 40, hitR: 2.6, top: 11, range: 6, money: [1500, 1500] }, 1, { skin: 0x1a1420, tunic: 0x0e0a14, armor: 0x1a1424, eyes: 0xb060ff, cape: 0x2a0a3a, helmet: true, helmetCol: 0x0e0a14, crest: 0x6a2a9a, glow: 0x200830, weapon: 'sigilblade', scale: 3.8 });
          for (const C of [E.data.dark, ...E.data.al]) C.mode = 'fight'; E.data.dark.az = F.z - 46; for (const C of E.data.al) C.az = F.z - 42; E.data.al.forEach((C, i) => { C.ax = F.x + (i - 1) * 50; }); E.data.dark.ax = F.x; },
        update(E, dt, t) { const b = E.data.boss, sg = E.data.sig; sg.position.set(b.x, b.y + 16, b.z); sg.quaternion.copy(camera.quaternion);
          E.data.st = (E.data.st || 3) - dt; if (E.data.st <= 0) { E.data.st = 3.2; for (let k = 0; k < 3; k++) evStrike(player.pos.x + rr(-6, 6), player.pos.z + rr(-6, 6), 26, 0xa040ff); }
          if (!E.data.half && b.hp < b.maxHp / 2) { E.data.half = true; banner('Erebos rasend vor Wut!', 'Schattenwesen eilen ihm zu Hilfe!'); for (let k = 0; k < 4; k++) evSpawn('schatten', b.x + rr(-12, 12), b.z + rr(-12, 12)); }
          evHud('🌑 Erebos: ' + Math.max(0, Math.round(b.hp / b.maxHp * 100)) + ' %'); return b.dead; } },
      { cine: true, dur: 17, subs: [[0, 'Erebos taumelt – das Symbol entgleitet ihm!'], [3, 'Du faltest die Hände …'], [6, 'Das Symbol leuchtet wieder golden – sein Licht gehört dir!'], [9.5, 'Die Schatten zerfallen. Zeus erhebt sich – der Olymp ist gerettet.'], [13, 'Das Schicksal Griechenlands ist entschieden: Die Götter leben – dank dir!']],
        enter(E) { E.clear = { x: player.pos.x, z: player.pos.z, r: 9 }; for (const e of E.foes) if (!e.dead) killEnemy(e); const O = LOCS.olymp; E.data.zeus = evGiant({ skin: 0xe8d0b0, tunic: 0xf4f0e6, beard: true, beardCol: 0xf0f0f0, hair: 0xf0f0f0, wreath: true, eyes: 0x9ad0ff, glow: 0x30304a, weapon: 'keraunos' }, 60); E.data.zeus.root.position.set(O.x, heightAt(O.x, O.z) - 110, O.z + 40); E.data.zeus.root.rotation.y = Math.PI; },
        update(E, dt, t) { const P = player.pos, sg = E.data.sig, k = Math.min(1, t / 3);
          sg.position.set(lerp(sg.position.x, P.x, dt * 1.5), lerp(sg.position.y, P.y + 9, dt * 1.5), lerp(sg.position.z, P.z - 5, dt * 1.5)); sg.quaternion.copy(camera.quaternion);
          if (t > 3) { const c = Math.min(1, (t - 3) / 0.8); hero.armL.rotation.x = -1.45 * c; hero.armR.rotation.x = -1.45 * c; hero.armL.rotation.z = 0.55 * c; hero.armR.rotation.z = -0.55 * c; }
          if (t > 6) { if (!E.data.gold) { E.data.gold = true; flash = 1; camShake = 1; sfx('zap'); } sg.children.forEach(m => m.material.color && m.material.color.lerp(new THREE.Color(m.material.transparent ? 0xffb020 : 0xffd34a), dt * 3)); sg.scale.setScalar(Math.min(1, 0.35 + (t - 6) * 0.3)); evTint(Math.max(0, 0.4 - (t - 6) * 0.15)); }
          if (t > 7) for (let i = 0; i < E.data.dark.n; i++) if (E.data.dark.fallAt[i] < (t - 7) / 2.5) E.data.dark.fall[i] = Math.min(1, E.data.dark.fall[i] + dt * 3);
          if (t > 9) { const O = LOCS.olymp; E.data.zeus.root.position.y = lerp(E.data.zeus.root.position.y, heightAt(O.x, O.z) - 20, dt); E.data.zeus.armR.rotation.x = -2.6; for (const C of E.data.al) C.mode = 'cheer'; } },
        cam: (E, t) => { const P = player.pos; return t < 6 ? [VV(P.x + 4.5, P.y + 2.2, P.z - 2), VV(P.x, P.y + 1.6, P.z)] : t < 9.5 ? [VV(P.x - 18, P.y + 8, P.z + 22), VV(P.x, P.y + 9, P.z - 5)] : [VV(P.x + 30, P.y + 30, P.z + 70), VV(LOCS.olymp.x, heightAt(LOCS.olymp.x, LOCS.olymp.z) + 70, LOCS.olymp.z)]; } },
    ] },
};
const EVENT_ORDER = [1, 2, 3, 4, 5, 6, 7, 8];
function evPos(id) { return id === 1 ? invField() : EVENT_DEFS[id].pos(); }
function evDoneFor(id) { return id === 1 ? S.invDone === LIVE.at : (S.evDone || {})[id] === LIVE.at; }
function startLiveEvent(id, test) { if (id === 1) invStart(test); else evStart(id, test); }

// ---------- Secret: Ahmed, der Zeitreisende, auf dem Hügel nordwestlich von Ephesos ----------
function buildTimeTraveler() {
  const L = LOCS.ephesos; if (!L) return;
  let x = L.x - 49, z = L.z - 95;
  for (let k = 0; k < 12 && heightAt(x, z) < 1.5; k++) { x += 3; z += 4; }
  const n = addNPC('Ahmed, der Zeitreisende', x, z, { skin: 0xd0a07a, tunic: 0x1c1c20, pants: 0x1c1c20, belt: 0x111111, hair: 0x1a120c, cape: null }, function () {
    const first = !S.timeTraveler;
    if (first) { S.timeTraveler = true; banner('Secret entdeckt!', 'Ahmed – ein Zeitreisender aus der Zukunft'); sfx('quest'); save(); }
    const who = this.name.split(',')[0];
    talk([
      { who, text: 'Ayo, Bro! Endlich mal einer, der normal aussieht … nee warte, du hast ja so ’nen Rock an. Digga.' },
      { who, text: 'Ich schwör, ich bin zeitgereist. War in so ’nem Escape Room, hab auf ’nen komischen goldenen Knopf gedrückt – und zack: Antike. Komplett lost, Bruder.' },
      { who, text: 'Hier gibt’s kein WLAN, keine Steckdosen, nicht mal Pommes. Mein Handy hat noch 2 %. Das ist so cringe, ich schwör.' },
      { who, text: 'Aber euer Zeus ist lowkey mein Lieblings-Influencer. Der Typ schießt einfach Blitze. Sheesh! 🔥', opts: [
        { label: 'Woher kommst du genau?', fn: () => talk([{ who, text: 'Aus dem Jahr 2026, Bro. Da gibt’s Autos, Handys, Döner und Shorts auf TikTok. Ihr habt … Ziegen. Respekt trotzdem, ehrlich.' }]) },
        { label: 'Was ist ein Handy?', fn: () => talk([{ who, text: 'Digga … das ist so ein Stein, der leuchtet und in dem alle Menschen der Welt drin sind. Und Katzenvideos. Erklär ich dir ein andermal, okay?' }]) },
        { label: 'Kann ich dir helfen?', fn: () => { if (!S.ttGift) { S.ttGift = true; player.hp = player.maxHp; player.stamina = 100; player.potions += 3; save(); talk([{ who, text: 'Wenn du ’ne Zeitmaschine findest, sag Bescheid! Hier, nimm meinen letzten Energy-Drink – Ehrenmann-Move. (Volle Gesundheit und 3 × Ambrosia)' }]); } else talk([{ who, text: 'Du hast mir schon geholfen, Bro. Einfach mit mir chillen reicht. No cap.' }]); } },
        { label: 'Tschüss!', fn: () => talk([{ who, text: 'Bleib cremig, Bro! Und wenn du ’nen goldenen Knopf siehst – NICHT drücken. 😤' }]) }] }]);
  });
  // Jogginganzug mit Streifen, Cap, Goldkette und Bauchtasche
  const H = n.h, blk = lam(0x111114), wht = lam(0xf0f0f0), gold = lam(0xffd040, 0x5a4000);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.09, 12), blk); cap.position.set(0, 0.19, 0); H.head.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.018, 0.14), blk); brim.position.set(0, 0.15, 0.15); H.head.add(brim);
  const logo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.01), wht); logo.position.set(0, 0.2, 0.135); H.head.add(logo);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 16), gold); chain.position.set(0, 1.42, 0.1); chain.rotation.x = 1.15; H.root.add(chain);
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), lam(0x2a2a30)); bag.position.set(0.04, 1.18, 0.2); bag.rotation.z = -0.35; H.root.add(bag);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.6, 0.02), lam(0x2a2a30)); strap.position.set(0, 1.3, 0.17); strap.rotation.z = 0.75; H.root.add(strap);
  for (const [leg, sx] of [[H.legL, 1], [H.legR, -1]]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.02), wht); st.position.set(sx * 0.085, -0.22, 0); leg.add(st); }
}
function buildSecretPlaces() {
  buildTimeTraveler();
  const mk = (d, spot) => { if (!spot) return; d.at = spot; d.hidden = true; buildDungeonInterior(d); buildHiddenEntrance(d); };
  // Mondtempel der Selene – nur nachts geöffnet
  const moon = { key: 'mondtempel', name: 'Mondtempel der Selene', sub: 'Nur im Mondlicht öffnen sich seine Tore', theme: 'moon', rooms: 3, enemies: ['schatten', 'harpyie'], boss: 'dryade', bossOver: { name: 'Hüterin des Mondes', hp: 900, dmg: 22, boss: true, money: [260, 260] }, reward: 'mondbogen', req: () => isNight(), reqMsg: 'Die silbernen Tore sind fest verschlossen. Sie öffnen sich nur nachts (20 bis 5 Uhr).' };
  const msp = findSecretSpot(22.5, 38.55, 160, 45);
  if (msp) { moon.at = msp; buildDungeonInterior(moon); buildEntrance(moon); }
  // Riesige Schatzkammer des Atreus – versteckter Eingang bei Mykene
  mk({ key: 'schatzkammer', name: 'Schatzkammer des Atreus', sub: 'Gold, so weit das Auge reicht – und ihr Wächter', theme: 'gold', rooms: 5, enemies: ['guard', 'skelett'], boss: 'talos', bossOver: { name: 'Wächter der Schatzkammer', hp: 1700, boss: true, money: [500, 500] }, reward: 'herakleskeule', vault: true }, findSecretSpot(22.75, 37.73, 120, 8));
  // Unterirdische Stadt – eine verborgene Zivilisation
  mk({ key: 'unterstadt', name: 'Hypogaia, die Stadt unter der Erde', sub: 'Eine verborgene Zivilisation', theme: 'city', rooms: 4, enemies: [], peaceful: true }, findSecretSpot(22.2, 37.65, 150, 25));
  // Assassinen-Gilde – Geheimgang bei Athen
  mk({ key: 'gilde', name: 'Versteck der Schattengilde', sub: 'Hier werden geheime Aufträge vergeben', theme: 'guild', rooms: 2, enemies: [], peaceful: true }, findSecretSpot(23.80, 38.06, 90, 4));
  const U = DUNGEONS.find(d => d.key === 'unterstadt'), Gd = DUNGEONS.find(d => d.key === 'gilde'), V = DUNGEONS.find(d => d.key === 'schatzkammer');
  if (U) {
    const F = new Frame(0, 0, 0, U.O.y), wl = lam(0x8a7a60), rf = lam(0x5a4a3a);
    U.R.forEach((r, i) => { if (i === 0) return; for (let k = 0; k < 4; k++) { const hx = r.x + (k % 2 ? 1 : -1) * (r.W / 2 - 4), hz = r.z + (k < 2 ? -1 : 1) * (r.L / 4); F.box(wl, hx, 0, hz, 4.5, 3.6, 4.5, true); F.put(G.prism, rf, hx, 3.6, hz, 0, Math.PI / 2, 0, 5, 1.2, 5); F.box(lam(0x1a1410), hx + (k % 2 ? -2.26 : 2.26), 0, hz, 0.05, 2.2, 1.2); } const cr = new THREE.Mesh(G.sphere, lam(0x90e0ff, 0x4090c0)); cr.position.set(r.x, U.O.y + r.H - 1.5, r.z); cr.scale.setScalar(1.6); scene.add(cr); fires.push(cr); });
    const look = (c) => ({ skin: 0xd8c8b8, tunic: c, pants: 0x3a3a4a, hair: 0xe8e8f0, eyes: 0x90e0ff });
    const r1 = U.R[1], r2 = U.R[2], r3 = U.R[3];
    addNPC('Ältester Kryptos', r1.x, r1.z, Object.assign(look(0x4a5a7a), { beard: true, weapon: 'staff', cape: 0x2a3a5a }), function () { talk([{ who: this.name, text: 'Willkommen in Hypogaia, Wanderer von oben. Vor tausend Jahren flohen unsere Ahnen vor dem Zorn der Titanen unter die Erde. Seither leben wir im Licht der Kristalle. Erzähle niemandem von uns!' }]); });
    addNPC('Kristallhändlerin Lampra', r2.x - 3, r2.z, look(0x6a4a7a), function () { talk([{ who: this.name, text: 'Wir handeln mit Dingen, die es oben nicht gibt.', opts: [
      { label: 'Leuchtende Ambrosia ×5 (60 Drachmen)', fn: () => { if (spend(60)) { player.potions += 5; toast('+5 Ambrosia', 'gold'); } } },
      { label: 'Kristall der Stärke: +5 Schaden (400 Drachmen)', fn: () => { if (S.crystal) { toast('Du hast schon einen.'); return; } if (spend(400)) { S.crystal = true; player.dmg += 5; banner('Kristall der Stärke', '+5 Schaden für immer.'); save(); } } },
      { label: 'Auf Wiedersehen', fn: () => { } }] }]); });
    addNPC('Heilerin Phota', r3.x + 3, r3.z, look(0x3a6a5a), function () { player.hp = player.maxHp; player.stamina = 100; for (const a of allies) a.hp = a.maxHp; talk([{ who: this.name, text: 'Das Wasser der Tiefe heilt jede Wunde. Du bist wieder bei voller Kraft.' }]); sfx('drink'); });
    for (let i = 0; i < 5; i++) { const r = U.R[1 + (i % 3)]; addNPC(pick(['Bürger', 'Bürgerin']) + ' von Hypogaia', r.x + rr(-6, 6), r.z + rr(-6, 6), look(pick([0x4a5a7a, 0x5a4a6a, 0x3a5a5a])), function () { talk([{ who: this.name, text: pick(['Ist es wahr, dass oben eine riesige Lampe am Himmel hängt?', 'Unsere Kristalle wachsen nur, wenn man ihnen Lieder singt.', 'Die Wachen sagen, oben gibt es Wesen namens „Ziegen“. Unheimlich!', 'Wir essen Pilze. Viele, viele Pilze.']) }]); }, 4); }
  }
  if (Gd) { const r = Gd.R[1]; addNPC('Meisterin der Schatten', r.x, r.z + 4, { skin: 0xc8a080, tunic: 0x1a1a1e, pants: 0x101014, veil: 0x111111, cape: 0x3a0a0a, weapon: 'dagger', eyes: 0xff5050 }, talkGuild); for (let i = 0; i < 3; i++) addNPC('Schattenläufer', r.x + rr(-6, 6), r.z + rr(-6, 6), { tunic: 0x1a1a1e, pants: 0x101014, veil: 0x2a0a0a, weapon: 'dagger' }, function () { talk([{ who: this.name, text: pick(['…', 'Sprich mit der Meisterin.', 'Wir sind überall. Und nirgends.']) }]); }, 3); }
  if (V) V.R.forEach((r, i) => { if (i === 0 || r.boss) return; for (const s of [-1, 1]) addChest(r.x + s * (r.W / 2 - 3), V.O.y, r.z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 2); const F = new Frame(0, 0, 0, V.O.y); for (let k = 0; k < 6; k++) F.put(G.cyl, lam(0xe8c46a, 0x3a2a00), r.x + rr(-r.W / 3, r.W / 3), 0.2 + k * 0.05, r.z + rr(-r.L / 3, r.L / 3), 0, 0, 0, rr(0.8, 1.6), 0.4, rr(0.8, 1.6)); });
  finalizeStatic();
}
THEMES.house = { wall: 0xd8c4a0, floor: 0x8a6a48, col: 0xe8dcc0, fire: 0xffa040, light: 0xffd8a0, H: 5.5, pool: 0x4a8aa0 };
THEMES.storm = { wall: 0x2a2e3a, floor: 0x22252e, col: 0x4a5060, fire: 0x9ad0ff, light: 0xa8ccff, H: 10, pool: 0x3a6aff };
const ZEUS_ALTARS = [
  { name: 'Altar von Dodona', x: LOCS.dodona.x + 12, z: LOCS.dodona.z - 6 },
  { name: 'Altar auf dem Lykaion', x: ll(22.0, 37.45)[0], z: ll(22.0, 37.45)[1] },
  { name: 'Altar im Ida-Gebirge', x: ll(24.77, 35.25)[0], z: ll(24.77, 35.25)[1] },
];
const ZEUS_STEPS = [
  () => 'Sprich mit Hermes beim Zeustempel in Olympia.',
  () => 'Gewinne bei den Olympischen Spielen alle 5 Goldmedaillen (' + OLY_EVENTS.filter(e => S.olympia[e.id] === 3).length + '/5).',
  () => 'Besiege die 3 Giganten am Fuß des Olymp (' + (S.zeusKills || 0) + '/3).',
  () => 'Entzünde die drei Altäre des Zeus: Dodona, Lykaion und Ida (' + (S.altars || []).length + '/3).',
  () => 'Kehre zum Schrein des Zeus auf dem Gipfel des Olymp zurück.',
  () => 'Letzte Prüfung: Besiege Typhon im Gipfel der Stürme (Eingang am Hang des Olymp). Sehr schwer!',
  () => 'Du bist Champion des Zeus! (U: Blitzadler · V: Blitz werfen)',
];
let hermesNPC = null;
function buildZeusQuest() {
  const L = LOCS.olympia, sp = findSpotNear(L, 18, 45, 2.5) || [L.x - 14, L.z - 12];
  hermesNPC = addNPC('Hermes, der Götterbote', sp[0], sp[1], { tunic: 0xf2ecdc, pants: 0xe8e0cc, helmet: true, helmetCol: 0xe8c46a, crest: 0xffffff, cape: 0xe8c46a, weapon: 'staff', skin: 0xe0b08a }, talkHermes);
  ZEUS_ALTARS.forEach((A, i) => {
    let x = A.x, z = A.z;
    for (let k = 0; k < 200 && heightAt(x, z) < 3; k++) { x = A.x + rr(-60, 60); z = A.z + rr(-60, 60); }
    A.x = x; A.z = z; reserve(x, z, 4);
    const f = new Frame(x, z, 0);
    f.box(M.marble2, 0, -1, 0, 2.6, 2.1, 2.6, true); f.box(M.marble, 0, 1.1, 0, 2.9, 0.3, 2.9);
    f.put(G.cyl, M.bronze, 0, 1.45, 0, 0, 0, 0, 1.6, 0.4, 1.6);
    for (let c = 0; c < 4; c++) { const a = c / 4 * 6.28 + 0.78; f.put(G.col, M.marble, Math.cos(a) * 3, 2.2, Math.sin(a) * 3, 0, 0, 0, 0.7, 4.4, 0.7); circleCol(x + Math.cos(a) * 3, z + Math.sin(a) * 3, 0.45); }
    A.fire = new THREE.Mesh(G.cone, lam(0x9ad0ff, 0x4aa0ff)); A.fire.position.set(x, f.y + 2.4, z); A.fire.scale.set(0.9, 1.6, 0.9); A.fire.visible = false; scene.add(A.fire); fires.push(A.fire);
    interactables.push({ pos: () => new V3(x, heightAt(x, z), z), label: 'Altar des Zeus entzünden', r: 3.6, active: () => S.zeus === 3 && !S.altars.includes(i), fn: () => {
      S.altars.push(i); A.fire.visible = true; flash = 0.8; sfx('zap'); makeBolt(x, z);
      toast(A.name + ' brennt! (' + S.altars.length + '/3)', 'gold');
      if (S.altars.length >= 3) setZeus(4); else { updateZeusText(); save(); }
    } });
  });
}
function setZeus(n) {
  S.zeus = n; sfx('quest');
  const msg = { 1: 'Die Prüfungen des Zeus beginnen!', 2: 'Hermes: „Zeus ist beeindruckt. Nun bezwinge die Giganten!“', 3: 'Die Giganten sind gefallen. Entzünde die heiligen Altäre!', 4: 'Die Altäre brennen. Zeus erwartet dich auf dem Olymp!', 5: 'Zeus gab dir den Keraunos. Nur noch Typhon steht dir im Weg …', 6: 'CHAMPION DES ZEUS' };
  if (msg[n]) banner('⚡ Prüfungen des Zeus', msg[n]);
  if (n === 2) spawnGiants();
  updateZeusText(); save();
}
function spawnGiants() {
  for (const e of enemies.filter(e => e.type === 'gigant')) removeEnemy(e);
  const left = 3 - (S.zeusKills || 0);
  const O = LOCS.olymp, spots = [[O.x - 60, O.z + 90], [O.x + 70, O.z + 80], [O.x + 10, O.z + 120]];
  S.gigHp = S.gigHp || [];
  for (let i = 0; i < left; i++) { let [x, z] = spots[i]; for (let k = 0; k < 50 && heightAt(x, z) < 3; k++) { x = spots[i][0] + rr(-40, 40); z = spots[i][1] + rr(-40, 40); } const g = spawnEnemy('gigant', x, z); if (g) { g.gi = i; if (S.gigHp[i] > 0) g.hp = Math.min(g.maxHp, S.gigHp[i]); } }
}
function updateZeusText() { const el = $('zeusText'); if (el) el.textContent = S.zeus > 0 && S.zeus < 6 ? '⚡ ' + ZEUS_STEPS[S.zeus]() : ''; }
function zeusTarget() {
  if (!S.zeus || S.zeus >= 6 || curD) return null;
  const P = player.pos, near = (arr) => arr.reduce((b, a) => (!b || Math.hypot(a.x - P.x, a.z - P.z) < Math.hypot(b.x - P.x, b.z - P.z) ? a : b), null);
  if (S.zeus === 1) return { x: SPOTS.judge[0], z: SPOTS.judge[1] };
  if (S.zeus === 2) { const g = near(enemies.filter(e => e.type === 'gigant' && !e.dead)); return g ? { x: g.x, z: g.z } : null; }
  if (S.zeus === 3) return near(ZEUS_ALTARS.filter((A, i) => !S.altars.includes(i)));
  if (S.zeus === 4) return { x: SPOTS.shrine[0], z: SPOTS.shrine[1] };
  if (S.zeus === 5) { const d = DUNGEONS.find(d => d.key === 'typhon'); return d ? { x: d.at[0], z: d.at[1] } : null; }
  return null;
}
function talkHermes() {
  const W = 'Hermes';
  if (!S.zeus) talk([
    { who: W, text: 'Ah, da bist du ja! Ich bin Hermes, der Bote der Götter. Mein Vater Zeus sucht einen Champion.' },
    { who: W, text: 'Doch nur der Würdigste erhält den Keraunos – den Blitz des Zeus. Und wer alle Prüfungen besteht, dem schenkt er die Gestalt des Blitzadlers …' },
    { who: W, text: 'Erste Prüfung: Gewinne bei den Olympischen Spielen hier in Olympia alle fünf Goldmedaillen!', fn: () => { setZeus(1); if (OLY_EVENTS.every(e => S.olympia[e.id] === 3)) setZeus(2); } },
  ]);
  else if (S.zeus >= 6) talk([{ who: W, text: 'Champion des Zeus! Selbst die Götter flüstern deinen Namen.' }]);
  else talk([{ who: W, text: 'Deine Aufgabe: ' + ZEUS_STEPS[S.zeus]() + (S.zeus === 5 ? ' Typhon ist der Vater aller Ungeheuer – weiche seinen Blitzen aus, wenn der Boden rot leuchtet!' : '') }]);
}
function zeusShrine() {
  talk([
    { who: 'Stimme des Zeus', text: 'Du hast die Spiele gewonnen, die Giganten gestürzt und meine Altäre entzündet. Du bist würdig.' },
    { who: 'Stimme des Zeus', text: 'Nimm den Keraunos, meinen Blitz! Schlage damit zu – oder schleudere ihn auf deine Feinde.', fn: () => { flash = 1.5; sfx('zap'); makeBolt(player.pos.x + 2, player.pos.z); gainGear('keraunos'); } },
    { who: 'Stimme des Zeus', text: 'Doch eine letzte Prüfung bleibt: Typhon, der Vater der Ungeheuer, erhebt sich im Gipfel der Stürme. Besiege ihn, und du wirst zum Blitzadler!', fn: () => setZeus(5) },
  ]);
}

// ---------- Keraunos: Schlagen & Werfen ----------
function setWeapon(w) {
  if (w === 'blitz' && !player.gear.includes('keraunos')) { toast('Den Keraunos gibt dir nur Zeus.'); return; }
  player.bowMode = w === 'bow'; player.blitzMode = w === 'blitz'; player.javMode = w === 'jav' && player.javelins > 0;
  document.body.classList.toggle('bow', player.bowMode || player.blitzMode || player.javMode);
  refreshHeroLook();
  toast(w === 'bow' ? '🏹 Bogen ausgerüstet – zielen und Angriff drücken' : w === 'blitz' ? '⚡ Keraunos ausgerüstet' : w === 'jav' ? '🎯 Wurfspeere bereit' : '⚔ ' + WEAPONS[player.wTier || 0].name + ' ausgerüstet');
}
function cycleWeapon() {
  if (player.form === 'drache') { dragonBoost(); return; }
  if (player.sailing || player.bird) return;
  const has = player.gear.includes('keraunos');
  if (!player.bowMode && !player.blitzMode && !player.javMode) player.bowMode = true;
  else if (player.bowMode) { player.bowMode = false; if ((player.javelins || 0) > 0) player.javMode = true; else player.blitzMode = has; }
  else if (player.javMode) { player.javMode = false; player.blitzMode = has; }
  else player.blitzMode = false;
  document.body.classList.toggle('bow', player.bowMode || player.blitzMode);
  refreshHeroLook();
  toast(player.javMode ? '🎯 Wurfspeere bereit (' + player.javelins + ') – Angriff = werfen' : player.bowMode ? '🏹 Bogen bereit' : player.blitzMode ? '⚡ Keraunos bereit – Angriff = Blitzschlag, V = Blitz werfen' : '⚔ Schwert gezogen');
}

// ---------- Ausweichrolle, Wurfspeere, Befehle ans Gefolge ----------
function dodge() {
  if (player.dead || player.mounted || player.swimming || player.flying || player.bird || player.sailing || player.riding || dialog) return;
  if ((player.dodgeCd || 0) > clock.elapsedTime) return;
  if (player.stamina < 18) { toast('Zu erschöpft zum Ausweichen.'); return; }
  player.stamina -= 18; player.dodgeCd = clock.elapsedTime + 0.7; player.iframe = clock.elapsedTime + 0.4;
  let dx = _mv.x, dz = _mv.z; if (Math.hypot(dx, dz) < 0.1) { dx = -Math.sin(player.yaw); dz = -Math.cos(player.yaw); }
  const l = Math.hypot(dx, dz) || 1; const v = player.vel || (player.vel = new V3());
  v.x = dx / l * 15; v.z = dz / l * 15; player.rollT = 0.4; sfx('swing');
}
function throwSpearJ() {
  if (player.atkCd > 0) return;
  if (!(player.javelins > 0)) { player.javMode = false; refreshHeroLook(); toast('Keine Wurfspeere mehr – der Schmied verkauft neue.'); return; }
  player.javelins--; player.atkCd = 0.8; player.atkAnim = 1; sfx('swing');
  camera.getWorldDirection(_cdir);
  const o = new V3(player.pos.x, player.pos.y + 1.8, player.pos.z);
  let target = camera.position.clone().addScaledVector(_cdir, 60), best = 0.12;
  for (const e of enemies) { if (e.dead) continue; const c = new V3(e.x, e.y + (e.def.top || 2) * 0.55, e.z), v = c.clone().sub(camera.position), d = v.length(); if (d > 55) continue; const ang = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1)); if (ang < best) { best = ang; target = c; } }
  const dist = target.distanceTo(o); target.y += dist * dist * 9.8 / (2 * 38 * 38);
  const vel = target.sub(o).normalize().multiplyScalar(38); player.yaw = Math.atan2(vel.x, vel.z);
  const g = new THREE.Group(); const a = new THREE.Mesh(ARROW_GEO, M.wood); a.scale.set(1.6, 1.6, 2.2); g.add(a); const tip = new THREE.Mesh(ARROW_TIP, lam(0xd8d8d0)); tip.scale.set(1.6, 1.6, 2.4); g.add(tip);
  g.position.copy(o); scene.add(g); arrows.push({ g, vel, t: 5, stuck: 0, dmg: 30 + playerDamage() * 0.9 });
  if (player.javelins <= 0) { player.javMode = false; refreshHeroLook(); }
}
const ARMY = { mode: 'folgen', hold: null };
function armyCommand() {
  if (!allies.length) { toast('Du hast kein Gefolge. Söldner gibt es in Tavernen.'); return; }
  const order = ['folgen', 'halten', 'angriff'];
  ARMY.mode = order[(order.indexOf(ARMY.mode) + 1) % 3];
  if (ARMY.mode === 'halten') ARMY.hold = { x: player.pos.x, z: player.pos.z };
  const txt = { folgen: '📯 Befehl: Mir folgen!', halten: '🛡 Befehl: Stellung halten!', angriff: '⚔ Befehl: Angriff auf alle Feinde!' }[ARMY.mode];
  toast(txt, 'gold'); sfx('quest');
  for (const a of allies.slice(0, 6)) floatText(a.x, a.y + 2.4, a.z, ARMY.mode === 'folgen' ? 'Jawohl!' : ARMY.mode === 'halten' ? 'Wir halten!' : 'Für Hellas!', '#ffe9b0');
}
function blitzStrike() {
  if (player.atkCd > 0) return;
  player.atkCd = 0.65; player.atkAnim = 1; sfx('zap');
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
  let tgt = null, best = 4.6;
  for (const e of enemies) { if (e.dead) continue; const dx = e.x - player.pos.x, dz = e.z - player.pos.z, d = Math.hypot(dx, dz) - (e.def.hitR || 0.3); if (d < best && (d < 1 || (dx * fx + dz * fz) / Math.hypot(dx, dz) > -0.1)) { best = d; tgt = e; } }
  if (!tgt) { makeBolt(player.pos.x + fx * 3, player.pos.z + fz * 3); return; }
  player.yaw = Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z);
  const base = playerDamage() * 1.6 + 15;
  damageEnemy(tgt, base * rr(0.9, 1.1), rand() < 0.2); makeBolt(tgt.x, tgt.z);
  let from = tgt, hit = [tgt];
  for (let c = 0; c < 2; c++) {
    let nx = null, nd = 9;
    for (const e of enemies) { if (e.dead || hit.includes(e)) continue; const d = Math.hypot(e.x - from.x, e.z - from.z); if (d < nd) { nd = d; nx = e; } }
    if (!nx) break;
    boltLine(from, nx); damageEnemy(nx, base * 0.55); hit.push(nx); from = nx;
  }
}
function boltLine(a, b) {
  const pts = [], n = 8;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new V3(lerp(a.x, b.x, t) + (i % n ? rr(-0.6, 0.6) : 0), lerp(a.y + 1.5, b.y + 1.5, t) + (i % n ? rr(-0.6, 0.6) : 0), lerp(a.z, b.z, t) + (i % n ? rr(-0.6, 0.6) : 0))); }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xcfe8ff, transparent: true, fog: false }));
  scene.add(line); bolts.push({ line, t: 0.35 });
}
function throwBlitz(fromBird) {
  if (!player.gear.includes('keraunos') && !fromBird) { toast('Diese Macht gewährt nur Zeus. (Prüfungen des Zeus bei Hermes in Olympia)'); return; }
  if ((player.blitzCd || 0) > 0) { if (!fromBird) toast('Der Blitz lädt … (' + player.blitzCd.toFixed(1) + ' s)'); return; }
  player.blitzCd = fromBird ? 0.8 : 2.2; player.atkAnim = 1; sfx('zap');
  camera.getWorldDirection(_cdir);
  const o = new V3(player.pos.x, player.pos.y + (player.bird ? 0.5 : 1.8), player.pos.z);
  let target = camera.position.clone().addScaledVector(_cdir, 90), best = 0.1;
  for (const e of enemies) { if (e.dead) continue; const c = new V3(e.x, e.y + (e.def.top || 2) * 0.5, e.z), v = c.clone().sub(camera.position); if (v.length() > 100) continue; const ang = Math.acos(clamp(v.normalize().dot(_cdir), -1, 1)); if (ang < best) { best = ang; target = c; } }
  const vel = target.sub(o).normalize().multiplyScalar(80);
  if (!player.bird) player.yaw = Math.atan2(vel.x, vel.z);
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), lam(0xfff6a0, 0xffe040)); m.position.set(i % 2 ? 0.12 : -0.12, 0, -0.5 + i * 0.5); m.rotation.y = i % 2 ? 0.5 : -0.5; g.add(m); }
  g.position.copy(o); scene.add(g);
  arrows.push({ g, vel, t: 2, stuck: 0, dmg: 0, blitz: true });
}
function blitzExplode(p) {
  makeBolt(p.x, p.z); flash = Math.max(flash, 0.5);
  const dmg = 70 + playerDamage() * 0.8;
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < 6.5 + (e.def.hitR || 0)) { damageEnemy(e, dmg * (1 - d / 10)); if (!e.def.boss && !e.dead) e.stunT = 1.2; } }
}

// ---------- Blitzadler ----------
let birdM = null;
function makeBird() {
  const g = new THREE.Group(), GL = 0x1a3a8a, wingC = 0xcfe4ff, tipC = 0xffffff, gold = 0xffd24a;
  charMesh([
    [SPH(), wingC, 0, 0, 0, 0, 0, 0, 0.42, 0.38, 1.05, 0.3],
    [SPH(), 0xeaf4ff, 0, -0.08, 0.15, 0, 0, 0, 0.34, 0.3, 0.75],
    [CYL(0.2, 0.32, 0.5, 10), wingC, 0, 0.18, 0.95, -1.1, 0, 0],
    [SPH(), tipC, 0, 0.32, 1.2, 0, 0, 0, 0.3, 0.27, 0.34],
    [cgeo('beak', () => new THREE.ConeGeometry(0.11, 0.42, 6)), gold, 0, 0.24, 1.58, Math.PI / 2 + 0.35, 0, 0],
    [SPH(), 0x101828, -0.17, 0.4, 1.38, 0, 0, 0, 0.045, 0.045, 0.045], [SPH(), 0x101828, 0.17, 0.4, 1.38, 0, 0, 0, 0.045, 0.045, 0.045],
    [BOXG(), gold, -0.17, 0.47, 1.36, 0, 0, 0.25, 0.1, 0.02, 0.05], [BOXG(), gold, 0.17, 0.47, 1.36, 0, 0, -0.25, 0.1, 0.02, 0.05],
    [SPH(), gold, -0.18, -0.36, -0.2, 0, 0, 0, 0.08, 0.12, 0.14], [SPH(), gold, 0.18, -0.36, -0.2, 0, 0, 0, 0.08, 0.12, 0.14],
  ], GL, g);
  const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.95); g.add(tail);
  const tp = []; for (let k = -3; k <= 3; k++) tp.push([BOXG(), k % 2 ? tipC : wingC, k * 0.09, 0, -0.45, 0, k * 0.12, 0, 0.16, 0.03, 0.95]);
  charMesh(tp, GL, tail);
  const wings = [], outer = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.32, 0.18, 0.15); g.add(w);
    const ip = [[BOXG(), wingC, s * 0.85, 0, 0, 0, 0, 0, 1.7, 0.1, 0.95, 0.2], [SPH(), wingC, s * 0.2, 0, 0.1, 0, 0, 0, 0.35, 0.12, 0.55]];
    for (let k = 0; k < 6; k++) ip.push([BOXG(), k % 2 ? 0xb8d4f8 : wingC, s * (0.2 + k * 0.28), -0.02, -0.55, 0, 0, 0, 0.3, 0.04, 0.55]);
    ip.push([BOXG(), gold, s * 0.85, 0.06, 0.38, 0, 0, 0, 1.6, 0.03, 0.06]);
    charMesh(ip, GL, w);
    const o = new THREE.Group(); o.position.set(s * 1.7, 0, 0); w.add(o);
    const op = [[BOXG(), wingC, s * 0.6, 0, 0.05, 0, s * 0.18, 0, 1.25, 0.07, 0.75, 0.2]];
    for (let k = 0; k < 6; k++) op.push([BOXG(), k % 2 ? tipC : 0xdcecff, s * (0.5 + k * 0.17), -0.01, -0.35 - k * 0.04, 0, s * (0.25 + k * 0.13), 0, 0.16, 0.03, 1.15 - k * 0.04]);
    op.push([BOXG(), gold, s * 0.5, 0.05, 0.4, 0, s * 0.18, 0, 1.0, 0.03, 0.05]);
    charMesh(op, GL, o);
    wings.push(w); outer.push(o);
  }
  return { root: g, wings, outer, tail, flapT: 0 };
}
function toggleBird() {
  if (!player.bird && inTrialTemple()) { toast('Im Wolkentempel musst du dich ohne Verwandlung beweisen.'); return; }
  if (player.form && !player.bird) setForm(null);
  if (!player.gear.includes('blitzvogel')) { toast('Nur wer Typhon besiegt, erhält die Gestalt des Blitzadlers.'); return; }
  if (curD) { toast('Unter der Erde kannst du dich nicht verwandeln.'); return; }
  if (player.bird) {
    const floor = Math.max(groundAt(player.pos.x, player.pos.z), -0.5);
    if (player.pos.y - floor > 6) { toast('Flieg tiefer, um dich zurückzuverwandeln (C).'); return; }
    player.bird = false; birdM.root.visible = false; hero.root.visible = true; player.vy = 0; flash = 0.6; sfx('zap'); return;
  }
  if (player.mounted) dismount(); if (player.flying) stopFlying(true); if (player.sailing) return;
  player.bird = true; birdM.root.visible = true; hero.root.visible = false; player.pos.y += 2; flash = 1; sfx('zap'); makeBolt(player.pos.x, player.pos.z);
  toast('⚡ Blitzadler! Leertaste steigen · C sinken · Angriff = Blitze · U zurückverwandeln', 'gold');
}
function updateBird(dt, moving, sprint, canMove) {
  const P = player.pos, t = clock.elapsedTime, sp = sprint ? 120 : 60;
  const bv = player.vel || (player.vel = new V3()); const bk = 1 - Math.exp(-dt * (moving ? 2.5 : 1.5));
  bv.x += ((moving ? _mv.x * sp : 0) - bv.x) * bk; bv.z += ((moving ? _mv.z * sp : 0) - bv.z) * bk; P.x += bv.x * dt; P.z += bv.z * dt;
  if (moving) player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * 4));
  if (canMove && keys.Space) P.y += 25 * dt; if (canMove && (keys.KeyC || keys.ControlLeft)) P.y -= 30 * dt;
  if (!player.realm) { P.x = clamp(P.x, -HALF + 10, HALF - 10); P.z = clamp(P.z, -HALF + 10, HALF - 10); }
  const floor = Math.max(heightAt(P.x, P.z), -0.5) + 1.5; if (P.y < floor) P.y = P.y < floor - 6 ? floor - 6 : lerp(P.y, floor, Math.min(1, dt * 10)); if (P.y > 420) P.y = 420;
  player.speedNow = Math.hypot(bv.x, bv.z); player.swimming = false; player.vy = 0;
  if (!player.dead && t - player.lastHurt > 4 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + dt * 8);
  { const lowB = P.y - heightAt(P.x, P.z) < 10; if (birdM.shadowOn !== lowB) { birdM.shadowOn = lowB; birdM.root.traverse(o => { if (o.isMesh) o.castShadow = lowB; }); } }
  birdM.root.position.set(P.x, P.y, P.z); birdM.root.rotation.set(moving ? 0.12 : 0, player.yaw, Math.sin(t * 1.3) * 0.03 + flightBank(dt, true));
  { // Flügelschlag: beim Steigen und Langsamfliegen kräftig, beim schnellen Flug ruhiges Gleiten mit gelegentlichen Schlägen
    const climbing = keys.Space || TOUCH.up || player.speedNow < 8;
    birdM.flapT += dt * (climbing ? 6.5 : 4.5);
    const glide = climbing ? 0 : clamp(Math.sin(t * 0.7) * 2 - 0.6, 0, 1);
    const ph = birdM.flapT, f = Math.sin(ph) * 0.42 * (1 - glide) + 0.05 * glide, fo = Math.sin(ph - 0.9) * 0.3 * (1 - glide) - 0.04 * glide;
    birdM.wings[0].rotation.z = -f; birdM.wings[1].rotation.z = f; birdM.outer[0].rotation.z = -fo; birdM.outer[1].rotation.z = fo;
    birdM.tail.rotation.x = Math.sin(t * 1.7) * 0.06; birdM.root.position.y += -Math.sin(ph) * 0.08 * (1 - glide);
  }
  pegasus.root.visible = false; hippo.root.visible = false; ship.root.visible = false; horse.root.visible = false;
  if (Math.random() < dt * 3) { const sx = P.x + rr(-3, 3), sz = P.z + rr(-3, 3); boltLine({ x: P.x, y: P.y - 1.5, z: P.z }, { x: sx, y: P.y - 3, z: sz }); }
}

// ---------- Typhons Sturmangriff ----------
const STRIKES = [];
function stormStrike(e) {
  const P = player.pos;
  for (let i = 0; i < 3; i++) {
    const x = P.x + (i ? rr(-7, 7) : 0), z = P.z + (i ? rr(-7, 7) : 0);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 28), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, groundAt(x, z) + 0.1, z); scene.add(ring);
    STRIKES.push({ x, z, t: 1.3, ring, dmg: e.def.dmg * 1.3 });
  }
  floatText(e.x, e.y + 9.5, e.z, 'STURM!', '#9ad0ff', true);
}
function updateStrikes(dt) {
  for (let i = STRIKES.length - 1; i >= 0; i--) {
    const s = STRIKES[i]; s.t -= dt; s.ring.material.opacity = 0.4 + Math.sin(s.t * 20) * 0.4;
    if (s.t <= 0) { scene.remove(s.ring); STRIKES.splice(i, 1); const nb = bolts.length; makeBolt(s.x, s.z); if (s.nolight) for (let q = bolts.length - 1; q >= nb; q--) if (bolts[q].line.isLight) { scene.remove(bolts[q].line); bolts.splice(q, 1); } sfx('zap'); if (Math.hypot(player.pos.x - s.x, player.pos.z - s.z) < 3.4) hurtPlayer(s.dmg, { x: s.x, z: s.z }); }
  }
}

// ============================================================
// Orte der Antike: Troja, Koloss, Artemision, Mausoleum, Marathon, Thermopylen, Dodona, Delos …
// Besondere Figuren: Odysseus, Erfinder Heron, Herr Mara, UFO; Sirenenfelsen mit Minispiel
// ============================================================
function buildPolis(key, n, opt = {}) {
  const L = LOCS[key];
  for (let i = 0; i < n; i++) { const a = rand() * 6.28, r = rr(12, L.r * 0.9); house(L.x + Math.cos(a) * r, L.z + Math.sin(a) * r, Math.floor(rand() * 4) * Math.PI / 2, rr(5, 7), rr(5, 7), rr(3.4, 4.5), opt); }
}
function woodenHorse(x, z, rot, s = 1) {
  const f = new Frame(x, z, rot), w = lam(0x8a5a30), d = lam(0x5a3a1e);
  reserve(x, z, 9 * s);
  f.box(d, 0, 0, 0, 5 * s, 0.6 * s, 11 * s, true);
  for (const [wx, wz] of [[-2.6, -4], [2.6, -4], [-2.6, 4], [2.6, 4]]) f.put(G.cyl, d, wx * s, 0.7 * s, wz * s, 0, 0, Math.PI / 2, 1.4 * s, 0.5 * s, 1.4 * s);
  for (const [lx, lz] of [[-1.4, -3.4], [1.4, -3.4], [-1.4, 3.4], [1.4, 3.4]]) f.box(w, lx * s, 0.6 * s, lz * s, 1.2 * s, 5 * s, 1.2 * s);
  f.box(w, 0, 5.4 * s, 0, 4.2 * s, 4 * s, 10 * s, true, 9.4 * s);
  f.put(G.box, w, 0, 10 * s, 5.6 * s, -0.6, 0, 0, 2.4 * s, 6 * s, 2.6 * s);
  f.box(w, 0, 12.2 * s, 8.4 * s, 2.2 * s, 2.2 * s, 4.2 * s);
  f.box(d, 0, 12.6 * s, 6.6 * s, 0.6 * s, 3 * s, 3.2 * s);
  for (const e of [-1, 1]) f.box(d, e * 0.6 * s, 14.4 * s, 7.4 * s, 0.35 * s, 1 * s, 0.4 * s);
  f.put(G.box, d, 0, 8 * s, -5.6 * s, 0.5, 0, 0, 0.7 * s, 5 * s, 0.7 * s);
  f.box(d, 2.15 * s, 6 * s, 0, 0.1 * s, 1.4 * s, 1.6 * s);
}
function buildAncientWorld() {
  // Troja: Mauern, Türme, Skäisches Tor und das Trojanische Pferd
  const T = LOCS.troja, wm = lam(0xb8a07a);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2; if (Math.abs(a - Math.PI * 0.5) < 0.1) continue;
    const f = new Frame(T.x + Math.cos(a) * 46, T.z + Math.sin(a) * 46, -a);
    f.box(wm, 0, -1, 0, 1.6, 8, 6.4, true);
    if (i % 6 === 0) { f.box(wm, 0, -1, 0, 4.5, 11, 4.5, true); f.box(lam(0x9a8460), 0, 10, 0, 5, 0.6, 5); }
  }
  temple(new Frame(T.x, T.z - 22, 0), 9, 14, 4, 6, 5, { tier: 1 });
  buildPolis('troja', 12, { wall: lam(0xe0cfa8), roof: M.roof2 });
  woodenHorse(T.x, T.z + 60, 0, 1);
  SPOTS.trojanHorse = [T.x, T.z + 60];
  addNPC('Kassandra', T.x + 6, T.z + 50, { tunic: 0x6a2a6a, pants: 0x3a1a3a, veil: 0xf4f0e6, skin: 0xe0b08a, wreath: true }, () => talk([{ who: 'Kassandra', text: 'Holt das Pferd nicht in die Stadt! Fürchtet die Griechen, auch wenn sie Geschenke bringen! … Ach, mir glaubt ja doch niemand.' }]));
  addNPC('Wache von Troja', T.x - 6, T.z + 48, { tunic: 0x7a4a1a, armor: 0xb98d3a, helmet: true, crest: 0x1a4a8a, shield: true, weapon: 'spear', pants: 0x3a2a1a }, () => talk([{ who: 'Wache', text: 'Die Griechen sind abgezogen und haben uns dieses schöne Pferd geschenkt. Was soll da schon schiefgehen?' }]));
  // Rhodos: Koloss am Hafen
  const R = LOCS.rhodos;
  buildPolis('rhodos', 10);
  { const s = findShore(R.x, R.z, ...toPiraeus(R), 200); const [cx, cz] = s ? s.land : [R.x + 20, R.z]; const f = new Frame(cx, cz, Math.atan2(R.x - cx, R.z - cz) + Math.PI);
    f.box(M.marble2, 0, -2, 0, 7, 6, 7, true);
    const b = lam(0xb98d3a, 0x201000);
    for (const sx of [-1, 1]) f.put(G.cyl8, b, sx * 1.6, 4 + 6, 0, 0, 0, sx * 0.12, 1.3, 12, 1.3);
    f.put(G.cyl, b, 0, 4 + 14, 0, 0, 0, 0, 4.2, 6, 2.6); f.put(G.sphere, b, 0, 4 + 19, 0, 0, 0, 0, 2.6, 2.8, 2.6);
    f.put(G.cyl8, b, 2.6, 4 + 21, 0, 0, 0, -0.3, 0.9, 7, 0.9); f.put(G.cone, lam(0xff9a2a, 0xff6a00), 3.6, 4 + 25.5, 0, 0, 0, 0, 1.4, 2.6, 1.4);
    f.put(G.cyl8, b, -2.6, 4 + 13, 0, 0, 0, 0.4, 0.8, 6, 0.8);
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; f.put(G.cone, b, Math.cos(a) * 1.4, 4 + 21.6, Math.sin(a) * 1.4, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6, 0.5, 1.6, 0.5); }
    SPOTS.koloss = [cx, cz]; }
  // Ephesos: Tempel der Artemis (Artemision)
  const E = LOCS.ephesos; temple(new Frame(E.x, E.z - 10, 0), 18, 34, 8, 14, 9, { tier: 1, friezeMat: lam(0xc9bda5) }); buildPolis('ephesos', 9);
  // Halikarnassos: Mausoleum
  { const H2 = LOCS.halikarnassos, f = new Frame(H2.x, H2.z - 6, 0); reserve(f.x, f.z, 14);
    f.box(M.marble2, 0, -2, 0, 16, 9, 16, true); f.platform(0, 0, 16, 16, 7);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; f.put(G.col, M.marble, Math.cos(a) * 6.2, 7 + 3, Math.sin(a) * 6.2, 0, 0, 0, 1, 6, 1); }
    for (let k = 0; k < 6; k++) f.box(M.marble, 0, 13 + k * 0.8, 0, 14 - k * 2, 0.8, 14 - k * 2);
    statue(H2.x, H2.z - 6, 0, 1.2, M.bronze, f.y + 17.8); buildPolis('halikarnassos', 7); }
  // Marathon: Grabhügel und Gedenkstein
  { const Mr = LOCS.marathon, f = new Frame(Mr.x, Mr.z, 0); f.put(G.sphere, lam(0x7a8a4a), 0, -2, 0, 0, 0, 0, 22, 12, 22); circleCol(Mr.x, Mr.z, 9); f.box(M.marble, 13, 0, 0, 1.2, 3, 0.6, true); reserve(Mr.x, Mr.z, 14);
    interactables.push({ pos: () => new V3(Mr.x + 13, heightAt(Mr.x + 13, Mr.z), Mr.z), label: 'Gedenkstein lesen', r: 3, fn: () => talk([{ who: 'Gedenkstein von Marathon', text: 'Hier besiegten 490 v. Chr. die Athener die Perser. Der Läufer Pheidippides rannte bis nach Athen, rief „Wir haben gesiegt!“ – und brach zusammen. Daher kommt der Marathonlauf.' }]) }); }
  // Thermopylen: Leonidas-Denkmal und Mauer
  { const Th = LOCS.thermopylen; statue(Th.x, Th.z, 0, 2.2, M.bronze); const f = new Frame(Th.x, Th.z + 10, 0); f.box(M.stone2, 0, -0.5, 0, 20, 2.4, 1.2, true);
    interactables.push({ pos: () => new V3(Th.x, heightAt(Th.x, Th.z), Th.z + 3), label: 'Inschrift lesen', r: 3.5, fn: () => talk([{ who: 'Inschrift', text: '„Wanderer, kommst du nach Sparta, verkündige dorten, du habest uns hier liegen gesehn, wie das Gesetz es befahl.“ – Für die 300 Spartaner des Leonidas, 480 v. Chr.' }]) }); }
  // Dodona: heilige Eiche des Zeus
  { const D = LOCS.dodona, f = new Frame(D.x, D.z, 0); reserve(D.x, D.z, 10);
    f.put(G.cyl, lam(0x5a4028), 0, 4, 0, 0, 0, 0, 2.2, 8, 2.2); circleCol(D.x, D.z, 1.3);
    for (const [dx, dy, dz, sc] of [[0, 11, 0, 9], [3, 9.5, 2, 6], [-3, 9.5, -2, 6], [2, 10, -3, 5.5]]) f.put(G.sphere, lam(0x4a6a2a), dx, dy, dz, 0, 0, 0, sc, sc * 0.75, sc);
    temple(new Frame(D.x + 18, D.z + 6, Math.PI / 2), 6, 9, 3, 4, 4, { tier: 1, guards: false });
    addNPC('Priesterin von Dodona', D.x - 3, D.z + 5, { tunic: 0xf4f0e6, pants: 0xe8e0cc, veil: 0xf4f0e6, wreath: true }, () => talk([{ who: 'Priesterin', text: 'Hör, wie die Blätter der heiligen Eiche rauschen … Zeus spricht durch sie. Er sagt: „Wer alle Prüfungen besteht, wird zum Blitz.“' }])); }
  // Delos: Löwenterrasse und Apollontempel
  { const Dl = LOCS.delos; temple(new Frame(Dl.x, Dl.z - 8, 0), 7, 12, 4, 6, 4.6, { tier: 1, guards: false });
    for (let i = 0; i < 5; i++) { const f = new Frame(Dl.x - 10 + i * 5, Dl.z + 10, 0); f.box(M.marble2, 0, 0, 0, 1.6, 1, 2.6, true); f.box(M.marble, 0, 1, 0, 1, 1.3, 2.2); f.put(G.sphere, M.marble, 0, 2.6, 1, 0, 0, 0, 1, 1.1, 1); } }
  // weitere Poleis
  for (const [k, n] of [['milet', 7], ['samos', 6], ['kos', 6], ['chios', 5], ['stagira', 5], ['korkyra', 7]]) { buildPolis(k, n); const L = LOCS[k]; temple(new Frame(L.x + 4, L.z - 14, 0), 7, 11, 4, 5, 4.5, { tier: 1, guards: false }); }
  // Athen: Werkstatt des Erfinders mit Holzauto
  { const A = LOCS.athen, sp = findSpotNear(A, 30, 58, 6) || [30, 30]; reserve(sp[0], sp[1], 6);
    const f = new Frame(sp[0], sp[1], Math.round(Math.atan2(-sp[0], -sp[1]) / (Math.PI / 2)) * Math.PI / 2);
    for (const [px, pz] of [[-3.5, -2.5], [3.5, -2.5], [-3.5, 2.5], [3.5, 2.5]]) f.box(M.wood, px, 0, pz, 0.3, 3.2, 0.3, true);
    f.put(G.prism, M.terracotta, 0, 3.2, 0, 0, Math.PI / 2, 0, 6, 1.2, 8);
    f.box(M.wood, -2, 0, -2, 3, 1, 1, true);
    const car = lam(0xa0703a); f.box(car, 0.8, 0.7, 0.5, 2.2, 0.6, 3.6); f.box(car, 0.8, 1.3, -0.2, 1.8, 0.6, 1.2);
    for (const [wx, wz] of [[-0.35, -0.9], [1.95, -0.9], [-0.35, 1.9], [1.95, 1.9]]) f.put(G.cyl, M.darkwood, wx, 0.55, wz, 0, 0, Math.PI / 2, 1.1, 0.25, 1.1);
    f.put(G.cyl, M.darkwood, 0.8, 1.9, 0.8, 0.6, 0, 0, 0.7, 0.08, 0.7);
    const [nx, nz] = f.w(-1.5, 1.8);
    addNPC('Erfinder Heron', nx, nz, { tunic: 0x6a5a3a, pants: 0x3a3024, beard: true, hair: 0x8a7a6a, belt: 0x2a1a0e }, () => talk([
      { who: 'Erfinder Heron', text: 'Psst, schau dir das an! Ich baue ein „Auto“ – auf Griechisch heißt das „selbst“! Ein Wagen, der SELBST fährt. Ganz ohne Pferd!' },
      { who: 'Erfinder Heron', text: 'Glaub mir: Eines Tages wird jeder so einen fahren. Es fehlt nur noch … äh … irgendetwas, das ihn antreibt. Dampf vielleicht?' },
      { who: 'Erfinder Heron', text: 'Die anderen lachen mich aus. Aber wart\'s nur ab – in zweitausend Jahren reden alle vom Auto!' }])); }
  // Athen: Herr Mara
  { const A = LOCS.athen, sp = findSpotNear(A, 18, 45, 2) || [8, 20];
    addNPC('Herr Mara', sp[0], sp[1], { tunic: 0x3a6a4a, pants: 0x2a3a2a, beard: true, hair: 0x2a1a0e }, () => talk([{ who: 'Herr Mara', text: pick([
      'Chaire! Ich bin Herr Mara. Später will ich Lehrer werden – oder Soldat. Ich kann mich einfach nicht entscheiden!',
      'Als Lehrer könnte ich den Kindern das Alphabet beibringen: Alpha, Beta, Gamma … Aber als Soldat bekäme ich einen glänzenden Helm!',
      'Lehrer oder Soldat … Sokrates sagt, ich soll mich selbst erkennen. Leichter gesagt als getan!',
      'Wenn ich Lehrer werde, gibt es bei mir jeden Tag Mathe. Und wenn ich Soldat werde … auch. Man muss ja die Pfeile zählen.']) }]), 6); }
  // Odysseus am Strand mit gestrandetem Schiff
  { const O = LOCS.olympia, s = findShore(O.x, O.z + 60, -1, 0.1, 260);
    if (s) { const [lx, lz] = s.land, [dx, dz] = s.dir, rot = Math.atan2(dx, dz);
      const f = new Frame(lx + dx * 4, lz + dz * 4, rot + 0.6, heightAt(lx, lz) - 0.6);
      f.put(G.box, M.darkwood, 0, 0.4, 0, 0, 0, 0.35, 3.2, 1.6, 13); f.put(G.cyl8, M.wood, 0, 3, 1, 0.5, 0, 0.35, 0.25, 6, 0.25);
      f.put(G.box, lam(0xd8ccb0), 1.5, 2.2, 1.5, 0.3, 0.4, 0.9, 3.5, 0.06, 2.8); circleCol(f.x, f.z, 3);
      SPOTS.odysseus = [lx - dx * 3, lz - dz * 3];
      addNPC('Odysseus (angeblich)', lx - dx * 3, lz - dz * 3, { tunic: 0x8a7a5a, pants: 0x4a3a2a, beard: true, hair: 0x4a3a2a, beardCol: 0x6a5a4a, weapon: 'staff' }, () => talk([
        { who: 'Odysseus', text: 'Fremder! Weißt du, wer ich bin? Ich bin ODYSSEUS! Der Listenreiche! Ich habe Troja besiegt – mit einem hölzernen Pferd!' },
        { who: 'Odysseus', text: 'Seit zehn Jahren irre ich übers Meer: Zyklopen, Sirenen, eine Zauberin, die Männer in Schweine verwandelt … und jetzt ist auch noch mein Schiff gestrandet.' },
        { who: 'Odysseus', text: 'Ithaka liegt da drüben im Westen. Meine Penelope wartet auf mich! … Glaube ich. Hoffe ich. Hast du zufällig ein Schiff?', fn: () => { if (!S.odyssey) { S.odyssey = true; addMoney(25); toast('Odysseus schenkt dir eine Münze „für die Geschichte“.'); } } }])); } }
  // UFO am Strand (südlich von Kreta)
  { const K = LOCS.kreta, s = findShore(K.x - 60, K.z + 20, 0, 1, 260);
    if (s) { const [ux, uz] = s.land; const y = heightAt(ux, uz); reserve(ux, uz, 8);
      const g = new THREE.Group(); g.position.set(ux, y + 0.6, uz); g.rotation.set(0.25, rand() * 6, 0.12); scene.add(g);
      const metal = new THREE.MeshPhongMaterial({ color: 0xc8ccd4, specular: 0xffffff, shininess: 90 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.2, 0.9, 32), metal); g.add(disc);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 3.5, 0.6, 32), metal); rim.position.y = -0.7; g.add(rim);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 12, 0, 6.3, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.55, emissive: 0x104050 })); dome.position.y = 0.45; g.add(dome);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lam(i % 2 ? 0x7aff7a : 0xff5a5a, i % 2 ? 0x3aff3a : 0xff2a2a)); l.position.set(Math.cos(a) * 4.9, -0.1, Math.sin(a) * 4.9); g.add(l); fires.push(l); }
      circleCol(ux, uz, 5);
      interactables.push({ pos: () => new V3(ux, y, uz), label: 'Das seltsame Metallding untersuchen', r: 7, fn: () => talk([
        { who: '???', text: 'Ein riesiger glänzender Teller aus Metall liegt halb im Sand. Er summt leise. Durch die Glaskuppel siehst du blinkende Lichter.' },
        { who: 'Kleines grünes Wesen', text: 'Bliep! Bloop! … Ähm, hallo. Wir wollten eigentlich nur die Akropolis fotografieren. Dann sind wir hier gelandet. Unsanft.' },
        { who: 'Kleines grünes Wesen', text: 'Bitte erzähl Zeus nichts davon. Hier, nimm diese komischen Münzen, die hier überall herumliegen.', fn: () => { if (!S.ufo) { S.ufo = true; addMoney(77); } else toast('Das Wesen winkt dir zu. Bliep.'); } }]) });
      SPOTS.ufo = [ux, uz]; } }
}
function toPiraeus(L) { return [LOCS.piraeus.x - L.x, LOCS.piraeus.z - L.z]; }

// ---------- Sirenenfelsen & Minispiel ----------
const SIREN_ROCKS = [];
let SIRENMG = null;
function buildSirenRocks() {
  const C = LOCS.sirenen;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3; let x = C.x + Math.cos(a) * 85, z = C.z + Math.sin(a) * 75;
    if (heightAt(x, z) > -3) continue;
    const top = 3.2;
    addStatic(G.rock, lam(0x6a645a), x, 0.8, z, rand(), rand(), 0, 4.5, 4.5, 4.5); addPlatform(x - 3, x + 3, z - 3, z + 3, top); circleCol(x, z, 3.5);
    SIREN_ROCKS.push({ x, z });
    addNPC('Sirene', x, z, { tunic: 0xbfe6f0, pants: 0x8fbcc8, veil: 0xe0f4ff, skin: 0xe8c8b0, wreath: true }, () => talk([{ who: 'Sirene', text: pick(['♪ Komm zu uns, Held … nur ein kleines Stück näher … ♪', '♪ Lass das Ruder los … hör uns zu … für immer … ♪', '♪ Odysseus hat sich die Ohren nicht zugehalten, er ließ sich nur festbinden … ♪']) }]));
  }
}
function updateSirens(dt) {
  const C = LOCS.sirenen, P = player.pos, d = Math.hypot(P.x - C.x, P.z - C.z), hud = $('sirenHud');
  if (!SIRENMG) {
    if (hud.style.display !== 'none') hud.style.display = 'none';
    const exposed = player.form !== 'siren' && (player.sailing || player.swimming) && d < 130 && d > 25 && clock.elapsedTime > (player.sirenSafe || 0) && !curD;
    if (exposed) { SIRENMG = { t: 0, res: 35 }; for (const k in keys) keys[k] = false; sfx('quest'); }
    return;
  }
  SIRENMG.t += dt; SIRENMG.res -= dt * 16;
  if (d > 4) { const pull = 6 * dt; P.x += (C.x - P.x) / d * pull; P.z += (C.z - P.z) / d * pull; if (player.sailing) player.shipSpeed = 0; }
  hud.style.display = 'block';
  const f = Math.round(clamp(SIRENMG.res, 0, 100) / 5);
  hud.innerHTML = '<b>♪ Die Sirenen singen! ♪</b><br>Halte dir die Ohren zu – tippe schnell auf ⚔ (oder Leertaste)!<br>' + '█'.repeat(f) + '░'.repeat(20 - f) + '<br><small>' + Math.max(0, 10 - SIRENMG.t).toFixed(1) + ' s</small>';
  if (SIRENMG.res >= 100) { SIRENMG = null; player.sirenSafe = clock.elapsedTime + 120; banner('Widerstanden!', 'Du hast dem Gesang der Sirenen getrotzt – für eine Weile bist du sicher.'); sfx('quest'); }
  else if (SIRENMG.res <= 0 || SIRENMG.t > 10) {
    SIRENMG = null; player.sirenSafe = clock.elapsedTime + 45;
    const D = DOCKS.sirenen;
    if (player.sailing) { player.sailing = false; ship.root.visible = false; }
    if (D) player.pos.set(D.land[0], groundAt(D.land[0], D.land[1]) + 0.5, D.land[1]);
    hurtPlayer(25, { x: C.x, z: C.z });
    banner('Betört von den Sirenen!', 'Dein Schiff ist an den Felsen zerschellt – du wurdest auf die Insel gespült.');
  }
}
function sirenTap() { if (SIRENMG) { SIRENMG.res = Math.min(100, SIRENMG.res + 8); sfx('block'); return true; } return false; }

// ---------- Begehbare Tavernen ----------
const FOODS = [
  { name: 'Gerstenbrot mit Oliven', cost: 4, hp: 20, text: 'Knuspriges Gerstenbrot (Maza) mit schwarzen Oliven.' },
  { name: 'Linsensuppe (Phakē)', cost: 6, hp: 30, text: 'Eine dampfende Schale Linsensuppe – das Leibgericht der Philosophen.' },
  { name: 'Ziegenkäse mit Honig', cost: 8, hp: 40, text: 'Würziger Ziegenkäse, übergossen mit Thymianhonig vom Hymettos.' },
  { name: 'Feigen und Datteln', cost: 5, hp: 25, st: true, text: 'Süße Feigen – sie geben dir neue Ausdauer!' },
  { name: 'Gegrillter Fisch', cost: 12, hp: 60, text: 'Frischer Thunfisch vom Grill, mit Salz und Oregano.' },
  { name: 'Kykeon (Gerstentrank)', cost: 9, hp: 10, regen: true, text: 'Ein Trank aus Gerste, Wasser und Minze. Du regenerierst eine Weile schneller.' },
  { name: 'Krasis (Wein mit Wasser)', cost: 3, hp: 5, st: true, text: 'Verdünnter Wein, wie es sich gehört. Pur trinken nur Barbaren!' },
  { name: 'Schwarze Suppe (spartanisch)', cost: 10, hp: 45, power: true, sparta: true, text: 'Blutsuppe mit Essig. Schmeckt furchtbar – aber du fühlst dich stark wie ein Spartaner! (+20 % Schaden für 60 s)' },
];
function talkFood(tv) {
  const list = FOODS.filter(f => !f.sparta || tv.loc === 'sparta');
  talk([{ who: tv.keeper, text: 'Was darf es sein? Alles frisch – so wie man es in Hellas isst!', opts: list.map(f => ({ label: f.name + ' – ' + f.cost + ' Dr', fn: () => {
    if (!spend(f.cost)) return;
    player.hp = Math.min(player.maxHp, player.hp + f.hp); if (f.st) player.stamina = 100;
    if (f.regen) player.regenUntil = clock.elapsedTime + 60; if (f.power) player.powerUntil = clock.elapsedTime + 60;
    sfx('drink'); floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, '+' + f.hp, '#7aff8a');
    talk([{ who: tv.keeper, text: f.text, fn: () => talkFood(tv) }]);
  } })).concat([{ label: 'Zurück', fn: () => talkTavern(tv) }]) }]);
}
function buildTavernHall(L, i, tv) {
  const sp = findSpotNear(L, 14, L.r * 1.2, 9); if (!sp) return false;
  const rot = Math.round(Math.atan2(L.x - sp[0], L.z - sp[1]) / (Math.PI / 2)) * Math.PI / 2;
  reserve(sp[0], sp[1], 9);
  const f = new Frame(sp[0], sp[1], rot);
  f.y = Math.max(f.y, heightAt(...f.w(-6, -5)), heightAt(...f.w(6, 5)), heightAt(...f.w(-6, 5)), heightAt(...f.w(6, -5)));
  const W = 12, D = 10, H = 4.6, wall = lam(0xd8c4a0);
  f.box(M.stone2, 0, -3, 0, W + 0.6, 3.2, D + 0.6); f.platform(0, 0, W, D, 0.2); f.box(M.wood, 0, 0, 0, W - 0.4, 0.2, D - 0.4);
  f.box(wall, 0, 0, -D / 2, W, H, 0.5, true); f.box(wall, -W / 2, 0, 0, 0.5, H, D, true); f.box(wall, W / 2, 0, 0, 0.5, H, D, true);
  f.box(wall, -3.6, 0, D / 2, W / 2 - 1.2, H, 0.5, true); f.box(wall, 3.6, 0, D / 2, W / 2 - 1.2, H, 0.5, true); f.box(wall, 0, 3, D / 2, 2.6, H - 3, 0.5);
  f.put(G.prism, M.roof2, 0, H, 0, 0, Math.PI / 2, 0, D + 0.8, 1.8, W + 0.8);
  f.box(M.wood, 0, H, 0, W, 0.15, D);
  f.box(M.wood, 1.8, 2.6, D / 2 + 0.3, 2.2, 0.9, 0.12); f.box(M.red, 1.8, 2.75, D / 2 + 0.38, 1.8, 0.55, 0.05);
  f.box(M.darkwood, 0, 0.2, -D / 2 + 2.4, 6, 1.1, 0.8, true);
  for (let k = 0; k < 4; k++) f.put(G.sphere, M.terracotta, -2.2 + k * 1.4, 1.6, -D / 2 + 2.4, 0, 0, 0, 0.35, 0.55, 0.35);
  tv.seats = [];
  for (const [tx, tz] of [[-3.5, 0.8], [3.5, 0.8], [-3.5, 3.2]]) { for (const sx of [-1.2, 1.2]) { const [qx, qz] = f.w(tx + sx, tz); tv.seats.push([qx, qz, rot + (sx > 0 ? -Math.PI / 2 : Math.PI / 2)]); } f.box(M.wood, tx, 0.2, tz, 1.6, 0.8, 1.1, true); for (const sx of [-1.2, 1.2]) f.box(M.darkwood, tx + sx, 0.2, tz, 0.5, 0.5, 0.5); f.put(G.sphere, M.terracotta, tx, 1.2, tz, 0, 0, 0, 0.2, 0.3, 0.2); }
  f.box(M.stone, W / 2 - 1.3, 0.2, -D / 2 + 1.3, 1.6, 0.5, 1.6, true);
  const [hx, hz] = f.w(W / 2 - 1.3, -D / 2 + 1.3); const fm = new THREE.Mesh(G.cone, M.fire); fm.position.set(hx, f.y + 1.2, hz); fm.scale.set(0.6, 0.8, 0.6); scene.add(fm); fires.push(fm);
  const [kx, kz] = f.w(0, -D / 2 + 1.2);
  const n = addNPC(tv.keeper, kx, kz, { tunic: 0x8a5a2a, pants: 0x3a2a1a, beard: i % 2 === 0, veil: i % 2 ? 0xc8b090 : null, hair: 0x3a2a1a }, () => talkTavern(tv));
  n.yaw = rot; tv.x = kx; tv.z = kz;
  const pts = [f.w(-W / 2, -D / 2), f.w(W / 2, D / 2)];
  tv.box = { minX: Math.min(pts[0][0], pts[1][0]), maxX: Math.max(pts[0][0], pts[1][0]), minZ: Math.min(pts[0][1], pts[1][1]), maxZ: Math.max(pts[0][1], pts[1][1]), y: f.y };
  return true;
}
function insideTavern(P) { for (const tv of TAVERNS) { const b = tv.box; if (b && P.x > b.minX && P.x < b.maxX && P.z > b.minZ && P.z < b.maxZ) return tv; } return null; }

// ============================================================
// Verwandlungen: Sirene (Wasser) & Kentaur (Land)
// ============================================================
GEAR.sirene = { name: 'Gestalt der Sirene', desc: 'J: Verwandle dich in eine Sirene – blitzschnell schwimmen, Angriff = betörender Gesang' };
GEAR.kentaur = { name: 'Gestalt des Kentauren', desc: 'K: Verwandle dich in einen Kentauren – rasend schnell an Land, starke Speerstöße' };
const LEGENDS = [['hades', 'Kerberos'], ['hephaistos', 'Talos'], ['poseidon', 'Skylla'], ['medusa', 'Medusa'], ['polyphem', 'Polyphem'], ['loewe', 'Nemeischer Löwe'], ['eber_boss', 'Kalydonischer Eber']];
const legendDone = (k) => (S.bossDead || []).includes(k) || (S.legends || []).includes(k);
const legendCount = () => LEGENDS.filter(([k]) => legendDone(k)).length;
function noteLegend(type) {
  if (!['loewe', 'eber_boss'].includes(type)) return;
  S.legends = S.legends || []; if (!S.legends.includes(type)) S.legends.push(type);
}
function checkLegends() {
  if (legendCount() === LEGENDS.length && !player.gear.includes('kentaur') && !S.legendHint) { S.legendHint = true; setTimeout(() => banner('Alle 7 Ungeheuer besiegt!', 'Chiron, der Kentaur am Pelion, möchte dich sprechen.'), 5000); save(); }
}
let sirenM = null, centM = null;
function makeSirenForm() {
  const h = makeHumanoid({ skin: 0xe8c8b0, tunic: 0x3aa0b0, pants: 0x2a7a8a, hair: 0x1a5a6a, veil: 0x8fe0f0, wreath: true, eyes: 0x7af0ff });
  h.legL.visible = false; h.legR.visible = false;
  const tailM = lam(0x2aa0a0, 0x063030), finM = lam(0x8fe0f0, 0x104040);
  const tail = new THREE.Group(); tail.position.set(0, 0.95, 0); h.root.add(tail);
  const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 10), tailM); t1.rotation.x = Math.PI; t1.position.y = -0.7; tail.add(t1);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.5), finM); fin.position.set(0, -1.5, -0.1); tail.add(fin);
  h.tail = tail; return h;
}
function makeCentaurForm() {
  const L = heroLook();
  return makeCentaur(Object.assign({}, L, { body: 0x6b4325, weapon: 'spear', shield: false, cape: undefined }));
}
const inTrialTemple = () => player.realm && !trialState().done && Math.hypot(player.pos.x - REALM.CT[0], player.pos.z - REALM.CT[1]) < 70;
function setForm(form) {
  if (form && inTrialTemple()) { toast('Im Wolkentempel musst du dich ohne Verwandlung beweisen.'); return; }
  if (curD) { toast('Unter der Erde kannst du dich nicht verwandeln.'); return; }
  const key = form === 'siren' ? 'sirene' : form === 'titan' ? 'titanform' : form === 'drache' ? 'olympdrache' : 'kentaur';
  if (form && !player.gear.includes(key)) { if (form === 'titan' || form === 'drache') { toast(form === 'titan' ? 'Die Gestalt der Titanen erhältst du, wenn du Atlas in der Götterwelt besiegst.' : 'Den Drachen des Olymp schenkt Zeus nur dem, der seine Prüfungen besteht.'); return; } toast(form === 'siren' ? 'Die Gestalt der Sirene schenkt Athene dem, der alle 64 Gelehrten überzeugt.' : 'Die Gestalt des Kentauren gibt Chiron nur dem, der alle 7 legendären Ungeheuer besiegt.'); return; }
  if (player.form === form) form = null;
  if (form) { if (player.mounted) dismount(); if (player.flying) stopFlying(true); if (player.bird) { player.bird = false; birdM.root.visible = false; } if (player.sailing) { toast('Erst an Land gehen!'); return; } }
  player.form = form;
  if (sirenM) sirenM.root.visible = form === 'siren';
  if (form === 'centaur') { if (centM) scene.remove(centM.root); centM = makeCentaurForm(); scene.add(centM.root); } else if (centM) centM.root.visible = false;
  hero.root.visible = !form || form === 'titan';
  if (DRAGONS && form !== 'drache') for (const k in DRAGONS) DRAGONS[k].root.visible = false;
  player.dragonEl = null;
  flash = 0.6; sfx('zap');
  if (form === 'drache') { if (player.mounted) dismount(); toast('🐉 Drache des Olymp! Blitzschnell zu Land, im Wasser und in der Luft (Leertaste: steigen, C: sinken). Angriff = Feueratem.', 'gold'); return; }
  if (form === 'titan') { toast('🌟 Gestalt der Titanen! Doppelter Schaden, halber Schaden für dich. 0 oder 🗿 zurückverwandeln', 'gold'); return; }
  if (form) toast(form === 'siren' ? '🧜 Sirene! Im Wasser bist du blitzschnell. Angriff = Gesang. J zurückverwandeln' : '♐ Kentaur! Rasend schnell an Land. K zurückverwandeln', 'gold');
}
let songCd = 0;
function sirenSong() {
  if (songCd > 0) return; songCd = 2; player.atkAnim = 1; sfx('quest');
  floatText(player.pos.x, player.pos.y + 2.4, player.pos.z, '♪ ♫ ♪', '#8fe0ff', true);
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - player.pos.x, e.z - player.pos.z); if (d < 12) { damageEnemy(e, 28 + playerDamage() * 0.5); if (!e.def.boss && !e.dead) { e.stunT = 2.5; } } }
}
function updateForms(dt) {
  songCd = Math.max(0, songCd - dt);
  const P = player.pos, t = clock.elapsedTime;
  if (player.form === 'siren') {
    if (player.swimming) player.sirenSafe = t + 5;
    const y = player.swimming ? -1.35 + Math.sin(t * 2) * 0.1 : P.y;
    sirenM.root.position.set(P.x, y + (player.swimming ? -0.6 : 0), P.z); sirenM.root.rotation.y = player.yaw;
    sirenM.root.rotation.x = player.swimming && player.speedNow > 5 ? 0.9 : 0;
    animateHumanoid(sirenM, 0, dt, { attack: player.atkAnim });
    if (player.swimming && player.speedNow > 5) { sirenM.armL.rotation.x = -2.8; sirenM.armR.rotation.x = -2.8; }
    sirenM.tail.rotation.x = Math.sin(t * (player.speedNow > 5 ? 10 : 3)) * 0.35;
  } else if (player.form === 'centaur' && centM) {
    centM.root.visible = true; centM.root.position.set(P.x, P.y, P.z); centM.root.rotation.y = player.yaw;
    animateQuad(centM, player.speedNow * 0.5, dt);
    if (player.atkAnim > 0) { const k = 1 - player.atkAnim; centM.armR.rotation.x = k < 0.35 ? lerp(-0.3, -2.7, k / 0.35) : lerp(-2.7, -0.4, (k - 0.35) / 0.65); } else centM.armR.rotation.x = -0.5;
  }
}

// ============================================================
// Touch-Steuerung (iPad / Handy)
// ============================================================
const TOUCH = { on: false, jx: 0, jy: 0, sprint: false, btns: {} };
function isTouchDevice() { return ('ontouchstart' in window) || navigator.maxTouchPoints > 0; }
// Kein Zoomen durch Doppeltippen oder Zwei-Finger-Geste
(function noZoom() {
  let lastEnd = 0;
  document.addEventListener('touchend', (e) => { const now = Date.now(); if (now - lastEnd < 350 && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') e.preventDefault(); lastEnd = now; }, { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || (started && e.target.tagName !== 'INPUT' && !e.target.closest('#adminPanel, #heroPanel, #dialog, #bigmap, #menu'))) e.preventDefault(); }, { passive: false });
})();
function pressKey(code, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code })); }
function setupTouch() {
  if (!isTouchDevice()) return;
  TOUCH.on = true;
  document.body.classList.add('touch');
  const ui = document.createElement('div'); ui.id = 'touchUI'; ui.style.display = 'none'; document.body.appendChild(ui);
  // Joystick
  const base = document.createElement('div'); base.id = 'joyBase'; const knob = document.createElement('div'); knob.id = 'joyKnob'; base.appendChild(knob); ui.appendChild(base);
  let joyId = null;
  const joyMove = (e) => {
    const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    TOUCH.jx = dx; TOUCH.jy = dy; TOUCH.sprint = l > 0.95;
    knob.style.transform = 'translate(' + dx * R * 0.6 + 'px,' + dy * R * 0.6 + 'px)';
  };
  base.addEventListener('pointerdown', (e) => { e.preventDefault(); joyId = e.pointerId; base.setPointerCapture(e.pointerId); joyMove(e); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = (e) => { if (e.pointerId !== joyId) return; joyId = null; TOUCH.jx = TOUCH.jy = 0; TOUCH.sprint = false; knob.style.transform = ''; };
  base.addEventListener('pointerup', joyEnd); base.addEventListener('pointercancel', joyEnd);
  // Knöpfe: [id, Symbol, Klasse, gedrückt-Funktion, losgelassen-Funktion]
  const row = document.createElement('div'); row.id = 'tRow'; ui.appendChild(row);
  const mk = (id, label, cls, down, up, parent = ui) => {
    const b = document.createElement('button'); b.id = 'tb_' + id; b.className = 'tbtn ' + cls; b.innerHTML = label; parent.appendChild(b); TOUCH.btns[id] = b;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); b.setPointerCapture(e.pointerId); down && down(); });
    const rel = (e) => { b.classList.remove('down'); up && up(); };
    b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  mk('atk', '⚔', 'big', () => { if (dialog) { if (!dialog.pages[dialog.i].opts) advanceDialog(); } else playerAttack(); });
  mk('blk', '🛡', 'mid', () => { mouse.right = true; }, () => { mouse.right = false; });
  mk('jmp', '⤒', 'mid', () => pressKey('Space', true), () => pressKey('Space', false));
  mk('use', 'E', 'mid gold', () => pressKey('KeyE', true), () => pressKey('KeyE', false));
  mk('dn', '⤓', 'mid', () => pressKey('KeyC', true), () => pressKey('KeyC', false));
  mk('roll', '💨', 'mid', () => dodge());
  mk('fb', '☄️', 'mid', () => dragonFireball());
  const side = [['Y', '🐉', 'KeyY'], ['Ti', '🗿', 'Digit0'], ['L', '⚔', 'KeyL'], ['O', '📯', 'KeyO'], ['N', '🪨', 'KeyN'], ['I', '🎒', 'KeyI'], ['V', '⚡↗', 'KeyV'], ['U', '🦅', 'KeyU'], ['J', '🧜', 'KeyJ'], ['K', '♐', 'KeyK'], ['R', '🐎', 'KeyR'], ['F', '✚', 'KeyF'], ['Q', '⚡', 'KeyQ'], ['T', '🪽', 'KeyT'], ['B', '⛵', 'KeyB'], ['G', '🐍', 'KeyG'], ['M', '🗺', 'KeyM'], ['C', '💬', null], ['P', '⚙', 'KeyP']];
  const col = document.createElement('div'); col.id = 'tCol'; ui.appendChild(col);
  const COL = ['L', 'R', 'N', 'M', 'wpn', 'V', 'U', 'J', 'K', 'Ti', 'Y'];
  const sideMap = Object.fromEntries(side.map(x => [x[0], x]));
  for (const id of COL) {
    if (id === 'wpn') { mk('wpn', '🏹', 'small', () => pressKey('KeyX', true), () => pressKey('KeyX', false), col); continue; }
    const [, lab, code] = sideMap[id]; mk('s' + id, lab, 'small', () => pressKey(code, true), () => pressKey(code, false), col);
  }
  for (const [id, lab, code] of side) { if (COL.includes(id)) continue; mk('s' + id, lab, 'small', () => { if (id === 'C') openChat(); else pressKey(code, true); }, () => { if (code) pressKey(code, false); }, row); }
  // Kamera: mit dem Finger über das Bild wischen, zwei Finger = Zoom
  const pts = new Map(); let pinch = 0;
  canvas.addEventListener('touchstart', (e) => { e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId);
    if (pts.size === 1) { camYaw -= (e.clientX - p.x) * 0.006; camPitch = clamp(camPitch + (e.clientY - p.y) * 0.005, -0.35, 1.25); }
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) camZoom = clamp(camZoom * pinch / d, 0.45, 2.2); pinch = d; }
  });
  const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  // Gespräche per Antippen weiterklicken
  $('dialog').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON' && dialog && !dialog.pages[dialog.i].opts) advanceDialog(); });
  $('bigmap').addEventListener('click', (e) => { if (mapOpen && e.target.id === 'bigmap') pressKey('KeyM', true); });
}
function updateTouchUI() {
  if (!TOUCH.on) return;
  const show = (id, v) => { v = !!v; const b = TOUCH.btns[id]; if (b && (b.style.display === 'none') === v) b.style.display = v ? '' : 'none'; };
  const fly = player.flying || player.adminFly || player.bird;
  show('dn', fly || player.form === 'drache'); show('fb', player.form === 'drache'); show('sQ', player.blessed && player.form !== 'drache'); show('sT', player.gear.includes('pegasus')); show('sG', player.gear.includes('pegasus'));
  show('sY', player.gear.includes('olympdrache')); show('sTi', player.gear.includes('titanform')); show('sN', ownedSieges().length > 0); show('sO', allies.length > 0); show('roll', !fly && !player.sailing && !player.mounted); show('sB', player.hasShip); show('sV', player.gear.includes('keraunos')); show('sU', player.gear.includes('blitzvogel')); show('sJ', player.gear.includes('sirene')); show('sK', player.gear.includes('kentaur')); show('sC', NET.online); show('sP', !!(NET.account && NET.account.admin));
  show('use', !!nearInter || !!dialog || player.sailing);
  { const b = TOUCH.btns.use; if (b) { const lab = player.sailing && !nearInter && !dialog ? '⚓' : 'E'; if (b.textContent !== lab) b.textContent = lab; } }
  { const b = TOUCH.btns.wpn; if (b) { const lab = player.form === 'drache' ? '🚀' : player.bowMode ? '⚔' : '🏹'; if (b.textContent !== lab) b.textContent = lab; } }
  const u = $('touchUI'); if (u) { const d = started && !mapOpen ? '' : 'none'; if (u.style.display !== d) u.style.display = d; }
}

let nearInter = null;
function interact() { if (nearInter && !player.dead) nearInter.fn(); else if (player.sailing && !player.dead) toggleShip(); }
function findInteractable() {
  let best = null, bd = 1e9;
  for (const it of interactables) {
    if (it.active && !it.active()) continue;
    const p = it.pos(); const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (d < (it.r || 3.4) && Math.abs(p.y - player.pos.y) < 4 && d < bd) { bd = d; best = it; }
  }
  return best;
}

// ============================================================
// Update
// ============================================================
const clock = new THREE.Clock();
const _fwd = new V3(), _right = new V3(), _mv = new V3();
function updatePlayer(dt) {
  const P = player.pos;
  player.atkCd -= dt; player.atkAnim = Math.max(0, player.atkAnim - dt * 2.6); player.zapCd = Math.max(0, player.zapCd - dt); player.medCd = Math.max(0, player.medCd - dt);
  if (player.stoned > 0) player.stoned -= dt;
  const flt = player.stoned > 0 ? 'grayscale(1) brightness(0.8)' : ''; if (canvas.style.filter !== flt) canvas.style.filter = flt;
  _fwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)); _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  _mv.set(0, 0, 0);
  const canMove = !(INV && INV.lock) && !(EV && EV.lock) && !player.sleeping && !dialog && !player.dead && !mapOpen && !adminOpen && !heroOpen && !NET.chatOpen && !(player.stoned > 0) && !(OLY && OLY.lock);
  if (canMove) {
    if (keys.KeyW || keys.ArrowUp) _mv.add(_fwd);
    if (keys.KeyS || keys.ArrowDown) _mv.sub(_fwd);
    if (keys.KeyD || keys.ArrowRight) _mv.add(_right);
    if (keys.KeyA || keys.ArrowLeft) _mv.sub(_right);
    if (TOUCH.jx || TOUCH.jy) { _mv.addScaledVector(_right, TOUCH.jx); _mv.addScaledVector(_fwd, -TOUCH.jy); }
  }
  const wasBlocking = player.blocking;
  if (canMove && mouse.right && curShield() === 0 && !player._noShieldT) { player._noShieldT = 1; toast(ownedShields().length > 1 ? 'Kein Schild angelegt – im Ausrüstungsmenü (🛡) auswählen.' : 'Du hast noch keinen Schild – der Schmied verkauft einen.'); setTimeout(() => player._noShieldT = 0, 4000); }
  player.blocking = canMove && mouse.right && !player.mounted && !player.swimming && curShield() !== 0;
  if (player.blocking && !wasBlocking) player.blockStart = clock.elapsedTime;
  const moving = _mv.lengthSq() > 0;
  if (moving) _mv.normalize();
  const sprint = (keys.ShiftLeft || keys.ShiftRight || TOUCH.sprint) && moving && player.stamina > 1 && !player.blocking;
  player.blitzCd = Math.max(0, (player.blitzCd || 0) - dt);
  if (player.adminFly) { updateAdminFly(dt, moving, sprint, canMove); return; }
  if (player.form === 'drache') { updateDragon(dt, moving, sprint, canMove); return; }
  if (player.bird) { updateBird(dt, moving, sprint, canMove); return; }
  if (player.riding) { updateRiding(dt); return; }
  if (player.sailing) { updateSailing(dt, moving, sprint); return; }
  if (player.flying) { updateFlying(dt, moving, sprint, canMove); return; }
  const hasHippo = player.gear.includes('poseidon');
  const HS = HORSES[player.horse || 'gaul'].speed;
  let speed = player.mounted ? (sprint ? HS[1] : HS[0]) : (sprint ? 12.5 : 7);
  if (player.swimming) speed = hasHippo ? (sprint ? 36 : 26) : (sprint ? 6 : 4);
  if (player.blocking) speed = 3.2;
  if (player.relics.includes('hermes')) speed *= 1.2;
  if (player.gear.includes('fluegelsandalen') && !player.mounted && !player.swimming) speed *= 1.25;
  if (player.form === 'titan') speed = sprint ? 22 : 13;
  if (!player.mounted && !player.swimming) speed *= 1 + 0.04 * upLvl('spd');
  if (player.form === 'siren') speed = player.swimming ? (sprint ? 75 : 45) : 4;
  if (player.form === 'centaur') speed = player.swimming ? 5 : (sprint ? 55 : 34);
  const stMul = (player.relics.includes('herakles') ? 0.5 : 1) * (race ? 0.5 : 1) * (1 - 0.1 * upLvl('st'));
  if (sprint && !player.mounted && !player.form) player.stamina = Math.max(0, player.stamina - dt * 22 * stMul);
  else if (sprint && player.form) player.stamina = Math.max(0, player.stamina - dt * 6);
  else if (sprint && player.mounted) player.stamina = Math.max(0, player.stamina - dt * 10 * stMul);
  else player.stamina = Math.min(100, player.stamina + dt * 16);
  const ox = P.x, oz = P.z;
  // Physik: Trägheit, Hangneigung, wenig Luftkontrolle
  const vel = player.vel || (player.vel = new V3());
  let tSpeed = moving ? speed : 0;
  if (moving && player.onGround && !player.swimming) {
    const gr = (heightAt(P.x + _mv.x * 1.5, P.z + _mv.z * 1.5) - heightAt(P.x, P.z)) / 1.5;
    tSpeed *= gr > 0 ? Math.max(0.42, 1 - gr * (player.mounted || player.form === 'centaur' ? 0.55 : 0.75)) : Math.min(1.18, 1 - gr * 0.25);
  }
  const acc = player.swimming ? 2.6 : !player.onGround ? 1.2 : player.mounted ? 3.2 : player.form === 'centaur' ? 4.5 : player.blocking ? 14 : 9;
  const brake = player.swimming ? 2.2 : !player.onGround ? 0.4 : player.mounted ? 2.6 : 11;
  const kk = (player.rollT || 0) > 0 ? 0 : 1 - Math.exp(-(moving ? acc : brake) * dt);
  vel.x += (_mv.x * tSpeed - vel.x) * kk; vel.z += (_mv.z * tSpeed - vel.z) * kk;
  P.x += vel.x * dt; P.z += vel.z * dt;
  if (moving && player.atkAnim <= 0 && !player.blocking) player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * (player.mounted ? 5 : 11)));
  if (player.blocking) player.yaw = angLerp(player.yaw, Math.atan2(_fwd.x, _fwd.z), Math.min(1, dt * 12));
  if (player.knock && player.knock.t > 0) { P.x += player.knock.x * dt; P.z += player.knock.z * dt; player.knock.t -= dt; }
  if (!curD && !player.realm) { P.x = clamp(P.x, -HALF + 10, HALF - 10); P.z = clamp(P.z, -HALF + 10, HALF - 10); }
  resolveCollisions(P, player.mounted ? 0.9 : 0.45);
  player.speedNow = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4);
  if (dt > 0 && !(player.knock && player.knock.t > 0)) { const ax = (P.x - ox) / dt, az = (P.z - oz) / dt; if (ax * ax + az * az < vel.x * vel.x + vel.z * vel.z) { vel.x = ax; vel.z = az; } }
  // Vertikal
  const g = groundAt(P.x, P.z);
  const SWIM_Y = player.realm ? REALM.Y - 4.35 : -1.35;
  player.swimming = g < SWIM_Y - 0.05 && P.y <= SWIM_Y + 0.4;
  if (player.swimming) {
    if (player.mounted) { dismount(); toast('Dein Pferd schwimmt zurück ans Ufer.'); }
    P.y = lerp(P.y, SWIM_Y + Math.sin(clock.elapsedTime * 2) * 0.08, Math.min(1, dt * 6)); player.vy = 0; player.onGround = false;
    if (keys.Space) P.y = SWIM_Y + 0.15;
    if (player.realm && moving) { const ax = P.x + _mv.x * 1.6, az = P.z + _mv.z * 1.6, ga = groundAt(ax, az); if (ga > P.y && ga - P.y < 6) { P.x = ax; P.z = az; P.y = ga; player.swimming = false; } }
  } else {
    player.vy -= 22 * dt; player.vy = Math.max(player.vy, -45); P.y += player.vy * dt;
    if (P.y <= g) {
      // Stufen: kleine Höhen automatisch hochsteigen; harte Landung bremst und verletzt
      P.y = g; if (player.vy < -22) { hurtPlayer(Math.round((-player.vy - 22) * 3), { x: P.x, z: P.z }); }
      if (player.vy < -12) { vel.multiplyScalar(0.35); player.landT = 0.25; }
      player.vy = 0; player.onGround = true;
    } else if (player.onGround && player.vy <= 0 && P.y - g < (player.mounted ? 1.4 : 0.8)) { P.y = g; player.vy = 0; }
    else player.onGround = false;
    if (canMove && keys.Space && player.onGround) { player.vy = player.mounted || player.form === 'centaur' ? 10.5 : 8.2; player.onGround = false; }
  }
  // Regeneration
  if (!player.dead && clock.elapsedTime - player.lastHurt > 6 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + dt * (clock.elapsedTime < (player.regenUntil || 0) ? 14 : 4));
  // Modell
  const hy = player.mounted ? 1.3 : 0;
  const riding = player.swimming && hasHippo;
  hero.root.position.set(P.x, P.y + hy + (riding ? 1.0 : player.swimming ? -0.85 : 0), P.z);
  hero.root.rotation.y = player.yaw;
  animateHumanoid(hero, player.mounted || riding ? 0 : player.speedNow, dt, { attack: player.atkAnim, block: player.blocking, sitting: player.mounted || riding, bow: player.bowMode });
  if ((player.rollT || 0) > 0) { player.rollT -= dt; const k = 1 - Math.max(0, player.rollT) / 0.4; hero.root.rotation.x = Math.sin(k * Math.PI) * 1.1; hero.root.position.y -= Math.sin(k * Math.PI) * 0.5; } else if (!(HIPPO_ISLE.bow > 0)) hero.root.rotation.x = 0;
  if (player.sleeping) { hero.root.rotation.x = -Math.PI / 2; hero.root.position.y += 0.3; }
  if (player.form && player.form !== 'titan') hero.root.visible = false;
  { const ts = player.form === 'titan' ? 2.6 : 1; if (hero.root.scale.x !== ts) hero.root.scale.setScalar(ts); }
  hippo.root.visible = riding; if (riding) { hippo.root.position.set(P.x, P.y - 0.4, P.z); hippo.root.rotation.y = player.yaw; animateQuad(hippo, player.speedNow * 0.4, dt); }
  pegasus.root.visible = false; ship.root.visible = false;
  if (player.swimming && !riding) { hero.armL.rotation.x = -2.6 + Math.sin(clock.elapsedTime * 4) * 0.6; hero.armR.rotation.x = -2.6 - Math.sin(clock.elapsedTime * 4) * 0.6; }
  if (player.mounted) {
    horse.root.position.set(P.x, P.y, P.z); horse.root.rotation.y = player.yaw;
    if (horse.horses) { for (const hh of horse.horses) animateQuad(hh, player.speedNow * 0.6, dt); for (const w of horse.wheels) w.rotation.x += player.speedNow * dt / 0.65; const rz = -(horse.riderZ ?? -1.3); hero.root.position.set(P.x - Math.sin(player.yaw) * rz, P.y + (horse.riderY ?? 1.0), P.z - Math.cos(player.yaw) * rz); animateHumanoid(hero, horse.siege === 'rammbock' ? player.speedNow * 0.4 : 0, dt, { attack: horse.siege ? 0 : player.atkAnim }); if (horse.siege) { animateSiege(horse, player.speedNow, dt); if (horse.siege === 'rammbock') { hero.armL.rotation.x = -1.3; hero.armR.rotation.x = -1.3; } } }
    else animateQuad(horse, player.speedNow * 0.6, dt);
  }
  // Wettrennen (Olympia)
  if (race) {
    race.t += dt;
    const [tx, tz] = race.legs[race.leg];
    if (Math.abs(P.x - tx) < 3 && Math.abs(P.z - tz) < 11) { race.leg++; if (race.leg < race.legs.length) { toast('Wende! Weiter!', 'gold'); sfx('coin'); } }
    if (race.leg >= race.legs.length) {
      const t = race.t, ev = race.ev, rr2 = race; race = null;
      if (rr2.mount) { dismount(); player.horse = rr2.prevHorse || 'gaul'; setHorseModel(); }
      olyResult(ev, t, 'Deine Zeit: ' + t.toFixed(1) + ' Sekunden');
    } else if (race.t > race.limit) olyAbort('Zu langsam! Sprich erneut mit dem Kampfrichter.');
    else if (!race.mount && player.mounted) olyAbort('Disqualifiziert – kein Pferd beim Lauf!');
    else if (race.mount && !player.mounted) olyAbort('Vom Wagen gestiegen – disqualifiziert!');
  }
}
const seaAt = (x, z) => player.realm ? groundAt(x, z) < REALM.Y - 5 : heightAt(x, z) < -1.8;
function updateSailing(dt, moving, sprint) {
  const P = player.pos, t = clock.elapsedTime, baseY = player.realm ? REALM.Y - 3.6 : 0;
  const SS = SHIPS[player.shipTier || 2].speed;
  player.shipSpeed = lerp(player.shipSpeed || 0, moving ? (sprint ? SS[1] : SS[0]) : 0, Math.min(1, dt * 1.2));
  if (moving) player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * 1.8));
  const nx = P.x + Math.sin(player.yaw) * player.shipSpeed * dt, nz = P.z + Math.cos(player.yaw) * player.shipSpeed * dt;
  const fx = nx + Math.sin(player.yaw) * 7, fz = nz + Math.cos(player.yaw) * 7;
  if (seaAt(fx, fz) && seaAt(nx, nz) && (player.realm || (Math.abs(fx) < HALF - 15 && Math.abs(fz) < HALF - 15))) { P.x = nx; P.z = nz; }
  else { player.shipSpeed *= 0.2; if (!player._shoreT || t - player._shoreT > 4) { player._shoreT = t; toast('Land in Sicht – drücke B zum Anlegen.'); } }
  P.y = baseY + 0.9 + Math.sin(t * 1.3) * 0.15; player.vy = 0; player.swimming = false;
  player.speedNow = player.shipSpeed;
  ship.root.visible = true; ship.root.position.set(P.x, baseY + Math.sin(t * 1.3) * 0.15 - 0.2, P.z); ship.root.rotation.set(0, player.yaw, Math.sin(t * 0.9) * 0.04);
  hero.root.position.set(P.x - Math.sin(player.yaw) * 5.5, P.y + 0.3, P.z - Math.cos(player.yaw) * 5.5); hero.root.rotation.y = player.yaw;
  animateHumanoid(hero, 0, dt, {});
  pegasus.root.visible = false; hippo.root.visible = false;
}
function updateFlying(dt, moving, sprint, canMove) {
  const P = player.pos, t = clock.elapsedTime, sp = (sprint ? 50 : 32) * (pegasus === HIPPOM ? 1.45 : 1);
  if (moving) { P.x += _mv.x * sp * dt; P.z += _mv.z * sp * dt; player.yaw = angLerp(player.yaw, Math.atan2(_mv.x, _mv.z), Math.min(1, dt * 6)); }
  let vy = 0; if (canMove && keys.Space) vy = 15; if (canMove && (keys.KeyC || keys.ControlLeft)) vy = -18;
  P.y += vy * dt;
  if (!player.realm) { P.x = clamp(P.x, -HALF + 10, HALF - 10); P.z = clamp(P.z, -HALF + 10, HALF - 10); }
  const floor = Math.max(groundAt(P.x, P.z), -0.5);
  if (P.y < floor) P.y = floor;
  if (P.y > 340) P.y = 340;
  if (P.y - floor < 3) resolveCollisions(P, 0.9);
  player.speedNow = moving ? sp : 0; player.swimming = false; player.vy = 0;
  pegasus.root.visible = true; pegasus.root.position.set(P.x, P.y, P.z); pegasus.root.rotation.set(moving ? 0.1 : 0, player.yaw, flightBank(dt, P.y - floor > 0.5));
  const fl = Math.sin(t * (moving ? 9 : 4)) * 0.7; pegasus.wings[0].rotation.z = 0.3 + fl; pegasus.wings[1].rotation.z = -0.3 - fl;
  animateQuad(pegasus, P.y - floor < 0.3 ? player.speedNow * 0.4 : 0, dt);
  hero.root.position.set(P.x, P.y + 1.3, P.z); hero.root.rotation.y = player.yaw;
  animateHumanoid(hero, 0, dt, { attack: player.atkAnim, sitting: true });
  hippo.root.visible = false; ship.root.visible = false;
  if (!player.dead && clock.elapsedTime - player.lastHurt > 6 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + dt * 4);
}
// ---------- Gepflasterte Straßen ----------
function buildRoads() {
  const mat = new THREE.MeshLambertMaterial({ color: 0xb4a68c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWP;\nattribute float edge;\nvarying float vEdge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vEdge = edge;');
    sh.fragmentShader = 'varying vec3 vWP;\nvarying float vEdge;\n' + NOISE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec2 p = vWP.xz * vec2(1.6, 1.15); float row = floor(p.y); p.x += rh(vec2(row, 3.0)) * 3.0;
    vec2 cell = floor(p), f = fract(p);
    float mortar = smoothstep(0.0, 0.07, f.x) * smoothstep(1.0, 0.93, f.x) * smoothstep(0.0, 0.09, f.y) * smoothstep(1.0, 0.91, f.y);
    float tone = 0.82 + rh(cell) * 0.3;
    float wear = vn(vWP.xz * 0.35) * 0.18;
    diffuseColor.rgb *= mix(0.55, tone + wear, mortar);
    diffuseColor.rgb *= 1.0 - smoothstep(0.82, 1.0, abs(vEdge)) * 0.35;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.95, 0.8), (1.0 - vn(vWP.xz * 0.08)) * 0.25);
  }`);
  };
  const P = [], E = [], I = [];
  const W = 2.6, STEP = 2.0;
  const nearCity = (x, z) => { for (const L of LOC_LIST) if (Math.hypot(x - L.x, z - L.z) < L.r * 0.42) return true; return false; };
  let strip = null;
  const flush = () => { strip = null; };
  const push = (x, z, dx, dz) => {
    const nx = -dz, nz = dx, base = P.length / 3;
    for (const s of [-1, 1]) { const px = x + nx * W * s, pz = z + nz * W * s; P.push(px, Math.max(heightAt(px, pz), heightAt(x, z) - 0.5) + 0.1, pz); E.push(s); }
    if (strip !== null) I.push(strip, strip + 1, base, strip + 1, base + 1, base);
    strip = base;
  };
  const stones = [];
  for (const r of ROADS) {
    flush(); let acc = 0;
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, z0] = r[i], [x1, z1] = r[i + 1], len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      for (let t = 0; t <= len; t += STEP) {
        const x = x0 + dx * t, z = z0 + dz * t;
        if (heightAt(x, z) < 0.35 || nearCity(x, z) || onTrack(x, z, 4)) { flush(); continue; }
        push(x, z, dx, dz);
        acc += STEP; if (acc > 160) { acc = 0; stones.push([x - dz * (W + 1), z + dx * (W + 1)]); }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('edge', new THREE.Float32BufferAttribute(E, 1));
  const nrm = new Float32Array(P.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; scene.add(mesh);
  // Meilensteine (Hermen) am Wegesrand
  for (const [x, z] of stones) { if (!isFree(x, z, 0.6)) continue; const h = heightAt(x, z); addStatic(G.box, M.marble2, x, h + 0.7, z, 0, 0, 0, 0.35, 1.4, 0.35); addStatic(G.sphere, M.marble2, x, h + 1.55, z, 0, 0, 0, 0.42, 0.45, 0.42); circleCol(x, z, 0.35); }
}

// ---------- Fuhrwerke, die über die Straßen fahren ----------
const TRAFFIC = [];
function roadPoint(r, s) {
  let acc = 0;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const [x0, z0] = r.pts[i], [x1, z1] = r.pts[i + 1], L = r.lens[i];
    if (s <= acc + L || i === r.pts.length - 2) { const t = clamp((s - acc) / L, 0, 1); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, (x1 - x0) / L, (z1 - z0) / L]; }
    acc += L;
  }
  return [r.pts[0][0], r.pts[0][1], 1, 0];
}
const DRIVER_LINES = ['Aus dem Weg!', 'Platz da, ich habe Oliven geladen!', 'Pass doch auf!', 'Hü! Weiter geht’s!', 'Ich muss vor Sonnenuntergang in der Stadt sein!', 'Vorsicht, die Amphoren!'];
function buildTraffic() {
  const roads = ROADS.map(pts => { const lens = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); tot += l; } return { pts, lens, tot }; }).filter(r => r.tot > 150);
  const N = QUALITY === 'hoch' ? 16 : 10;
  for (let i = 0; i < N; i++) {
    const r = roads[i % roads.length], style = ['karren', 'reise', 'karren', 'streit'][i % 4];
    const m = makeChariot(style); scene.add(m.root);
    const drv = makeHumanoid({ tunic: [0x8a6a3a, 0x5a6a3a, 0x6a3a2a, 0xd8ccb0][i % 4], beard: i % 2 === 0, hair: [0x2a1a0e, 0x5a4a3a, 0x9a9a9a][i % 3], skin: [0xc98f5e, 0xb07a4a, 0xd8a070][i % 3] });
    drv.root.position.set(0, 1.0, -1.3); m.root.add(drv.root); animateHumanoid(drv, 0, 0, { sitting: true });
    TRAFFIC.push({ m, drv, r, s: rand() * r.tot, dir: rand() < 0.5 ? 1 : -1, sp: rr(5, 7.5), v: 0, wait: 0, shout: 0, yaw: 0 });
  }
}
function updateTraffic(dt) {
  const P = player.pos;
  for (const w of TRAFFIC) {
    const [x0, z0] = roadPoint(w.r, w.s); const far = Math.hypot(x0 - P.x, z0 - P.z) > 320;
    // vor dem Spieler anhalten
    let want = w.sp;
    const [, , dx, dz] = roadPoint(w.r, w.s); const fx = dx * w.dir, fz = dz * w.dir;
    const px = P.x - x0, pz = P.z - z0, ahead = px * fx + pz * fz, side = Math.abs(px * fz - pz * fx);
    if (!curD && ahead > 0 && ahead < 7 && side < 2.6 && Math.abs(P.y - heightAt(x0, z0)) < 3) { want = 0; w.shout -= dt; if (w.shout <= 0 && !far) { w.shout = 4; floatText(x0, heightAt(x0, z0) + 3.2, z0, DRIVER_LINES[Math.floor(rand() * DRIVER_LINES.length)], '#ffe9b0'); } }
    w.v += (want - w.v) * Math.min(1, dt * (want ? 0.8 : 3));
    if (w.wait > 0) { w.wait -= dt; w.v = 0; }
    w.s += w.v * w.dir * dt;
    if (w.s > w.r.tot - 30) { w.s = w.r.tot - 30; w.dir = -1; w.wait = rr(6, 15); }
    if (w.s < 30) { w.s = 30; w.dir = 1; w.wait = rr(6, 15); }
    if (far) { w.m.root.visible = false; continue; }
    const [x, z, ddx, ddz] = roadPoint(w.r, w.s);
    const ox = -ddz * w.dir * 1.4, oz = ddx * w.dir * 1.4; // rechts fahren
    const wx = x - ox, wz = z - oz, h = heightAt(wx, wz);
    w.m.root.visible = h > 0.3 && !curD && !onTrack(wx, wz, 3);
    if (!w.m.root.visible) continue;
    w.yaw = angLerp(w.yaw, Math.atan2(ddx * w.dir, ddz * w.dir), Math.min(1, dt * 3));
    w.m.root.position.set(wx, Math.max(h, 0), wz); w.m.root.rotation.y = w.yaw;
    if (w.m.horses) for (const hh of w.m.horses) animateQuad(hh, w.v, dt);
    if (w.m.wheels) for (const wh of w.m.wheels) wh.rotation.x += w.v * dt / 0.65;
    // Spieler nicht durchfahren lassen
    const qx = P.x - wx, qz = P.z - wz, qd = Math.hypot(qx, qz);
    if (qd < 2.2 && !player.mounted && Math.abs(P.y - h) < 2.5) { P.x = wx + qx / (qd || 1) * 2.2; P.z = wz + qz / (qd || 1) * 2.2; }
  }
}

// ---------- Streitende Leute ----------
const QUARRELS = [
  ['Diese Ziege gehört MIR!', 'Sie stand aber in MEINEM Garten!', 'Dann hätte dein Garten einen Zaun haben sollen!', 'Ich gehe zum Archon!'],
  ['Du schuldest mir noch drei Drachmen!', 'Für diesen sauren Wein? Niemals!', 'Der Wein war bester Qualität!', 'Der war halb Essig!'],
  ['Athen ist die schönste Stadt der Welt!', 'Ha! Sparta hat die besten Krieger!', 'Und wir haben die Akropolis!', 'Ihr habt nur Philosophen!'],
  ['Die Erde ist eine Scheibe!', 'Unsinn, Pythagoras sagt, sie ist eine Kugel!', 'Dann würden wir doch runterfallen!', 'Frag doch einen Gelehrten!'],
  ['Dein Esel hat meine Feigen gefressen!', 'Mein Esel frisst nur die besten Feigen.', 'Das macht es nicht besser!', 'Er hat eben Geschmack!'],
  ['Mein Fisch war heute Morgen noch frisch!', 'Der riecht wie der Hades selbst!', 'Das ist der Duft des Meeres!', 'Das ist der Duft von letzter Woche!'],
  ['Zeus ist der Stärkste aller Götter!', 'Poseidon könnte ihn mit einer Welle wegspülen!', 'Zeus hat Blitze!', 'Poseidon hat ein Erdbeben!'],
  ['Du hast beim Würfeln geschummelt!', 'Ich habe einfach Glück!', 'Sechsmal hintereinander eine Sechs?', 'Die Götter lieben mich eben!'],
];
const ARGUERS = [];
function buildQuarrels() {
  const cities = LOC_LIST.filter(L => L.city && L.r >= 22);
  let n = 0;
  for (const L of cities) {
    if (n >= (QUALITY === 'hoch' ? 16 : 11)) break;
    if (rand() < 0.3) continue;
    const sp = findSpotNear(L, 6, L.r * 0.85, 2.2); if (!sp) continue;
    reserve(sp[0], sp[1], 2.2);
    const q = QUARRELS[n % QUARRELS.length], a = rand() * 6.28, ox = Math.cos(a) * 0.85, oz = Math.sin(a) * 0.85;
    const pal = [0x8a6a3a, 0x3a5a7a, 0x7a3a3a, 0xd8ccb0, 0x5a7a3a, 0x6a4a7a];
    const st = { q, line: 0, t: rand() * 2, calm: 0, a: null, b: null, L };
    const talkFn = function () {
      if (st.calm > 0) { talk([{ who: this.name, text: 'Schon gut, schon gut. Wir haben uns wieder vertragen – dank dir.' }]); return; }
      talk([{ who: this.name, text: '„' + q[0] + '“ – „' + q[1] + '“ Die beiden streiten sich lautstark und beachten dich kaum.', opts: [
        { label: 'Streit schlichten', fn: () => { st.calm = 300; addMoney(12); player.karma = (player.karma || 0) + 1; floatText(st.a.h.root.position.x, st.a.h.root.position.y + 2.4, st.a.h.root.position.z, 'Na gut …', '#c8f0c8'); banner('Streit geschlichtet', 'Die beiden geben sich die Hand. Sie schenken dir 12 Drachmen.'); } },
        { label: 'Anfeuern: „Gib’s ihm!“', fn: () => { st.t = 0; floatText(st.b.h.root.position.x, st.b.h.root.position.y + 2.4, st.b.h.root.position.z, 'Jetzt reicht’s!', '#ffb0a0', true); st.push = 1; } },
        { label: 'Weitergehen', fn: () => { } },
      ] }]);
    };
    st.a = addNPC(['Bauer', 'Händler', 'Fischer', 'Töpfer', 'Hirte'][n % 5] + ' ' + ['Kleon', 'Dion', 'Lykos', 'Phokas', 'Timon', 'Bias'][n % 6], sp[0] + ox, sp[1] + oz, { tunic: pal[n % 6], beard: n % 2 === 0, hair: [0x2a1a0e, 0x5a4a3a, 0x9a9a9a][n % 3] }, talkFn);
    st.b = addNPC(['Nachbar', 'Kunde', 'Händlerin', 'Weber', 'Wirt'][n % 5] + ' ' + ['Agis', 'Melas', 'Kallias', 'Theron', 'Nikon', 'Pheres'][n % 6], sp[0] - ox, sp[1] - oz, { tunic: pal[(n + 3) % 6], beard: n % 3 === 0, hair: [0x3a2a1a, 0x1a1a1a, 0x7a6a5a][n % 3], veil: (n % 5 === 2) ? 0xd8c8a8 : undefined }, talkFn);
    st.a.argue = st; st.b.argue = st; st.a.partner = st.b; st.b.partner = st.a;
    ARGUERS.push(st); n++;
  }
}
function updateQuarrels(dt) {
  const P = player.pos;
  for (const st of ARGUERS) {
    if (st.calm > 0) { st.calm -= dt; continue; }
    const pa = st.a.h.root.position; if (Math.hypot(pa.x - P.x, pa.z - P.z) > 35 || dialog) continue;
    st.t -= dt;
    if (st.t <= 0) { st.t = 2.6; const who = st.line % 2 ? st.b : st.a, p = who.h.root.position; floatText(p.x, p.y + 2.3, p.z, st.q[st.line % st.q.length], st.line % 2 ? '#ffd0b0' : '#fff0c0'); st.line++; who.shoutT = 1.6; }
    if (st.push > 0) { st.push -= dt; if (st.push <= 0) { st.a.shoutT = 2; st.b.stagger = 0.6; } }
  }
}
function animateArguer(n, dt) {
  const st = n.argue; if (!st || st.calm > 0 || n.talking > 0) return false;
  const p = n.h.root.position, q = n.partner.h.root.position;
  n.yaw = angLerp(n.yaw, Math.atan2(q.x - p.x, q.z - p.z), Math.min(1, dt * 5));
  n.h.root.rotation.y = n.yaw;
  animateHumanoid(n.h, 0, dt, {});
  n.shoutT = Math.max(0, (n.shoutT || 0) - dt);
  const t = performance.now() / 1000;
  if (n.shoutT > 0) { n.h.armR.rotation.x = -1.2 + Math.sin(t * 9) * 0.5; n.h.armL.rotation.x = -0.8 + Math.sin(t * 7 + 1) * 0.4; n.h.foreR.rotation.x = -0.6; n.h.armR.rotation.z = 0.25; n.h.head.rotation.x = -0.12; }
  else { n.h.armL.rotation.x = -0.25; n.h.armR.rotation.x = -0.25; n.h.foreL.rotation.x = -1.6; n.h.foreR.rotation.x = -1.6; n.h.armL.rotation.z = -0.35; n.h.armR.rotation.z = 0.35; }
  if (n.stagger > 0) { n.stagger -= dt; n.h.root.rotation.x = -Math.sin(n.stagger / 0.6 * Math.PI) * 0.25; } else n.h.root.rotation.x = 0;
  return true;
}
// ============================================================
// Lebendige Welt: kleine Szenen mit Menschen und Tieren
// ============================================================
const AMB = [];
const TUN = [0x8a6a3a, 0x3a5a7a, 0x7a3a3a, 0xd8ccb0, 0x5a7a3a, 0x6a4a7a, 0xb08a5a];
function ambNPC(kind, x, z, look, extra = {}) {
  const h = makeHumanoid(Object.assign({ tunic: pick(TUN), hair: pick([0x2a1a0e, 0x4a2a1a, 0x1a1008, 0x8a8a8a]), skin: pick([0xc98f5e, 0xb57a4c, 0xd9a577]), beard: rand() < 0.4 }, look));
  scene.add(h.root);
  const a = Object.assign({ kind, h, x, z, y: groundAt(x, z), yaw: 0, ph: rand() * 6.28 }, extra); h.root.position.set(x, a.y, z); AMB.push(a); return a;
}
function shoreSpot(L, rMin = 5, rMax = 120) { for (let r = rMin; r < rMax; r += 3) for (let a = 0; a < 6.28; a += 0.25) { const x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r; if (heightAt(x, z) > 0.6 && heightAt(x + Math.cos(a) * 4, z + Math.sin(a) * 4) < -0.6 && isFree(x, z, 1.5)) return [x, z, Math.atan2(Math.cos(a), Math.sin(a))]; } return null; }
function makeDonkey() {
  const d = makeHorse(0x8a8278, false); d.root.scale.set(0.68, 0.62, 0.62);
  charMesh([[BOXG(), 0x7a5a3a, -0.55, 1.55, -0.1, 0, 0, 0, 0.35, 0.55, 0.8], [BOXG(), 0x7a5a3a, 0.55, 1.55, -0.1, 0, 0, 0, 0.35, 0.55, 0.8], [SPH(), M.terracotta.color.getHex(), 0, 2.0, -0.1, 0, 0, 0, 0.3, 0.35, 0.3], [BOXG(), 0xd8ccb0, 0, 1.85, -0.1, 0, 0, 0, 1.0, 0.08, 1.0]], 0, d.root);
  return d;
}
const CARAVANS = [];
function buildAmbient() {
  // Wein trinkende Gäste in den Tavernen
  for (const tv of TAVERNS) {
    if (!tv.seats) continue;
    tv.seats.slice(0, QUALITY === 'hoch' ? 4 : 2).forEach((s, i) => { const a = ambNPC('drink', s[0], s[1], {}, { yaw: s[2], seatY: tv.box.y - 0.2 }); a.y = a.seatY; const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.12, 8), M.terracotta); cup.position.set(0, -0.32, 0.06); a.h.foreR.add(cup); });
  }
  // Kinder spielen auf den Marktplätzen
  for (const k of ['athen', 'sparta', 'korinth', 'theben', 'rhodos']) {
    const L = LOCS[k]; if (!L) continue; const c = k === 'athen' ? SPOTS.agora : [L.x + 6, L.z - 6];
    for (let i = 0; i < (QUALITY === 'hoch' ? 4 : 3); i++) ambNPC('kid', c[0], c[1], { scale: 0.58, beard: false, tunic: pick([0xe8e0cc, 0x9b3b2b, 0x3a6a8a, 0xd8c040]) }, { cx: c[0], cz: c[1], ph: i / 4 * 6.28, r: 4 + (i % 2) * 1.5 });
  }
  // Soldaten trainieren mit Schwertern
  for (const k of ['sparta', 'athen', 'theben']) {
    const L = LOCS[k]; if (!L) continue; const sp = findSpotNear(L, L.r * 0.5, L.r * 1.1, 4); if (!sp) continue; reserve(sp[0], sp[1], 4);
    for (const s of [-1, 1]) for (const lane of [-1.5, 1.5]) ambNPC('spar', sp[0] + s * 0.95, sp[1] + lane, { tunic: k === 'sparta' ? 0x8e1717 : 0x2a4d8f, armor: 0x9a8a5a, helmet: true, crest: k === 'sparta' ? 0xa01818 : 0x1c3a7a, shield: true, weapon: 'sword', greaves: true }, { yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, side: s, ph: lane > 0 ? 0 : 1.5 });
  }
  // Fischer flicken ihre Netze
  for (const k of ['piraeus', 'kreta', 'ithaka', 'rhodos', 'thera']) {
    const L = LOCS[k]; if (!L) continue; const s = shoreSpot(L); if (!s) continue;
    const a = ambNPC('net', s[0], s[1], { tunic: 0x6a7a8a, pants: 0x3a3024, beard: true, hair: 0x8a8a8a }, { yaw: s[2] }); a.y = groundAt(s[0], s[1]) - 0.6;
    const net = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 1.6), lam(0x9a8a6a)); net.position.set(s[0] + Math.sin(s[2]) * 1.1, groundAt(s[0], s[1]) + 0.05, s[1] + Math.cos(s[2]) * 1.1); net.rotation.y = s[2]; scene.add(net);
  }
  // Menschen beten in den Tempeln
  for (const sp of [SPOTS.pythia, SPOTS.shrine, [LOCS.olympia.x, LOCS.olympia.z]]) {
    if (!sp) continue;
    for (let i = 0; i < 3; i++) { const x = sp[0] + (i - 1) * 1.6, z = sp[1] + 7; ambNPC('pray', x, z, { tunic: pick([0xf2ecdc, 0xe8e0cc, 0x6b2f7a]), veil: rand() < 0.5 ? 0xe8dcc0 : undefined }, { yaw: Math.atan2(sp[0] - x, sp[1] - z) }); }
  }
  // Schiffsreparatur im Hafen von Piräus
  { const s = shoreSpot(LOCS.piraeus, 25, 160); if (s) { const sh = makeShip(); sh.root.scale.setScalar(0.7); sh.root.position.set(s[0], groundAt(s[0], s[1]) + 0.6, s[1]); sh.root.rotation.set(0, s[2] + Math.PI / 2, 0.22); scene.add(sh.root);
    for (let i = 0; i < 3; i++) { const ox = s[0] + Math.cos(s[2]) * (i - 1) * 3 + Math.sin(s[2]) * -2.2, oz = s[1] - Math.sin(s[2]) * (i - 1) * 3 + Math.cos(s[2]) * -2.2; ambNPC('repair', ox, oz, { tunic: 0x7a5a3a, pants: 0x3a3024, weapon: 'hammer' }, { yaw: s[2], ph: i * 0.7 }); addStatic(G.cyl8, M.wood, ox + Math.sin(s[2]) * 0.8, groundAt(ox, oz) + 2, oz + Math.cos(s[2]) * 0.8, 0, 0, 0, 0.12, 4, 0.12); } } }
  // Lagerfeuer, an denen nachts Menschen sitzen
  for (const k of ['athen', 'theben', 'olympia', 'delphi', 'troja', 'ephesos']) {
    const L = LOCS[k]; if (!L) continue; const sp = findSpotNear(L, L.r * 0.6, L.r * 1.2, 4); if (!sp) continue; reserve(sp[0], sp[1], 4); campfire(sp[0], sp[1]);
    for (let i = 0, nn = QUALITY === 'hoch' ? 4 : 3; i < nn; i++) { const a = i / nn * 6.28 + 0.4, x = sp[0] + Math.cos(a) * 1.9, z = sp[1] + Math.sin(a) * 1.9; const n = ambNPC('fire', x, z, {}, { yaw: Math.atan2(sp[0] - x, sp[1] - z) }); n.y = groundAt(x, z) - 0.55; }
  }
  // Händler mit Eseln auf den Straßen
  const roads = ROADS.map(pts => { const lens = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); tot += l; } return { pts, lens, tot }; }).filter(r => r.tot > 150);
  for (let i = 0; i < 6; i++) { const r = roads[(i * 3) % roads.length], d = makeDonkey(); scene.add(d.root); const t = ambNPC('caravan', 0, 0, { tunic: pick(TUN), beard: true, weapon: 'staff' }); CARAVANS.push({ d, t, r, s: rand() * r.tot, dir: rand() < 0.5 ? 1 : -1, wait: 0 }); }
  finalizeStatic();
}
function updateAmbient(dt) {
  const P = player.pos, t = clock.elapsedTime, night = isNight(), raid = RAID.on;
  for (const a of AMB) {
    if (a.kind === 'caravan') continue;
    const d = Math.hypot(a.x - P.x, a.z - P.z), vis = d < (QUALITY === 'hoch' ? 110 : 75) && !curD && (a.kind !== 'fire' || night) && (a.kind !== 'drink' || d < 40);
    a.h.root.visible = vis; if (!vis) continue;
    const h = a.h; a.ph += dt;
    if (a.kind === 'kid') {
      if (raid && Math.hypot(a.cx - raid.L.x, a.cz - raid.L.z) < raid.L.r + 25) { h.root.visible = false; continue; } // Kinder verstecken sich bei Überfällen
      const w = a.ph * (a.r > 4.5 ? -0.9 : 1.1); a.x = a.cx + Math.cos(w) * a.r; a.z = a.cz + Math.sin(w) * a.r; a.yaw = w + (a.r > 4.5 ? Math.PI : 0);
      h.root.position.set(a.x, groundAt(a.x, a.z) + Math.abs(Math.sin(a.ph * 6)) * 0.08, a.z); h.root.rotation.y = a.yaw; animateHumanoid(h, 5.5, dt, {});
      if (rand() < dt * 0.05) floatText(a.x, groundAt(a.x, a.z) + 1.6, a.z, pick(['Fang mich doch!', 'Hihi!', 'Du bist dran!', 'Schneller!']), '#fff0c0');
      continue;
    }
    h.root.position.set(a.x, a.y, a.z); h.root.rotation.y = a.yaw;
    if (a.kind === 'drink' || a.kind === 'fire') {
      animateHumanoid(h, 0, dt, { sitting: true });
      const sip = Math.sin(a.ph * 0.8) > 0.75; if (a.kind === 'drink') { h.armR.rotation.x = sip ? -2.2 : -0.9; h.foreR.rotation.x = sip ? -1.9 : -0.9; h.head.rotation.x = sip ? -0.35 : 0.05; }
      else { h.armL.rotation.x = h.armR.rotation.x = -1.1; h.foreL.rotation.x = h.foreR.rotation.x = -0.6; }
      if (rand() < dt * 0.03 && d < 30) floatText(a.x, a.y + 2.2, a.z, pick(a.kind === 'drink' ? ['Auf Dionysos!', 'Noch einen Krug!', 'Hast du von der Hydra gehört?', 'Ein guter Wein aus Samos!'] : ['… und dann kam der Zyklop!', 'Die Sterne sind klar heute.', 'Erzähl noch eine Geschichte!']), '#ffe9b0');
    } else if (a.kind === 'spar') {
      const k = (Math.sin(a.ph * 2.4 + (a.side > 0 ? 0 : Math.PI)) + 1) / 2;
      animateHumanoid(h, 0, dt, { attack: k > 0.8 ? (k - 0.8) * 5 : 0, block: k < 0.25 });
      if (k > 0.97 && rand() < 0.2 && d < 40) sfx('block');
    } else if (a.kind === 'net') {
      animateHumanoid(h, 0, dt, { sitting: true }); h.armL.rotation.x = -0.9 + Math.sin(a.ph * 3) * 0.2; h.armR.rotation.x = -0.9 - Math.sin(a.ph * 3) * 0.2; h.foreL.rotation.x = h.foreR.rotation.x = -0.8; h.head.rotation.x = 0.4;
    } else if (a.kind === 'pray') {
      animateHumanoid(h, 0, dt, {}); h.root.position.y = a.y - 0.42; h.legL.rotation.x = h.legR.rotation.x = -0.15; h.kneeL.rotation.x = h.kneeR.rotation.x = 1.55;
      const up = Math.sin(a.ph * 0.7) > 0; h.armL.rotation.x = h.armR.rotation.x = up ? -2.7 : -0.4; h.armL.rotation.z = -0.3; h.armR.rotation.z = 0.3; h.head.rotation.x = up ? -0.3 : 0.4;
    } else if (a.kind === 'repair') {
      const k = (a.ph * 1.6) % 1; animateHumanoid(h, 0, dt, { attack: 1 - k }); if (k < dt * 1.6 && d < 45) { sfx('block'); if (rand() < 0.3) floatText(a.x, a.y + 2.2, a.z, 'Klopf!', '#d8c8a8'); }
    }
  }
  // Esel-Karawanen
  for (const c of CARAVANS) {
    if (c.wait > 0) c.wait -= dt; else c.s += 1.7 * c.dir * dt;
    if (c.s > c.r.tot - 40) { c.s = c.r.tot - 40; c.dir = -1; c.wait = rr(8, 20); } if (c.s < 40) { c.s = 40; c.dir = 1; c.wait = rr(8, 20); }
    const [x, z, dx, dz] = roadPoint(c.r, c.s), ox = -dz * c.dir * 2.2, oz = dx * c.dir * 2.2, wx = x - ox, wz = z - oz;
    const vis = Math.hypot(wx - P.x, wz - P.z) < 160 && !curD && heightAt(wx, wz) > 0.3 && !onTrack(wx, wz, 3); c.d.root.visible = vis; c.t.h.root.visible = vis; if (!vis) continue;
    const yaw = Math.atan2(dx * c.dir, dz * c.dir), sp = c.wait > 0 ? 0 : 1.7;
    c.d.root.position.set(wx, groundAt(wx, wz), wz); c.d.root.rotation.y = yaw; animateQuad(c.d, sp * 1.6, dt);
    const tx = wx - Math.sin(yaw) * 1.6 + Math.cos(yaw) * 0.9, tz = wz - Math.cos(yaw) * 1.6 - Math.sin(yaw) * 0.9;
    c.t.h.root.position.set(tx, groundAt(tx, tz), tz); c.t.h.root.rotation.y = yaw; animateHumanoid(c.t.h, sp, dt, {});
  }
}
function updateNPCs(dt) {
  for (const n of npcs) {
    const p = n.h.root.position;
    const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
    if (d > 220) { n.h.root.visible = false; continue; }
    n.h.root.visible = true;
    let spd = 0;
    n.talking -= dt;
    if (RAID.on && n.wander && Math.hypot(p.x - RAID.on.L.x, p.z - RAID.on.L.z) < RAID.on.L.r + 25) { const ex = RAID.on.list.find(e => !e.dead); if (ex) { const a = Math.atan2(p.x - ex.x, p.z - ex.z); n.yaw = angLerp(n.yaw, a, Math.min(1, dt * 6)); const q = { x: p.x + Math.sin(n.yaw) * 4.5 * dt, z: p.z + Math.cos(n.yaw) * 4.5 * dt }; if (heightAt(q.x, q.z) > 1 && Math.hypot(q.x - n.home[0], q.z - n.home[1]) < 45) { resolveCollisions(q, 0.4); p.x = q.x; p.z = q.z; } p.y = groundAt(p.x, p.z); n.h.root.rotation.y = n.yaw; animateHumanoid(n.h, 4.5, dt, {}); n.h.armL.rotation.x = -2.8; n.h.armR.rotation.x = -2.8; if (rand() < dt * 0.3) floatText(p.x, p.y + 2.3, p.z, pick(['Hilfe!', 'Banditen!', 'Lauft!', 'Rettet die Kinder!']), '#ffb0a0'); continue; } }
    if (d < 5 || n.talking > 0) n.yaw = angLerp(n.yaw, Math.atan2(player.pos.x - p.x, player.pos.z - p.z), Math.min(1, dt * 4));
    else if (n.wander) {
      n.wt -= dt;
      if (n.wt <= 0) { n.wt = rr(4, 10); const a = rand() * 6.28, r = rand() * n.wander; n.tx = n.home[0] + Math.cos(a) * r; n.tz = n.home[1] + Math.sin(a) * r; if (heightAt(n.tx, n.tz) < 1 || onTrack(n.tx, n.tz, 2)) { n.tx = n.home[0]; n.tz = n.home[1]; } }
      const dx = n.tx - p.x, dz = n.tz - p.z, dd = Math.hypot(dx, dz);
      if (dd > 0.6) {
        spd = 1.8; const q = { x: p.x + dx / dd * spd * dt, z: p.z + dz / dd * spd * dt };
        if (resolveCollisions(q, 0.4)) { n.wt = Math.min(n.wt, 0.5); }
        p.x = q.x; p.z = q.z; n.yaw = angLerp(n.yaw, Math.atan2(dx, dz), Math.min(1, dt * 5));
      }
    }
    p.y = groundAt(p.x, p.z);
    if (n.argue && animateArguer(n, dt)) continue;
    n.h.root.rotation.y = n.yaw;
    animateHumanoid(n.h, spd, dt, { idleTalk: n.talking > 0 && dialog });
  }
}
const SKY = {
  day: { top: new THREE.Color(0x3d7fd0), bottom: new THREE.Color(0xcfe3f2) },
  dusk: { top: new THREE.Color(0x3a4a8a), bottom: new THREE.Color(0xf0a060) },
  night: { top: new THREE.Color(0x040a1c), bottom: new THREE.Color(0x14203a) },
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _sunDir = new V3();
function updateSky(dt) {
  if (NET.online && NET.clock) S.time = netTime(); // online: gemeinsame Tageszeit der Lobby
  else S.time = (S.time + dt / 480) % 1; // 8 Minuten pro Tag
  if (curD) {
    const T = THEMES[curD.theme], P = player.pos;
    sky.visible = false; stars.visible = false; water.visible = false; for (const c of clouds) c.visible = false;
    scene.fog.color.setHex(0x0a0806); scene.fog.near = 14; scene.fog.far = 95;
    sun.intensity = 0; hemi.intensity = 0.55 + flash * 3; hemi.color.setHex(T.light); hemi.groundColor.setHex(0x30241a);
    torch.intensity = 45; torch.color.setHex(T.light); torch.position.set(P.x, P.y + 3.2, P.z);
    flash = Math.max(0, flash - dt * 3);
    $('clock').textContent = '⛰ Unter der Erde';
    return;
  }
  sky.visible = true; stars.visible = true; water.visible = true; for (const c of clouds) c.visible = true;
  scene.fog.near = 220; scene.fog.far = 1300; if (torch) torch.intensity = 0;
  const a = (S.time - 0.25) * Math.PI * 2;
  const elev = Math.sin(a);
  _sunDir.set(Math.cos(a) * 0.8, elev, 0.35).normalize();
  const dayT = smooth(-0.12, 0.25, elev), duskT = Math.max(0, 1 - Math.abs(elev) / 0.3) * smooth(-0.25, 0.0, elev);
  _c1.copy(SKY.night.top).lerp(SKY.day.top, dayT); _c2.copy(SKY.night.bottom).lerp(SKY.day.bottom, dayT);
  _c1.lerp(SKY.dusk.top, duskT * 0.5); _c2.lerp(SKY.dusk.bottom, duskT * 0.8);
  skyMat.uniforms.top.value.copy(_c1); skyMat.uniforms.bottom.value.copy(_c2);
  skyMat.uniforms.sunDir.value.copy(_sunDir);
  skyMat.uniforms.sunCol.value.setRGB(1, 0.85 + 0.1 * dayT, 0.6 + 0.3 * dayT).multiplyScalar(smooth(-0.1, 0.05, elev));
  scene.fog.color.copy(_c2);
  starMat.opacity = smooth(0.0, -0.2, elev);
  const P = player.pos;
  if (elev > -0.05) { sun.position.set(P.x + _sunDir.x * 250, P.y + _sunDir.y * 250, P.z + _sunDir.z * 250); sun.intensity = 2.2 * smooth(-0.05, 0.2, elev); sun.color.setRGB(1, 0.8 + 0.15 * dayT, 0.6 + 0.3 * dayT); }
  else { sun.position.set(P.x - _sunDir.x * 250, P.y - _sunDir.y * 250, P.z - _sunDir.z * 250); sun.intensity = 0.45 * smooth(-0.05, -0.3, elev); sun.color.setRGB(0.6, 0.7, 1.0); }
  sun.target.position.set(P.x, P.y, P.z);
  hemi.intensity = 0.3 + 0.75 * dayT + flash * 3;
  hemi.color.setRGB(0.6 + 0.2 * dayT, 0.7 + 0.2 * dayT, 1.0);
  hemi.groundColor.setRGB(0.35 * dayT + 0.08, 0.3 * dayT + 0.08, 0.2 * dayT + 0.12);
  flash = Math.max(0, flash - dt * 3);
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  const hrs = (S.time * 24 + 0) % 24;
  $('clock').textContent = (elev > 0 ? '☀ ' : '☾ ') + String(Math.floor(hrs)).padStart(2, '0') + ':' + String(Math.floor((hrs % 1) * 60)).padStart(2, '0');
}
function camBlocked(x, y, z) {
  const list = cgrid.get(ckey(Math.floor(x / CGRID), Math.floor(z / CGRID)));
  if (!list) return false;
  for (const c of list) if (c.t === 'b' && c.top > 1e8 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return true;
  return false;
}
function updateCamera(dt) {
  { const CI = (INV && INV.lock) ? INV : (EV && EV.lock) ? EV : null; if (CI && CI.camPos) { camera.position.lerp(CI.camPos, Math.min(1, dt * 3)); if (camera.position.distanceTo(CI.camPos) > 18) camera.position.copy(CI.camPos); if (camShake > 0) { camShake = Math.max(0, camShake - dt); camera.position.x += (Math.random() - 0.5) * camShake; camera.position.y += (Math.random() - 0.5) * camShake; } camera.lookAt(CI.camLook); return; } }
  const P = player.pos;
  const tgt = new V3(P.x, P.y + (player.form === 'drache' ? 3.2 : player.form === 'titan' ? 4.6 : player.form === 'centaur' ? 2.8 : player.bird ? 1.5 : player.sailing || player.riding ? 3.5 : player.mounted && horse && horse.siege ? 4.6 : player.mounted || player.flying ? 3.0 : 1.75) + (player.swimming && !player.gear.includes('poseidon') ? -0.6 : 0), P.z);
  if (player.bowMode && !player.sailing) { tgt.x += Math.cos(camYaw) * 0.8; tgt.z -= Math.sin(camYaw) * 0.8; tgt.y += 0.2; }
  const cs = updateCamera.s || (updateCamera.s = tgt.clone());
  const onFoot = player.form !== 'drache' && !player.bird && !player.flying && !player.sailing && !player.riding && !player.adminFly && !player.swimming;
  if (!onFoot || Math.abs(cs.y - tgt.y) > 4) cs.copy(tgt); else { cs.x = tgt.x; cs.z = tgt.z; cs.y += (tgt.y - cs.y) * (1 - Math.exp(-dt * 12)); }
  tgt.copy(cs);
  if (camShake > 0) { camShake = Math.max(0, camShake - dt); tgt.x += (Math.random() - 0.5) * camShake * 0.8; tgt.y += (Math.random() - 0.5) * camShake * 0.8; }
  if (player.landT > 0) { player.landT -= dt; tgt.y -= Math.sin(player.landT / 0.25 * Math.PI) * 0.18; }
  const inTav = !curD && insideTavern(P);
  let dist = (inTav ? 4 : player.form === 'drache' ? 15 : player.form === 'titan' ? 13 : player.bird ? 12 : player.sailing || player.riding ? 17 : player.flying ? 11 : player.mounted ? (horse && horse.siege ? 12 : 9) : 6.5) * camZoom * (player.bowMode && !player.sailing ? 0.7 : 1);
  const dx = Math.sin(camYaw) * Math.cos(camPitch), dy = Math.sin(camPitch), dz = Math.cos(camYaw) * Math.cos(camPitch);
  for (let k = 0.12; k <= 1.0001; k += 0.08) { if (camBlocked(tgt.x + dx * dist * k, tgt.y + dy * dist * k, tgt.z + dz * dist * k)) { dist *= Math.max(0.12, k - 0.1); break; } }
  if (updateCamera.d === undefined || dist < updateCamera.d) updateCamera.d = dist; else updateCamera.d += (dist - updateCamera.d) * (1 - Math.exp(-dt * 2.5));
  dist = updateCamera.d;
  const cx = tgt.x + dx * dist, cz = tgt.z + dz * dist;
  let cy = tgt.y + dy * dist;
  if (curD) cy = Math.min(cy, curD.O.y + curD.H - 0.8);
  else { cy = Math.max(cy, heightAt(cx, cz) + 0.6, 0.4); const tv = insideTavern(P); if (tv) cy = Math.min(cy, tv.box.y + 3.9); }
  camera.position.set(cx, cy, cz);
  camera.lookAt(tgt);
}
let lastLoc = null, saveT = 0;
function updateHUD() {
  $('hpFill').style.width = (player.hp / player.maxHp * 100) + '%';
  $('hpText').textContent = Math.ceil(player.hp) + ' / ' + player.maxHp;
  $('stFill').style.width = player.stamina + '%';
  $('money').textContent = player.money; $('potions').textContent = player.potions;
  const ab = [];
  ab.push(player.mounted ? '[R] Absteigen' : '[R] ' + HORSES[player.horse || 'gaul'].name);
  if (ownedSieges().length) ab.push(player.mounted && HORSES[player.horse].siege ? '[N] Kriegsgerät abstellen' : '[N] Kriegsgerät');
  if (player.form === 'drache') ab.push((player.boostCd || 0) > clock.elapsedTime ? 'Boost ' + Math.ceil(player.boostCd - clock.elapsedTime) + ' s' : '[X] 🚀 Boost'); if (player.form === 'drache') ab.push('[Q] ☄️ Feuerkugel'); else ab.push('[X] ' + (player.bowMode ? (player.gear.includes('keraunos') ? 'Keraunos' : 'Schwert') : player.blitzMode ? 'Schwert' : 'Bogen'), '[I] Held');
  if (player.gear.includes('keraunos')) ab.push(player.blitzCd > 0 ? 'Blitz ' + player.blitzCd.toFixed(1) + ' s' : '[V] Blitz werfen');
  if (player.gear.includes('blitzvogel')) ab.push(player.bird ? '[U] Zurückverwandeln' : '[U] Blitzadler');
  if (player.gear.includes('sirene')) ab.push(player.form === 'siren' ? '[J] Zurückverwandeln' : '[J] Sirene');
  if (player.gear.includes('olympdrache')) ab.push(player.form === 'drache' ? '[Y] Zurückverwandeln' : '[Y] 🐉 Drache');
  if (player.gear.includes('titanform')) ab.push(player.form === 'titan' ? '[0] Zurückverwandeln' : '[0] 🗿 Titan');
  if (player.gear.includes('kentaur')) ab.push(player.form === 'centaur' ? '[K] Zurückverwandeln' : '[K] Kentaur');
  if (NET.account && NET.account.admin) ab.push('[P] Admin');
  if (player.hasShip && player.sailing) ab.push('⛵ Rumpf ' + Math.round(player.shipHp ?? shipHpMax()) + '/' + shipHpMax() + ' · ⚔ Geschütz feuern');
  if (player.hasShip) ab.push(player.sailing ? '[B/E] Anlegen' + (NET.id && shipCrew(NET.id).length ? ' · Passagiere ' + (shipCrew(NET.id).length + 1) + '/10' : '') : '[B] Schiff');
  if (player.gear.includes('pegasus')) { ab.push(player.flying ? '[T] Landen' : '[T] Pegasus'); ab.push(player.medCd > 0 ? 'Medusa: ' + Math.ceil(player.medCd) + ' s' : '[G] Medusenhaupt'); }
  if (player.relics.length) ab.push('Relikte ' + player.relics.length + '/6');
  if (player.blessed) ab.push(player.zapCd > 0 ? 'Blitz: ' + Math.ceil(player.zapCd) + ' s' : '[Q] Blitz des Zeus bereit');
  $('abilities').textContent = ab.join('  ·  ');
  $('wanted').textContent = player.wanted ? 'GESUCHT  ' + '★'.repeat(player.wanted) + '☆'.repeat(5 - player.wanted) : '';
  $('bountyText').textContent = S.bounty ? '☠ Kopfgeld: ' + S.bounty.name + ' – ' + S.bounty.reward + ' Drachmen' : '';
  $('allyText').textContent = allies.length ? (allies.length <= 4 ? '⚔ Gefolge: ' + allies.map(a => a.def.name.split(' ').pop() + ' ' + Math.ceil(a.hp)).join(', ') : '⚔ Gefolge ' + allies.length + '/' + MAX_ALLIES + ': ' + Object.entries(allies.reduce((o, a) => { const k = a.def.name.split(' ').pop(); o[k] = (o[k] || 0) + 1; return o; }, {})).map(([k, n]) => k + ' ×' + n).join(', ')) : ''
  { const gt = guardTotal(); if (gt) $('allyText').textContent += (allies.length ? ' · ' : '') + '🛡 Stadtwache ' + gt + ' · Soldaten ' + armySize() + '/' + MAX_ALLIES; }
  nearInter = dialog ? null : findInteractable();
  updateTouchUI();
  $('prompt').innerHTML = nearInter ? '<b>E</b>' + (typeof nearInter.label === 'function' ? nearInter.label() : nearInter.label) : '';
  // Ortsnamen
  let cur = null;
  for (const L of LOC_LIST) if (!L.hidden && Math.hypot(player.pos.x - L.x, player.pos.z - L.z) < L.r + 10) cur = L;
  RUINS.forEach((r, i) => { if (Math.hypot(player.pos.x - r.x, player.pos.z - r.z) < (r.discR || 26)) { cur = r; if (!S.found.includes(i)) { S.found.push(i); toast('Entdeckt: ' + r.name, 'gold'); } } });
  if (!curD) for (const d of DUNGEONS) if (Math.hypot(player.pos.x - d.at[0], player.pos.z - d.at[1]) < 22) { cur = d; if (!S.foundD.includes(d.idx)) { S.foundD.push(d.idx); toast('Entdeckt: ' + d.name, 'gold'); } }
  if (cur && cur !== lastLoc) showLoc(cur.sub ? cur : { name: cur.name, sub: cur.chest && cur.chest.opened ? 'Geplündert' : cur.kind === 'forest' ? 'Mythenwald – Fabelwesen hüten einen Schatz' : cur.kind === 'old' ? 'Alte Ruinen – von Skeletten bewacht' : 'Vergessener Tempel – bewacht' });
  lastLoc = cur;
}

function animateWorld(dt, t) {
  U_TIME.value = t; updateGrass();
  if (started && !paused) { updateTraffic(dt); updateQuarrels(dt); updateWildlife(dt); updateArena(dt); updateSeaShips(dt); updateBoarding(dt); updateRealm(dt); updateFishing(dt); updateRaids(dt); updateAmbient(dt); if ((updateSideQuests.t = (updateSideQuests.t || 0) + dt) > 1) { updateSideQuests.t = 0; if (!updateSideQuests.init) { updateSideQuests.init = 1; S.sq = S.sq || {}; for (const q of SIDEQ) if (S.sq[q.id] === 'active' && q.setup) q.setup(); updateSideText(); } updateSideQuests(); applyFurniture(); } if ((checkFoal.t = (checkFoal.t || 0) + dt) > 2) { checkFoal.t = 0; checkFoal(); } }
  for (const f of fires) { f.scale.y = (f.userData.base || (f.userData.base = f.scale.y)) * (1 + Math.sin(t * 13 + f.position.x) * 0.15 + Math.sin(t * 7.3) * 0.08); f.rotation.y += dt * 2; }
  for (const c of clouds) { c.position.x += dt * 4; if (c.position.x > player.pos.x + 1700) c.position.x -= 3400; }
  water.position.set(player.pos.x, Math.sin(t * 0.6) * 0.08 + (EV ? EV.waterY : 0), player.pos.z);
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t -= dt; if (b.line.material) b.line.material.opacity = Math.max(0, b.t / 0.35); else b.line.intensity = 60 * Math.max(0, b.t / 0.35); if (b.t <= 0) { scene.remove(b.line); bolts.splice(i, 1); } }
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  if (started && !paused) {
    updatePlayer(dt);
    for (const e of enemies) updateEnemy(e, dt);
    updateNPCs(dt);
    updateRemotes(dt); updateSleep(dt); updateGuards(dt); updateInvasion(dt); updateEV(dt); netSend(dt); updateAllies(dt); updateWanted(dt); updateArrows(dt); updateFireballs(dt); updateOly(dt); updateStrikes(dt); updateSirens(dt); updateForms(dt);
    updatePickups(dt, t);
    updateSky(dt);
    animateWorld(dt, t);
    S.played += dt;
    saveT += dt; if (saveT > 15) { saveT = 0; save(); }
    if (locTimer > 0) { locTimer -= dt; if (locTimer <= 0) $('locName').style.opacity = 0; }
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('banner').style.opacity = 0; }
  } else if (!started) {
    // Menü: langsamer Kameraflug um die Akropolis
    const a = t * 0.05;
    camera.position.set(Math.sin(a) * 90, 55, -35 + Math.cos(a) * 90); camera.lookAt(0, 22, -35);
    updateSky(0); sky.position.copy(camera.position); stars.position.copy(camera.position);
    sun.position.set(camera.position.x + _sunDir.x * 250, 22 + _sunDir.y * 250, -35 + _sunDir.z * 250); sun.target.position.set(0, 22, -35);
    animateWorld(dt, t);
  }
  if (started) { updateCamera(dt); updateHUD(); if (!paused) drawMinimap(); if (mapOpen) drawBigMap(); }
  renderer.render(scene, camera);
  drawOverlay(started && !paused ? dt : 0);
}

// ============================================================
// Start
// ============================================================
function startGame(fromSave) {
  const sv = fromSave ? loadSave() : null;
  if (sv) {
    Object.assign(S, sv.S);
    Object.assign(player, sv.p);
    player.pos.set(sv.p.x, groundAt(sv.p.x, sv.p.z) + 0.5, sv.p.z); player.realm = sv.p.x > 9000;
    if ((sv.v || 0) < 3) { player.wTier = (player.wTier || 0) + 1; if (player.shieldTier === undefined || player.shieldTier === 0) player.shieldTier = 2; }
    if (player.realm) { if (groundAt(sv.p.x, sv.p.z) < REALM.Y - 5) { const T2 = (S.trial || {}); const sp = T2.done ? [REALM.X, REALM.Z + 20] : [REALM.CT[0], REALM.CT[1] + 28]; player.pos.set(sp[0], REALM.Y + 0.5, sp[1]); } }
    else if ((sv.v || 0) < 2 || groundAt(sv.p.x, sv.p.z) < -0.5) player.pos.set(SPOTS.respawn[0], groundAt(SPOTS.respawn[0], SPOTS.respawn[1]) + 0.5, SPOTS.respawn[1]);
    for (const p of pickups) if (p.kind === 'amph' && S.amph.includes(p.id)) { p.taken = true; p.mesh.visible = false; p.ring.visible = false; }
    if (S.stage === 1) { S.olives = 0; spawnOlives(); }
    if (S.minoDead) { const m = enemies.find(e => e.type === 'minotaur'); if (m) { m.dead = true; m.respawn = 1e9; m.m.root.visible = false; m.deadT = 99; } }
    if (player.hasArmor) refreshHeroLook();
    if (!player.relics) player.relics = [];
    S.chests = S.chests || []; S.found = S.found || [];
    S.towns = Object.assign(defaultTowns(), S.towns || {});
    if (S.town && S.town.lvl > 0 && !S.towns.heimat) S.towns.heimat = { owner: 'me', ownerName: heroName(), name: S.town.name, lvl: S.town.lvl, collected: Date.now() };
    delete S.town;
    for (const ch of CHESTS) if (S.chests.includes(ch.id)) markChestOpened(ch);
    for (const e of enemies) if ((e.ruin !== undefined && RUINS[e.ruin].chest.opened) || (e.key && (S.bossDead || []).includes(e.key))) { e.dead = true; e.respawn = 1e9; e.deadT = 99; e.m.root.visible = false; }
    S.bossDead = S.bossDead || []; S.foundD = S.foundD || []; player.gear = player.gear || [];
    S.quiz = S.quiz || []; S.olympia = S.olympia || {}; player.up = player.up || {}; player.skins = player.skins || ['standard']; player.skin = player.skin || 'standard';
    player.horses = player.horses || ['gaul']; player.horse = player.horse || 'gaul';
    if (player.hasShip && !player.shipTier) player.shipTier = 2;
    for (const a of (sv.p.allies || [])) if (MERCS[a.type]) spawnAlly(a.type, a.hp);
    delete player.allies;
    if (S.bounty) spawnBounty();
    refreshHeroLook();
  } else {
    try { localStorage.removeItem(saveKey()); } catch (e) { }
    player.pos.set(SPOTS.respawn[0], groundAt(SPOTS.respawn[0], SPOTS.respawn[1]), SPOTS.respawn[1]);
  }
  if (!sv) S.towns = defaultTowns();
  if (mpEnabled()) setTimeout(() => { if (!NET.towns) syncTowns(); }, 6000); else syncTowns();
  setHorseModel(); setShipModel();
  grantAdminGear();
  S.altars = S.altars || []; S.zeus = S.zeus || 0; ZEUS_ALTARS.forEach((A, i) => { A.fire.visible = S.altars.includes(i); }); if (S.zeus === 2) spawnGiants(); updateZeusText();
  started = true;
  $('menu').classList.add('hidden'); $('hud').classList.remove('hidden');
  updateQuestText();
  camYaw = 0; camPitch = 0.3; if (!sv) player.yaw = Math.PI;
  if (sv) for (const d of DUNGEONS) if (Math.hypot(player.pos.x - d.at[0], player.pos.z - d.at[1]) < 12) { const r = downhillRot(d.at[0], d.at[1]); camYaw = r + Math.PI; player.yaw = r; }
  if (!TOUCH.on) canvas.requestPointerLock && canvas.requestPointerLock();
  showLoc(LOCS.athen);
  refreshHeroLook();
  if (mpEnabled()) NET.room = chooseRoom();
  netConnect(); updateOnlineBadge(); cloudSave(true);
  if (!sv) setTimeout(() => toast('Folge dem goldenen Zeichen zu deiner ersten Aufgabe.'), 1500);
  clock.getDelta();
}

function init() {
  const t0 = performance.now();
  buildTerrain();
  buildAthens(); buildDelphi(); buildOlympia(); buildSparta(); buildPiraeus(); buildKreta(); buildMisc();
  buildIslands();
  buildTownBases(); buildIslandLinks(); buildRuins(); buildOldRuins(); buildDungeons(); buildSecretPlaces(); buildMythForests(); buildAncientWorld(); buildSirenRocks(); buildServices(); buildQuizNPCs(); buildZeusQuest(); buildArena(); buildHome(); buildTraders(); buildQuestBoard(); buildQuarrels(); buildRoads(); buildTraffic(); buildAmbient();
  interactables.push({ pos: () => { const id = boardableShip(); const r = id && NET.others.get(id); return r ? new V3(r.pos.x, player.pos.y, r.pos.z) : new V3(1e9, 0, 1e9); }, r: 16, active: () => !!boardableShip(), label: () => { const id = boardableShip(); const r = NET.others.get(id); return 'An Bord der Trireme von ' + (r ? r.name : '?') + ' (' + (shipCrew(id).length + 1) + '/10)'; }, fn: boardShip });
  interactables.push({ pos: () => player.pos, r: 5, active: () => !!player.riding, label: 'Von Bord gehen', fn: () => leaveShip() });
  buildVegetation();
  finalizeStatic();
  applyRealism();
  buildClouds();
  hero = makeHumanoid(heroLook()); scene.add(hero.root);
  horse = makeHorse(); horse.root.visible = false; scene.add(horse.root);
  birdM = makeBird(); birdM.root.visible = false; scene.add(birdM.root);
  sirenM = makeSirenForm(); sirenM.root.visible = false; scene.add(sirenM.root);
  pegasus = makePegasus(); pegasus.root.visible = false; scene.add(pegasus.root);
  hippo = makeHippo(); hippo.root.visible = false; scene.add(hippo.root);
  ship = makeShip(); ship.root.visible = false; scene.add(ship.root);
  torch = new THREE.PointLight(0xffa050, 0, 32, 1.6); scene.add(torch);
  buildNPCs(); buildIslandNPCs(); buildInteractables(); buildEnemies(); buildWildlife(); buildLerna(); buildPirates(); buildOlympRealm(); spawnMythCreatures(); spawnDungeonEnemies();
  buildPickups();
  buildMapCanvas();
  resizeOverlay();
  console.log('Welt erschaffen in ' + Math.round(performance.now() - t0) + ' ms');
  $('loading').textContent = '';
  $('btnNew').disabled = false;
  if (loadSave()) $('btnLoad').classList.remove('hidden');
  setupMenuNet(); setupTouch(); setupMapZoom();
  checkForUpdate(); setInterval(checkForUpdate, 60000);
  autoContinueAfterUpdate();
  $('dlgClose').onclick = (e) => { e.stopPropagation(); dialog = null; renderDialog(); };
  $('heroClose').onclick = (e) => { e.stopPropagation(); if (heroOpen) toggleHero(); };
  $('btnNew').onclick = () => {
    $('newConfirmTxt').textContent = loadSave() ? 'Dein bisheriger Spielstand (Fortschritt, Gold, Ausrüstung) wird überschrieben und ist dann weg.' : 'Ein neues Abenteuer beginnt in Athen.';
    $('newConfirm').classList.remove('hidden');
  };
  $('newNo').onclick = () => $('newConfirm').classList.add('hidden');
  $('newYes').onclick = () => { $('newConfirm').classList.add('hidden'); startGame(false); };
  const qb = $('btnQual'); if (qb) { const lbl = () => qb.textContent = QUALITY === 'hoch' ? 'Hoch' : 'Mittel (schneller)'; lbl(); qb.onclick = () => { setQuality(QUALITY === 'hoch' ? 'mittel' : 'hoch'); lbl(); }; }
  $('btnLoad').onclick = () => startGame(true);
  window.__hellas = { adminSpawn, EDEF, updateEV, evStart, evEnd, EV: () => EV, EVENT_DEFS, startLiveEvent, landNear, updateInvasion, invStart, invEnd, INV: () => INV, LIVE, liveEventOn, resolveCollisions, stationGuards, recallGuards, GUARD_RT, armySize, gainWeapon, gainArmor, talkSmith, ARMORS, dragonFireball, FIREBALLS, startSleep, wakeUp, netHandle, dragon: () => dragonM, hurtPlayer, save, dragonBreath, chooseMightyForm, groundAt, REALM, PORTAL, completionPct, completionList, tryPortal, realmTeleport, leaveRealm, trialState, talkZeusTrial, startTrialFight, talkSage, setForm, heroRef: () => hero, setZoom: (z) => { camZoom = z; }, openEquip, curShield, curBow, ownedShields, AMB, CARAVANS, updateAmbient, reelIn, updateFishing, FISHING, cookMenu, eatDish, HOME, furnishMenu, applyFurniture, talkTrade, RAID, updateRaids, SIDEQ, acceptSQ, updateSideQuests, talkQuestBoard, sqMarkers, talkGuild, CONTRACTS, SEA_SHIPS, BOARD, GHOST, PIRATE_ISLE, shipFire, shipShotHit, boardSea, leaveBoarding, updateSeaShips, updateBoarding, toggleShip, isNight, ARENA, arenaStart, updateArena, armyCommand, ARMY, dodge, throwSpearJ, WEAPONS, setWeapon, updateWildlife, WILD, HIPPO_ISLE, LERNA, startTame, bowToHippogriff, toggleFly, damageEnemy, travelToTown, townTravelMenu, platforms, askHire, netHandle, playerAttack, townAction, townSellPrice, builtLvl: () => builtLvl, TOWN_PARTS, seatWorld, makeHumanoid, makeHorse, makeWolf, scene, camera, TRAFFIC, ARGUERS, mount, dismount, setHorse: () => setHorseModel(), spawnEnemy, refresh: () => refreshHeroLook(), quizReward: (c) => quizItemReward(c), checkForUpdate, athena: () => athenaReward(), setForm, legendCount, form: () => player.form, siren: () => SIRENMG && { ...SIRENMG }, setZeus, gainGear2: (k) => gainGear(k), toggleBird, throwBlitz, cycleWeapon, ZEUS_ALTARS, setCam: (y, pt) => { camYaw = y; camPitch = pt; }, olyStart, toggleBow, toggleHero, OLY: () => OLY, race: () => race, arrows, allies, TAVERNS, QUIZZERS, MYTH_FORESTS, setWanted, addCrime, spawnAlly, acceptBounty, toggleAdmin, renderAdmin, setAccount, roadDist, NET, DUNGEONS, DOCKS, enterDungeon, exitDungeon, gainGear, toggleShip, toggleFly, curD: () => curD, CHESTS, RUINS, talkTown, foundTown, upgradeTown, townsState, syncTowns, cam: () => [camYaw, camPitch], renderer, player, S, enemies, npcs, LOCS, SPOTS, heightAt, setStage, startGame, pickups, docks: () => [piraeusDock, kretaDock] };
  loop();
}
setTimeout(init, 30);
})();
