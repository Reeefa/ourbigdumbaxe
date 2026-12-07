// Draws the three beasts in code and writes:
//   game/art/beasts.js        sprite data the game draws from (same packing as heroes.js)
//   docs/art/beasts-<id>.png  pose sheet per beast (3x), docs/art/beasts-ridden.png (with riders),
//   docs/art/beasts-walk.gif  all three walking
// Run: node tools/art/beasts.mjs   (after tools/art/heroes.mjs and enemies.mjs, for the riders)
// Our own beasts, drawn as main characters: worn-out coin-op kiddie rides that came through the portal
// with the animatronics and woke up. Chipped paint, rivets, a coin plate, a saddle with a handlebar.
//   ostrich = tail beast (whips its tail plume behind), dragon = breath beast (flame ahead),
//   croc = sweep beast (sweeps its tail low behind). Research: docs/research/mounts.md
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { HEROES, FOOT as HFOOT, SIZE as HSIZE } from "../../game/art/heroes.js";

export const W = 128, H = 96, FOOT = { x: 64, y: 92 };
const D = Math.PI / 180;
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const GROUND = FOOT.y - 2;

const BEASTS = {
  ostrich: {
    kind: "tailBeast", colors: {
      line: "#1c1018",
      body: "#5e3c70", bodyS: "#3c2450", bodyL: "#8a64a0",
      pink: "#eaa29e", pinkS: "#b46a6e", pinkL: "#fcd0c4",
      plume: "#f4f0e8", plumeS: "#beb4b0",
      beak: "#f4a830", beakS: "=saddleS",
      saddle: "#cc3026", saddleS: "#86201a", gold: "#f4c640",
      steel: "#a4aebe", steelS: "#626c82",
    },
  },
  dragon: {
    kind: "breathBeast", colors: {
      line: "#1c1018",
      body: "#3a9a58", bodyS: "#226438", bodyL: "#72cc86",
      belly: "#f2da7c", bellyS: "#c29e46",
      spine: "#d6402e", spineS: "#8e2418",
      wing: "#2e7a8c", bone: "#f0e6cc", eye: "=bone",
      saddle: "#3a5cb4", saddleS: "#243a7a", gold: "#f4c640",
      steel: "#a4aebe",
    },
  },
  croc: {
    kind: "sweepBeast", colors: {
      line: "#1c1018",
      body: "#5c8c32", bodyS: "#3a5e1e", bodyL: "#8cba4c",
      belly: "#ecdeb0", bellyS: "#b4a67a",
      scute: "#2c4818", tooth: "#fbf8ec", eye: "#f4cc30",
      mouth: "#d06a6a",
      saddle: "#d0742a", saddleS: "#8c4a1a", gold: "#f4c640",
      steel: "#a4aebe",
    },
  },
};

// Poses: p = walk phase 0-3, run = run phase 0-3 (running off), bob, blink, look (glance back / about),
// atk = attack stage 0-2, hurt, air + tuck (jumping), kneel (lowered so a rider can climb on).
const POSES = [
  { name: "stand0" }, { name: "stand1", bob: 1, breathe: true }, { name: "stand2", blink: true }, { name: "look0", look: true },
  { name: "walk0", p: 0 }, { name: "walk1", p: 1, bob: 1 }, { name: "walk2", p: 2 }, { name: "walk3", p: 3, bob: 1 },
  { name: "run0", run: 0 }, { name: "run1", run: 1, bob: 2 }, { name: "run2", run: 2 }, { name: "run3", run: 3, bob: 2 },
  // second pass (owner, 2026-12-06): half steps between, so walks and runs have twice the pictures
  { name: "walk0m", p: 0.5 }, { name: "walk1m", p: 1.5, bob: 1 }, { name: "walk2m", p: 2.5 }, { name: "walk3m", p: 3.5, bob: 1 },
  { name: "run0m", run: 0.5, bob: 1 }, { name: "run1m", run: 1.5, bob: 1 }, { name: "run2m", run: 2.5, bob: 1 }, { name: "run3m", run: 3.5, bob: 1 },
  { name: "atk0", atk: 0 }, { name: "atk1", atk: 1 }, { name: "atk2", atk: 2 },
  { name: "hurt0", hurt: true },
  { name: "jump0", air: true, tuck: true },
  { name: "mount0", kneel: true },
];
const ANIM = {
  stand: { frames: ["stand0", "stand1", "stand0", "stand1", "stand2", "stand1"], each: 20 },
  idle: { frames: ["look0"], each: 40 },          // now and then while waiting for a rider
  walk: { frames: ["walk0", "walk0m", "walk1", "walk1m", "walk2", "walk2m", "walk3", "walk3m"], each: 5 },
  run: { frames: ["run0", "run0m", "run1", "run1m", "run2", "run2m", "run3", "run3m"], each: 2.5 },     // running off
  hurt: { frames: ["hurt0"], each: 12 },
  jump: { frames: ["jump0"] },
  mount: { frames: ["mount0"] },                   // the 20 frames a rider climbs on
};
const ATTACK = {
  ostrich: { frames: ["atk0", "atk1", "atk2"], hit: 1 },   // plume up, whipped behind (turned round first), settle
  dragon: { frames: ["atk0", "atk1", "atk2"], hit: 1 },    // breathe in, breathe out (flame grows), keep breathing
  croc: { frames: ["atk0", "atk1", "atk2"], hit: 1 },      // tail coiled, swept low behind, recover
};

