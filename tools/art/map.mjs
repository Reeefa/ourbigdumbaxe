// The map between stages: the United States as an old paper chart (owner, 2026-12-06: Paradise Valley in
// Detroit, then Eatonville in Florida, then Harlem in New York; 4-7 not chosen yet). Every stage ends in a local
// pizza restaurant whose final fight opens a portal to the next place, so the route is portal hops (high arcs
// through the air), not roads. Each chosen stop has a little pizza restaurant with its portal beside it.
// One 320x224 picture drawn in code, plus where each stage's stop is and the dotted route between them.
// Stops (owner, 2026-12-06): 4 Prince George's County MD, 5 Randallstown MD, 6 Olympia Fields IL, 7 Barrett TX (the overlord's).
// Writes game/art/stages/map.png, game/art/map.js (STOPS, ROUTE, MARKER) and docs/art/map.png (3x, marker on stop 3).
// Run: node tools/art/map.mjs
import { Pix, ellipse, limb, poly, rect, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

const W = 320, H = 224;
const frac = (v) => v - Math.floor(v);
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y, k) => k * 16 > bayer[y & 3][x & 3] + 0.5;
const noise = (x, y, s) => { // smooth value noise
  const xi = Math.floor(x / s), yi = Math.floor(y / s), fx = x / s - xi, fy = y / s - yi;
  const v = (i, j) => hash(xi + i, yi + j);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sy) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sy;
};

const C = {
  line: "#1c1018", paper: "#e8d6a8", paperS: "#c8b07c", paperD: "#9a7c4c", paperL: "#f2e6c4",
  sea: "#6a9ab4", seaS: "#4e7e9a", seaL: "#9ac0d4", shore: "#3a6680",
  grass: "#9ab066", grassS: "#7a9450", grassD: "#5a7440", dry: "#d0b474", dryS: "#b09458", red: "#c08050", redS: "#9a6038",
  rock: "#a89884", rockS: "#7a6a5c", snow: "#f0ece0", river: "#5a8aac",
  wall: "#f0e4c8", wallS: "#c8b490", awnR: "#d43a2a", awnW: "#fff4e0", door: "#3a2418", sign: "#f4c632", signR: "#c83a1a",
  portal: "#8d3a77", portalM: "#b8509a", portalL: "#cca1db", portalW: "#f2e0fd",
  route: "#a02a20", routeL: "#e8b050",
};
const N = Object.keys(C), I = (n) => N.indexOf(n) + 1;
const px = new Pix(W, H);
const set = (x, y, n) => px.set(Math.round(x), Math.round(y), I(n));
const fill = (m, n) => { for (const k of m) { const [x, y] = k.split(",").map(Number); set(x, y, n); } };

// ---- projection: lon/lat to the picture (a plain chart, east-west squeezed for the latitude) ----
const LON0 = -126, LAT0 = 50.2, K = 6.15, CS = Math.cos((38 * Math.PI) / 180), X0 = 12, Y0 = 26;
const pj = ([lon, lat]) => [X0 + (lon - LON0) * K * CS, Y0 + (LAT0 - lat) * K];
const shape = (pts) => pts.map(pj);
const inside = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

