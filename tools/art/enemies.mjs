// Draws the enemies in every pose in code and writes:
//   game/art/enemies.js        sprite data the game draws from (same packing as heroes.js)
//   docs/art/enemies-<id>.png  pose sheet per enemy (3x)
// Run: node tools/art/enemies.mjs   (then python3 tools/art/preview.py for the gifs)
// The enemies are worn-out pizza-parlour animatronic mascots (owner, 2026-12-03):
//   ape = soldier A (kind 0): the owner's design, a big brown ape in a red and yellow striped apron.
//   rat = soldier B (kind 1): our own slim rat in a teal bowling shirt, one torn ear, a glowing eye.
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { CAST, drawCast, drawPan, PROP_PALETTE, drawOrb, ORB_PALETTE } from "./cast.mjs";
import { EXTRA_ANIM } from "./rig.mjs";
import { TWEENS, ENEMY_ANIM, resolvePose, handAt, drawSmear } from "./tween.mjs";

export const W = 96, H = 80, FOOT = { x: 48, y: 76 };
const D = Math.PI / 180;

// ---------- palettes (max 15 each, "=name" shares a slot) ----------
const ENEMIES = {
  ape: {
    kind: "soldierA", colors: {
      line: "#1c1018",
      fur: "#6e4024", furS: "#46281a", furL: "#94603a",
      face: "#d8a874", faceS: "#a8784c", faceL: "#f0c898",
      apron: "#f4c632", apronS: "#c48e1c",
      red: "#cc3422", redS: "#8c1e14",
      wood: "#c8925a", woodS: "#86562e",
      eye: "#f4ecdc", nose: "=line", metal: "#8a92a2",
    },
    // short legs, long arms, big chest, hunched
    build: { thigh: 8, shin: 7, hipH: 17, chest: 22, waist: 17, torso: 19, arm: [10, 9], limbW: 6.5, armW: 5.6, hunch: 8, head: [7, 6.5] },
    idle: { sw: 26, bend: 56, w: 62 },
    farIdle: { sw: 6, bend: 10 },
    weapon: { kind: "peel", len: 20 },
  },
  rat: {
    kind: "soldierB", colors: {
      line: "#1c1018",
      fur: "#c8985a", furS: "#8a6436", furL: "#ecc88e",
      pink: "#ea9a94", pinkS: "#b0625e",
      shirt: "#2a9a8a", shirtS: "#18605a", shirtL: "#4cc4b0",
      collar: "#f0e8d8",
      pants: "#5c4a7c", pantsS: "#3a2e54",
      steel: "#b8c2ce", steelS: "#6a7488",
      glow: "#ff4030",
    },
    build: { thigh: 9, shin: 9, hipH: 21, chest: 14, waist: 11, torso: 16, arm: [8, 7], limbW: 4.6, armW: 3.6, hunch: 4, head: [5, 5] },
    idle: { sw: 24, bend: 60, w: 36 },
    farIdle: { sw: -10, bend: 20 },
    weapon: { kind: "cutter", len: 20 },
  },
};