// ---------- painting helpers ----------
function painter(colors) {
  const names = Object.keys(colors).filter((n) => !colors[n].startsWith("="));
  const idx = (n) => { const r = colors[n]?.startsWith("=") ? colors[n].slice(1) : n; const i = names.indexOf(r); if (i < 0) throw new Error(`no colour ${n}`); return i + 1; };
  const has = (n) => n in colors;
  const px = new Pix(W, H);
  const S = (n) => idx(has(n + "S") ? n + "S" : n), L = (n) => idx(has(n + "L") ? n + "L" : n);
  return {
    px, names, idx,
    // 1 px shade/light edges (small parts)
    P: (m, n) => px.paint(m, idx(n), S(n), L(n)),
    // a 2 px shade band on the back and bottom, a light edge on the front and top, darkest at the very edge
    B: (m, n, band = 2) => px.paintBand(m, { base: idx(n), shade: S(n), light: L(n), band, flip: false }),
    // all in shade (the far side)
    dark: (m, n) => px.paint(m, S(n), S(n), idx(n)),
    dot: (x, y, n) => px.set(x, y, idx(n)),
    line: (x1, y1, x2, y2, n) => px.line(x1, y1, x2, y2, idx(n)),
    has,
  };
}
const keyXY = (k) => k.split(",").map(Number);
// pixels at least `m` inside a mask (for texture that should stay off the edges)
function inner(mask, m = 2) { const o = []; for (const k of mask) { const [x, y] = keyXY(k); let ok = true; for (let d = 1; d <= m && ok; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (!mask.has(`${x + dx},${y + dy}`)) ok = false; if (ok) o.push([x, y]); } return o; }
// rotate a point round (cx, cy) by deg (+ = clockwise on screen, nose down for a right-facing body)
const rot = (cx, cy, deg) => (x, y) => { const a = deg * D, dx = x - cx, dy = y - cy; return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; };
// bird/reptile leg: thigh goes forward-down, shin back-down (the "backward knee"), foot on the ground
function legPts(hx, hy, a, l1, l2, ground, lift, reverse) {
  const ta = reverse ? a + 26 : a, kx = hx + Math.sin(ta * D) * l1, ky = hy + Math.cos(ta * D) * l1;
  const sa = reverse ? a - 30 : a - 6;
  let fx = kx + Math.sin(sa * D) * l2, fy = ky + Math.cos(sa * D) * l2;
  if (ground !== null) fy = lift ? Math.min(fy, ground - 5) : ground;
  return { kx, ky, fx, fy };
}
// walking and running steps for the near leg (far leg is half a cycle behind)
const WALK = [[22, false], [6, true], [-20, false], [-2, false]];
// a cycle value at a fractional step: numbers blend, a step's lift holds from the step it left
const cyc = (arr, v) => { const i = Math.floor(v) % arr.length, j = (i + 1) % arr.length, t = v - Math.floor(v), a = arr[i], b = arr[j];
  return Array.isArray(a) ? [a[0] + (b[0] - a[0]) * t, a[1]] : a + (b - a) * t; };
const RUN = [[34, false], [12, true], [-32, false], [-8, false]];
function legAngle(pose, far) {
  if (pose.tuck) return [far ? 40 : 60, true];
  if (pose.kneel) return [far ? 70 : 80, true];
  if (pose.run != null) return cyc(RUN, pose.run + (far ? 2 : 0));
  if (pose.p != null) return cyc(WALK, pose.p + (far ? 2 : 0));
  if (pose.atk === 1) return far ? [-16, false] : [18, false];
  return far ? [-8, false] : [8, false];
}
// kiddie-ride fittings: saddle with gold trim, stirrup, and the ride's handlebar in front
function saddle(c, x, y, w = 16, bar = true) {
  if (bar) { c.P(limb(x + w / 2 + 1, y + 2, x + w / 2 + 3, y - 7, 1.6, 1.4), "steel"); c.P(rect(x + w / 2, y - 9, 6, 2), "steel"); c.dot(x + w / 2, y - 9, "line"); c.dot(x + w / 2 + 5, y - 9, "saddleS"); }
  c.B(poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 2, y + 5], [x - w / 2 - 2, y + 5]]), "saddle", 1);
  c.B(poly([[x - w / 2 - 1, y + 1], [x - w / 2 - 1, y - 4], [x - w / 2 + 3, y - 4], [x - w / 2 + 3, y + 1]]), "saddle", 1);
  for (let i = -w / 2 - 1; i <= w / 2 + 1; i++) c.dot(x + i, y + 5, "gold");
  for (let i = -w / 2 + 2; i <= w / 2 - 2; i += 4) c.dot(x + i, y + 2, "saddleS");   // stitching
  c.P(limb(x + 1, y + 6, x + 2, y + 13, 1.2), "steel");
  c.P(rect(x, y + 13, 5, 2), "gold");
}
function coinPlate(c, x, y) { c.P(rect(x, y, 6, 5), "steel"); c.dot(x + 2, y + 1, "line"); c.dot(x + 2, y + 2, "line"); c.dot(x + 2, y + 3, "line"); c.dot(x + 4, y + 1, "gold"); }
function rivets(c, pts) { for (const [x, y] of pts) { c.dot(x, y, "steel"); } }
function chips(c, mask, spots) { for (const [x, y] of spots) if (mask.has(`${Math.round(x)},${Math.round(y)}`)) { c.dot(x, y, "steel"); c.dot(x + 1, y, "steel"); c.dot(x, y + 1, "line"); } }
// a cute round eye: white, pupil looking ahead, a shine; closed or crossed when blinking or hurt
function eye(c, x, y, pose, white = "plume", r = 2) {
  if (pose.blink || pose.kneel) { c.line(x - r, y, x + r, y, "line"); return; }
  if (pose.hurt) { c.dot(x - 1, y - 1, "line"); c.dot(x + 1, y + 1, "line"); c.dot(x + 1, y - 1, "line"); c.dot(x - 1, y + 1, "line"); c.dot(x, y, "line"); return; }
  c.px.paint(ellipse(x, y, r, r), c.idx(white), c.idx(white), c.idx(white));
  const look = pose.look ? -1 : 1;
  c.dot(x + look, y, "line"); c.dot(x + look, y + 1, "line"); if (r > 1.5) c.dot(x + look + (look > 0 ? -1 : 1), y, "line");
  c.dot(x + look, y - 1, white);
}

