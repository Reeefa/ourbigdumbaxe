// Magic effects, pickups and the thieves, drawn in code. Writes:
//   game/art/magic.js   effect sprites and each hero's spell scenes by level (research: docs/research/magic.md)
//   game/art/items.js   pickups (pot, meat, bread) and the thieves (meerkats with sacks)
//   docs/art/magic.png, docs/art/items.png  previews (3x)
// Run: node tools/art/items.mjs
// Our own pictures. Mike (fighter) calls a storm, Joe (amazon) calls fire, Cretched (dwarf) calls the earth up.
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const D = Math.PI / 180;
const pack = (px) => ({ w: px.w, h: px.h, rows: px.rows(LETTERS) });

// ---------------- magic ----------------
// One palette per element (index 1 = outline).
const PAL = {
  storm: ["#1c1018", "#f8f8ff", "#a8d8ff", "#4a8cf0", "#2a3c78", "#6a6a8a", "#9a9ab4", "#c8c8dc"],
  fire: ["#1c1018", "#fff4c0", "#f8c040", "#f07828", "#d83020", "#8c1c18", "#ffe890"],
  earth: ["#1c1018", "#a8865a", "#7a5a3a", "#4e3626", "#d8c098", "#e8dcc8", "#8a7a6a"],
};
// storm: 1 line, 2 white, 3 pale blue, 4 blue, 5 navy, 6 cloud dark, 7 cloud, 8 cloud light
function spark(t) { // small zap on an enemy, 16x24
  const px = new Pix(16, 24), pts = [[8, 0], [5, 7], [10, 10], [4, 17], [9, 15], [7, 23]];
  for (let i = 0; i + 1 < pts.length; i++) { px.paint(limb(...pts[i].map((v, k) => v + (k ? 0 : t)), ...pts[i + 1].map((v, k) => v + (k ? 0 : -t)), 3, 2.4), 4, 4, 3); }
  for (let i = 0; i + 1 < pts.length; i++) px.line(pts[i][0] + t, pts[i][1], pts[i + 1][0] - t, pts[i + 1][1], 2);
  px.outline(1); return px;
}
function bolt(t) { // a full-height bolt from the sky, 32x112 (top off screen, bottom on the enemy)
  const px = new Pix(32, 112), seed = [16, 10, 22, 8, 20, 12, 18, 14][t % 8];
  const pts = []; let x = 16;
  for (let y = 0; y <= 108; y += 12) { pts.push([x, y]); x = Math.max(6, Math.min(26, x + (((y / 12 + t) % 3) - 1) * 7)); }
  pts.push([16, 111]);
  for (let i = 0; i + 1 < pts.length; i++) px.paint(limb(...pts[i], ...pts[i + 1], 6, 5), 4, 5, 3);
  for (let i = 0; i + 1 < pts.length; i++) px.paint(limb(...pts[i], ...pts[i + 1], 2.4, 2.4), 2, 2, 2);
  // a fork
  const [fx, fy] = pts[3]; px.paint(limb(fx, fy, fx + (t % 2 ? 9 : -9), fy + 16, 3, 1.6), 3, 4, 2);
  px.paint(ellipse(16, 108, 8, 3), 3, 4, 2);
  px.outline(1); return px;
}
function cloud(t) { // storm cloud across the top, 160x40
  const px = new Pix(160, 40);
  for (const [x, y, rx, ry] of [[24, 22, 22, 14], [58, 16, 26, 15], [96, 20, 28, 16], [132, 18, 24, 14], [80, 28, 60, 9]]) px.paint(ellipse(x + (t ? 2 : 0), y, rx, ry), 7, 6, 8);
  for (let x = 10; x < 150; x += 7) px.set(x, 34 + ((x / 7) % 2), 6);
  if (t) px.paint(limb(70, 30, 76, 38, 2, 1.4), 2, 2, 3);
  px.outline(1); return px;
}
// fire: 1 line, 2 white-yellow, 3 yellow, 4 orange, 5 red, 6 dark red, 7 pale gold
function pillar(t) { // flame pillar on an enemy, 32x72
  const px = new Pix(32, 72);
  const cone = (h, r, c, wob) => { const m = new Set(); for (let y = 71; y > 71 - h; y--) { const k = (71 - y) / h, rr = r * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.1)) * (1 - k * 0.5) + Math.sin(y / 4 + wob + t) * 1.4; for (let x = Math.round(16 - rr); x <= Math.round(16 + rr); x++) m.add(`${x},${y}`); } for (const k of m) { const [x, y] = k.split(",").map(Number); px.set(x, y, c); } };
  cone(70 - t * 4, 12, 5, 0); cone(58 - t * 3, 9, 4, 1); cone(42 - t * 2, 6, 3, 2); cone(24, 3.4, 2, 0);
  for (const [x, y] of [[8, 10 + t * 4], [24, 18 - t * 3], [14, 4 + t * 2]]) px.set(x, y, 3);
  px.outline(1); return px;
}
function firebird(t) { // level 7: a fire bird that sweeps the screen, 112x64; t 0 = wings up, 1 = wings down
  const px = new Pix(112, 64);
  const wingFan = (sx, sy, angs, lens, col) => { for (let i = 0; i < angs.length; i++) { const a = angs[i] * D, ex = sx + Math.cos(a) * lens[i], ey = sy + Math.sin(a) * lens[i]; px.paint(limb(sx, sy, ex, ey, 7, 3), col[0], col[1], col[2]); px.paint(ellipse(ex, ey, 2, 2), 3, 4, 2); } };
  const up = [-100, -115, -130, -145, -160], down = [150, 165, 180, 195, 210];
  wingFan(56, 30, (t ? down : up).map((a) => a + 12), [30, 32, 30, 26, 20], [5, 6, 4]);       // far wing
  // tail: three curling flame streamers
  for (const [dy, len] of [[-4, 40], [0, 48], [4, 38]]) { const pts = [[44, 32 + dy], [28, 30 + dy * 2 + (t ? 3 : -3)], [12, 32 + dy * 3], [44 - len, 30 + dy * 3 + (t ? -3 : 3)]]; for (let i = 0; i + 1 < pts.length; i++) px.paint(limb(...pts[i], ...pts[i + 1], 6 - i * 1.6, 4.4 - i * 1.4), 4, 5, 3); }
  px.paint(ellipse(58, 33, 17, 8), 3, 4, 2);                                                   // body
  for (let x = 46; x < 70; x += 4) px.set(x, 36, 4);
  px.paint(limb(70, 30, 80, 24, 9, 7), 3, 4, 2);                                                // neck
  px.paint(ellipse(83, 22, 7, 6), 3, 4, 2);                                                     // head
  px.paint(poly([[88, 21], [100, 24], [88, 26]]), 7, 4, 2);                                     // beak
  px.set(85, 20, 1); px.set(86, 20, 1); px.set(85, 19, 2);                                       // eye
  for (const [x, y, ex, ey] of [[80, 17, 72, 4], [83, 16, 80, 2], [86, 17, 88, 6]]) px.paint(limb(x, y, ex, ey, 3, 1.4), 4, 5, 3);   // crest
  wingFan(60, 29, t ? down : up, [34, 36, 34, 30, 24], [3, 4, 2]);                           // near wing
  px.outline(1); return px;
}
function sun(t) { // level 8: a falling sun, 96x96, bursts when it lands
  const px = new Pix(96, 96);
  for (let a = 0; a < 360; a += 30) { const r0 = 30, r1 = 44 + (t ? 4 : 0) * ((a / 30) % 2); px.paint(limb(48 + Math.cos((a + t * 15) * D) * r0, 48 + Math.sin((a + t * 15) * D) * r0, 48 + Math.cos((a + t * 15) * D) * r1, 48 + Math.sin((a + t * 15) * D) * r1, 6, 2), 4, 5, 3); }
  px.paint(ellipse(48, 48, 30, 30), 3, 4, 2);
  px.paint(ellipse(44, 44, 18, 18), 2, 3, 2);
  px.outline(1); return px;
}
function burst(t) { // the sun's landing blast, 160x64
  const px = new Pix(160, 64), r = 14 + t * 11;
  px.paint(ellipse(80, 50, r * 2, r * 0.7), 5, 6, 4);
  px.paint(ellipse(80, 50, r * 1.4, r * 0.5), 4, 5, 3);
  px.paint(ellipse(80, 50, r * 0.8, r * 0.3), 2, 3, 2);
  for (let i = 0; i < 8; i++) { const a = (200 + i * 18) * D; px.paint(limb(80, 50, 80 + Math.cos(a) * (r * 1.6 + 10), 50 + Math.sin(a) * Math.min(44, r + 10), 4, 1.6), 4, 5, 3); }
  px.outline(1); return px;
}
// earth: 1 line, 2 tan, 3 brown, 4 dark brown, 5 pale, 6 dust, 7 grey
function rock(t) { // tumbling boulder, 24x24
  const px = new Pix(24, 24), m = poly([[4, 10], [9, 3], [17, 4], [21, 11], [19, 19], [10, 21], [4, 17]]);
  const r = new Pix(24, 24); r.paint(m, 2, 3, 5);
  for (const [x, y] of [[9, 9], [10, 9], [14, 14], [15, 13], [8, 15]]) r.set(x, y, 4);
  const out = r.rotate(t * 90, 12, 12); out.outline(1); return out;
}
function spike(t) { // stone spike bursting up under an enemy, 32x64 (grows over 3 frames)
  const px = new Pix(32, 64), h = [24, 46, 62][t];
  px.paint(poly([[4, 63], [16, 63 - h], [28, 63]]), 2, 3, 5);
  px.paint(poly([[16, 63 - h], [20, 63 - h * 0.4], [16, 63]]), 3, 4, 3);
  for (let y = 63 - h + 10; y < 62; y += 9) px.set(11 + ((y / 9) % 3), y, 4);
  px.paint(ellipse(16, 62, 14, 3), 6, 7, 5);
  px.outline(1); return px;
}
function dust(t) { // dust puff, 40x20
  const px = new Pix(40, 20);
  for (const [x, y, r] of [[10, 13, 6 + t * 2], [20, 10, 8 + t * 2], [30, 13, 6 + t * 2]]) px.paint(ellipse(x, y, r, r * 0.6), 6, 7, 5);
  px.outline(1); return px;
}

