// Draws the three beasts in code and writes:
//   game/art/beasts.js        sprite data the game draws from (same packing as heroes.js)
//   docs/art/beasts-<id>.png  pose sheet per beast (3x), docs/art/beasts-ridden.png (with riders)
// Run: node tools/art/beasts.mjs
// Our own beasts: worn-out coin-op kiddie rides that came through the portal with the animatronics.
//   ostrich = tail beast (whips its tail plume behind), dragon = breath beast (flame ahead),
//   croc = sweep beast (sweeps its tail low behind). research: docs/research/mounts.md
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { HEROES, FOOT as HFOOT, SIZE as HSIZE } from "../../game/art/heroes.js";

export const W = 128, H = 96, FOOT = { x: 64, y: 92 };
const D = Math.PI / 180;
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const BEASTS = {
  ostrich: {
    kind: "tail", colors: {
      line: "#1c1018",
      body: "#5a3a6a", bodyS: "#3a2248", bodyL: "#7e5a90",
      pink: "#e8a0a0", pinkS: "#b06a70", pinkL: "#f6c8c0",
      plume: "#f0ece4", plumeS: "#b8b0a8",
      beak: "#f0a030", eye: "=plume",
      saddle: "#c83028", saddleS: "#882018", gold: "#f0c040", steel: "#9aa4b4",
    },
  },
  dragon: {
    kind: "breath", colors: {
      line: "#1c1018",
      body: "#3c9a5a", bodyS: "#24663a", bodyL: "#6ec882",
      belly: "#f0d878", bellyS: "#c0a048",
      spine: "#d04030", spineS: "#8c2418",
      eye: "#f8f0d8", horn: "=belly",
      saddle: "#3a5ab0", saddleS: "#243a78", gold: "#f0c040", steel: "#9aa4b4",
    },
  },
  croc: {
    kind: "sweep", colors: {
      line: "#1c1018",
      body: "#5a8a30", bodyS: "#3a5e1e", bodyL: "#86b44a",
      belly: "#e8dcac", bellyS: "#b0a478",
      scute: "#2e4a18", tooth: "#f8f4e8", eye: "#f0c830",
      saddle: "#c87028", saddleS: "#8a4818", gold: "#f0c040", steel: "#9aa4b4",
    },
  },
};

// Poses: leg phase p (0-3 while walking, null standing), bob, lean (+ = nose down), and the attack stage.
const POSES = [
  { name: "stand0" }, { name: "stand1", bob: 1 },
  { name: "walk0", p: 0 }, { name: "walk1", p: 1, bob: 1 }, { name: "walk2", p: 2 }, { name: "walk3", p: 3, bob: 1 },
  { name: "atk0", atk: 0 }, { name: "atk1", atk: 1 }, { name: "atk2", atk: 2 },
  { name: "hurt0", lean: -10, hurt: true },
  { name: "jump0", air: true, tuck: true },
];
const ANIM = {
  stand: { frames: ["stand0", "stand1"], each: 30 },
  walk: { frames: ["walk0", "walk1", "walk2", "walk3"], each: 10 },
  hurt: { frames: ["hurt0"], each: 12 },
  jump: { frames: ["jump0"] },
};
// attack frames per beast (hit = the pose that can hit)
const ATTACK = {
  ostrich: { frames: ["atk0", "atk1", "atk2"], hit: 1 },      // raise plume, whip it behind, recover
  dragon: { frames: ["atk0", "atk1", "atk2"], hit: 1 },       // rear back, breathe (flame grows), breathe on
  croc: { frames: ["atk0", "atk1", "atk2"], hit: 1 },         // coil tail, sweep it low behind, recover
};