// ================= OSTRICH: the tail beast =================
function ostrich(pose) {
  const c = painter(BEASTS.ostrich.colors);
  const air = pose.air ? 8 : 0, kneel = pose.kneel ? 14 : 0;
  const bob = (pose.bob || 0) + air - kneel + (pose.run != null ? 2 : 0);
  const lean = pose.atk === 0 ? 16 : pose.atk === 1 ? 22 : pose.atk === 2 ? 8 : pose.hurt ? -12 : pose.run != null ? 10 : 0;
  const cx = 60, cy0 = 50, cy = cy0 - bob, RR = rot(cx, cy, lean), R = (x, y) => RR(x, y - bob);
  const ground = pose.air ? null : GROUND;
  const hip = R(62, 56);

  const leg = (far) => {
    const [a, lift] = legAngle(pose, far), ox = far ? -4 : 0;
    const { kx, ky, fx, fy } = legPts(hip[0] + ox, hip[1], a, 15, 19 - kneel / 2, ground, lift, true);
    const thigh = limb(hip[0] + ox, hip[1] - 2, kx, ky, 8, 4.4);             // big drumstick thigh
    const shin = limb(kx, ky, fx, fy, 3.4, 2.8);
    const foot = limb(fx - 1, fy + 1, fx + 7, fy + 1, 3, 2.2); limb(fx, fy + 1, fx + 3, fy - 1, 2, 1.6, foot);
    if (far) { c.dark(shin, "pink"); c.dark(foot, "pink"); c.dark(thigh, "pink"); }
    else {
      c.P(shin, "pink"); c.P(foot, "pink"); c.B(thigh, "pink");
      for (let t = 0.2; t < 0.95; t += 0.15) c.dot(kx + (fx - kx) * t + 1, ky + (fy - ky) * t, "pinkS");   // scaly shin
      c.dot(fx + 7, fy + 1, "line"); c.dot(fx + 8, fy + 2, "line");            // claw
    }
    c.P(ellipse(kx, ky, 1.6, 1.6), "steel"); c.dot(kx, ky, far ? "steelS" : "line");  // pivot bolt at the joint
  };
  leg(true);

  // ---- tail plume: five strands fanned behind; raised in the wind-up, whipped long behind on the hit ----
  const base = R(42, 46);
  const fan = pose.atk === 0 ? [[-40, 20], [-20, 22], [0, 22], [20, 18], [-60, 16]]
    : pose.atk === 1 ? [[-92, 34], [-100, 30], [-84, 32], [-108, 24], [-76, 26]]
      : pose.hurt ? [[-30, 18], [-60, 18], [-10, 16], [-80, 16], [10, 14]]
        : pose.run != null ? [[-80, 18], [-90, 16], [-70, 18], [-100, 14], [-60, 14]]
          : [[-50, 15], [-66, 14], [-34, 14], [-80, 12], [-20, 12]];
  const plume = new Set(), tips = [];
  for (const [ang, len] of fan) {
    const a = (ang - lean) * D, tx = base[0] + Math.sin(a) * len, ty = base[1] - Math.cos(a) * len;
    limb(base[0], base[1], tx, ty, 6, 5, plume); ellipse(tx, ty, 3.4, 3, plume); tips.push([tx, ty]);
  }
  c.B(plume, "plume", 1);
  for (const [tx, ty] of tips) { c.line(base[0] + (tx - base[0]) * 0.45, base[1] + (ty - base[1]) * 0.45, tx, ty, "plumeS"); }
  if (pose.atk === 1) for (let i = 0; i < 5; i++) c.line(18, 40 + i * 5 - bob, 26 + (i % 2) * 4, 40 + i * 5 - bob, "plumeS");  // whoosh

  // ---- body: round feathered body, folded wing with white tips ----
  const body = ellipse(...R(cx, cy0), 21, 12); ellipse(...R(cx - 8, cy0 - 3), 12, 9, body);
  c.B(body, "body", 2);
  for (const [x, y] of inner(body, 3)) if ((y % 4 === 0 && (x + (y / 4) * 2) % 5 === 0)) { c.dot(x, y, "bodyS"); c.dot(x + 1, y + 1, "bodyS"); c.dot(x - 1, y + 1, "bodyS"); }  // feather scallops
  // folded wing: layered feathers from the shoulder back, white tips on the trailing edge (raised when flapping)
  const wingUp = pose.air || pose.hurt || pose.run != null ? -7 : 0;
  const tipsW = [[40, 47], [43, 52], [47, 56]].map(([x, y]) => R(x, y + wingUp));
  const wing = poly([R(72, 45), R(58, 40 + wingUp / 2), ...tipsW, R(64, 57)]);
  c.B(wing, "body", 1);
  for (const [i, [x, y]] of tipsW.entries()) { c.B(ellipse(x, y, 3.4, 2.2), "plume", 1); c.line(...R(68 - i * 2, 47 + i * 3), x + 2, y, "bodyS"); }
  c.line(...R(70, 46), ...R(58, 42 + wingUp / 2), "bodyL");
  chips(c, body, [R(70, 52), R(52, 58)].map((p) => p.map(Math.round)));
  rivets(c, [R(48, 41), R(56, 39), R(64, 39), R(72, 41)].map((p) => p.map(Math.round)));
  coinPlate(c, ...R(68, 55).map(Math.round));

  // ---- neck (S-curve, bobbing with the step), feather collar, head with a big eye and a flat beak ----
  const nod = pose.p != null ? cyc([2, 0, -2, 0], pose.p) : pose.run != null ? 4 : 0;
  const n0 = R(76, 44);
  let hx, hy;
  if (pose.look) { hx = n0[0] - 6; hy = n0[1] - 26; }
  else if (pose.atk === 0) { hx = n0[0] + 16; hy = n0[1] - 8; }
  else if (pose.kneel) { hx = n0[0] + 12; hy = n0[1] - 16; }
  else if (pose.hurt) { hx = n0[0] + 2; hy = n0[1] - 30; }
  else { hx = n0[0] + 8 + nod; hy = n0[1] - 28 + Math.abs(nod) / 2; }
  const mid = [(n0[0] + hx) / 2 + (pose.look ? -6 : 5), (n0[1] + hy) / 2 + 2];
  const neck = limb(...n0, ...mid, 7, 5); limb(...mid, hx, hy + 3, 5, 4, neck);
  c.B(neck, "pink", 1);
  for (let t = 0.25; t < 1; t += 0.25) { const [x, y] = [n0[0] + (mid[0] - n0[0]) * t, n0[1] + (mid[1] - n0[1]) * t]; c.dot(x - 2, y, "pinkS"); c.dot(x + 2, y, "pinkS"); }   // neck seams
  const collar = ellipse(n0[0] - 1, n0[1] + 1, 6, 4); c.B(collar, "body", 1);
  for (const dx of [-4, -1, 2]) c.dot(n0[0] + dx, n0[1] + 4, "bodyL");
  const face = pose.look ? -1 : 1;
  const head = ellipse(hx, hy, 6, 5); c.B(head, "pink", 1);
  c.dot(hx - 2 * face, hy - 4, "pinkL"); c.dot(hx - 1 * face, hy - 5, "plume"); c.dot(hx - 3 * face, hy - 5, "plume");   // fluffy tuft
  // beak: flat and wide, upper and lower, open on the hit and when hurt
  const bx = hx + 4 * face, open = pose.atk === 1 || pose.hurt ? 2 : 0;
  c.B(poly([[bx, hy - 1], [bx + 11 * face, hy], [bx + 12 * face, hy + 1], [bx, hy + 2]]), "beak", 1);
  c.B(poly([[bx, hy + 2 + open], [bx + 10 * face, hy + 2 + open], [bx, hy + 4 + open]]), "beak", 1);
  c.dot(bx + 4 * face, hy, "beakS");                                            // nostril
  eye(c, hx + 1 * face, hy - 1, pose, "plume", 2);
  c.dot(hx + face * 3, hy - 3, "line"); c.dot(hx + face * 4, hy - 3, "line");   // lashes
  // ---- saddle on the back ----
  const [sx, sy] = R(57, 36);
  saddle(c, Math.round(sx), Math.round(sy), 16);
  leg(false);
  return { c, saddle: { x: Math.round(sx), y: Math.round(sy) } };
}