// ---------- poses (same conventions as tools/art/heroes.mjs) ----------
const L0 = { near: { a: 8, bend: 4 }, far: { a: -8, bend: 4 } };
const LUNGE = { near: { a: 30, bend: 10 }, far: { a: -24, bend: 14 } };
const BRACE = { near: { a: 18, bend: 8 }, far: { a: -20, bend: 10 } };
const TUCK = { near: { a: 60, bend: 100 }, far: { a: 30, bend: 100 } };
const IDLE = "idle";
const POSES = [
  { name: "stand0", ...L0, arm: IDLE },
  { name: "stand1", bob: 1, near: { a: 8, bend: 6 }, far: { a: -8, bend: 6 }, arm: IDLE, armOff: 3 },
  { name: "walk0", near: { a: 24, bend: 6 }, far: { a: -20, bend: 10 }, arm: IDLE, armOff: -4, farArm: { sw: 22 } },
  { name: "walk1", bob: 1, near: { a: 2, bend: 4 }, far: { a: 10, bend: 28, lift: true }, arm: IDLE, farArm: { sw: 6 } },
  { name: "walk2", near: { a: -20, bend: 10 }, far: { a: 24, bend: 6 }, arm: IDLE, armOff: 6, farArm: { sw: -18 } },
  { name: "walk3", bob: 1, near: { a: 10, bend: 28, lift: true }, far: { a: 2, bend: 4 }, arm: IDLE, armOff: 2, farArm: { sw: -4 } },
  // swing 1: overhead, chop forward
  { name: "swingA0", lean: -8, ...BRACE, arm: { sw: 162, bend: 10 }, w: -34, farArm: { sw: -20, bend: 30 } },
  { name: "swingA1", lean: 12, ...LUNGE, arm: { sw: 76, bend: 4 }, w: 104, farArm: { sw: -30, bend: 20 } },
  // swing 2: low wind back, rising sweep
  { name: "swingB0", lean: 2, ...BRACE, arm: { sw: -50, bend: 30 }, w: -120, farArm: { sw: 40, bend: 40 } },
  { name: "swingB1", lean: 8, ...LUNGE, arm: { sw: 110, bend: 8 }, w: 50, farArm: { sw: -30, bend: 20 } },
  // close hit (knocks down): raise both, smash down
  { name: "close0", lean: -12, bob: 1, ...BRACE, arm: { sw: 172, bend: 30 }, w: -60, farArm: { sw: 150, bend: 40 }, farFree: true },
  { name: "close1", lean: 22, bob: -3, near: { a: 34, bend: 30 }, far: { a: -24, bend: 30 }, arm: { sw: 56, bend: 0 }, w: 158, farArm: { sw: 50, bend: 10 }, farFree: true },
  // dash attack: charging, weapon held out in front
  { name: "dash0", lean: 22, near: { a: 40, bend: 14 }, far: { a: -34, bend: 50, lift: true }, arm: { sw: 84, bend: 0 }, w: 88, farArm: { sw: -40, bend: 30 } },
  // hit reactions
  { name: "hurt0", lean: -16, near: { a: 12, bend: 8 }, far: { a: -14, bend: 10 }, arm: IDLE, armOff: -24, farArm: { sw: -40, bend: 20 } },
  { name: "fly0", air: true, near: { a: 30, bend: 40 }, far: { a: 10, bend: 20 }, arm: { sw: 150, bend: 20 }, w: -20, farArm: { sw: 130, bend: 20 }, farFree: true, rot: -60, place: "air" },
  { name: "lie0", air: true, near: { a: 6, bend: 0 }, far: { a: -4, bend: 4 }, arm: { sw: 150, bend: 10 }, w: 170, farArm: { sw: 160, bend: 10 }, farFree: true, rot: -90, place: "ground" },
  { name: "getup0", air: true, lean: -6, near: { a: 84, bend: 96 }, far: { a: 74, bend: 104 }, arm: { sw: -20, bend: 30 }, w: 120, farArm: { sw: -30, bend: 10 }, farFree: true, rot: -30, place: "ground" },
  { name: "getup1", bob: -7, lean: 24, near: { a: 54, bend: 96 }, far: { a: -6, bend: 86 }, arm: IDLE, armOff: 20, farArm: { sw: 40, bend: 20 } },
  { name: "thrown0", air: true, ...TUCK, arm: { sw: 120, bend: 60 }, w: 0, farArm: { sw: 100, bend: 60 }, farFree: true, rot: 150, place: "air" },
  { name: "held0", air: true, lean: -4, near: { a: 10, bend: 20 }, far: { a: -12, bend: 30 }, arm: { sw: 130, bend: 40 }, w: 40, farArm: { sw: 110, bend: 50 }, farFree: true },
  // beasts
  { name: "mount0", lean: 10, near: { a: 82, bend: 80, lift: true }, far: { a: -6, bend: 4 }, arm: { sw: 120, bend: 20 }, w: 60, farArm: { sw: 110, bend: 20 }, farFree: true },
  { name: "ride0", air: true, near: { a: 80, bend: 82 }, far: { a: 70, bend: 80 }, arm: IDLE },
  { name: "ride1", air: true, lean: 12, near: { a: 84, bend: 86 }, far: { a: 72, bend: 82 }, arm: { sw: 96, bend: 0 }, w: 100, farArm: { sw: -20, bend: 30 } },
];