function newPainter(colors) {
  const names = Object.keys(colors).filter((n) => !colors[n].startsWith("="));
  const idx = (n) => { const r = colors[n]?.startsWith("=") ? colors[n].slice(1) : n; const i = names.indexOf(r); if (i < 0) throw new Error(n); return i + 1; };
  const px = new Pix(W, H);
  const has = (n) => n in colors;
  const P = (m, n) => px.paint(m, idx(n), idx(has(n + "S") ? n + "S" : n), idx(has(n + "L") ? n + "L" : n));
  const dark = (m, n) => px.paint(m, idx(has(n + "S") ? n + "S" : n), idx(has(n + "S") ? n + "S" : n), idx(n));
  const dot = (x, y, n) => px.set(x, y, idx(n));
  return { px, names, idx, P, dark, dot };
}
// A leg from the hip: thigh angle a (+ forward), knee bend, ends on the ground unless lifted or in the air.
function legPts(hx, hy, a, bend, l1, l2, ground, lift) {
  const kx = hx + Math.sin(a * D) * l1, ky = hy + Math.cos(a * D) * l1;
  const sa = a - bend;
  let fx = kx + Math.sin(sa * D) * l2, fy = ky + Math.cos(sa * D) * l2;
  if (ground !== null) fy = lift ? Math.min(fy, ground - 4) : ground;
  return { kx, ky, fx, fy };
}
const STEP = [[22, 6, false], [4, 30, true], [-18, 8, false], [2, 4, false]]; // near leg by phase; far is 2 behind
const legAt = (pose, far) => {
  if (pose.tuck) return [far ? 30 : 50, 90, true];
  if (pose.p == null) return far ? [-8, 4, false] : [8, 4, false];
  return STEP[(pose.p + (far ? 2 : 0)) % 4];
};
function saddle(c, x, y, w = 16) {
  c.P(poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 2, y + 5], [x - w / 2 - 2, y + 5]]), "saddle");
  c.P(rect(x - w / 2 - 1, y - 3, 4, 4), "saddle");           // back of the seat
  for (let i = -w / 2 - 1; i <= w / 2 + 1; i++) c.dot(x + i, y + 5, "gold");
  c.P(limb(x + 1, y + 6, x + 2, y + 14, 1.4), "steel");      // stirrup strap
  c.P(rect(x, y + 14, 5, 2), "gold");
}
function coinPlate(c, x, y) { c.P(rect(x, y, 5, 4), "steel"); c.dot(x + 2, y + 1, "line"); c.dot(x + 2, y + 2, "line"); }

// ---------------- ostrich: the tail beast ----------------
function ostrich(pose) {
  const c = newPainter(BEASTS.ostrich.colors);
  const air = pose.air ? 8 : 0, bob = (pose.bob || 0) + air;
  const lean = pose.atk === 0 ? 14 : pose.atk === 1 ? 24 : pose.atk === 2 ? 8 : pose.lean || 0;
  const hip = { x: 62, y: 58 - bob };
  const ground = pose.air ? null : FOOT.y - 2;
  const drawLeg = (far) => {
    const [a, bend, lift] = legAt(pose, far);
    const { kx, ky, fx, fy } = legPts(hip.x + (far ? -3 : 0), hip.y, a, bend, 15, 18, ground, lift);
    const m = limb(hip.x + (far ? -3 : 0), hip.y, kx, ky, 5, 3.6); limb(kx, ky, fx, fy, 3, 2.4, m);
    far ? c.dark(m, "pink") : c.P(m, "pink");
    const foot = limb(fx - 2, fy + 1, fx + 6, fy + 1, 2.4, 2);
    far ? c.dark(foot, "pink") : c.P(foot, "pink");
  };
  drawLeg(true);
  // tail plume: raised (wind-up), whipped far behind (hit), or resting
  const plume = pose.atk === 0 ? [[44, 30, 8, 8]] : pose.atk === 1 ? [[34, 46, 10, 6], [20, 50, 9, 5], [9, 54, 6, 4]] : [[45, 42, 8, 7]];
  const pm = new Set();
  for (const [x, y, rx, ry] of plume) { ellipse(x, y - bob, rx, ry, pm); limb(48, 46 - bob, x, y - bob, 7, 6, pm); }
  c.P(pm, "plume");
  if (pose.atk === 1) for (const [x, y] of [[20, 48], [12, 52], [26, 44], [8, 55], [24, 50]]) c.dot(x, y - bob, "plumeS");
  // body, wing, neck, head (the front tips down by lean)
  const R = (x, y) => { const dx = x - 60, dy = y - 50; const a = lean * D; return [60 + dx * Math.cos(a) - dy * Math.sin(a), 50 - bob + dx * Math.sin(a) + dy * Math.cos(a)]; };
  c.P(ellipse(...R(60, 50), 20, 11), "body");
  c.P(ellipse(...R(56, 50), 12, 6), "body");
  for (const [x, y] of [[48, 48], [52, 52], [58, 47], [64, 53]]) c.dot(...R(x, y).map(Math.round), "bodyL");
  coinPlate(c, ...R(66, 52).map(Math.round));
  const [n0x, n0y] = R(74, 44), [n1x, n1y] = R(pose.hurt ? 80 : 84, pose.hurt ? 20 : 18);
  c.P(limb(n0x, n0y, n1x, n1y, 6, 4), "pink");
  c.P(ellipse(n1x + 2, n1y - 3, 5, 4), "pink");
  c.P(poly([[n1x + 5, n1y - 4], [n1x + 15, n1y - 2], [n1x + 5, n1y + 1]]), "beak");
  c.dot(n1x + 3, n1y - 4, "eye"); c.dot(n1x + 4, n1y - 4, "line");
  if (pose.hurt) { c.dot(n1x + 3, n1y - 4, "line"); c.dot(n1x + 4, n1y - 5, "line"); }
  // painted ride details: saddle on the back, bolts on the neck
  const [sx, sy] = R(58, 38);
  saddle(c, Math.round(sx), Math.round(sy));
  c.dot(...R(76, 38).map(Math.round), "steel");
  drawLeg(false);
  return { c, saddle: { x: Math.round(sx), y: Math.round(sy) } };
}