// ================= DRAGON: the breath beast =================
function dragon(pose) {
  const c = painter(BEASTS.dragon.colors);
  const air = pose.air ? 8 : 0, kneel = pose.kneel ? 10 : 0;
  const bob = (pose.bob || 0) + air - kneel + (pose.run != null ? 1 : 0);
  const inhale = pose.atk === 0, blow = pose.atk === 1 || pose.atk === 2;
  const lean = inhale ? -14 : blow ? 10 : pose.hurt ? -12 : pose.run != null ? 12 : 0;
  const cx = 58, cy0 = 54, cy = cy0 - bob, RR = rot(cx, cy, lean), R = (x, y) => RR(x, y - bob);
  const ground = pose.air ? null : GROUND;
  const sway = pose.p != null ? cyc([0, 2, 0, -2], pose.p) : pose.run != null ? cyc([0, 3, 0, -3], pose.run) : 0;

  // ---- tail: thick, tapering along the ground, a row of spines and a spade tip ----
  const lift = pose.air ? 6 : 0;
  const tp = [[44, 60], [30, 68 - lift + sway], [17, 79 - lift], [6, 85 - lift - sway], [0, 82 - lift - sway]].map(([x, y]) => [x, y - bob / 2]);
  const tail = new Set(); for (let i = 0; i + 1 < tp.length; i++) limb(...tp[i], ...tp[i + 1], 12 - i * 2.8, 9.4 - i * 2.6, tail);
  c.B(tail, "body", 2);
  for (let i = 1; i < 4; i++) { const [x, y] = tp[i]; c.B(poly([[x - 3, y - 4 + i], [x + 2, y - 4 + i], [x - 1, y - 9 + i]]), "spine", 1); }
  c.B(poly([[tp[4][0] + 1, tp[4][1] - 2], [tp[4][0] - 6, tp[4][1] - 6], [tp[4][0] - 5, tp[4][1] + 2]]), "spine", 1);
  for (const [x, y] of inner(tail, 2)) if ((x + y * 2) % 7 === 0) c.dot(x, y, "bodyS");

  const leg = (far) => {
    const [a, liftLeg] = legAngle(pose, far), ox = far ? -5 : 0, hip = R(58 + ox, 64);
    const { kx, ky, fx, fy } = legPts(hip[0], hip[1], a, 12, 14 - kneel / 2, ground, liftLeg, false);
    const m = limb(hip[0], hip[1] - 3, kx, ky, 12, 8); limb(kx, ky, fx, fy, 8, 6, m);
    const foot = limb(fx - 3, fy + 1, fx + 6, fy + 1, 4, 3);
    if (far) { c.dark(m, "body"); c.dark(foot, "body"); }
    else { c.B(m, "body", 2); c.P(foot, "body"); for (const t of [3, 6, 8]) c.dot(fx + t, fy + 2, "bone"); c.dot(kx + 2, ky - 1, "bodyL"); }
  };
  leg(true);
  // ---- wing (far side shows a little, near side folded with bones) ----
  const flap = pose.air ? -12 : pose.run != null ? cyc([-4, -8, -4, 0], pose.run) : pose.hurt ? -8 : 0;
  // bat wing: arm bone shoulder > elbow > wrist (a little claw), membrane scalloped between the finger bones
  const sh = R(54, 42), el = R(46, 30 + flap), wr = R(36, 26 + flap);
  const fingers = [R(28, 36 + flap / 2), R(34, 40 + flap / 3), R(42, 44)];
  const memb = poly([sh, el, wr, fingers[0], R(33, 37 + flap / 2), fingers[1], R(40, 41 + flap / 4), fingers[2]]);
  c.B(memb, "wing", 1);
  for (const f of fingers) c.line(...wr, ...f, "bodyS");
  c.P(limb(...sh, ...el, 3, 2.6), "body"); c.P(limb(...el, ...wr, 2.6, 2), "body");
  c.dot(wr[0] - 1, wr[1] - 2, "bone"); c.dot(wr[0] - 2, wr[1] - 3, "bone");
  // ---- body: pear-shaped, scaly, a belly of plates ----
  const body = ellipse(...R(cx, cy0), 18, 15); ellipse(...R(cx + 4, cy0 - 8), 12, 10, body);
  c.B(body, "body", 2);
  for (const [x, y] of inner(body, 3)) if ((y % 3 === 0) && ((x + (y % 6 ? 0 : 2)) % 4 === 0)) c.dot(x, y, "bodyS");   // scales
  const belly = ellipse(...R(cx + 8, cy0 + 2), 9, 12); c.B(belly, "belly", 1);
  for (let y = -9; y <= 9; y += 3) { const [x0, y0] = R(cx + 2, cy0 + 2 + y), [x1, y1] = R(cx + 15, cy0 + 2 + y); c.line(x0, y0, x1, y1, "bellyS"); }
  chips(c, body, [R(48, 50), R(54, 64)].map((p) => p.map(Math.round)));
  rivets(c, [R(46, 44), R(52, 40), R(60, 38)].map((p) => p.map(Math.round)));
  coinPlate(c, ...R(45, 54).map(Math.round));
  // ---- neck, head: brow ridge, big eye, horns, cheek frill; jaw drops wide to breathe fire ----
  const n0 = R(68, 42);
  let hx, hy;
  if (pose.look) { hx = n0[0] - 4; hy = n0[1] - 22; }
  else if (inhale) { hx = n0[0] + 4; hy = n0[1] - 24; }
  else if (blow) { hx = n0[0] + 16; hy = n0[1] - 12; }
  else if (pose.hurt) { hx = n0[0] + 2; hy = n0[1] - 22; }
  else if (pose.kneel) { hx = n0[0] + 14; hy = n0[1] - 10; }
  else { hx = n0[0] + 10 + sway; hy = n0[1] - 18; }
  const face = pose.look ? -1 : 1;
  const neck = limb(...n0, hx - 2 * face, hy + 4, 11, 9); c.B(neck, "body", 2);
  for (let t = 0.1; t < 0.9; t += 0.2) { const x = n0[0] + (hx - n0[0]) * t, y = n0[1] + (hy - n0[1]) * t; c.dot(x + 3 * face, y, "belly"); c.dot(x + 4 * face, y + 1, "belly"); }
  for (let t = 0.2; t < 0.9; t += 0.3) { const x = n0[0] + (hx - n0[0]) * t, y = n0[1] + (hy - n0[1]) * t; c.B(poly([[x - 5 * face, y - 2], [x - 2 * face, y - 4], [x - 7 * face, y - 8]]), "spine", 1); }
  const head = ellipse(hx, hy, 8, 6.5); c.B(head, "body", 1);
  const open = blow ? 6 : pose.hurt ? 3 : pose.breathe ? 1 : 0;
  // snout and jaw
  c.B(poly([[hx + 3 * face, hy - 4], [hx + 16 * face, hy - 1], [hx + 17 * face, hy + 2], [hx + 3 * face, hy + 2]]), "body", 1);
  if (open) c.P(poly([[hx + 3 * face, hy + 2], [hx + 16 * face, hy + 2], [hx + 14 * face, hy + 2 + open], [hx + 3 * face, hy + 3 + open]]), "spine");
  c.B(poly([[hx + 2 * face, hy + 3 + open], [hx + 14 * face, hy + 3 + open], [hx + 13 * face, hy + 6 + open], [hx + 1 * face, hy + 7]]), "body", 1);
  for (let i = 5; i <= 14; i += 3) { c.dot(hx + i * face, hy + 3, "bone"); if (open) c.dot(hx + (i - 1) * face, hy + 2 + open, "bone"); }
  c.dot(hx + 15 * face, hy - 1, "line"); c.dot(hx + 14 * face, hy - 1, "bodyS");                    // nostril
  if (pose.breathe) { c.P(ellipse(hx + 19 * face, hy - 4, 1.6, 1.4), "bone"); c.dot(hx + 21 * face, hy - 7, "bone"); }  // a puff of smoke
  // brow, eye, horns, frill
  c.line(hx - 1 * face, hy - 5, hx + 5 * face, hy - 4, "bodyS");
  eye(c, hx + 2 * face, hy - 2, pose, "bone", 2);
  c.B(poly([[hx - 4 * face, hy - 5], [hx - 1 * face, hy - 6], [hx - 10 * face, hy - 13]]), "bone", 1);
  c.B(poly([[hx - 1 * face, hy - 6], [hx + 2 * face, hy - 6], [hx - 4 * face, hy - 14]]), "bone", 1);
  c.P(poly([[hx - 6 * face, hy - 1], [hx - 11 * face, hy - 3], [hx - 9 * face, hy + 2], [hx - 5 * face, hy + 3]]), "spine");
  // little arms with claws
  const arm = pose.hurt || pose.air ? [R(66, 50), R(74, 44)] : inhale ? [R(66, 50), R(72, 56)] : [R(66, 50), R(74, 58)];
  c.P(limb(...arm[0], ...arm[1], 4, 3), "body"); c.dot(arm[1][0] + 2, arm[1][1] + 1, "bone"); c.dot(arm[1][0] + 1, arm[1][1] + 2, "bone");
  const [sx, sy] = R(52, 38);
  saddle(c, Math.round(sx), Math.round(sy), 16);
  leg(false);
  const mouth = { x: Math.round(hx + 16 * face), y: Math.round(hy + 2 + open / 2) };
  return { c, saddle: { x: Math.round(sx), y: Math.round(sy) }, ...(blow ? { mouth } : {}) };
}