const USA = shape([[-124.7, 48.4], [-123.0, 48.8], [-123.0, 49.0], [-95.2, 49.0], [-89.6, 48.0], [-84.8, 46.5], [-82.5, 45.4], [-82.4, 43.0], [-83.1, 42.1], [-82.5, 41.7], [-79.0, 42.9], [-79.2, 43.4], [-76.3, 44.2], [-74.7, 45.0], [-71.5, 45.0], [-70.0, 46.7], [-69.2, 47.4], [-68.0, 47.3], [-67.8, 45.7], [-67.0, 44.8], [-68.8, 44.2], [-70.2, 43.6], [-70.8, 42.6], [-70.0, 41.8], [-71.4, 41.4], [-72.9, 41.2], [-74.0, 40.6], [-74.0, 39.6], [-74.9, 38.9], [-75.1, 38.4], [-76.0, 37.0], [-75.5, 35.2], [-76.7, 34.7], [-78.0, 33.9], [-79.2, 33.2], [-80.9, 32.0], [-81.4, 30.7], [-81.3, 29.6], [-80.6, 28.4], [-80.1, 26.8], [-80.2, 25.4], [-81.1, 25.1], [-81.8, 26.1], [-82.6, 27.8], [-82.8, 29.0], [-83.7, 29.9], [-84.4, 30.0], [-85.4, 29.7], [-86.5, 30.4], [-88.0, 30.4], [-89.6, 30.2], [-89.4, 29.2], [-90.5, 29.1], [-91.8, 29.5], [-93.8, 29.7], [-95.0, 29.3], [-96.6, 28.0], [-97.4, 26.0], [-99.5, 27.5], [-101.4, 29.8], [-103.0, 29.0], [-104.5, 29.7], [-106.5, 31.8], [-108.2, 31.3], [-111.1, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.4, 33.8], [-120.6, 34.6], [-121.9, 36.6], [-122.5, 37.8], [-123.8, 39.8], [-124.4, 40.4], [-124.2, 42.0], [-124.5, 43.5], [-123.9, 46.2], [-124.1, 47.0]]);
const CANADA = shape([[-130, 49], [-123.0, 49.0], [-95.2, 49.0], [-89.6, 48.0], [-84.8, 46.5], [-82.5, 45.4], [-82.4, 43.0], [-83.1, 42.1], [-82.5, 41.7], [-79.0, 42.9], [-79.2, 43.4], [-76.3, 44.2], [-74.7, 45.0], [-71.5, 45.0], [-70.0, 46.7], [-69.2, 47.4], [-68.0, 47.3], [-67.8, 45.7], [-67.0, 44.8], [-65.5, 43.6], [-63.5, 44.6], [-61, 45.5], [-61, 47], [-64.5, 48.2], [-66, 49.2], [-60, 52], [-130, 52]]);
const MEXICO = shape([[-114.8, 32.5], [-111.1, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.7], [-103.0, 29.0], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 26.0], [-97.7, 22], [-106, 22], [-109, 26], [-112.5, 29.8]]);
const BAJA = shape([[-117.1, 32.5], [-114.8, 32.5], [-114.7, 31.0], [-113.0, 28.5], [-111.0, 25.5], [-109.4, 22.8], [-110.3, 23.3], [-112.2, 25.0], [-114.3, 27.6], [-116.0, 30.0]]);
const CUBA = shape([[-84.9, 21.9], [-82, 23.2], [-80, 23.1], [-77, 21.6], [-74.2, 20.2], [-77.5, 19.9], [-80, 21.7], [-83, 22]]);
const LAKES = [
  [[-92.1, 46.7], [-90, 47], [-88.5, 48.4], [-86.5, 48.7], [-84.8, 47.9], [-84.6, 46.5], [-86.5, 46.4], [-88.3, 46.9], [-90.5, 46.6]],
  [[-87.8, 42.2], [-87.5, 44.5], [-87.0, 45.6], [-85.5, 45.9], [-85.0, 45.3], [-86.3, 43.5], [-86.5, 42.2]],
  [[-84.7, 45.8], [-82.5, 45.9], [-81.3, 45.2], [-81.7, 44.0], [-82.4, 43.0], [-83.4, 43.9], [-83.3, 44.8], [-84.0, 45.5]],
  [[-83.4, 41.7], [-81.5, 41.6], [-79.0, 42.5], [-79.1, 42.9], [-81, 42.4], [-83, 42]],
  [[-79.8, 43.3], [-77, 43.3], [-76.2, 43.6], [-76.3, 44.2], [-77.5, 44], [-79.5, 43.7]],
].map(shape);
// the land's look by region: dry west, red south-west, high Rockies, green plains and east
function usColour(x, y) {
  const [lon, lat] = [(x - X0) / (K * CS) + LON0, LAT0 - (y - Y0) / K];
  const n = noise(x, y, 16) * 0.7 + noise(x, y, 5) * 0.3, wl = lon + (noise(x, y, 26) - 0.5) * 4, wt = lat + (noise(x + 50, y, 26) - 0.5) * 3;
  const shade = (a, b) => (n > 0.6 && dith(x, y, (n - 0.6) * 3) ? b : a);
  if (wl < -119.5 && wt > 41) return shade("grassS", "grassD");          // Pacific north-west forests
  if (wl < -102.5 && wt < 36.5) return shade("red", "redS");              // desert south-west
  if (wl < -98) return shade("dry", "dryS");                              // plains, basins and high country
  if (wl < -95) return dith(x, y, (wl + 98) / 3) ? "grass" : "dry";       // where the plains turn green
  return n < 0.3 && dith(x, y, 0.5) ? "grassS" : shade("grass", "grassS"); // the green east
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (edge < 6 + noise(x, y, 7) * 4) { set(x, y, edge < 2 ? "paperD" : "paperS"); continue; }
  if (LAKES.some((l) => inside(x + 0.5, y + 0.5, l))) { set(x, y, dith(x, y, 0.2) ? "seaL" : "sea"); continue; }
  if (inside(x + 0.5, y + 0.5, USA)) { set(x, y, usColour(x, y)); continue; }
  if ([CANADA, MEXICO, BAJA, CUBA].some((p) => inside(x + 0.5, y + 0.5, p))) { set(x, y, dith(x, y, 0.15) ? "paperL" : "paper"); continue; }
  const wave = y % 6 === 0 && Math.sin(x / 3 + y) > 0.9;
  set(x, y, wave ? "seaL" : noise(x, y, 30) > 0.7 && dith(x, y, 0.5) ? "seaS" : "sea");
}
// coastlines and borders: a dark line round the US, a dotted one where it meets Canada and Mexico
const edgeOf = (x, y) => { const c = px.get(x, y); return c; };
const isSea = (c) => c === I("sea") || c === I("seaS") || c === I("seaL");
const isUS = (x, y) => inside(x + 0.5, y + 0.5, USA) && !LAKES.some((l) => inside(x + 0.5, y + 0.5, l));
const copy = Uint8Array.from(px.p);
for (let y = 7; y < H - 7; y++) for (let x = 7; x < W - 7; x++) {
  const c = copy[y * W + x];
  if (isSea(c)) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const o = copy[(y + dy) * W + x + dx]; return o && !isSea(o) && o !== I("paperS") && o !== I("paperD"); })) set(x, y, "shore"); continue; }
  if (isUS(x, y)) { const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => !isUS(x + dx, y + dy) && !isSea(copy[(y + dy) * W + x + dx])); if (out && (x + y) % 3 !== 0) set(x, y, "paperD"); }
}
// the Mississippi, the Ohio and the Missouri, thin
const river = (pts) => { const q = shape(pts); for (let i = 0; i + 1 < q.length; i++) fill(limb(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], 0.6, 0.6), "river"); };
river([[-95.2, 47.3], [-93.3, 45], [-91.2, 43.5], [-90.6, 41.5], [-91.4, 40.2], [-90.2, 38.6], [-89.2, 37], [-90, 35.2], [-91.1, 33.2], [-91.4, 31], [-90.1, 29.95], [-89.4, 29.2]]);
river([[-80.0, 40.4], [-82.5, 38.6], [-84.5, 39.1], [-86, 38], [-88, 37.7], [-89.2, 37]]);
river([[-111.5, 47.5], [-104, 48], [-101, 47], [-100.4, 44.4], [-96.4, 42.5], [-95.9, 41.2], [-94.6, 39.1], [-92.2, 38.6], [-90.2, 38.6]]);
// mountains: the Rockies, the Sierra and Cascades, the Appalachians; little peaks with snow on the high ones
function peak(x, y, h, snow) {
  for (let j = 0; j < h; j++) { const w = Math.round((h - j) * 0.9); for (let i = -w; i <= w; i++) set(x + i, y - j, i < 0 ? "rock" : "rockS"); }
  set(x, y - h, "line");
  if (snow) { set(x, y - h + 1, "snow"); set(x - 1, y - h + 2, "snow"); set(x, y - h + 2, "snow"); }
  for (let i = -Math.round(h * 0.9); i <= Math.round(h * 0.9); i++) set(x + i, y + 1, "rockS");
}
const range = (from, to, n, h, snow, seed) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, y] = pj([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]); peak(x + (hash(i, seed) - 0.5) * 8, y + (hash(i, seed + 1) - 0.5) * 6, h + Math.round(hash(i, seed + 2) * 2), snow); } };
range([-113.5, 48.2], [-110.5, 44.5], 5, 4, true, 1); range([-110, 43.5], [-106, 38.5], 6, 5, true, 2); range([-106.5, 37.8], [-105.5, 34.5], 3, 4, false, 3);
range([-121.5, 48.5], [-121.8, 42], 5, 3, true, 4); range([-120.8, 40.5], [-118.5, 36.2], 4, 3, true, 5);
range([-84.5, 34.8], [-78.5, 39.2], 6, 2, false, 6); range([-78, 40.5], [-74.8, 42.4], 3, 2, false, 7);
// trees: a scatter of little round trees over the green
for (let i = 0; i < 140; i++) {
  const x = 10 + hash(i, 31) * (W - 20), y = 10 + hash(i, 32) * (H - 20);
  const c = px.get(Math.round(x), Math.round(y));
  if (c !== I("grass") && c !== I("grassS")) continue;
  set(x, y + 1, "redS"); set(x, y, "grassD"); set(x - 1, y, "grassD"); set(x + 1, y, "grassD"); set(x, y - 1, "grassD");
}
// compass rose (bottom left, out in the Pacific)
{
  const cx = 34, cy = 188;
  fill(poly([[cx, cy - 10], [cx + 2, cy], [cx, cy + 10], [cx - 2, cy]]), "paperD");
  fill(poly([[cx - 10, cy], [cx, cy - 2], [cx + 10, cy], [cx, cy + 2]]), "paperD");
  fill(poly([[cx, cy - 10], [cx + 2, cy], [cx - 2, cy]]), "route");
  set(cx, cy, "paperL");
}