// ---------------- dragon: the breath beast ----------------
function dragon(pose) {
  const c = newPainter(BEASTS.dragon.colors);
  const air = pose.air ? 8 : 0, bob = (pose.bob || 0) + air;
  const hip = { x: 60, y: 62 - bob };
  const ground = pose.air ? null : FOOT.y - 2;
  // tail along the ground behind
  const tail = [[46, 60], [30, 70], [16, 82], [4, 86]].map(([x, y]) => [x, y - (pose.air ? bob + 4 : bob / 2)]);
  for (let i = 0; i + 1 < tail.length; i++) c.P(limb(...tail[i], ...tail[i + 1], 10 - i * 3, 7 - i * 2.4), "body");
  for (const [x, y] of [[36, 64], [26, 72], [16, 79]]) c.P(poly([[x - 2, y - 3], [x + 2, y - 3], [x, y - 7]]), "spine");
  const drawLeg = (far) => {
    const [a, bend, lift] = legAt(pose, far);
    const { kx, ky, fx, fy } = legPts(hip.x + (far ? -4 : 0), hip.y, a, bend, 12, 14, ground, lift);
    const m = limb(hip.x + (far ? -4 : 0), hip.y, kx, ky, 9, 7); limb(kx, ky, fx, fy, 7, 5.6, m);
    far ? c.dark(m, "body") : c.P(m, "body");
    const foot = limb(fx - 3, fy + 1, fx + 6, fy + 1, 3, 2.4);
    far ? c.dark(foot, "body") : c.P(foot, "body");
    if (!far) for (const t of [5, 7]) c.dot(fx + t, fy + 2, "horn");
  };
  drawLeg(true);
  const rear = pose.atk === 0, blow = pose.atk === 1 || pose.atk === 2;
  const lean = rear ? -14 : blow ? 10 : pose.lean || 0;
  const R = (x, y) => { const dx = x - 58, dy = y - 54; const a = lean * D; return [58 + dx * Math.cos(a) - dy * Math.sin(a), 54 - bob + dx * Math.sin(a) + dy * Math.cos(a)]; };
  // small wing behind, body, belly
  c.dark(poly([R(52, 40), R(40, 26), R(36, 36), R(44, 44)]), "body");
  c.P(ellipse(...R(58, 52), 18, 14), "body");
  c.P(ellipse(...R(66, 56), 9, 10), "belly");
  for (let y = 48; y <= 62; y += 4) c.dot(...R(66, y).map(Math.round), "bellyS");
  coinPlate(c, ...R(50, 56).map(Math.round));
  // neck and head; jaw drops open while breathing
  const [n0x, n0y] = R(70, 44), [hx, hy] = R(rear ? 78 : 84, rear ? 20 : 26);
  c.P(limb(n0x, n0y, hx, hy, 9, 7), "body");
  c.P(ellipse(hx, hy, 8, 6), "body");
  const open = blow ? 4 : 0;
  c.P(poly([[hx + 2, hy - 4], [hx + 15, hy - 1], [hx + 15, hy + 2], [hx + 2, hy + 2]]), "body");           // snout
  c.P(poly([[hx + 2, hy + 3 + open], [hx + 13, hy + 4 + open], [hx + 12, hy + 6 + open], [hx + 1, hy + 6]]), "body"); // jaw
  if (open) c.P(poly([[hx + 4, hy + 2], [hx + 14, hy + 3], [hx + 12, hy + 4 + open], [hx + 4, hy + 4 + open]]), "spine");
  c.dot(hx + 13, hy - 1, "line");                                     // nostril
  c.dot(hx + 2, hy - 3, "eye"); c.dot(hx + 3, hy - 3, "line");
  c.P(poly([[hx - 4, hy - 4], [hx - 1, hy - 5], [hx - 8, hy - 11]]), "horn");
  for (const [x, y] of [[60, 38], [66, 40], [72, 34]]) c.P(poly([R(x - 2, y + 2), R(x + 2, y + 2), R(x, y - 3)].map((p) => p.map(Math.round))), "spine");
  const [sx, sy] = R(54, 38);
  saddle(c, Math.round(sx), Math.round(sy));
  // tiny arms
  c.P(limb(...R(68, 52), ...R(74, 58), 3, 2.4), "body");
  drawLeg(false);
  return { c, saddle: { x: Math.round(sx), y: Math.round(sy) }, mouth: { x: Math.round(hx + 15), y: Math.round(hy + 3 + open / 2) } };
}