// ================= CROC: the sweep beast =================
function croc(pose) {
  const c = painter(BEASTS.croc.colors);
  const air = pose.air ? 8 : 0, kneel = pose.kneel ? 8 : 0;
  const bob = (pose.bob || 0) + air - kneel;
  const ground = pose.air ? null : GROUND;
  const by = 65 - bob;
  const sway = pose.p != null ? cyc([0, 3, 0, -3], pose.p) : pose.run != null ? cyc([0, 4, 0, -4], pose.run) : 0;
  // ---- tail: rest curve, coiled up beside it (wind-up), swept long and flat behind (hit) ----
  const tails = {
    rest: [[40, by], [26, by + 6 + sway], [14, by + 16], [4, by + 24 - sway], [0, by + 28]],
    coil: [[40, by - 2], [30, by - 12], [28, by - 24], [36, by - 30], [42, by - 28]],
    sweep: [[40, by + 4], [24, by + 20], [10, by + 27], [0, by + 30], [-6, by + 31]],
    hurt: [[40, by], [28, by - 8], [16, by - 10], [6, by - 6], [0, by - 2]],
  };
  const t = pose.atk === 0 ? tails.coil : pose.atk === 1 ? tails.sweep : pose.hurt ? tails.hurt : tails.rest;
  const tail = new Set(); for (let i = 0; i + 1 < t.length; i++) limb(...t[i], ...t[i + 1], 14 - i * 3, 11 - i * 2.8, tail);
  c.B(tail, "body", 2);
  for (let i = 0; i + 1 < t.length; i++) for (let s = 0; s < 1; s += 0.34) {   // double row of ridge spikes
    const [x0, y0] = t[i], [x1, y1] = t[i + 1], x = x0 + (x1 - x0) * s, y = y0 + (y1 - y0) * s;
    const nx = (y1 - y0), ny = -(x1 - x0), nl = Math.hypot(nx, ny) || 1, r = (12 - i * 3) / 2;
    c.B(poly([[x - 1.5, y - (r * ny) / nl * -1 - 1], [x + 1.5, y - (r * ny) / nl * -1 - 1], [x + (nx / nl) * (r + 3) * -1 * 0, y - r - 3 + i]]), "scute", 1);
  }
  if (pose.atk === 1) for (let i = 0; i < 4; i++) c.line(0, by + 18 + i * 4, 8 + i * 2, by + 18 + i * 4, "bellyS");   // whoosh

  const legs = [[80, true], [44, false]];
  const leg = (x, far, front) => {
    const [a, liftLeg] = legAngle(pose, far !== front), ox = far ? -5 : 0;
    const hx = x + ox + (front ? sway / 2 : -sway / 2), hy = by + 4;
    const kx = hx + Math.sin(a * 0.6 * D) * 6 + (front ? 5 : -5), ky = hy + 6;           // elbow out to the side
    let fx = kx + Math.sin(a * 0.6 * D) * 6, fy = ground === null ? ky + 10 : liftLeg ? ground - 4 : ground;
    if (pose.tuck) { fx = kx + 4; fy = ky + 6; }
    const m = limb(hx, hy, kx, ky, 10, 8); limb(kx, ky, fx, fy, 8, 6, m);
    const foot = limb(fx - 3, fy + 1, fx + 6, fy + 1, 3.6, 3);
    if (far) { c.dark(m, "body"); c.dark(foot, "body"); }
    else { c.B(m, "body", 2); c.P(foot, "body"); for (const tt of [2, 4, 6, 8]) c.dot(fx - 2 + tt, fy + 2, "tooth"); c.dot(kx, ky - 3, "bodyL"); }
  };
  for (const [x, front] of legs) leg(x, true, front);
  // ---- long body: bumpy back with two rows of scutes, pale belly with scale lines ----
  const body = ellipse(60, by - sway / 4, 27, 12); ellipse(46, by + 1, 14, 11, body);
  c.B(body, "body", 2);
  for (const [x, y] of inner(body, 3)) if (y > by + 2 && (x + y) % 6 === 0) c.dot(x, y, "bodyS");
  const belly = ellipse(62, by + 7, 23, 4.6); c.B(belly, "belly", 1);
  for (let x = 42; x <= 82; x += 4) c.line(x, by + 4, x, by + 10, "bellyS");
  for (let x = 38; x <= 84; x += 5) { c.B(rect(x, by - 13 + Math.round(Math.abs(x - 60) / 14), 3, 3), "scute", 1); c.dot(x + 1, by - 13 + Math.round(Math.abs(x - 60) / 14), "bodyL"); }
  for (let x = 41; x <= 80; x += 6) c.B(rect(x, by - 8 + Math.round(Math.abs(x - 60) / 12), 2, 2), "scute", 1);
  chips(c, body, [[52, by + 2], [72, by - 3]]);
  rivets(c, [[40, by - 4], [50, by - 6], [70, by - 6], [80, by - 4]]);
  coinPlate(c, 44, by - 2);
  // ---- head: long flat snout, nostril bump, eye bump with a slit pupil, interlocking teeth ----
  const yawn = pose.look ? 7 : pose.hurt ? 5 : pose.atk === 0 ? 3 : pose.breathe ? 1 : 0;
  const hx = 86 + (pose.run != null ? 2 : 0), hy = by - 1 + (pose.look ? -3 : 0);
  const head = ellipse(hx, hy, 10, 8.5); c.B(head, "body", 2);
  const snout = poly([[hx + 4, hy - 6], [hx + 28, hy - 2], [hx + 29, hy + 2], [hx + 4, hy + 2]]);
  c.B(snout, "body", 1);
  if (yawn) c.P(poly([[hx + 4, hy + 2], [hx + 28, hy + 2], [hx + 26, hy + 3 + yawn], [hx + 4, hy + 4 + yawn]]), "mouth");
  const jaw = poly([[hx + 2, hy + 3 + yawn], [hx + 27, hy + 3 + yawn], [hx + 26, hy + 6 + yawn], [hx + 2, hy + 8 + yawn / 2]]);
  c.B(jaw, "body", 1);
  for (let x = hx + 7; x <= hx + 26; x += 3) { c.dot(x, hy + 3, "tooth"); c.dot(x + 1, hy + 2 + yawn, "tooth"); }   // teeth both rows
  c.P(ellipse(hx + 27, hy - 3, 2.4, 1.8), "body"); c.dot(hx + 28, hy - 3, "line");                                 // nostril bump
  for (let x = hx + 8; x <= hx + 22; x += 4) c.dot(x, hy - 2, "bodyS");
  // eye bump on top
  c.B(ellipse(hx - 1, hy - 8, 4, 3.4), "body", 1);
  if (pose.blink || pose.kneel) c.line(hx - 3, hy - 8, hx + 1, hy - 8, "line");
  else if (pose.hurt) { c.dot(hx - 2, hy - 9, "line"); c.dot(hx, hy - 7, "line"); c.dot(hx, hy - 9, "line"); c.dot(hx - 2, hy - 7, "line"); c.dot(hx - 1, hy - 8, "line"); }
  else { c.px.paint(ellipse(hx - 1, hy - 8, 2, 1.6), c.idx("eye"), c.idx("eye"), c.idx("eye")); c.dot(hx, hy - 8, "line"); c.dot(hx, hy - 9, "line"); c.dot(hx - 2, hy - 9, "tooth"); }
  c.line(hx + 4, hy + 2, hx + 9, hy + 4, "line");                                                                  // a sly smile at the corner
  const sx = 58, sy = by - 16;
  saddle(c, sx, sy, 18);
  for (const [x, front] of legs) leg(x, false, front);
  return { c, saddle: { x: sx, y: sy } };
}