const ANIM = ENEMY_ANIM;
POSES.push(...TWEENS);
const TABLE = Object.fromEntries(POSES.map((p) => [p.name, p]));

// ---------- drawing ----------
function draw(id, pose) {
  const e = ENEMIES[id], b = e.build, C = e.colors, ape = id === "ape";
  const names = Object.keys(C).filter((n) => !C[n].startsWith("="));
  const real = (n) => (C[n]?.startsWith("=") ? C[n].slice(1) : n);
  const idx = (n) => names.indexOf(real(n)) + 1;
  let px = new Pix(W, H);
  const P = (m, n, sep = 0) => px.paint(m, idx(n), C[n + "S"] ? idx(n + "S") : idx(n), C[n + "L"] ? idx(n + "L") : idx(n), sep ? idx(sep) : 0);
  const darkAll = (m, n) => px.paint(m, idx(n + "S"), idx(n + "S"), idx(n));
  const dot = (x, y, n) => px.set(x, y, idx(n));

  const hipX = FOOT.x - (ape ? 2 : 0), hipY = FOOT.y - b.hipH - (pose.bob || 0) - (pose.air ? 8 : 0);
  const lean = ((pose.lean || 0) + b.hunch) * D;
  const U = (x, y) => { const dx = x - hipX, dy = y - hipY; return [hipX + dx * Math.cos(lean) - dy * Math.sin(lean), hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };

  // ---- rat's tail, behind everything ----
  if (!ape) {
    const pts = [[hipX - 4, hipY - 1], [hipX - 10, hipY + 2], [hipX - 15, hipY + 8], [hipX - 17, hipY + 15], [hipX - 22, hipY + 17]];
    for (let i = 0; i + 1 < pts.length; i++) P(limb(...pts[i], ...pts[i + 1], 3 - i * 0.45, 2.6 - i * 0.45), "pink");
    for (const [x, y] of pts.slice(1, 4)) dot(x, y, "pinkS");
  }

  // ---- legs ----
  const footH = 4, groundY = FOOT.y - footH + 1;
  const drawLeg = (side, ox, dark) => {
    const { a, bend, lift } = pose[side];
    const kx = hipX + ox + Math.sin(a * D) * b.thigh, ky = hipY + Math.cos(a * D) * b.thigh;
    const sa = a - bend;
    const ax = kx + Math.sin(sa * D) * b.shin;
    let ay = ky + Math.cos(sa * D) * b.shin;
    if (!pose.air) ay = lift ? Math.min(ay, groundY - 3) : groundY;
    const leg = limb(hipX + ox, hipY, kx, ky, b.limbW, b.limbW - 0.5);
    limb(kx, ky, ax, ay, b.limbW - 0.5, b.limbW - 1.2, leg);
    const skin = ape ? "fur" : "pants";
    if (dark) darkAll(leg, skin); else P(leg, skin, skin + "S");
    if (!ape && !dark) dot(kx + 1, ky, "pantsS");
    // feet: ape's big bare feet, rat's long pink feet
    const fx = Math.round(ax), fy = Math.round(ay);
    const foot = ape ? ellipse(fx + 2, fy + 2, 4.5, 2) : ellipse(fx + 2, fy + 2, 4, 1.6);
    if (ape) { rect(fx - 2, fy + 2, 9, 2, foot); }
    const fn = ape ? "face" : "pink";
    if (dark) darkAll(foot, fn); else P(foot, fn);
    // toes
    for (const t of ape ? [3, 5] : [4]) dot(fx + t, fy + 3, fn + "S");
  };

  // ---- upper body frame ----
  const chestY = hipY - b.torso;
  const shoulderY = chestY + 3;
  const [nsx, nsy] = U(hipX + 3, shoulderY), [fsx, fsy] = U(hipX - b.chest / 2 + 3, shoulderY);
  const nearSh = { x: nsx, y: nsy }, farSh = { x: fsx, y: fsy };
  const armAt = (sh, sw, bend) => {
    const ex = sh.x + Math.sin(sw * D) * b.arm[0], ey = sh.y + Math.cos(sw * D) * b.arm[0];
    const fa = sw + bend;
    return { ex, ey, hx: ex + Math.sin(fa * D) * b.arm[1], hy: ey + Math.cos(fa * D) * b.arm[1] };
  };
  const drawArm = (A, sh, isFar) => {
    const upper = limb(sh.x, sh.y, A.ex, A.ey, b.armW + 0.8, b.armW);
    ellipse((sh.x + A.ex) / 2 + 0.6, (sh.y + A.ey) / 2, b.armW / 2 + 0.4, b.armW / 2 + 0.8, upper);
    const fore = limb(A.ex, A.ey, A.hx, A.hy, b.armW, b.armW - 0.4);
    const hand = ellipse(A.hx, A.hy, ape ? 2.6 : 1.8, ape ? 2.4 : 1.6);
    if (ape) {
      if (isFar) { darkAll(upper, "fur"); darkAll(fore, "fur"); darkAll(hand, "face"); }
      else {
        P(upper, "fur", "furS"); P(fore, "fur", "furS"); P(hand, "face", "faceS");
        // elbow: the costume has worn through to the joint, a bolt and a ring of metal
        dot(A.ex, A.ey, "metal"); dot(A.ex + 1, A.ey, "metal"); dot(A.ex, A.ey + 1, "line");
        dot((sh.x + A.ex) / 2 + 1, (sh.y + A.ey) / 2 - 1, "furL");
      }
      dot(A.hx + 1, A.hy - 1, isFar ? "face" : "faceL");
    } else {
      // short teal sleeve, fur forearm, pink hand
      const sleeve = limb(sh.x, sh.y, sh.x + (A.ex - sh.x) * 0.55, sh.y + (A.ey - sh.y) * 0.55, b.armW + 1.6, b.armW + 1.2);
      const fur = new Set([...upper, ...fore]);
      if (isFar) { darkAll(fur, "fur"); darkAll(sleeve, "shirt"); darkAll(hand, "pink"); }
      else { P(fur, "fur", "furS"); P(sleeve, "shirt", "shirtS"); P(hand, "pink", "pinkS"); }
    }
  };

  const arm = pose.arm === IDLE ? { sw: e.idle.sw + (pose.armOff || 0), bend: e.idle.bend } : pose.arm;
  const wAng = pose.arm === IDLE ? e.idle.w + (pose.armOff || 0) : pose.w;
  const nearA = armAt(nearSh, arm.sw, arm.bend);
  const wd = [Math.sin(wAng * D), -Math.cos(wAng * D)];
  const weaponBehind = wd[0] < -0.35;
  const fa = pose.farArm || e.farIdle;
  const farA = armAt(farSh, fa.sw, fa.bend ?? 10);

  const drawWeapon = () => {
    const gx = nearA.hx, gy = nearA.hy, [dx, dy] = wd, nx = -dy, ny = dx;
    const L = e.weapon.len;
    if (e.weapon.kind === "peel") {
      // pizza peel: wooden handle, broad flat paddle with a rounded end and a scorch mark
      P(limb(gx - dx * 4, gy - dy * 4, gx + dx * (L - 7), gy + dy * (L - 7), 2.2), "wood");
      const Q = (u, v) => [gx + dx * u + nx * v, gy + dy * u + ny * v];
      const blade = poly([[L - 8, -2], [L - 5, -5], [L + 5, -5], [L + 7, -3], [L + 7, 3], [L + 5, 5], [L - 5, 5], [L - 8, 2]].map(([u, v]) => Q(u, v)));
      P(blade, "wood");
      for (const [u, v] of [[L + 1, -1], [L + 2, 0], [L + 1, 1], [L + 3, 1], [L, 2]]) { const [x, y] = Q(u, v); dot(x, y, "woodS"); }
      const [hx, hy] = Q(-4, 0); dot(hx, hy, "woodS");
    } else {
      // giant pizza cutter on a pole: dark handle, steel guard, big wheel
      P(limb(gx - dx * 5, gy - dy * 5, gx + dx * (L - 5), gy + dy * (L - 5), 2), "pants");
      const [cx, cy] = [gx + dx * L, gy + dy * L];
      P(limb(gx + dx * (L - 6) + nx * 2, gy + dy * (L - 6) + ny * 2, cx + nx * 2, cy + ny * 2, 1.6), "steel");
      const wheel = ellipse(cx, cy, 4.6, 4.6);
      px.paint(wheel, idx("steel"), idx("steelS"), idx("collar"));
      dot(cx, cy, "steelS"); dot(cx - 1, cy - 2, "collar");
    }
  };

  // ---- paint, back to front ----
  if (weaponBehind) drawWeapon();
  drawArm(farA, farSh, true);
  drawLeg("far", -3, true);
  drawLeg("near", 2, false);

  const half = b.chest / 2;
  const T = (x, y, n) => { const [ux, uy] = U(x, y); px.set(ux, uy, idx(n)); };
  // rounded torso: chest, then belly/waist down to the hips
  const torso = ellipse(...U(hipX, chestY + 7), half, 8);
  const belly = ape ? ellipse(...U(hipX + 1, hipY - 4), b.waist / 2 + 1, 6) : poly([U(hipX - half + 1, chestY + 6), U(hipX + half - 1, chestY + 6), U(hipX + b.waist / 2, hipY + 1), U(hipX - b.waist / 2, hipY + 1)]);
  for (const k of belly) torso.add(k);

  if (ape) {
    P(torso, "fur");
    for (let y = chestY + 2; y < hipY - 2; y += 3) { T(hipX - half + 2, y, "furS"); T(hipX - half + 4, y + 1, "furL"); T(hipX - half + 6, y + 2, "furS"); }
    // a split seam on the back of the costume, wires showing
    for (let y = chestY + 4; y < chestY + 11; y++) T(hipX - half + 1, y, y % 2 ? "metal" : "line");
    T(hipX - half, chestY + 7, "red"); T(hipX - half - 1, chestY + 8, "red");
    // apron, seen a little from the front: narrow bib, wide skirt to the knees, red and yellow stripes
    const ax = hipX + 3;
    const apron = poly([
      ...[[ax - 3, chestY + 3], [ax + 4, chestY + 3], [ax + 7, hipY - 3]].map(([x, y]) => U(x, y)),
      [ax + 8, hipY + 9], [ax - 9, hipY + 9], ...[[ax - 8, hipY - 3]].map(([x, y]) => U(x, y)),
    ]);
    P(apron, "apron");
    for (const k of apron) {
      const [x, y] = k.split(",").map(Number);
      const s = (x - ax + 40) % 4;
      const edge = !apron.has(`${x},${y + 1}`) || !apron.has(`${x - 1},${y}`);
      if (s < 2) dot(x, y, edge ? "redS" : "red");
      else if (edge) dot(x, y, "apronS");
    }
    // straps up over the shoulders
    P(limb(...U(ax - 3, chestY + 3), ...U(ax - 5, chestY - 1), 1.6), "red");
    P(limb(...U(ax + 4, chestY + 3), ...U(ax + 5, chestY - 1), 1.6), "red");
  } else {
    P(torso, "shirt");
    // bowling shirt: cream panel down the front, buttons, collar
    for (let y = chestY + 1; y <= hipY; y++) { T(hipX + 2, y, "collar"); T(hipX + 3, y, "collar"); }
    for (let y = chestY + 4; y <= hipY - 2; y += 4) T(hipX + 2, y, "shirtS");
    P(poly([U(hipX - 2, chestY - 1), U(hipX + 4, chestY - 1), U(hipX + 2, chestY + 3)]), "collar");
    P(poly([[hipX - b.waist / 2 - 2, hipY - 1], [hipX + b.waist / 2 + 1, hipY - 1], [hipX + b.waist / 2 + 2, hipY + 4], [hipX - b.waist / 2 - 2, hipY + 4]]), "pants");
    for (let x = hipX - b.waist / 2 - 1; x <= hipX + b.waist / 2; x++) dot(x, hipY - 1, "pantsS");
  }

  const raised = arm.sw >= 135;
  const front = () => { if (!weaponBehind) drawWeapon(); drawArm(nearA, nearSh); };
  if (raised) front();

  // ---- heads ----
  const [rx, ry] = b.head;
  if (ape) {
    // big round head, wide tan face mask, heavy brow, broad grin (the owner's design)
    const tw = pose.twitch ? 1 : 0, hurt = pose.name === "hurt0";
    const [hcx, hcy] = U(hipX + 4 + tw, chestY - ry + 2 - tw).map(Math.round);
    const S = (x, y, n) => dot(hcx + x, hcy + y, n);
    P(ellipse(hcx - 6, hcy, 2.2, 2.6), "fur"); S(-6, 0, "faceS");
    P(ellipse(hcx, hcy, rx, ry), "fur");
    const face = ellipse(hcx + 2, hcy, 4.6, 4);
    ellipse(hcx + 3, hcy + 3, 5, 3.4, face);
    px.paint(face, idx("face"), idx("faceS"), idx("faceL"), idx("furS"));
    for (let x = -1; x <= 6; x++) S(x, -3, "furS");
    S(0, -2, "eye"); S(1, -2, "line"); S(4, -2, "eye"); S(5, -2, "line");
    S(3, 0, "nose"); S(4, 0, "nose"); S(3, 1, "faceS"); S(4, 1, "nose");
    if (hurt) { // jaw drops open on its hinge
      S(0, 3, "line"); for (let x = 1; x <= 6; x++) { S(x, 4, "line"); S(x, 5, "line"); } S(7, 3, "line");
      for (let x = 1; x <= 6; x++) S(x, 6, "faceS"); S(0, 5, "metal"); S(0, 4, "metal");
    } else {
      S(0, 3, "line"); for (let x = 1; x <= 6; x++) S(x, 4, "line"); S(7, 3, "line");
      for (let x = 2; x <= 5; x++) S(x, 5, "faceS");
    }
    // worn costume: fur texture, a torn patch over the temple showing the metal skull and a rivet,
    // a cracked lens over the far eye, the jaw hinge bolt
    for (const [x, y] of [[-3, -4], [-1, -6], [2, -6], [-5, -2], [-2, -3]]) S(x, y, "furL");
    for (const [x, y] of [[-4, 2], [-5, 0], [-3, -1], [0, -5]]) S(x, y, "furS");
    for (const [x, y] of [[-3, -2], [-2, -2], [-4, -1], [-3, -1]]) S(x, y, "metal"); S(-3, -2, "eye");
    S(-1, 2, "metal"); S(5, -3, "line"); S(6, -1, "line");
  } else {
    // round cranium, long snout, big round ears (near one torn), glowing eye, steel jaw bolt
    const tw = pose.twitch ? 1 : 0, hurt = pose.name === "hurt0";
    const [hcx, hcy] = U(hipX + 3 + tw, chestY - ry - 1 + tw).map(Math.round);
    const S = (x, y, n) => dot(hcx + x, hcy + y, n);
    // neck seam (animatronic) with cables showing
    P(rect(hcx - 3, hcy + 3, 5, 3), "fur");
    // far ear
    darkAll(ellipse(hcx - 4, hcy - 7, 3.2, 3.4), "fur"); S(-4, -7, "pinkS"); S(-4, -6, "pinkS");
    P(ellipse(hcx, hcy, rx, ry), "fur", "furS");
    // snout
    const snout = poly([[hcx + 1, hcy - 2], [hcx + 6, hcy - 1], [hcx + 11, hcy + 1], [hcx + 11, hcy + 3], [hcx + 5, hcy + 4], [hcx, hcy + 4]]);
    P(snout, "fur");
    for (let x = 2; x <= 10; x++) S(x, 3, "furL");
    S(11, 1, "pink"); S(12, 1, "pink"); S(12, 2, "pinkS"); S(11, 2, "pinkS");
    // mouth line and jaw bolt (the jaw drops open when hit)
    if (hurt) { for (let x = 3; x <= 9; x++) { S(x, 2, "line"); S(x, 3, "line"); } for (let x = 3; x <= 8; x++) S(x, 4, "furS"); S(9, 4, "pinkS"); }
    else for (let x = 4; x <= 10; x++) S(x, 2, x > 8 ? "furS" : "line");
    S(1, 2, "steel"); S(1, 3, "steelS");
    // eye: dark socket, red glow
    S(3, -2, "line"); S(4, -2, "glow"); S(4, -1, "line"); S(5, -2, "line");
    // whisker dots and fur tuft
    S(8, 1, "furS"); S(9, 0, "furS"); S(-3, -3, "furL"); S(-4, -1, "furS");
    // near ear, with a notch torn out of the top
    const ear = ellipse(hcx + 1, hcy - 8, 3.4, 3.6);
    for (const k of [`${hcx + 2},${hcy - 12}`, `${hcx + 3},${hcy - 11}`, `${hcx + 2},${hcy - 11}`]) ear.delete(k);
    P(ear, "fur", "furS");
    const inner = ellipse(hcx + 1, hcy - 8, 2, 2.4); px.paint(inner, idx("pink"), idx("pinkS"), idx("pink"));
    S(3, -10, "steelS");
    // seam line round the neck, a cable looping out of it, fur worn thin on the crown
    for (let x = -3; x <= 1; x++) S(x, 5, "furS");
    S(-3, 6, "steelS"); S(-4, 7, "steelS"); S(-4, 8, "glow");
    S(-2, -4, "furS"); S(0, -5, "furL"); S(-1, -3, "furS");
  }

  if (!raised) front();

  if (pose.rot) {
    px = px.rotate(pose.rot, hipX, hipY - 8);
    if (pose.place === "ground") { const bb = px.bounds(); px = px.shift(0, FOOT.y - bb.y1); }
  }
  if (!pose.air) for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
  px.outline(idx("line"));
  if (pose.smear) {
    const from = resolvePose(TABLE, pose.smear, e.idle, { robot: true, farIdle: e.farIdle });
    const sh = (p) => { const hy = FOOT.y - b.hipH - (p.bob || 0) - (p.air ? 8 : 0), l = ((p.lean || 0) + b.hunch) * D, dx = 3, dy = -b.torso + 3;
      return { x: hipX + dx * Math.cos(l) - dy * Math.sin(l), y: hy + dx * Math.sin(l) + dy * Math.cos(l) }; };
    drawSmear(px, handAt(from, sh, b.arm), handAt(pose, sh, b.arm), e.weapon.len + 6, [idx(ape ? "faceL" : "collar"), idx(ape ? "eye" : "collar")], pose.air ? Infinity : FOOT.y);
  }
  if (pose.name === "hurt0") sparks(px, hipX - 9, hipY - b.torso - 2, idx(ape ? "apron" : "glow"), idx(ape ? "eye" : "collar"));
  return { px, names };
}

// Sparks from a hit robot: a small starburst on clear pixels round a point.
export function sparks(px, cx, cy, a, b) {
  for (const [dx, dy, c] of [[0, -4, b], [0, -5, a], [-3, -3, a], [-4, -4, b], [3, -3, b], [-4, 0, a], [-5, 0, b], [-3, 2, a], [1, -6, a], [-6, -2, a]])
    if (!px.get(cx + dx, cy + dy)) px.set(cx + dx, cy + dy, c);
}

// ---------- pack (same as heroes.mjs) ----------
const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function pack(px) {
  const bb = px.bounds(), rows = [];
  for (let y = bb.y0; y <= bb.y1; y++) {
    let r = "", x = bb.x0;
    while (x <= bb.x1) {
      const ch = LETTERS[px.get(x, y)]; let n = 1;
      while (x + n <= bb.x1 && LETTERS[px.get(x + n, y)] === ch) n++;
      r += (n > 1 ? n : "") + ch; x += n;
    }
    rows.push(r);
  }
  return { x: bb.x0, y: bb.y0, w: bb.x1 - bb.x0 + 1, rows };
}

const out = {}, sheets = [];
for (const id of Object.keys(ENEMIES)) {
  const frames = {}, packed = {};
  let names;
  for (const p0 of POSES) {
    const pose = resolvePose(TABLE, p0.name, ENEMIES[id].idle, { robot: true, farIdle: ENEMIES[id].farIdle });
    const r = draw(id, pose);
    names = r.names;
    frames[pose.name] = r.px;
    packed[pose.name] = { ...pack(r.px), ground: !pose.air || pose.place === "ground" };
  }
  out[id] = { kind: ENEMIES[id].kind, palette: names.map((n) => ENEMIES[id].colors[n]), frames: packed };
  sheets.push({ id, frames, palette: out[id].palette });
}

// the rest of the cast (tools/art/cast.mjs): thrower, aliens, locals
for (const id of Object.keys(CAST)) {
  const c = drawCast(id), packed = {};
  for (const [f, fr] of Object.entries(c.frames)) packed[f] = { ...pack(fr.px), ground: fr.ground };
  out[id] = { kind: c.kind, ...(c.group ? { group: c.group } : {}), ...(c.frame ? { size: { w: c.frame.w, h: c.frame.h }, foot: c.frame.foot } : {}), palette: c.palette, frames: packed, ...(c.anim.length ? { more: c.anim } : {}) };
  sheets.push({ id, frames: Object.fromEntries(Object.entries(c.frames).map(([k, v]) => [k, v.px])), palette: c.palette, frame: c.frame });
}
const pans = drawPan();
const PROPS = { pan: { palette: PROP_PALETTE, size: 16, frames: pans.map((p) => p.rows(LETTERS)) }, orb: { palette: ORB_PALETTE, size: 16, frames: drawOrb().map((p) => p.rows(LETTERS)) } };

mkdirSync("game/art", { recursive: true });
mkdirSync("docs/art", { recursive: true });
writeFileSync("game/art/enemies.js",
  `// Enemy sprites, drawn in code by tools/art/enemies.mjs: don't edit by hand, run the tool.\n` +
  `// Same frame size, ground point and packing as heroes.js.\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const ENEMIES = ${JSON.stringify(out)};\n` +
  `// Moves only some enemies have: an enemy lists its own in \`more\` (thrower: throw; locals: dazed, cheer).\n` +
  `export const MORE_ANIM = ${JSON.stringify(EXTRA_ANIM)};\n` +
  `// Things enemies throw: the thrower's pan and the boss's summoning orb (a spore pod), 4 spinning frames each, ${16}x${16}, centre 8,8, rows of palette letters.\n` +
  `export const PROPS = ${JSON.stringify(PROPS)};\n`);

function sheet(file, list, palette, Z, cols, F = { w: W, h: H, foot: FOOT }) {
  const { w: W, h: H, foot: FOOT } = F;
  const cw = W * Z, ch = H * Z, rowsN = Math.ceil(list.length / cols), SW = cw * Math.min(cols, list.length), SH = ch * rowsN;
  const img = new Uint8Array(SW * SH * 4);
  const fill = (x, y, w, h, [r, g, b2]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * SW + i) * 4; img[o] = r; img[o + 1] = g; img[o + 2] = b2; img[o + 3] = 255; } };
  fill(0, 0, SW, SH, hex("#e9e4d8"));
  list.forEach((p, n) => {
    const ox = (n % cols) * cw, oy = Math.floor(n / cols) * ch;
    fill(ox, oy + (FOOT.y + 1) * Z, cw, 2, hex("#b0a890"));
    fill(ox + cw - 1, oy, 1, ch, hex("#d6cfbe"));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = p.get(x, y); if (c) fill(ox + x * Z, oy + y * Z, Z, Z, hex(palette[c - 1])); }
  });
  writePNG(file, SW, SH, img);
}
for (const s of sheets) sheet(`docs/art/enemies-${s.id}.png`, Object.values(s.frames), s.palette, 3, 8, s.frame);
console.log(`wrote game/art/enemies.js (${POSES.length} poses each) and docs/art/enemies-<id>.png`);