// ---------------- croc: the sweep beast ----------------
function croc(pose) {
  const c = newPainter(BEASTS.croc.colors);
  const air = pose.air ? 8 : 0, bob = (pose.bob || 0) + air;
  const ground = pose.air ? null : FOOT.y - 2;
  const by = 58 - bob;
  // tail: resting curve, coiled to the side (wind-up), or swept long and low behind (hit)
  const tails = {
    rest: [[40, by + 2], [26, by + 10], [14, by + 22], [4, by + 28]],
    coil: [[40, by + 2], [30, by - 4], [24, by - 12], [30, by - 18]],
    sweep: [[40, by + 4], [24, by + 18], [8, by + 26], [-2, by + 30]],
  };
  const t = pose.atk === 0 ? tails.coil : pose.atk === 1 ? tails.sweep : tails.rest;
  for (let i = 0; i + 1 < t.length; i++) c.P(limb(...t[i], ...t[i + 1], 12 - i * 3.6, 8.4 - i * 3), "body");
  for (let i = 0; i + 1 < t.length; i++) { const [x, y] = t[i]; c.dot(x, y - 4 + i, "scute"); }
  const legs = [[78, false], [46, false]];
  const drawLeg = (x, far, back) => {
    const [a, bend, lift] = legAt(pose, far !== back);
    const { kx, ky, fx, fy } = legPts(x + (far ? -4 : 0), by + 6, a * 0.7, bend * 0.6, 10, 12, ground, lift);
    const m = limb(x + (far ? -4 : 0), by + 6, kx, ky, 8, 6.4); limb(kx, ky, fx, fy, 6.4, 5.4, m);
    far ? c.dark(m, "body") : c.P(m, "body");
    const foot = limb(fx - 2, fy + 1, fx + 5, fy + 1, 3, 2.4);
    far ? c.dark(foot, "body") : c.P(foot, "body");
  };
  for (const [x] of legs) drawLeg(x, true, x < 60);
  // long body with a pale belly and a ridge of scutes
  c.P(ellipse(60, by, 26, 12), "body");
  c.P(ellipse(62, by + 6, 22, 5), "belly");
  for (let x = 40; x <= 80; x += 6) { c.P(rect(x, by - 12, 3, 2), "scute"); }
  coinPlate(c, 46, by - 2);
  // head and long snout, jaws open a crack, teeth
  const hx = pose.hurt ? 84 : 86, hy = by + (pose.hurt ? -4 : 0);
  c.P(ellipse(hx, hy, 9, 8), "body");
  c.P(poly([[hx + 4, hy - 5], [hx + 26, hy - 1], [hx + 26, hy + 2], [hx + 4, hy + 2]]), "body");
  c.P(poly([[hx + 4, hy + 4], [hx + 24, hy + 4], [hx + 24, hy + 6], [hx + 4, hy + 8]]), "body");
  for (let x = hx + 7; x <= hx + 23; x += 3) { c.dot(x, hy + 3, "tooth"); }
  c.P(ellipse(hx - 1, hy - 7, 3, 2.6), "body");
  c.dot(hx - 1, hy - 8, "eye"); c.dot(hx, hy - 8, "line");
  if (pose.hurt) c.dot(hx - 1, hy - 8, "line");
  c.dot(hx + 25, hy - 2, "line");
  const sx = 58, sy = by - 14;
  saddle(c, sx, sy, 18);
  for (const [x] of legs) drawLeg(x, false, x < 60);
  return { c, saddle: { x: sx, y: sy } };
}