const DRAW = { ostrich, dragon, croc };

// ---------- the dragon's flame: three lengths (76, 92, 108 px), two flickers each ----------
const FLAME_COLORS = ["#1c1018", "#a01c18", "#d83020", "#f07828", "#f8c040", "#fff4c0", "#5a4a50"];
function flame(len, flick) {
  const w = len, h = 26, px = new Pix(w, h), cy = 13;
  const cone = (l, r0, r1, c, wob, x0 = 0) => { for (let x = x0; x < l; x++) { const k = x / l, r = r0 + (r1 - r0) * k + Math.sin(x / 4 + wob + flick * 2) * (1 + k); for (let y = Math.round(cy - r); y <= Math.round(cy + r); y++) px.set(x, y, c); } };
  cone(len - 2, 2.4, 10, 2, 0); cone(len - 6, 2, 8.6, 3, 1); cone(len - 16, 1.6, 6.4, 4, 2); cone(len - 32, 1.2, 4, 5, 0); cone(Math.max(10, len / 3), 0.6, 1.8, 6, 1);
  // licks and embers off the edges, a curl of smoke at the far end
  for (let i = 0; i < 6; i++) { const x = Math.round(len * (0.3 + i * 0.11)), y = (i + flick) % 2 ? 2 : h - 3; px.set(x, y, 4); px.set(x + 1, y + ((i + flick) % 2 ? 1 : -1), 3); }
  for (const [x, y] of [[len - 3, 4], [len - 1, 6], [len - 5, 20]]) px.set(x, y + flick, 7);
  px.outline(1);
  return px;
}

