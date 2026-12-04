// The map between stages: our own route across Africa, from the portal town to the overlord's abandoned funfair.
// One 320x224 picture drawn in code, plus where each stage's stop is and the dotted route between them.
// Places (owner): 1 portal market town, 2 riverside market and ferry landing, 3 across the river by ferry to a
// fishing village (2026-12-04), 7 an abandoned funfair (the overlord's place, 2026-12-04). 4-6 are not chosen
// yet: plains, rocky hills and forest on the way, easy to repaint.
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
  line: "#1c1018", paper: "#e8d6a8", paperS: "#c8b07c", paperD: "#9a7c4c",
  grass: "#8aa65a", grassS: "#6a8a44", grassD: "#4a6a34", dry: "#c4a85a", dryS: "#a4884a",
  red: "#b8683c", redS: "#8a4a2a", rock: "#9a8a78", rockS: "#6a5c50", rockL: "#c4b4a0",
  water: "#4a8ab0", waterS: "#346a90", waterL: "#8ac0dc",
  roof: "#c8a050", wall: "#e8e0d0", portal: "#a050d0", portalL: "#e0b0ff",
  route: "#a02a20", routeL: "#e8b050", fun: "#d04040", funY: "#f0c840",
};
const N = Object.keys(C), I = (n) => N.indexOf(n) + 1;
const px = new Pix(W, H);
const set = (x, y, n) => px.set(Math.round(x), Math.round(y), I(n));
const fill = (m, n) => { for (const k of m) { const [x, y] = k.split(",").map(Number); set(x, y, n); } };

// ---- land: the map is an old paper chart; land inside a ragged edge, sea and paper outside ----
const RIVER = [[-6, 150], [40, 140], [80, 120], [110, 108], [140, 104], [175, 112], [205, 96], [240, 70], [280, 52], [330, 40]];
const riverY = (x) => { for (let i = 0; i + 1 < RIVER.length; i++) { const [x0, y0] = RIVER[i], [x1, y1] = RIVER[i + 1]; if (x >= x0 && x <= x1) { const k = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * (k * k * (3 - 2 * k)); } } return 40; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
  if (edge < 6 + noise(x, y, 7) * 4) { set(x, y, edge < 2 ? "paperD" : "paperS"); continue; }
  // regions: dry savanna in the south-west, green plains north, red hills east, forest north-east
  const n = noise(x, y, 22) * 0.6 + noise(x, y, 7) * 0.4;
  let c = "grass";
  const wx = x + (noise(x, y, 18) - 0.5) * 40, wy = y + (noise(x + 99, y, 18) - 0.5) * 30; // wobbly borders
  if (wy > 150 || (wx < 120 && wy > 130)) c = n > 0.55 ? "dryS" : "dry";
  else if (wx > 200 && wy > 90) c = n > 0.5 ? "redS" : "red";
  else if (wx > 210 && wy < 60) c = n > 0.5 ? "grassD" : "grassS";
  else c = n > 0.62 ? "grassS" : "grass";
  set(x, y, c);
}
// paper speckles at the edge
for (let i = 0; i < 300; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * H; if (px.get(Math.round(x), Math.round(y)) === I("paperS")) set(x, y, "paperD"); }
// ---- the river, wide, from the south-west to the north-east ----
for (let x = 6; x < W - 6; x++) {
  const cy = riverY(x), wdt = 5 + Math.sin(x / 17) * 1.2 + (x > 130 && x < 160 ? 3 : 0);
  for (let y = Math.round(cy - wdt); y <= Math.round(cy + wdt); y++) {
    if (y < 7 || y > H - 8) continue;
    const d = Math.abs(y - cy) / wdt;
    set(x, y, d > 0.8 ? "waterS" : (dith(x, y, 0.25) && d < 0.4 ? "waterL" : "water"));
  }
  set(x, Math.round(cy - wdt) - 1, "grassD");
}
// ---- landmarks ----
function hut(x, y, roof = "roof") {
  fill(rect(x - 3, y - 3, 7, 4), "wall"); fill(poly([[x - 4, y - 3], [x, y - 7], [x + 4, y - 3]]), roof);
  set(x, y - 1, "line");
}
function tree(x, y, big = false) { fill(rect(x, y - 2, 1, 3), "redS"); fill(ellipse(x, y - 4, big ? 4 : 3, big ? 2.2 : 1.6), "grassD"); }
function rocks(x, y) { fill(ellipse(x, y, 6, 4), "rock"); fill(ellipse(x + 4, y + 1, 4, 3), "rockS"); fill(ellipse(x - 2, y - 2, 3, 2), "rockL"); }
function pine(x, y) { fill(poly([[x - 3, y], [x, y - 8], [x + 3, y]]), "grassD"); set(x, y + 1, "redS"); }
// 1 portal market town (south-west), with the portal's purple glow
for (const [dx, dy] of [[0, 0], [9, 2], [-8, 3], [4, -6], [-3, -7]]) hut(38 + dx, 160 + dy);
fill(ellipse(22, 156, 4, 6), "portal"); fill(ellipse(22, 156, 2, 3.5), "portalL");
// 2 riverside market and ferry landing (on the near bank)
for (const [dx, dy] of [[0, 0], [8, 1], [-7, 2]]) hut(98 + dx, 136 + dy, "fun");
fill(rect(110, 124, 8, 2), "redS"); // the landing
fill(poly([[112, 117], [124, 117], [122, 121], [114, 121]]), "wall"); set(117, 116, "fun"); set(118, 116, "fun"); // the ferry
// 3 fishing village on the far bank
for (const [dx, dy] of [[0, 0], [8, -2], [-8, 1], [3, -7]]) hut(150 + dx, 90 + dy);
for (const [x, y] of [[158, 100], [164, 99]]) fill(poly([[x - 3, y], [x + 3, y], [x + 2, y + 1], [x - 2, y + 1]]), "redS"); // canoes
// 4 plains: acacias
for (let i = 0; i < 9; i++) tree(70 + hash(i, 5) * 60, 50 + hash(i, 6) * 40, i % 3 === 0);
// 5 rocky hills (red country, east)
for (const [x, y] of [[236, 120], [258, 140], [226, 150], [272, 112], [250, 168]]) rocks(x, y);
// 6 forest (north-east)
for (let i = 0; i < 26; i++) pine(214 + hash(i, 8) * 70, 18 + hash(i, 9) * 34);
// 7 the abandoned funfair: a big wheel, a striped tent, a rollercoaster hump (far east)
{
  const cx = 292, cy = 86;
  for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; set(cx + Math.cos(t) * 9, cy + Math.sin(t) * 9, "line"); if (a % 2 === 0) fill(limb(cx, cy, cx + Math.cos(t) * 9, cy + Math.sin(t) * 9, 1, 1), "rockS"); if (a % 4 === 0) fill(rect(cx + Math.cos(t) * 9 - 1, cy + Math.sin(t) * 9, 3, 2), a % 8 ? "funY" : "fun"); }
  fill(limb(cx, cy, cx - 6, cy + 14, 1.4, 1.4), "line"); fill(limb(cx, cy, cx + 6, cy + 14, 1.4, 1.4), "line");
  const tent = poly([[268, 104], [276, 92], [284, 104]]);
  for (const k of tent) { const [x, y] = k.split(",").map(Number); set(x, y, (x >> 1) % 2 ? "fun" : "wall"); }
  set(276, 91, "funY");
  for (let x = 300; x < 312; x++) set(x, 104 - Math.sin(((x - 300) / 12) * Math.PI) * 8, "rockS");
}
// compass rose (bottom right)
{
  const cx = 292, cy = 194;
  fill(poly([[cx, cy - 9], [cx + 2, cy], [cx, cy + 9], [cx - 2, cy]]), "paperD");
  fill(poly([[cx - 9, cy], [cx, cy - 2], [cx + 9, cy], [cx, cy + 2]]), "paperD");
  fill(poly([[cx, cy - 9], [cx + 2, cy], [cx - 2, cy]]), "route");
}