const DRAW = { ostrich, dragon, croc };

// ---------------- dragon's flame: grows over three sizes (76, 92, 108 px ahead) ----------------
const FLAME_COLORS = ["#1c1018", "#d83020", "#f07828", "#f8c040", "#fff4c0"];
function flame(len) {
  const w = len, h = 22, px = new Pix(w, h), cy = 11;
  const cone = (l, r0, r1, c, wob) => {
    const m = new Set();
    for (let x = 0; x < l; x++) { const r = r0 + (r1 - r0) * (x / l) + Math.sin(x / 5 + wob) * 1.2; for (let y = Math.round(cy - r); y <= Math.round(cy + r); y++) m.add(`${x},${y}`); }
    for (const k of m) { const [x, y] = k.split(",").map(Number); px.set(x, y, c); }
  };
  cone(len - 2, 2, 9, 2, 0); cone(len - 10, 1.6, 6, 3, 1); cone(len - 24, 1, 3.6, 4, 2); cone(Math.max(8, len / 3), 0.6, 1.6, 5, 0);
  px.outline(1);
  return px;
}

// ---------------- pack and write ----------------
function pack(px) {
  const bb = px.bounds(), rows = [];
  for (let y = bb.y0; y <= bb.y1; y++) {
    let r = "", x = bb.x0;
    while (x <= bb.x1) { const ch = LETTERS[px.get(x, y)]; let n = 1; while (x + n <= bb.x1 && LETTERS[px.get(x + n, y)] === ch) n++; r += (n > 1 ? n : "") + ch; x += n; }
    rows.push(r);
  }
  return { x: bb.x0, y: bb.y0, w: bb.x1 - bb.x0 + 1, rows };
}

const out = {}, drawn = {};
for (const id of Object.keys(BEASTS)) {
  const frames = {}, raw = {};
  let names;
  for (const pose of POSES) {
    const r = DRAW[id](pose);
    const px = r.c.px;
    if (!pose.air) for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
    px.outline(r.c.idx("line"));
    names = r.c.names;
    raw[pose.name] = { px, saddle: r.saddle };
    frames[pose.name] = { ...pack(px), ground: !pose.air, saddle: r.saddle, ...(r.mouth ? { mouth: r.mouth } : {}) };
  }
  out[id] = { kind: BEASTS[id].kind, palette: names.map((n) => BEASTS[id].colors[n]), frames, attack: ATTACK[id] };
  drawn[id] = { raw, palette: out[id].palette };
}
const FLAMES = { palette: FLAME_COLORS, frames: [76, 92, 108].map((l) => { const p = flame(l); return { w: l, h: 22, rows: p.rows(LETTERS) }; }) };

// Where a rider sits: the rider's ride0 frame is drawn with its ground point at
// beast ground point + (saddle - beast FOOT) - (rider's seat - rider FOOT). RIDER_SEAT is each hero's seat
// in ride0, measured from its ground point (bottom of the hips, a little behind the frame centre).
const RIDER_SEAT = {};
for (const [id, h] of Object.entries(HEROES)) {
  const f = h.frames.ride0;
  RIDER_SEAT[id] = { x: -4, y: f.y + Math.round(f.rows.length * 0.62) - HFOOT.y };
}

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/beasts.js",
  `// Beast sprites, drawn in code by tools/art/beasts.mjs: don't edit by hand, run the tool.\n` +
  `// Frames are ${W}x${H} with the feet on (${FOOT.x}, ${FOOT.y}), facing right; same packing as heroes.js.\n` +
  `// Each frame has \`saddle\` (where the rider's seat goes) and the dragon's breathing frames have \`mouth\`\n` +
  `// (where the flame's left middle goes). Draw the rider's ride0 so its seat (RIDER_SEAT) lands on the saddle.\n` +
  `export const SIZE = { w: ${W}, h: ${H} };\nexport const FOOT = ${JSON.stringify(FOOT)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const BEASTS = ${JSON.stringify(out)};\n` +
  `// The dragon's flame in three lengths (76, 92, 108 px), 22 tall, drawn from the mouth point.\n` +
  `export const FLAMES = ${JSON.stringify(FLAMES)};\n` +
  `export const RIDER_SEAT = ${JSON.stringify(RIDER_SEAT)};\n`);