// ---------- pack and write ----------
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
    let px = r.c.px;
    if (!pose.air) {
      let bb = px.bounds();
      if (bb.y1 < FOOT.y) { const dy = FOOT.y - bb.y1; px = px.shift(0, dy); r.saddle.y += dy; if (r.mouth) r.mouth.y += dy; }   // kneeling: settle on the ground
      if (bb.y1 > FOOT.y) for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
    }
    // keep inside the frame's left edge (the whipped tail can reach it)
    for (let y = 0; y < H; y++) px.p[y * W] = 0;
    px.outline(r.c.idx("line"));
    names = r.c.names;
    raw[pose.name] = { px, saddle: r.saddle, mouth: r.mouth };
    frames[pose.name] = { ...pack(px), ground: !pose.air, saddle: r.saddle, ...(r.mouth ? { mouth: r.mouth } : {}) };
  }
  out[id] = { kind: BEASTS[id].kind, palette: names.map((n) => BEASTS[id].colors[n]), frames, attack: ATTACK[id] };
  drawn[id] = { raw, palette: out[id].palette };
}
const flames = [76, 92, 108].flatMap((l) => [0, 1].map((f) => flame(l, f)));
const FLAMES = { palette: FLAME_COLORS, frames: flames.map((p) => ({ w: p.w, h: p.h, rows: p.rows(LETTERS) })), lengths: [76, 76, 92, 92, 108, 108] };