// ---- the stops: the owner's three places, then stand-in spots heading west for 4-7 ----
// `at` moves a stop's ring off its true spot where places crowd (Harlem and the two Maryland stops); a dotted
// line runs from the ring to a dot on the real place. `side` puts the portal left or right of the restaurant.
const PLACES = [
  { stage: 1, ll: [-83.05, 42.36], place: "Paradise Valley, Detroit", side: 1 },
  { stage: 2, ll: [-81.38, 28.62], place: "Eatonville, Florida", side: 1 },
  { stage: 3, ll: [-73.94, 40.81], place: "Harlem, New York", side: 1 },
  { stage: 4, ll: [-76.85, 38.83], place: "Prince George's County, Maryland", at: [262, 114], side: 1 },
  { stage: 5, ll: [-76.80, 39.37], place: "Randallstown, Maryland", at: [240, 97], side: -1 },
  { stage: 6, ll: [-87.68, 41.51], place: "Olympia Fields, Illinois", side: -1 },
  { stage: 7, ll: [-95.37, 29.76], place: "Barrett, Texas", side: 1 },
];
const STOPS = PLACES.map((p) => { const [x, y] = p.at ?? pj(p.ll); return { stage: p.stage, x: Math.round(x), y: Math.round(y), place: p.place }; });