// ---- stops and the route ----
const STOPS = [
  { stage: 1, x: 40, y: 156, place: "Portal town" },
  { stage: 2, x: 104, y: 134, place: "Riverside market" },
  { stage: 3, x: 150, y: 92, place: "Fishing village" },
  { stage: 4, x: 104, y: 66, place: "" },
  { stage: 5, x: 168, y: 44, place: "" },
  { stage: 6, x: 238, y: 132, place: "" },
  { stage: 7, x: 286, y: 104, place: "Abandoned funfair" },
];
// curve through the stops, as a list of points (the dots ui can light up as the heroes move on)
const ROUTE = [];
for (let i = 0; i + 1 < STOPS.length; i++) {
  const a = STOPS[i], b = STOPS[i + 1];
  const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.18, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.18;
  const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(3, Math.round(len / 7));
  for (let k = i ? 1 : 0; k <= n; k++) {
    const t = k / n, x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mx + t * t * b.x, y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * my + t * t * b.y;
    ROUTE.push({ x: Math.round(x), y: Math.round(y), leg: i + 1, stop: k === n ? i + 2 : (k === 0 ? 1 : 0) });
  }
}
// draw the route dots (2x2, dark with a light top) and a ring at each stop
for (const p of ROUTE) if (!p.stop) { fill(rect(p.x, p.y, 2, 2), "route"); set(p.x, p.y, "routeL"); }
for (const s of STOPS) {
  for (let a = 0; a < 20; a++) { const t = (a / 20) * Math.PI * 2; set(s.x + Math.cos(t) * 4, s.y + Math.sin(t) * 4, "route"); }
  set(s.x, s.y, "routeL");
}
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