const EFFECTS = {
  spark: { palette: PAL.storm, frames: [0, 1].map((t) => pack(spark(t))), anchor: "bottom", each: 4 },
  bolt: { palette: PAL.storm, frames: [0, 1, 2].map((t) => pack(bolt(t))), anchor: "bottom", each: 3 },
  cloud: { palette: PAL.storm, frames: [0, 1].map((t) => pack(cloud(t))), anchor: "top", each: 8 },
  pillar: { palette: PAL.fire, frames: [0, 1, 2].map((t) => pack(pillar(t))), anchor: "bottom", each: 4 },
  firebird: { palette: PAL.fire, frames: [0, 1].map((t) => pack(firebird(t))), anchor: "centre", each: 6 },
  sun: { palette: PAL.fire, frames: [0, 1].map((t) => pack(sun(t))), anchor: "centre", each: 5 },
  burst: { palette: PAL.fire, frames: [0, 1, 2].map((t) => pack(burst(t))), anchor: "bottom", each: 5 },
  rock: { palette: PAL.earth, frames: [0, 1, 2, 3].map((t) => pack(rock(t))), anchor: "centre", each: 4 },
  spike: { palette: PAL.earth, frames: [0, 1, 2].map((t) => pack(spike(t))), anchor: "bottom", each: 3 },
  dust: { palette: PAL.earth, frames: [0, 1].map((t) => pack(dust(t))), anchor: "bottom", each: 6 },
};
// Which scene each hero plays at each level (the original's grouping: amazon 1-6 / 7 / 8, fighter three scenes
// over 5 levels, dwarf one scene), and what it shows. ui/fight run the scene; damage timing is in magic.md.
const SPELLS = {
  joe: [
    { levels: [1, 2, 3, 4, 5, 6], scene: "Fire pillars", show: "a flame pillar under every enemy; more and taller with the level", uses: ["pillar"] },
    { levels: [7], scene: "Fire bird", show: "a fire bird sweeps across the screen; pillars under every enemy as it passes", uses: ["firebird", "pillar"] },
    { levels: [8], scene: "Falling sun", show: "a sun drops from the top of the screen, bursts on the ground across the whole screen", uses: ["sun", "burst", "pillar"] },
  ],
  mike: [
    { levels: [1, 2], scene: "Sparks", show: "a spark on every enemy", uses: ["spark"] },
    { levels: [3, 4], scene: "Lightning", show: "a cloud rolls in; a bolt strikes every enemy", uses: ["cloud", "bolt"] },
    { levels: [5], scene: "Thunderstorm", show: "the cloud covers the sky; bolts strike every enemy and between them, twice", uses: ["cloud", "bolt", "spark"] },
  ],
  cretched: [
    { levels: [1, 2, 3, 4], scene: "Quake", show: "the screen shakes, stone spikes burst up under every enemy, rocks fall; more rocks with the level", uses: ["spike", "rock", "dust"] },
  ],
};