// ---------------- previews ----------------
function canvas(w, h, bg) { const img = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) img.set([...bg, 255], i * 4); return img; }
function blit(img, SW, px, palette, ox, oy, Z, flipH = false) {
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
    const c = px.get(flipH ? px.w - 1 - x : x, y); if (!c) continue;
    const rgb = hex(palette[c - 1]);
    for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const X = ox + x * Z + i, Y = oy + y * Z + j; if (X < 0 || Y < 0 || X >= SW) continue; img.set([...rgb, 255], (Y * SW + X) * 4); }
  }
}
function unpackHero(id, f) {
  const h = HEROES[id], fr = h.frames[f], px = new Pix(HSIZE.w, HSIZE.h);
  fr.rows.forEach((row, j) => { let x = fr.x; for (const [, n, ch] of row.matchAll(/(\d*)([.A-Z])/g)) for (let i = 0; i < (n ? +n : 1); i++) { const v = LETTERS.indexOf(ch); if (v) px.p[(fr.y + j) * HSIZE.w + x] = v; x++; } });
  return { px, palette: h.palette };
}
mkdirSync("docs/art", { recursive: true });
const Z = 3, BG = hex("#e9e4d8"), GROUND = hex("#b0a890");
for (const [id, d] of Object.entries(drawn)) {
  const list = Object.values(d.raw), cols = 6, SW = W * Z * cols, SH = H * Z * Math.ceil(list.length / cols);
  const img = canvas(SW, SH, BG);
  list.forEach((f, n) => {
    const ox = (n % cols) * W * Z, oy = Math.floor(n / cols) * H * Z;
    for (let x = 0; x < W * Z; x++) img.set([...GROUND, 255], ((oy + (FOOT.y + 1) * Z) * SW + ox + x) * 4);
    blit(img, SW, f.px, d.palette, ox, oy, Z);
  });
  writePNG(`docs/art/beasts-${id}.png`, SW, SH, img);
}
// ridden: each beast standing, walking and attacking with a hero on it (riders: Mike, Joe, Cretched)
{
  const riders = Object.keys(HEROES), poses = ["stand0", "walk0", "atk0", "atk1"], ids = Object.keys(drawn);
  const SW = W * Z * poses.length, SH = H * Z * ids.length, img = canvas(SW, SH, BG);
  ids.forEach((id, r) => poses.forEach((f, c) => {
    const ox = c * W * Z, oy = r * H * Z, fr = drawn[id].raw[f];
    for (let x = 0; x < W * Z; x++) img.set([...GROUND, 255], ((oy + (FOOT.y + 1) * Z) * SW + ox + x) * 4);
    const hero = riders[r % riders.length], seat = RIDER_SEAT[hero], h = unpackHero(hero, "ride0");
    // hero frame's ground point goes to: saddle - seat
    const gx = fr.saddle.x - seat.x, gy = fr.saddle.y - seat.y;
    blit(img, SW, fr.px, drawn[id].palette, ox, oy, Z);
    blit(img, SW, h.px, h.palette, ox + (gx - HFOOT.x) * Z, oy + (gy - HFOOT.y) * Z, Z);
    if (id === "dragon" && f === "atk1") { const fl = flame(92), m = out.dragon.frames.atk1.mouth; blit(img, SW, fl, FLAME_COLORS, ox + m.x * Z, oy + (m.y - 11) * Z, Z); }
  }));
  writePNG("docs/art/beasts-ridden.png", SW, SH, img);
}
console.log(`wrote game/art/beasts.js (${POSES.length} poses each), docs/art/beasts-<id>.png and beasts-ridden.png`);