// a little pizza restaurant: cream walls, a red and white striped awning, a slice on the roof; the door on the stop
function pizzeria(x, y) {
  fill(rect(x - 6, y - 9, 13, 10), "line");
  fill(rect(x - 5, y - 8, 11, 8), "wall"); fill(rect(x - 5, y - 1, 11, 1), "wallS");
  for (let i = -6; i <= 6; i++) { set(x + i, y - 6, (i & 1) ? "awnR" : "awnW"); set(x + i, y - 5, (i & 1) ? "awnR" : "awnW"); }
  fill(rect(x - 1, y - 4, 3, 4), "door"); set(x - 4, y - 3, "seaL"); set(x - 3, y - 3, "seaL"); set(x + 3, y - 3, "seaL"); set(x + 4, y - 3, "seaL");
  fill(poly([[x - 4, y - 9], [x + 4, y - 9], [x, y - 15]]), "line"); fill(poly([[x - 3, y - 10], [x + 3, y - 10], [x, y - 14]]), "sign");
  set(x - 1, y - 11, "signR"); set(x + 1, y - 12, "signR"); set(x, y - 10, "signR");
}
// its portal, a small swirl beside it
function portal(x, y) {
  fill(ellipse(x, y, 4, 6), "line"); fill(ellipse(x, y, 3, 5), "portal"); fill(ellipse(x, y, 2, 3.5), "portalM");
  fill(ellipse(x, y, 1, 2), "portalL"); set(x, y, "portalW"); set(x + 2, y - 4, "portalW"); set(x - 2, y + 3, "portalL");
}
// a stand-in site: a faint question mark in a dashed ring
function unknown(x, y) {
  for (let a = 0; a < 16; a += 2) { const t = (a / 16) * Math.PI * 2; set(x + Math.cos(t) * 6, y - 5 + Math.sin(t) * 6, "paperD"); }
  for (const [dx, dy] of [[-1, -8], [0, -9], [1, -9], [2, -8], [2, -7], [1, -6], [0, -5], [0, -4], [0, -2]]) set(x + dx, y + dy, "paperD");
}
for (const [i, s] of STOPS.entries()) {
  const p = PLACES[i];
  if (p.at) { // the dotted line to the real place, and a dot on it
    const [tx, ty] = pj(p.ll), n = Math.round(Math.hypot(s.x - tx, s.y - ty));
    for (let k = 0; k <= n; k += 2) set(s.x + ((tx - s.x) * k) / n, s.y + ((ty - s.y) * k) / n, "line");
    fill(rect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3), "line"); set(tx, ty, "awnR");
  }
}
for (const [i, s] of STOPS.entries()) {
  if (!s.place) continue;
  pizzeria(s.x, s.y - 5);
  portal(s.x + 11 * PLACES[i].side, s.y - 11);
}
// the first portal (Detroit), where it all began, and the overlord's (Barrett): a ring of glow round each
for (const [st, col] of [[1, "portalL"], [7, "awnR"]]) { const s = STOPS[st - 1], side = PLACES[st - 1].side; for (let a = 0; a < 24; a++) { const t = (a / 24) * Math.PI * 2; if (a % 2) set(s.x + 11 * side + Math.cos(t) * 7, s.y - 11 + Math.sin(t) * 9, col); } }