// ---------------- pickups and thieves ----------------
const ITEM_PAL = ["#1c1018", "#b8683a", "#7a3e22", "#e09060", "#4ab8f0", "#b8ecff", "#c83028", "#f0d8c0", "#d8a050", "#a86c2a", "#f8e4b0"];
// 1 line, 2 clay, 3 clay dark, 4 clay light, 5 magic blue, 6 magic pale, 7 meat red, 8 bone, 9 bread, 10 bread dark, 11 bread light
function pot(t) { // magic pot, 16x16, two frames of shimmer
  const px = new Pix(16, 16);
  px.paint(ellipse(8, 10, 6, 5), 2, 3, 4);
  px.paint(rect(5, 3, 7, 3), 2, 3, 4);
  px.paint(ellipse(8, 3, 3.6, 1.2), 5, 5, 6);
  px.set(t ? 6 : 10, 1, 6); px.set(8, t ? 0 : 1, 5);
  px.set(5, 9, 4); px.set(6, 8, 4);
  px.outline(1); return px;
}
function meat() { const px = new Pix(20, 14); px.paint(ellipse(8, 7, 7, 5), 7, 3, 4); px.paint(limb(13, 6, 18, 4, 2.4, 2), 8, 8, 8); px.paint(ellipse(18, 3, 1.8, 1.8), 8, 8, 8); px.set(5, 5, 4); px.outline(1); return px; }
function bread() { const px = new Pix(20, 12); px.paint(ellipse(10, 6, 9, 4.6), 9, 10, 11); for (const x of [6, 10, 14]) px.line(x, 3, x + 2, 6, 10); px.outline(1); return px; }

