// The camp between stages: the heroes' rest by a fire at night on the savanna. Our own picture.
// One screen, 320x224, the floor from y 147 down (72 deep) like the stages.
// Writes:
//   game/art/stages/camp.png   the background (stone ring and logs drawn in; flames are a sprite)
//   game/art/camp.js           the flames (4 frames) and where they go, the glow's colour
//   docs/art/camp.png          preview, 3x, with the flames in
// Run: node tools/art/camp.mjs
import { Pix, ellipse, limb, poly, rect, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { tuning } from "../../game/tuning.js";

const W = 320, H = 224, TOP = 147, DEPTH = tuning.camp.depth;
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const FIRE = { x: 160, z: 22 }; // the fire's middle on the floor (depth 0 = far edge)
const FY = TOP + FIRE.z;
const frac = (v) => v - Math.floor(v);
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y, k) => k * 16 > bayer[y & 3][x & 3] + 0.5; // true with chance k (0..1), ordered

// ---- palette ----
const C = {
  sky0: "#070a1c", sky1: "#0d1430", sky2: "#162046", sky3: "#22285a", sky4: "#342e5e",
  star: "#e8e8f8", starDim: "#8088b8", moon: "#ece6c4", moonS: "#b8b090",
  hill: "#141634", hillN: "#0e0f24", tree: "#07070f",
  grass: "#1a1c18", grassL: "#2a2a1e",
  dirt0: "#1e130e", dirt1: "#2e1c12", dirt2: "#4a2a18", dirt3: "#6e3c1e", dirt4: "#94542a", dirt5: "#b8703a",
  stone: "#5a4e48", stoneS: "#2e2624", stoneL: "#8a766a",
  log: "#4a2c1a", logS: "#26160e", ember: "#f0782a", emberL: "#f8c040",
  roll1: "#6a2a2a", roll1S: "#3a1616", roll2: "#2a4a6a", roll2S: "#16283a", roll3: "#4a5a2a", roll3S: "#28321a",
  line: "#05040a",
};
const N = Object.keys(C), I = (n) => N.indexOf(n) + 1;
const px = new Pix(W, H);
const set = (x, y, n) => px.set(x, y, I(n));
const fill = (m, n) => { for (const k of m) { const [x, y] = k.split(",").map(Number); set(x, y, n); } };

// ---- sky: bands of blue to a dusky purple at the horizon, dithered between ----
const HOR = 118;
const SKY = ["sky0", "sky1", "sky2", "sky3", "sky4"];
for (let y = 0; y < TOP; y++) for (let x = 0; x < W; x++) {
  const t = Math.min(1, y / HOR) * (SKY.length - 1), i = Math.floor(t);
  set(x, y, SKY[Math.min(SKY.length - 1, i + (dith(x, y, frac(t)) ? 1 : 0))]);
}
// stars, fewer near the horizon
for (let i = 0; i < 140; i++) {
  const x = Math.floor(hash(i, 1) * W), y = Math.floor(Math.pow(hash(i, 2), 1.6) * 100);
  set(x, y, hash(i, 3) < 0.7 ? "starDim" : "star");
  if (hash(i, 4) < 0.06 && y < 80) { set(x - 1, y, "starDim"); set(x + 1, y, "starDim"); set(x, y - 1, "starDim"); set(x, y + 1, "starDim"); set(x, y, "star"); }
}
// crescent moon, top right
{
  const m = ellipse(262, 32, 11, 11), cut = ellipse(268, 28, 10, 10);
  for (const k of m) if (!cut.has(k)) { const [x, y] = k.split(",").map(Number); set(x, y, x < 256 || y > 38 ? "moonS" : "moon"); }
  for (const k of ellipse(262, 32, 12.4, 12.4)) { const [x, y] = k.split(",").map(Number); if (!m.has(k) && !cut.has(k) && dith(x, y, 0.25) && px.get(x, y) === I("sky1")) set(x, y, "sky2"); }
}
// ---- far hills and a flat-topped hill (mesa) ----
for (let x = 0; x < W; x++) {
  const h1 = 104 + Math.sin(x / 38) * 6 + Math.sin(x / 13 + 1) * 2;
  const mesa = x > 170 && x < 236 ? 92 + (x < 180 ? (180 - x) * 1.2 : 0) + (x > 224 ? (x - 224) * 1.2 : 0) : 999;
  for (let y = Math.round(Math.min(h1, mesa)); y < TOP; y++) set(x, y, "hill");
  const h2 = 120 + Math.sin(x / 22 + 2) * 3 + Math.sin(x / 7) * 1;
  for (let y = Math.round(h2); y < TOP; y++) set(x, y, "hillN");
}
// ---- acacia silhouettes: a thin trunk and a wide flat crown ----
function acacia(cx, base, h, wide) {
  const trunk = limb(cx, base, cx + 2, base - h, 3, 2);
  limb(cx + 1, base - h * 0.6, cx - wide * 0.35, base - h - 2, 2, 1.4, trunk);
  limb(cx + 1, base - h * 0.7, cx + wide * 0.4, base - h - 3, 2, 1.4, trunk);
  fill(trunk, "tree");
  for (let i = 0; i < 9; i++) {
    const ox = (hash(cx, i) - 0.5) * wide, oy = (hash(i, cx) - 0.5) * 4;
    fill(ellipse(cx + ox, base - h - 5 + oy, 9 + hash(i, 9) * 5, 2.4 + hash(i, 7) * 1.4), "tree");
  }
}
acacia(46, 140, 26, 54);
acacia(286, 138, 20, 40);
acacia(122, 126, 9, 16);
// bushes along the far edge
for (let i = 0; i < 26; i++) { const x = hash(i, 11) * W, r = 3 + hash(i, 12) * 6; fill(ellipse(x, 142 - r * 0.3, r, r * 0.7), "tree"); }