// ---- the route: portal hops, a high arc from each stop to the next (ui lights the dots as the heroes go) ----
const ROUTE = [];
for (let i = 0; i + 1 < STOPS.length; i++) {
  const a = STOPS[i], b = STOPS[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
  const lift = Math.min(60, 16 + len * 0.35), mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - lift;
  const n = Math.max(4, Math.round(len / 7));
  for (let k = i ? 1 : 0; k <= n; k++) {
    const t = k / n, x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mx + t * t * b.x, y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * my + t * t * b.y;
    ROUTE.push({ x: Math.round(x), y: Math.round(Math.max(10, y)), leg: i + 1, stop: k === n ? i + 2 : (k === 0 ? 1 : 0) });
  }
}
// faint sparkle trail under the route (ui draws the dots on top)
for (const p of ROUTE) if (!p.stop) { set(p.x + 1, p.y + 2, "portalL"); }
mkdirSync("game/art/stages", { recursive: true });
const rgba = (p) => { const out = new Uint8Array(p.w * p.h * 4); for (let i = 0; i < p.w * p.h; i++) { const c = p.p[i]; if (c) out.set([...hex(C[N[c - 1]]), 255], i * 4); } return out; };
writePNG("game/art/stages/map.png", W, H, rgba(px));

// ---- the marker: a little red flag with a pot, 11x14, bottom middle (5, 13) on the stop; 2 frames (it waves) ----
const MP = ["#1c1018", "#d43a2a", "#f06a4a", "#f4c632", "#e8e0d0"];
const marker = [0, 1].map((f) => {
  const m = new Pix(11, 14);
  for (let y = 1; y < 14; y++) m.set(2, y, 1);
  for (let y = 1; y < 6; y++) for (let x = 3; x < 10; x++) { const wave = f ? Math.round(Math.sin(x / 1.6) * 0.8) : Math.round(Math.cos(x / 1.6) * 0.8); if (y + wave >= 1 && y + wave < 6) m.set(x, y + wave, x === 9 || y === 1 ? 2 : (y < 3 ? 3 : 2)); }
  m.set(2, 0, 4); m.set(1, 13, 1); m.set(3, 13, 1);
  return m;
});
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
writeFileSync("game/art/map.js",
  `// The map between stages, drawn in code by tools/art/map.mjs: don't edit by hand, run the tool.\n` +
  `// Picture: art/stages/map.png (320x224). STOPS: each stage's spot on it (place names for the owner's places so far;\n` +
  `// empty = not chosen yet). ROUTE: the dotted path, in order; \`leg\` = the stage it leads to the stop after,\n` +
  `// \`stop\` = which stop a point is (0 = a dot between). MARKER: a little flag, 2 frames (it waves, 20 frames each),\n` +
  `// rows of palette letters; its foot (5, 13) goes on the stop.\n` +
  `export const STOPS = ${JSON.stringify(STOPS)};\n` +
  `export const ROUTE = ${JSON.stringify(ROUTE)};\n` +
  `export const MARKER = ${JSON.stringify({ palette: MP, size: { w: 11, h: 14 }, foot: { x: 5, y: 13 }, each: 20, frames: marker.map((m) => m.rows(LETTERS)) })};\n`);

// preview, 3x, marker on stop 3
{
  const img = rgba(px), Z = 3, s = STOPS[2];
  for (let y = 0; y < 14; y++) for (let x = 0; x < 11; x++) { const c = marker[0].get(x, y); if (c) img.set([...hex(MP[c - 1]), 255], ((s.y - 13 + y) * W + s.x - 5 + x) * 4); }
  const big = new Uint8Array(W * Z * H * Z * 4);
  for (let y = 0; y < H * Z; y++) for (let x = 0; x < W * Z; x++) { const o = (((y / Z) | 0) * W + ((x / Z) | 0)) * 4; big.set(img.subarray(o, o + 4), (y * W * Z + x) * 4); }
  mkdirSync("docs/art", { recursive: true });
  writePNG("docs/art/map.png", W * Z, H * Z, big);
}
console.log(`wrote game/art/stages/map.png, game/art/map.js, docs/art/map.png (${N.length} colours)`);