// Meerkat thieves: small, quick, carrying a sack (blue sack = pots, green = food). 48x40, feet on (24, 37), facing right.
const THIEF_PAL = { line: "#1c1018", fur: "#c8a070", furS: "#8e6c46", furL: "#e8c898", mask: "#4a3426", sack: "#3a78c8", sackS: "#24508a", food: "#4a9a3a", foodS: "#2e6624", eye: "#f8f0e0" };
const TN = Object.keys(THIEF_PAL), ti = (n) => TN.indexOf(n) + 1;
function thief(pose, sackCol) {
  const px = new Pix(48, 40), F = { x: 24, y: 37 };
  const P = (m, n) => px.paint(m, ti(n), ti(THIEF_PAL[n + "S"] ? n + "S" : n), ti(THIEF_PAL[n + "L"] ? n + "L" : n));
  const lie = pose.startsWith("lie") || pose === "fly0", sleep = pose.startsWith("sleep");
  const step = pose.startsWith("run") ? +pose.slice(3) : 0, run = pose.startsWith("run");
  const lean = run ? 20 : 0, hy = sleep ? F.y - 6 : F.y - 11;
  // tail
  P(limb(18, hy, 10, F.y - 2, 2.4, 1.4), "fur");
  // legs
  if (!sleep) for (const [far, ph] of [[true, 2], [false, 0]]) {
    const a = run ? [34, 0, -32, 0][(step + ph) % 4] : 4;
    const kx = 22 + Math.sin(a * D) * 5 + 2, ky = hy + 5, fx = 22 + Math.sin(a * D) * 11, fy = run && (step + ph) % 4 === 1 ? F.y - 4 : F.y;
    const m = limb(22, hy, kx, ky, 3.4, 2.6); limb(kx, ky, fx, fy, 2.6, 2, m); limb(fx, fy, fx + 3, fy, 2, 2, m);
    far ? px.paint(m, ti("furS"), ti("furS"), ti("fur")) : P(m, "fur");
  }
  // sack over the shoulder (behind), body, head
  const bx = 22 + Math.sin(lean * D) * 10;
  P(ellipse(bx - 8, hy - 12, 7, 6), sackCol);
  px.set(bx - 4, hy - 17, ti("line")); px.set(bx - 3, hy - 18, ti("line"));
  P(ellipse(22 + lean / 5, hy - 7, 5, 8), "fur");
  px.paint(ellipse(24 + lean / 5, hy - 5, 2.6, 5), ti("furL"), ti("furL"), ti("furL"));
  const hx = 24 + lean / 3, hyy = hy - 17;
  P(ellipse(hx, hyy, 4.4, 4), "fur");
  P(poly([[hx + 2, hyy - 1], [hx + 8, hyy + 1], [hx + 2, hyy + 3]]), "fur");
  px.set(hx + 8, hyy + 1, ti("line"));
  px.paint(ellipse(hx + 1, hyy - 1, 1.6, 1.4), ti("mask"), ti("mask"), ti("mask"));
  if (sleep) { px.set(hx + 1, hyy - 1, ti("line")); px.set(hx + 2, hyy - 1, ti("line")); }
  else { px.set(hx + 1, hyy - 1, ti("eye")); px.set(hx + 2, hyy - 1, ti("line")); }
  px.set(hx - 3, hyy - 3, ti("furS"));
  // near arm holding the sack's neck
  P(limb(hx - 2, hy - 12, bx - 4, hy - 16, 2, 1.6), "fur");
  let out = px;
  if (lie) { out = px.rotate(pose === "fly0" ? -50 : -90, 24, 26); const bb = out.bounds(); if (pose !== "fly0") out = out.shift(0, F.y - bb.y1); }
  if (pose !== "fly0") for (let y = F.y + 1; y < 40; y++) for (let x = 0; x < 48; x++) out.p[y * 48 + x] = 0;
  out.outline(ti("line"));
  return out;
}
const THIEF_POSES = ["run0", "run1", "run2", "run3", "sleep0", "sleep1", "fly0", "lie0"];
const THIEVES = {};
for (const [id, col] of [["potThief", "sack"], ["foodThief", "food"]]) {
  THIEVES[id] = { palette: TN.map((n) => THIEF_PAL[n]), frames: Object.fromEntries(THIEF_POSES.map((p) => { const px = thief(p, col); const bb = px.bounds(); return [p, { x: bb.x0, y: bb.y0, ...pack(crop(px, bb)), ground: p !== "fly0" }]; })) };
}
function crop(px, bb) { const o = new Pix(bb.x1 - bb.x0 + 1, bb.y1 - bb.y0 + 1); for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) o.p[(y - bb.y0) * o.w + x - bb.x0] = px.get(x, y); return o; }

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/magic.js",
  `// Magic effects, drawn in code by tools/art/items.mjs: don't edit by hand, run the tool.\n` +
  `// Each effect: palette (index 1 = outline) and frames {w, h, rows}; anchor = which point goes on the target\n` +
  `// (bottom: bottom middle on the enemy's feet; top: top middle; centre). each = frames per picture at 60 a second.\n` +
  `export const EFFECTS = ${JSON.stringify(EFFECTS)};\n` +
  `// Each hero's spell scenes by level (heroes.js ids). The screen dims first (magic.md).\n` +
  `export const SPELLS = ${JSON.stringify(SPELLS)};\n`);