// ---- the floor: dry grass at the back, dirt in front, lit warm round the fire ----
const glow = (x, y) => { const dx = (x - FIRE.x) / 120, dy = (y - FY) / 46; return Math.max(0, 1 - Math.hypot(dx, dy)); };
const DIRT = ["dirt0", "dirt1", "dirt2", "dirt3", "dirt4", "dirt5"];
for (let y = TOP - 4; y < H; y++) for (let x = 0; x < W; x++) {
  const k = Math.min(0.999, glow(x, y) * 1.25 + 0.12), t = k * (DIRT.length - 1), i = Math.floor(t);
  let n = DIRT[Math.min(DIRT.length - 1, i + (dith(x, y, frac(t)) ? 1 : 0))];
  if (y < TOP + 2) n = dith(x, y, 0.5) ? "grass" : n;
  set(x, y, n);
}
// grass tufts at the back edge and a few in the dark corners
for (let i = 0; i < 90; i++) {
  const x = Math.floor(hash(i, 21) * W), y = TOP - 3 + Math.floor(hash(i, 22) * 6), h = 2 + Math.floor(hash(i, 23) * 4);
  for (let j = 0; j < h; j++) set(x + (j > 1 ? (i % 2 ? 1 : -1) : 0), y - j, glow(x, y) > 0.35 ? "grassL" : "grass");
}
for (let i = 0; i < 40; i++) {
  const x = Math.floor(hash(i, 31) * W), y = TOP + 6 + Math.floor(hash(i, 32) * (H - TOP - 8));
  if (glow(x, y) > 0.2) continue;
  for (let j = 0; j < 3; j++) { set(x - 1 + j, y - (j === 1 ? 2 : 1), "grass"); }
}
// small pebbles, lit ones catch the light
for (let i = 0; i < 60; i++) {
  const x = Math.floor(hash(i, 41) * W), y = TOP + 4 + Math.floor(hash(i, 42) * (H - TOP - 6));
  const lit = glow(x, y) > 0.3;
  set(x, y, lit ? "stoneL" : "dirt0"); if (lit) set(x + 1, y, "stoneS");
}
// bedrolls where the heroes sleep (tuning.camp.sleepSpots: x, depth)
tuning.camp.sleepSpots.forEach(([x, z], i) => {
  const y = TOP + z, col = ["roll1", "roll2", "roll3"][i % 3];
  const m = poly([[x - 22, y - 3], [x + 20, y - 4], [x + 22, y + 3], [x - 20, y + 4]]);
  fill(m, col);
  for (const k of m) { const [mx, my] = k.split(",").map(Number); if (!m.has(`${mx},${my + 1}`) || !m.has(`${mx - 1},${my}`)) set(mx, my, col + "S"); }
  const roll = ellipse(x + (x < W / 2 ? -22 : 22), y, 3.4, 4);
  fill(roll, col); for (const k of roll) { const [mx, my] = k.split(",").map(Number); if (my > y + 1) set(mx, my, col + "S"); }
  for (const k of m) { const [mx, my] = k.split(",").map(Number); if (!m.has(`${mx},${my + 1}`)) set(mx, my + 1, "line"); }
});
// ---- the fire pit: a ring of stones, crossed logs and embers (flames come from camp.js) ----
{
  const logs = limb(FIRE.x - 12, FY + 2, FIRE.x + 10, FY - 3, 4, 3.4);
  limb(FIRE.x - 10, FY - 3, FIRE.x + 12, FY + 2, 4, 3.4, logs);
  fill(logs, "log");
  for (const k of logs) { const [x, y] = k.split(",").map(Number); if (!logs.has(`${x},${y + 1}`)) set(x, y, "logS"); }
  for (const [x, y] of [[-12, 2], [12, 2], [-10, -3], [11, -3]]) { set(FIRE.x + x, FY + y, "emberL"); set(FIRE.x + x - 1, FY + y, "ember"); }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, sx = FIRE.x + Math.cos(a) * 16, sy = FY + Math.sin(a) * 5.5;
    const s = ellipse(sx, sy, 3.2, 2.2);
    for (const k of s) { const [x, y] = k.split(",").map(Number); set(x, y, y >= sy + 1 ? "stoneS" : y <= sy - 1 ? "stoneL" : "stone"); }
  }
  for (let x = FIRE.x - 9; x <= FIRE.x + 9; x++) if (dith(x, FY, 0.6)) set(x, FY + 3, "ember");
}
// a dark edge along the bottom of the hills so the floor reads
mkdirSync("game/art/stages", { recursive: true });
const rgba = (p) => { const out = new Uint8Array(p.w * p.h * 4); for (let i = 0; i < p.w * p.h; i++) { const c = p.p[i]; if (c) out.set([...hex(C[N[c - 1]]), 255], i * 4); } return out; };
writePNG("game/art/stages/camp.png", W, H, rgba(px));