// Where a rider sits: draw the rider's ride0 (or ride1, riding attack) with its ground point at
// saddle - RIDER_SEAT[rider], in the beast's frame. RIDER_SEAT is the rider's seat in ride0, from its ground point.
const RIDER_SEAT = {};
for (const [id, h] of Object.entries(HEROES)) { const f = h.frames.ride0; RIDER_SEAT[id] = { x: -4, y: f.y + Math.round(f.rows.length * 0.62) - HFOOT.y }; }

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/beasts.js",
  `// Beast sprites, drawn in code by tools/art/beasts.mjs: don't edit by hand, run the tool.\n` +
  `// Frames are ${W}x${H} with the feet on (${FOOT.x}, ${FOOT.y}), facing right; same packing as heroes.js.\n` +
  `// Each frame has \`saddle\` (where the rider's seat goes); the dragon's breathing frames have \`mouth\`\n` +
  `// (where the flame's left middle goes). Draw the rider's ride0 so its seat (RIDER_SEAT) lands on the saddle.\n` +
  `export const SIZE = { w: ${W}, h: ${H} };\nexport const FOOT = ${JSON.stringify(FOOT)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const BEASTS = ${JSON.stringify(out)};\n` +
  `// The dragon's flame: lengths 76, 92, 108 px (two flickers each, in that order), 26 tall, drawn from the mouth.\n` +
  `export const FLAMES = ${JSON.stringify(FLAMES)};\n` +
  `export const RIDER_SEAT = ${JSON.stringify(RIDER_SEAT)};\n`);

// ---------- previews ----------
function canvas(w, h, bg) { const img = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) img.set([...bg, 255], i * 4); return img; }
function blit(img, SW, SH, px, palette, ox, oy, Z) {
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
    const c = px.get(x, y); if (!c) continue;
    const rgb = hex(palette[c - 1]);
    for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const X = ox + x * Z + i, Y = oy + y * Z + j; if (X < 0 || Y < 0 || X >= SW || Y >= SH) continue; img.set([...rgb, 255], (Y * SW + X) * 4); }
  }
}
function heroPx(id, f) {
  const h = HEROES[id], fr = h.frames[f] || h.frames.ride0, px = new Pix(HSIZE.w, HSIZE.h);
  fr.rows.forEach((row, j) => { let x = fr.x; for (const [, n, ch] of row.matchAll(/(\d*)([.A-Z])/g)) for (let i = 0; i < (n ? +n : 1); i++) { const v = LETTERS.indexOf(ch); if (v) px.p[(fr.y + j) * HSIZE.w + x] = v; x++; } });
  return { px, palette: h.palette };
}
mkdirSync("docs/art", { recursive: true });
const Z = 3, BG = hex("#e9e4d8"), GR = hex("#b0a890");
for (const [id, d] of Object.entries(drawn)) {
  const list = Object.values(d.raw), cols = 6, SW = W * Z * cols, SH = H * Z * Math.ceil(list.length / cols);
  const img = canvas(SW, SH, BG);
  list.forEach((f, n) => {
    const ox = (n % cols) * W * Z, oy = Math.floor(n / cols) * H * Z;
    for (let x = 0; x < W * Z; x++) img.set([...GR, 255], ((oy + (FOOT.y + 1) * Z) * SW + ox + x) * 4);
    blit(img, SW, SH, f.px, d.palette, ox, oy, Z);
  });
  writePNG(`docs/art/beasts-${id}.png`, SW, SH, img);
}
{
  const riders = Object.keys(HEROES), poses = ["stand0", "walk1", "atk0", "atk1"], ids = Object.keys(drawn);
  const SW = W * Z * poses.length, SH = H * Z * ids.length, img = canvas(SW, SH, BG);
  ids.forEach((id, r) => poses.forEach((f, ci) => {
    const ox = ci * W * Z, oy = r * H * Z, fr = drawn[id].raw[f];
    for (let x = 0; x < W * Z; x++) img.set([...GR, 255], ((oy + (FOOT.y + 1) * Z) * SW + ox + x) * 4);
    const hero = riders[r % riders.length], seat = RIDER_SEAT[hero], h = heroPx(hero, f.startsWith("atk") ? "ride1" : "ride0");
    const gx = fr.saddle.x - seat.x, gy = fr.saddle.y - seat.y;
    blit(img, SW, SH, fr.px, drawn[id].palette, ox, oy, Z);
    blit(img, SW, SH, h.px, h.palette, ox + (gx - HFOOT.x) * Z, oy + (gy - HFOOT.y) * Z, Z);
    if (fr.mouth) blit(img, SW, SH, flames[2], FLAME_COLORS, ox + fr.mouth.x * Z, oy + (fr.mouth.y - 13) * Z, Z);
  }));
  writePNG("docs/art/beasts-ridden.png", SW, SH, img);
}
console.log(`wrote game/art/beasts.js (${POSES.length} poses each), docs/art/beasts-<id>.png and beasts-ridden.png`);