writeFileSync("game/art/items.js",
  `// Pickups and thieves, drawn in code by tools/art/items.mjs: don't edit by hand, run the tool.\n` +
  `// Pickups: palette + frames {w, h, rows}, drawn with the bottom middle on the ground point.\n` +
  `export const ITEMS = ${JSON.stringify({ palette: ITEM_PAL, pot: [pack(pot(0)), pack(pot(1))], meat: [pack(meat())], bread: [pack(bread())] })};\n` +
  `// Thieves: meerkats with a sack (potThief: blue sack of pots; foodThief: green sack of food). 48x40 frames,\n` +
  `// feet on (24, 37), facing right; frames cropped like heroes.js but rows are plain letters (no run-length).\n` +
  `export const THIEF_SIZE = { w: 48, h: 40 }, THIEF_FOOT = { x: 24, y: 37 };\n` +
  `export const THIEF_ANIM = ${JSON.stringify({ run: { frames: ["run0", "run1", "run2", "run3"], each: 6 }, sleep: { frames: ["sleep0", "sleep1"], each: 40 }, kicked: { frames: ["fly0", "lie0"] } })};\n` +
  `export const THIEVES = ${JSON.stringify(THIEVES)};\n`);

// ---------------- previews ----------------
function sheet(file, groups, Z = 3) {
  const pad = 8, rowsH = groups.map((g) => Math.max(...g.map((f) => f.px.h)) + pad), SW = Math.max(...groups.map((g) => g.reduce((s, f) => s + f.px.w + pad, pad))) * Z, SH = (rowsH.reduce((a, b) => a + b, 0) + pad) * Z;
  const img = new Uint8Array(SW * SH * 4); for (let i = 0; i < SW * SH; i++) img.set([46, 40, 56, 255], i * 4);
  let y = pad;
  groups.forEach((g, r) => { let x = pad; for (const f of g) { for (let j = 0; j < f.px.h; j++) for (let i = 0; i < f.px.w; i++) { const c = f.px.get(i, j); if (!c) continue; const rgb = hex(f.pal[c - 1]); for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) img.set([...rgb, 255], (((y + j) * Z + b) * SW + (x + i) * Z + a) * 4); } x += f.px.w + pad; } y += rowsH[r]; });
  writePNG(file, SW, SH, img);
}
mkdirSync("docs/art", { recursive: true });
const F = (fn, ts, pal) => ts.map((t) => ({ px: fn(t), pal }));
sheet("docs/art/magic.png", [
  [...F(spark, [0, 1], PAL.storm), ...F(bolt, [0, 1, 2], PAL.storm), ...F(cloud, [0, 1], PAL.storm)],
  [...F(pillar, [0, 1, 2], PAL.fire), ...F(firebird, [0, 1], PAL.fire), ...F(sun, [0], PAL.fire)],
  [...F(burst, [0, 1, 2], PAL.fire), ...F(spike, [0, 1, 2], PAL.earth), ...F(rock, [0, 1], PAL.earth), ...F(dust, [0, 1], PAL.earth)],
]);
sheet("docs/art/items.png", [
  [{ px: pot(0), pal: ITEM_PAL }, { px: pot(1), pal: ITEM_PAL }, { px: meat(), pal: ITEM_PAL }, { px: bread(), pal: ITEM_PAL }],
  THIEF_POSES.map((p) => ({ px: thief(p, "sack"), pal: TN.map((n) => THIEF_PAL[n]) })),
  THIEF_POSES.slice(0, 4).map((p) => ({ px: thief(p, "food"), pal: TN.map((n) => THIEF_PAL[n]) })),
], 4);
console.log("wrote game/art/magic.js, game/art/items.js, docs/art/magic.png and docs/art/items.png");
