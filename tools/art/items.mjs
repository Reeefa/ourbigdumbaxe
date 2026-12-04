// Magic effects, pickups and the thieves, drawn in code. Writes:
//   game/art/magic.js   effect sprites and each hero's spell scenes by level (research: docs/research/magic.md)
//   game/art/items.js   pickups (pot, meat, bread) and the thieves (meerkats with sacks)
//   docs/art/magic.png, docs/art/items.png  previews (3x)
// Run: node tools/art/items.mjs
// Our own pictures. Mike (fighter) calls a storm, Joe (amazon) calls fire, Cretched (dwarf) calls the earth up.
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { draw as rigDraw, POSES } from "./rig.mjs";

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

// Thieves (owner's design, 2026-12-03): a man in a dark brown hoodie with the hood up, black beanie,
// sunglasses and a full beard, blue jeans, yellow and white trainers, a crowbar in his hand and a sack.
// Drawn on the general rig (tools/art/rig.mjs): 96x80, feet on (48, 76), facing right.
// potThief carries a black sack (as drawn); foodThief the same man with a burlap sack, so players can tell them apart.
const THIEF_COL = {
  line: "#1c1018", skin: "#6a3e28", skinS: "#48291a",
  hood: "#4a3a36", hoodS: "#2c221f", hoodL: "#665450",
  glint: "#a8a8b8",
  jeans: "#56648c", jeansS: "#36405e", jeansL: "#7280a6",
  shoe: "#f0b42a", shoeS: "#b07e18", sole: "#f0ece4",
  sack: "#262026", sackS: "#121014",
};
const SACKS = { potThief: { sack: "#262026", sackS: "#121014" }, foodThief: { sack: "#a07c48", sackS: "#6a4e2a" } };
const crowbar = {
  draw: ({ gx, gy, wd, px, idx, dot }) => {
    const [dx, dy] = wd, nx = -dy, ny = dx;
    const bar = limb(gx - dx * 6, gy - dy * 6, gx + dx * 15, gy + dy * 15, 1.6);
    // the hooked end, curling back
    const hx = gx + dx * 15, hy = gy + dy * 15;
    limb(hx, hy, hx + dx * 2 + nx * 3, hy + dy * 2 + ny * 3, 1.8, 1.6, bar);
    limb(hx + dx * 2 + nx * 3, hy + dy * 2 + ny * 3, hx + nx * 5, hy + ny * 5, 1.6, 1.4, bar);
    px.paint(bar, idx("line"), idx("line"), idx("line"));
    for (let i = -3; i <= 9; i += 3) dot(gx + dx * i - nx * 0.4, gy + dy * i - ny * 0.4, "glint");
  },
};
function thiefHead({ P, S, px, idx, hcx, hcy, rx, ry, pose }) {
  // hood: round the back and over the top, the face open at the front
  const hood = ellipse(hcx - 1.5, hcy - 0.5, rx + 2.4, ry + 1.8);
  P(hood, "hood");
  P(rect(hcx - rx - 1, hcy + 2, rx + 3, 6), "hood");
  const face = new Set(); for (const k of ellipse(hcx + 1.2, hcy + 0.6, rx - 1, ry - 0.6)) { const [x] = k.split(",").map(Number); if (x >= hcx - 1) face.add(k); }
  P(face, "skin");
  // hood edge round the face
  for (const k of face) { const [x, y] = k.split(",").map(Number); if (!face.has(`${x - 1},${y}`) && px.get(x - 1, y) === idx("hood")) px.set(x - 1, y, idx("hoodS")); }
  // black beanie with a white tag, under the hood
  for (const k of face) { const [x, y] = k.split(",").map(Number); if (y <= hcy - ry + 2.4) px.set(x, y, idx("line")); }
  S(1, -ry + 2, "sole"); S(2, -ry + 2, "sole");
  // nose
  S(rx, 0, "skin"); S(rx + 1, 1, "skin"); S(rx, 1, "skinS");
  // sunglasses (shut eyes when asleep show as no glint)
  for (let x = 0; x <= 4; x++) S(x, -1, "line");
  S(1, 0, "line"); S(3, 0, "line"); S(4, 0, "line");
  if (!pose.asleep) S(2, -1, "glint");
  // full beard round the jaw, the mouth a skin gap
  for (const k of face) { const [x, y] = k.split(",").map(Number); if (y >= hcy + 2 || (y >= hcy + 1 && x <= hcx + 1)) px.set(x, y, idx("line")); }
  S(3, 2, "skinS"); S(4, 2, "skinS"); S(rx, 2, "line");
  // sleeping: little z's
  if (pose.asleep) { const o = pose.zz || 0; for (const [x, y] of [[3, -9 - o], [4, -9 - o], [3, -8 - o], [4, -7 - o], [5, -7 - o], [6, -12 - o], [7, -12 - o], [6, -11 - o], [7, -10 - o]]) S(x, y, "sole"); }
}
// the sack: slung over the back by its neck (running), or set down beside him (asleep)
const sackOnBack = ({ P, px, idx, hipX, hipY, b, pose }) => {
  if (pose.asleep) { const m = ellipse(hipX - 14, hipY + 2, 7, 6.5); ellipse(hipX - 14, hipY - 4, 2.4, 2.2, m); P(m, "sack"); return; }
  if (pose.noSack) return;
  const cy = hipY - b.torso + 8, cx = hipX - 9;
  const m = ellipse(cx, cy, 8, 9); ellipse(cx + 4, cy - 9, 2.6, 2.4, m);
  P(m, "sack");
  px.set(cx - 2, cy - 2, idx("sackS")); px.set(cx - 1, cy + 3, idx("sackS"));
};
const RUNS = [
  { near: { a: 40, bend: 14 }, far: { a: -34, bend: 40 }, bob: 1 },
  { near: { a: 8, bend: 30, lift: true }, far: { a: 4, bend: 6 } },
  { near: { a: -34, bend: 40 }, far: { a: 40, bend: 14 }, bob: 1 },
  { near: { a: 4, bend: 6 }, far: { a: 8, bend: 30, lift: true } },
];
const THIEF_POSES = {
  ...Object.fromEntries(RUNS.map((r, i) => [`run${i}`, { lean: 16, ...r, arm: { sw: 50 + (i % 2 ? 6 : -6), bend: -60 }, w: 58, farArm: { sw: -28 + (i % 2 ? 10 : 0), bend: 70 } }])),
  sleep0: { sit: true, asleep: true, lean: 14, near: { a: 86, bend: 6 }, far: { a: 80, bend: 20 }, arm: { sw: 30, bend: 40 }, w: 100, farArm: { sw: 10, bend: 20 }, place: "ground" },
  sleep1: { sit: true, asleep: true, zz: 2, lean: 18, bob: 1, near: { a: 86, bend: 6 }, far: { a: 80, bend: 20 }, arm: { sw: 30, bend: 40 }, w: 100, farArm: { sw: 10, bend: 20 }, place: "ground" },
};
for (const p of POSES) if (p.name === "fly0" || p.name === "lie0") THIEF_POSES[p.name] = { ...p, noSack: true };
const thiefSpec = (id) => ({
  colors: { ...THIEF_COL, ...SACKS[id] },
  build: { thigh: 10, shin: 10, hipH: 24, chest: 18, waist: 15, torso: 18, arm: [8, 8], limbW: 5.8, armW: 4.4, hunch: 2, head: [5, 5.8], hand: 2, footW: 4 },
  idle: { sw: 50, bend: -60, w: 58 }, farIdle: { sw: -28, bend: 70 },
  legs: { thigh: "jeans", shoe: "shoe", sole: "sole", knee: "jeansS" },
  top: { mat: "hood", pattern: ({ T, hipX, chestY }) => { for (let y = chestY + 2; y <= chestY + 7; y++) { T(hipX + 4, y, "line"); T(hipX + 6, y, "line"); } } },
  arms: { sleeve: "hood", sleeveLen: 1.85, skin: "skin" },
  head: thiefHead, tail: sackOnBack, weapon: crowbar,
});
function thief(name, id) { return rigDraw(thiefSpec(id), { name, ...THIEF_POSES[name] }); }
const THIEVES = {};
for (const id of ["potThief", "foodThief"]) {
  const frames = {}; let names;
  for (const p of Object.keys(THIEF_POSES)) {
    const r = thief(p, id); names = r.names; const bb = r.px.bounds();
    frames[p] = { x: bb.x0, y: bb.y0, ...pack(crop(r.px, bb)), ground: p !== "fly0" };
  }
  THIEVES[id] = { palette: names.map((n) => thiefSpec(id).colors[n]), frames };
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
  `// Thieves (owner's design): a hooded man with a crowbar and a sack (potThief: black sack of pots; foodThief:\n` +
  `// burlap sack of food). 96x80 frames like the heroes, feet on (48, 76), facing right; frames cropped like\n` +
  `// heroes.js but rows are plain letters (no run-length).\n` +
  `export const THIEF_SIZE = { w: 96, h: 80 }, THIEF_FOOT = { x: 48, y: 76 };\n` +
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
  Object.keys(THIEF_POSES).map((p) => { const r = thief(p, "potThief"); return { px: r.px, pal: r.names.map((n) => thiefSpec("potThief").colors[n]) }; }),
  Object.keys(THIEF_POSES).slice(0, 4).map((p) => { const r = thief(p, "foodThief"); return { px: r.px, pal: r.names.map((n) => thiefSpec("foodThief").colors[n]) }; }),
], 4);
console.log("wrote game/art/magic.js, game/art/items.js, docs/art/magic.png and docs/art/items.png");