// ---- the flames: 4 frames, 32x40, bottom middle on the fire's middle ----
const FP = ["#1c1018", "#8c1c18", "#d83020", "#f07828", "#f8c040", "#fff4c0"];
function flame(t) {
  const f = new Pix(32, 40);
  const tongue = (cx, h, r, c, wob) => {
    const m = new Set();
    for (let y = 39; y > 39 - h; y--) {
      const k = (39 - y) / h, rr = r * Math.pow(1 - k, 0.8) * Math.min(1, (k + 0.15) * 3) + 0.4;
      const sx = cx + Math.sin(k * 5 + wob + t * 1.6) * k * 3;
      for (let x = Math.round(sx - rr); x <= Math.round(sx + rr); x++) m.add(`${x},${y}`);
    }
    for (const k of m) { const [x, y] = k.split(",").map(Number); f.set(x, y, c); }
  };
  const H1 = [34, 30, 36, 31][t], H2 = [24, 28, 22, 27][t];
  tongue(12, H2, 6, 2, 1); tongue(21, H2 - 4, 5, 2, 3);
  tongue(16, H1, 9, 3, 0); tongue(16, H1 - 8, 6.5, 4, 2); tongue(16, H1 - 18, 4, 5, 1); tongue(16, 9, 2.4, 6, 0);
  // sparks
  for (const [x, y] of [[[8, 6], [24, 10]], [[20, 4], [10, 12]], [[12, 2], [25, 7]], [[22, 1], [7, 9]]][t]) f.set(x, y, 5);
  f.outline(1);
  return f;
}
const flames = [0, 1, 2, 3].map(flame);
const pack = (p) => { const b = p.bounds(); return { x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, rows: p.rows(LETTERS).slice(b.y0, b.y1 + 1).map((r) => r.slice(b.x0, b.x1 + 1)) }; };
writeFileSync("game/art/camp.js",
  `// The camp's fire, drawn in code by tools/art/camp.mjs: don't edit by hand, run the tool.\n` +
  `// Background: art/stages/camp.png (320x224, floor from y 147, the stone ring and logs drawn in).\n` +
  `// Flames: FLAME.frames are 32x40 cropped (x, y, w, plain-letter rows); the bottom middle (16, 39) goes on the\n` +
  `// fire's middle, FIRE (x along the screen, z = depth like everyone else). each = frames per picture at 60 a second.\n` +
  `// GLOW: a warm light to lay over anyone near the fire, if the page wants it.\n` +
  `export const FIRE = ${JSON.stringify(FIRE)};\n` +
  `export const FLAME = ${JSON.stringify({ palette: FP, size: { w: 32, h: 40 }, foot: { x: 16, y: 39 }, each: 7, frames: flames.map(pack) })};\n` +
  `export const GLOW = "rgba(248, 160, 64, 0.10)";\n`);

// ---- preview ----
mkdirSync("docs/art", { recursive: true });
{
  const Z = 3, img = rgba(px);
  flames[0]; const f = flames[0];
  for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) { const c = f.get(x, y); if (!c) continue; const X = FIRE.x - 16 + x, Y = FY + 1 - 39 + y; img.set([...hex(FP[c - 1]), 255], (Y * W + X) * 4); }
  const big = new Uint8Array(W * Z * H * Z * 4);
  for (let y = 0; y < H * Z; y++) for (let x = 0; x < W * Z; x++) big.set(img.subarray(((y / Z | 0) * W + (x / Z | 0)) * 4, ((y / Z | 0) * W + (x / Z | 0)) * 4 + 4), (y * W * Z + x) * 4);
  writePNG("docs/art/camp.png", W * Z, H * Z, big);
}
console.log(`wrote game/art/stages/camp.png, game/art/camp.js, docs/art/camp.png (${N.length} colours)`);
