// A general body rig for enemies drawn after the ape and the rat: same frame (96x80), ground point,
// light, outline and packing. A character is a spec (palette, build, clothes, head, weapon) and every
// pose is a row in POSES. Used by tools/art/cast.mjs (thrower, aliens, locals).
import { Pix, rect, ellipse, limb, poly } from "./pix.mjs";
import { ENEMY_ANIM, handAt, drawSmear, lightest } from "./tween.mjs";

export const W = 96, H = 80, FOOT = { x: 48, y: 76 };
const BASE = { w: W, h: H, foot: FOOT };
// Giants and bosses draw in a bigger frame with its own ground point.
export const BIG = { w: 128, h: 112, foot: { x: 64, y: 108 } };
const D = Math.PI / 180;

const L0 = { near: { a: 8, bend: 4 }, far: { a: -8, bend: 4 } };
const LUNGE = { near: { a: 30, bend: 10 }, far: { a: -24, bend: 14 } };
const BRACE = { near: { a: 18, bend: 8 }, far: { a: -20, bend: 10 } };
const TUCK = { near: { a: 60, bend: 100 }, far: { a: 30, bend: 100 } };
const SIT = { near: { a: 86, bend: 6 }, far: { a: 80, bend: 20 } };
export const IDLE = "idle";

// The shared enemy poses (same names and meaning as tools/art/enemies.mjs), then extras.
export const POSES = [
  { name: "stand0", ...L0, arm: IDLE },
  { name: "stand1", bob: 1, near: { a: 8, bend: 6 }, far: { a: -8, bend: 6 }, arm: IDLE, armOff: 3 },
  { name: "walk0", near: { a: 24, bend: 6 }, far: { a: -20, bend: 10 }, arm: IDLE, armOff: -4, farArm: { sw: 22 } },
  { name: "walk1", bob: 1, near: { a: 2, bend: 4 }, far: { a: 10, bend: 28, lift: true }, arm: IDLE, farArm: { sw: 6 } },
  { name: "walk2", near: { a: -20, bend: 10 }, far: { a: 24, bend: 6 }, arm: IDLE, armOff: 6, farArm: { sw: -18 } },
  { name: "walk3", bob: 1, near: { a: 10, bend: 28, lift: true }, far: { a: 2, bend: 4 }, arm: IDLE, armOff: 2, farArm: { sw: -4 } },
  { name: "swingA0", lean: -8, ...BRACE, arm: { sw: 162, bend: 10 }, w: -34, farArm: { sw: -20, bend: 30 } },
  { name: "swingA1", lean: 12, ...LUNGE, arm: { sw: 76, bend: 4 }, w: 104, farArm: { sw: -30, bend: 20 } },
  { name: "swingB0", lean: 2, ...BRACE, arm: { sw: -50, bend: 30 }, w: -120, farArm: { sw: 40, bend: 40 } },
  { name: "swingB1", lean: 8, ...LUNGE, arm: { sw: 110, bend: 8 }, w: 50, farArm: { sw: -30, bend: 20 } },
  { name: "close0", lean: -12, bob: 1, ...BRACE, arm: { sw: 172, bend: 30 }, w: -60, farArm: { sw: 150, bend: 40 }, farFree: true },
  { name: "close1", lean: 22, bob: -3, near: { a: 34, bend: 30 }, far: { a: -24, bend: 30 }, arm: { sw: 56, bend: 0 }, w: 158, farArm: { sw: 50, bend: 10 }, farFree: true },
  { name: "dash0", lean: 22, near: { a: 40, bend: 14 }, far: { a: -34, bend: 50, lift: true }, arm: { sw: 84, bend: 0 }, w: 88, farArm: { sw: -40, bend: 30 } },
  { name: "hurt0", lean: -16, near: { a: 12, bend: 8 }, far: { a: -14, bend: 10 }, arm: IDLE, armOff: -24, farArm: { sw: -40, bend: 20 } },
  { name: "fly0", air: true, near: { a: 30, bend: 40 }, far: { a: 10, bend: 20 }, arm: { sw: 150, bend: 20 }, w: -20, farArm: { sw: 130, bend: 20 }, farFree: true, rot: -60, place: "air" },
  { name: "lie0", air: true, near: { a: 6, bend: 0 }, far: { a: -4, bend: 4 }, arm: { sw: 150, bend: 10 }, w: 170, farArm: { sw: 160, bend: 10 }, farFree: true, rot: -90, place: "ground" },
  { name: "getup0", air: true, lean: -6, near: { a: 84, bend: 96 }, far: { a: 74, bend: 104 }, arm: { sw: -20, bend: 30 }, w: 120, farArm: { sw: -30, bend: 10 }, farFree: true, rot: -30, place: "ground" },
  { name: "getup1", bob: -7, lean: 24, near: { a: 54, bend: 96 }, far: { a: -6, bend: 86 }, arm: IDLE, armOff: 20, farArm: { sw: 40, bend: 20 } },
  { name: "thrown0", air: true, ...TUCK, arm: { sw: 120, bend: 60 }, w: 0, farArm: { sw: 100, bend: 60 }, farFree: true, rot: 150, place: "air" },
  { name: "held0", air: true, lean: -4, near: { a: 10, bend: 20 }, far: { a: -12, bend: 30 }, arm: { sw: 130, bend: 40 }, w: 40, farArm: { sw: 110, bend: 50 }, farFree: true },
  { name: "mount0", lean: 10, near: { a: 82, bend: 80, lift: true }, far: { a: -6, bend: 4 }, arm: { sw: 120, bend: 20 }, w: 60, farArm: { sw: 110, bend: 20 }, farFree: true },
  { name: "ride0", air: true, near: { a: 80, bend: 82 }, far: { a: 70, bend: 80 }, arm: IDLE },
  { name: "ride1", air: true, lean: 12, near: { a: 84, bend: 86 }, far: { a: 72, bend: 82 }, arm: { sw: 96, bend: 0 }, w: 100, farArm: { sw: -20, bend: 30 } },
];
// Extra poses a character asks for by name (spec.extra).
export const EXTRA = {
  // giant and boss: reach out and grab, hold the hero up (then throw0-1 to throw), cast magic
  grab0: { lean: 14, ...LUNGE, arm: { sw: 82, bend: 6 }, w: 0, farArm: { sw: 70, bend: 10 }, farFree: true, empty: true },
  grab1: { lean: -6, ...BRACE, arm: { sw: 168, bend: 20 }, w: 0, farArm: { sw: 160, bend: 24 }, farFree: true, empty: true },
  cast0: { lean: -10, ...BRACE, arm: { sw: 172, bend: -10 }, w: 0, farArm: { sw: 165, bend: -10 }, farFree: true },
  cast1: { lean: 10, ...LUNGE, arm: { sw: 96, bend: 0 }, w: 80, farArm: { sw: 84, bend: 0 }, farFree: true },
  // thrower: wind back with the pan, then let it fly
  throw0: { lean: -10, ...BRACE, arm: { sw: -120, bend: 40 }, w: -100, farArm: { sw: 60, bend: 20 }, farFree: true },
  throw1: { lean: 14, ...LUNGE, arm: { sw: 100, bend: 0 }, w: 90, farArm: { sw: -40, bend: 20 }, empty: true },
  // locals: sitting up dazed after a knockdown (no one dies), and friendly once the robots show up
  dazed0: { sit: true, lean: -6, ...SIT, arm: { sw: 150, bend: 110 }, w: 0, farArm: { sw: 20, bend: 10 }, farFree: true, place: "ground", empty: true, dazed: true },
  dazed1: { sit: true, lean: -2, ...SIT, arm: { sw: 140, bend: 120 }, w: 0, farArm: { sw: 24, bend: 10 }, farFree: true, place: "ground", empty: true, dazed: true, bob: 1 },
  cheer0: { ...L0, arm: { sw: 165, bend: 10 }, w: 0, farArm: { sw: 150, bend: 20 }, farFree: true, empty: true, happy: true },
  cheer1: { bob: 2, near: { a: 8, bend: 2 }, far: { a: -8, bend: 2 }, arm: { sw: 175, bend: -20 }, w: 0, farArm: { sw: 160, bend: 0 }, farFree: true, empty: true, happy: true },
  // stalker (tall soldier): turns its back, lashes out behind, recovers (research enemies.md, poses 1C-1E)
  turnBack0: { lean: -4, ...BRACE, arm: { sw: 130, bend: 40 }, w: -40, farArm: { sw: 30, bend: 40 } },
  backHit0: { lean: -16, near: { a: -12, bend: 6 }, far: { a: 26, bend: 10 }, arm: { sw: -76, bend: 8 }, w: -104, farArm: { sw: 40, bend: 30 } },
  backHit1: { lean: -6, ...BRACE, arm: { sw: -24, bend: 40 }, w: -70, farArm: { sw: 20, bend: 30 } },
  // gulper (hulk): a big three-step wind-up and a long swing out (03-07); a short wind-up and a close smash (08-0B)
  windL0: { lean: -6, ...BRACE, arm: { sw: 140, bend: 30 }, w: -30, farArm: { sw: 120, bend: 40 }, farFree: true },
  windL1: { lean: -12, ...BRACE, arm: { sw: 168, bend: 30 }, w: -80, farArm: { sw: 150, bend: 40 }, farFree: true },
  windL2: { lean: -18, bob: 1, near: { a: 10, bend: 14 }, far: { a: -26, bend: 16 }, arm: { sw: -160, bend: 30 }, w: -120, farArm: { sw: 170, bend: 30 }, farFree: true },
  longSwing0: { lean: 22, bob: -2, near: { a: 40, bend: 20 }, far: { a: -34, bend: 14 }, arm: { sw: 92, bend: 0 }, w: 92, farArm: { sw: 70, bend: 0 }, farFree: true },
  longSwing1: { lean: 12, ...LUNGE, arm: { sw: 56, bend: 24 }, w: 136, farArm: { sw: 20, bend: 30 } },
  windC0: { lean: -4, ...BRACE, arm: { sw: 150, bend: 40 }, w: -10, farArm: { sw: 130, bend: 40 }, farFree: true },
  windC1: { lean: -10, bob: 1, ...BRACE, arm: { sw: 172, bend: 20 }, w: -50, farArm: { sw: 160, bend: 30 }, farFree: true },
  closeSwing0: { lean: 20, bob: -3, near: { a: 30, bend: 30 }, far: { a: -22, bend: 30 }, arm: { sw: 44, bend: 6 }, w: 156, farArm: { sw: 40, bend: 10 }, farFree: true },
  closeSwing1: { lean: 8, ...BRACE, arm: { sw: 24, bend: 30 }, w: 124, farArm: { sw: 10, bend: 30 } },
  // spore (knight): guard, low cut, between, high cut, follow-through (09-0D); crouch and low thrust (0E-0F);
  // run, leap and a diving strike (06-08, 19, 17); hop attack: crouch, jump, falling cut (1A, 19, 18)
  guard0: { lean: 2, ...BRACE, arm: { sw: 70, bend: -40 }, w: 40, farArm: { sw: 30, bend: 60 } },
  cutA0: { lean: 16, bob: -2, ...LUNGE, arm: { sw: 100, bend: 0 }, w: 122, farArm: { sw: -30, bend: 20 } },
  cutA1: { lean: 4, ...BRACE, arm: { sw: 146, bend: 20 }, w: -14, farArm: { sw: 10, bend: 40 } },
  cutB0: { lean: 14, ...LUNGE, arm: { sw: 88, bend: 0 }, w: 90, farArm: { sw: -36, bend: 20 } },
  cutB1: { lean: 10, ...LUNGE, arm: { sw: 36, bend: 30 }, w: 150, farArm: { sw: -20, bend: 30 } },
  crouch0: { lean: 10, bob: -7, near: { a: 64, bend: 104 }, far: { a: -14, bend: 86 }, arm: { sw: 60, bend: -20 }, w: 60, farArm: { sw: 20, bend: 40 } },
  thrust0: { lean: 24, bob: -6, near: { a: 70, bend: 96 }, far: { a: -40, bend: 30 }, arm: { sw: 98, bend: 0 }, w: 96, farArm: { sw: -40, bend: 20 } },
  run0: { lean: 18, near: { a: 40, bend: 14 }, far: { a: -34, bend: 50, lift: true }, arm: { sw: 60, bend: -30 }, w: 50, farArm: { sw: -40, bend: 40 } },
  run1: { lean: 18, bob: 2, near: { a: 6, bend: 30, lift: true }, far: { a: 4, bend: 8 }, arm: { sw: 50, bend: -30 }, w: 50, farArm: { sw: 0, bend: 40 } },
  run2: { lean: 18, near: { a: -34, bend: 50, lift: true }, far: { a: 40, bend: 14 }, arm: { sw: 40, bend: -30 }, w: 50, farArm: { sw: 40, bend: 40 } },
  jump0: { air: true, lean: 6, near: { a: 54, bend: 84 }, far: { a: -20, bend: 70 }, arm: { sw: 160, bend: 20 }, w: 10, farArm: { sw: 140, bend: 30 }, farFree: true, place: "air" },
  dive0: { air: true, lean: 40, near: { a: -10, bend: 40 }, far: { a: -40, bend: 30 }, arm: { sw: 110, bend: 0 }, w: 128, farArm: { sw: 70, bend: 10 }, farFree: true, place: "air" },
  hopCrouch0: { lean: 6, bob: -6, near: { a: 60, bend: 100 }, far: { a: -10, bend: 90 }, arm: { sw: 150, bend: 30 }, w: -20, farArm: { sw: 30, bend: 40 } },
  fallCut0: { air: true, lean: 20, near: { a: 50, bend: 70 }, far: { a: 10, bend: 80 }, arm: { sw: 76, bend: 0 }, w: 162, farArm: { sw: -30, bend: 30 }, farFree: true, place: "air" },
};

export const ANIM = ENEMY_ANIM;
export const EXTRA_ANIM = {
  grab: { frames: ["grab0", "grab1"], hit: 0 },
  cast: { frames: ["cast0", "cast1"], hit: 1 },
  throw: { frames: ["throw0", "throw1"], hit: 1 },
  dazed: { frames: ["dazed0", "dazed1"], each: 16 },
  cheer: { frames: ["cheer0", "cheer1"], each: 14 },
  // named after fight's move names; times = frames per picture (research enemies.md, variant 0),
  // hits = the pictures with the hit box, turns = pictures where the enemy turns round first
  backHit: { frames: ["turnBack0", "backHit0", "backHit1"], times: [12, 6, 16], hit: 1, hits: [1], turns: [0] },
  doubleBackHit: { frames: ["turnBack0", "backHit0", "backHit1", "backHit0", "backHit1"], times: [12, 6, 12, 6, 16], hit: 1, hits: [1, 3], turns: [0, 3] },
  longSwing: { frames: ["windL0", "windL1", "windL2", "longSwing0", "longSwing1"], times: [6, 8, 5, 5, 10], hit: 3, hits: [3] },
  closeSwing: { frames: ["windC0", "windC1", "closeSwing0", "closeSwing1"], times: [10, 6, 6, 12], hit: 2, hits: [2] },
  doubleCut: { frames: ["guard0", "cutA0", "cutA1", "cutB0", "cutB1", "guard0"], times: [9, 7, 10, 7, 7, 10], hit: 1, hits: [1, 3] },
  tripleCut: { frames: ["guard0", "cutA0", "cutA1", "cutB0", "cutB1", "guard0", "cutA0", "cutA1"], times: [8, 5, 10, 5, 5, 8, 5, 10], hit: 1, hits: [1, 3, 6] },
  lowThrust: { frames: ["crouch0", "thrust0", "crouch0"], times: [7, 12, 7], hit: 1, hits: [1] },
  lowThrust2: { frames: ["crouch0", "thrust0", "crouch0"], times: [7, 12, 7], hit: 1, hits: [1] },
  // leap and hop attack are driven by the sim's states: run (loop, 6 each) to the spot, jump0 rising, dive0 falling;
  // hop: hopCrouch0 (10), jump0 rising, fallCut0 falling
  leapRun: { frames: ["run0", "run1", "run2"], each: 6 },
  leap: { frames: ["jump0", "dive0"], hit: 1 },
  hopAttack: { frames: ["hopCrouch0", "jump0", "fallCut0"], times: [10, 12, 30], hit: 2 },
  hop: { frames: ["hopCrouch0", "jump0", "fallCut0"], times: [10, 12, 30], hit: 2 },
};

// spec: { colors, build, idle, farIdle, legs, top, arms, head(hd), weapon, tail(t) }
export function draw(spec, pose) {
  const { w: W, h: H, foot: FOOT } = spec.frame || BASE;
  const b = spec.build, C = spec.colors;
  const names = Object.keys(C).filter((n) => !C[n].startsWith("="));
  const real = (n) => (C[n]?.startsWith("=") ? C[n].slice(1) : n);
  const idx = (n) => { const i = names.indexOf(real(n)); if (i < 0) throw new Error(`no colour ${n}`); return i + 1; };
  const has = (n) => n in C;
  let px = new Pix(W, H);
  // big characters (b.band) get a 2 px shade band like the heroes' title pictures; the rest a 1 px edge
  const P = (m, n, sep = 0) => b.band && m.size > 40
    ? px.paintBand(m, { base: idx(n), shade: has(n + "S") ? idx(n + "S") : idx(n), light: has(n + "L") ? idx(n + "L") : idx(n), sep: sep ? idx(sep) : 0, band: b.band })
    : px.paint(m, idx(n), has(n + "S") ? idx(n + "S") : idx(n), has(n + "L") ? idx(n + "L") : idx(n), sep ? idx(sep) : 0);
  const dark = (m, n) => px.paint(m, idx(has(n + "S") ? n + "S" : n), idx(has(n + "S") ? n + "S" : n), idx(n));
  const dot = (x, y, n) => px.set(x, y, idx(n));

  const sitDrop = pose.sit ? b.hipH - 4 : 0;
  const hipX = FOOT.x - (b.shiftX || 0) - (pose.sit ? 8 : 0);
  const hipY = FOOT.y - b.hipH - (pose.bob || 0) - (pose.air ? 8 : 0) + sitDrop;
  const lean = ((pose.lean || 0) + (b.hunch || 0)) * D;
  const U = (x, y) => { const dx = x - hipX, dy = y - hipY; return [hipX + dx * Math.cos(lean) - dy * Math.sin(lean), hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
  const ctx = { px, P, dark, dot, idx, U, hipX, hipY, b, C, pose, has };

  if (spec.tail) spec.tail(ctx);

  // ---- legs ----
  const footH = 4, groundY = FOOT.y - footH + 1;
  const L = spec.legs || {};
  const drawLeg = (side, ox, isFar) => {
    const { a, bend, lift } = pose[side];
    const ta = a + (b.thighOff || 0), sa = a - bend + (b.shinOff || 0);
    const kx = hipX + ox + Math.sin(ta * D) * b.thigh, ky = hipY + Math.cos(ta * D) * b.thigh;
    const ax = kx + Math.sin(sa * D) * b.shin;
    let ay = ky + Math.cos(sa * D) * b.shin;
    const free = pose.air || pose.sit;
    if (!free) ay = lift ? Math.min(ay, groundY - 3) : groundY;
    const thigh = limb(hipX + ox, hipY, kx, ky, b.limbW, b.limbW - 0.5);
    const shin = limb(kx, ky, ax, ay, b.limbW - 0.5, b.limbW - 1.2);
    const tm = L.thigh || "pants", sm = L.shin || tm;
    if (tm === sm) { const m = new Set([...thigh, ...shin]); isFar ? dark(m, tm) : P(m, tm); }
    else { isFar ? (dark(shin, sm), dark(thigh, tm)) : (P(shin, sm), P(thigh, tm)); }
    if (!isFar && L.knee) dot(kx + 1, ky, L.knee);
    const fx = Math.round(ax), fy = Math.round(ay);
    if (L.foot === "claw") {
      const f = limb(fx, fy + 1, fx + 4, fy + 3, 2, 1.4); limb(fx, fy + 1, fx - 2, fy + 3, 1.6, 1.2, f);
      isFar ? dark(f, L.shoe) : P(f, L.shoe);
    } else if (L.shoe) {
      const foot = ellipse(fx + 2, fy + 2, b.footW || 3.6, 1.6);
      rect(fx - 1, fy + 2, (b.footW || 3.6) + 4, 2, foot);
      isFar ? dark(foot, L.shoe) : P(foot, L.shoe);
      if (!isFar && L.sole) for (let x = fx - 1; x <= fx + 4; x++) dot(x, fy + 3, L.sole);
    }
  };

  // ---- arms ----
  const chestY = hipY - b.torso, shoulderY = chestY + 3;
  const [nsx, nsy] = U(hipX + 3 + (b.shoulderX || 0), shoulderY), [fsx, fsy] = U(hipX - b.chest / 2 + 3, shoulderY);
  const nearSh = { x: nsx, y: nsy }, farSh = { x: fsx, y: fsy };
  const armAt = (sh, sw, bend) => {
    const ex = sh.x + Math.sin(sw * D) * b.arm[0], ey = sh.y + Math.cos(sw * D) * b.arm[0];
    const fa = sw + bend;
    return { ex, ey, hx: ex + Math.sin(fa * D) * b.arm[1], hy: ey + Math.cos(fa * D) * b.arm[1] };
  };
  const A = spec.arms || {};
  const drawArm = (a, sh, isFar) => {
    const upper = limb(sh.x, sh.y, a.ex, a.ey, b.armW + 0.8, b.armW);
    ellipse((sh.x + a.ex) / 2 + 0.6, (sh.y + a.ey) / 2, b.armW / 2 + 0.4, b.armW / 2 + 0.8, upper);
    const fore = limb(a.ex, a.ey, a.hx, a.hy, b.armW, b.armW - 0.4);
    const hand = ellipse(a.hx, a.hy, b.hand || 1.8, b.hand || 1.7);
    const skin = A.skin || "skin";
    const bare = new Set([...upper, ...fore]);
    isFar ? dark(bare, skin) : P(bare, skin);
    if (A.sleeve) {
      const f = A.sleeveLen ?? 0.55;
      const end = f > 1 ? [a.ex + (a.hx - a.ex) * (f - 1), a.ey + (a.hy - a.ey) * (f - 1)] : [sh.x + (a.ex - sh.x) * f, sh.y + (a.ey - sh.y) * f];
      const sl = limb(sh.x, sh.y, a.ex, a.ey, b.armW + 1.4, b.armW + 1);
      if (f <= 1) { sl.clear(); limb(sh.x, sh.y, end[0], end[1], b.armW + 1.4, b.armW + 1, sl); }
      else limb(a.ex, a.ey, end[0], end[1], b.armW + 1, b.armW + 0.6, sl);
      isFar ? dark(sl, A.sleeve) : P(sl, A.sleeve);
    }
    if (A.bands) for (const [part, t0, t1] of A.bands) {
      const [x0, y0, x1, y1] = part === "upper" ? [sh.x, sh.y, a.ex, a.ey] : [a.ex, a.ey, a.hx, a.hy];
      const band = limb(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1, b.armW + 0.8, b.armW + 0.4);
      isFar ? dark(band, A.wrap) : P(band, A.wrap);
    }
    if (A.hand === "claw") {
      const c = limb(a.hx, a.hy, a.hx + 3, a.hy + 2, 1.4, 1); limb(a.hx, a.hy, a.hx + 1, a.hy + 3.5, 1.4, 1, c); limb(a.hx, a.hy, a.hx - 1.5, a.hy + 3, 1.2, 1, c);
      isFar ? dark(c, A.handColor) : P(c, A.handColor);
    } else { isFar ? dark(hand, A.handColor || skin) : P(hand, A.handColor || skin); if (!isFar) dot(a.hx + 1, a.hy - 1, has((A.handColor || skin) + "L") ? (A.handColor || skin) + "L" : (A.handColor || skin)); }
  };

  const idle = spec.idle;
  const arm = pose.arm === IDLE ? { sw: idle.sw + (pose.armOff || 0), bend: idle.bend } : pose.arm;
  const wAng = pose.arm === IDLE ? idle.w + (pose.armOff || 0) : pose.w;
  const nearA = armAt(nearSh, arm.sw, arm.bend);
  const wd = [Math.sin(wAng * D), -Math.cos(wAng * D)];
  const weaponBehind = wd[0] < -0.35;
  const fa = pose.farArm || spec.farIdle || { sw: -8, bend: 10 };
  const farA = armAt(farSh, fa.sw, fa.bend ?? 10);
  const weapon = () => { if (spec.weapon && !(pose.empty && spec.weapon.drops)) spec.weapon.draw({ ...ctx, gx: nearA.hx, gy: nearA.hy, wd, pose }); };

  if (weaponBehind) weapon();
  drawArm(farA, farSh, true);
  if (!spec.legs?.hidden) { drawLeg("far", -3, true); drawLeg("near", 2, false); }
  else { drawLeg("far", -3, true); drawLeg("near", 2, false); }

  // ---- torso ----
  const half = b.chest / 2;
  const torso = ellipse(...U(hipX, chestY + 7), half, b.chestH || 8);
  const belly = b.belly
    ? ellipse(...U(hipX + 1 + (b.bellyX || 0), hipY - 4 - (b.bellyUp || 0)), b.waist / 2 + b.belly - (b.bellyIn || 0), 6 + b.belly / 2 + (b.bellyUp || 0))
    : poly([U(hipX - half + 1, chestY + 6), U(hipX + half - 1, chestY + 6), U(hipX + b.waist / 2, hipY + 1), U(hipX - b.waist / 2, hipY + 1)]);
  for (const k of belly) torso.add(k);
  const T = spec.top || {};
  P(torso, T.mat || "shirt");
  ctx.torso = torso; ctx.chestY = chestY; ctx.half = half;
  ctx.T = (x, y, n) => { const [ux, uy] = U(x, y); px.set(ux, uy, idx(n)); };
  if (T.pattern) T.pattern(ctx);
  // waistband / skirt / robe over the hips
  if (L.skirt) {
    const s = L.skirt, top = hipY - 2, bot = pose.sit ? FOOT.y - 1 : Math.min(hipY + s.len, FOOT.y - (s.toFloor ? 1 : 0));
    // the hem swings with the walk (second pass): out on the stride, in on the pass
    const nm = pose.name || "", wk = /^walk(\d)(m?)/.exec(nm);
    const sway = wk ? [2, 0, -1, 0][+wk[1]] + (wk[2] ? 1 : 0) : nm.startsWith("swing") || nm.startsWith("close") ? 2 : 0;
    const flare = (s.flare ?? 3) + sway, w2 = b.waist / 2 + 1;
    const sk = poly([[hipX - w2, top], [hipX + w2, top], [hipX + w2 + flare + (pose.sit ? 6 : 0), bot], [hipX - w2 - flare, bot]]);
    P(sk, s.mat);
    if (s.pattern) s.pattern(ctx, sk);
  } else if (L.belt) {
    P(poly([[hipX - b.waist / 2 - 1, hipY - 1], [hipX + b.waist / 2 + 1, hipY - 1], [hipX + b.waist / 2 + 1, hipY + 2], [hipX - b.waist / 2 - 1, hipY + 2]]), L.thigh || "pants");
    for (let x = Math.round(hipX - b.waist / 2); x <= hipX + b.waist / 2; x++) dot(x, hipY - 1, L.belt);
  }
  if (T.after) T.after(ctx);

  const raised = arm.sw >= 135;
  const front = () => { if (!weaponBehind) weapon(); drawArm(nearA, nearSh, false); };
  if (raised && !spec.headLast) front();
  if (!spec.headLast) drawHead();
  if (!raised || spec.headLast) front();
  if (spec.headLast) drawHead();
  function drawHead() {
    if (!spec.head) return;
    const [rx, ry] = b.head;
    const tw = pose.twitch ? 1 : 0;
    const [hcx, hcy] = U(hipX + 3 + (b.headX || 0) + tw, chestY - ry + 2 + (b.headY || 0) - tw).map(Math.round);
    spec.head({ ...ctx, hcx, hcy, rx, ry, S: (x, y, n) => dot(hcx + x, hcy + y, n) });
  }

  if (pose.rot) px = px.rotate(pose.rot, hipX, hipY - 8);
  if (pose.place === "ground") { const bb = px.bounds(); px = px.shift(0, FOOT.y - bb.y1); }
  if (!pose.air || pose.place === "ground") for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
  px.outline(idx("line"));
  // second pass: a motion trail on the hit picture, sparks off a hit robot
  if (pose.smear && spec.smearFrom) {
    const from = spec.smearFrom(pose.smear);
    const sh = (p) => { const hy = FOOT.y - b.hipH - (p.bob || 0) - (p.air ? 8 : 0), l = ((p.lean || 0) + (b.hunch || 0)) * D, dx = 3 + (b.shoulderX || 0), dy = -b.torso + 3;
      return { x: hipX + dx * Math.cos(l) - dy * Math.sin(l), y: hy + dx * Math.sin(l) + dy * Math.cos(l) }; };
    const light = lightest(C).filter((n) => n !== "eye");
    const len = spec.weapon ? (spec.weapon.len ?? 16) + (b.band ? 8 : 4) : (b.band ? 5 : 3);
    drawSmear(px, handAt(from, sh, b.arm), handAt(pose, sh, b.arm), len, [idx(light[1] ?? light[0]), idx(light[0])], pose.air ? Infinity : FOOT.y);
  }
  if (pose.name === "hurt0" && spec.robot) {
    const light = lightest(C), cx = Math.round(hipX - b.chest / 2 - 4), cy = Math.round(hipY - b.torso - 2);
    for (const [dx, dy, k] of [[0, -4, 0], [0, -5, 1], [-3, -3, 1], [-4, -4, 0], [3, -3, 0], [-4, 0, 1], [-5, 0, 0], [-3, 2, 1], [1, -6, 1], [-6, -2, 1]])
      if (!px.get(cx + dx, cy + dy)) px.set(cx + dx, cy + dy, idx(light[k]));
  }
  return { px, names };
}

// ---- a plain human head, side view facing right: our own, kept simple and even-handed ----
// o: { skin, hair, style: "crop"|"bald"|"bun"|"puff"|"locs", beard, brows, hat, hatColor, glasses, earring }
// hats: tophat, straw, wrap, cap, kufi, brim, bucket, tallwrap
export function humanHead(o) {
  return (h) => {
    const { P, S, dark, hcx, hcy, rx, ry, px, idx, pose } = h;
    const sk = o.skin || "skin";
    // neck
    P(rect(hcx - 2, hcy + 3, 4, 4), sk);
    // hair behind the head
    if (o.style === "bun") P(ellipse(hcx - rx - 1, hcy - 2, 2.6, 2.6), o.hair);
    if (o.style === "locs") P(new Set([...limb(hcx - rx + 1, hcy - 3, hcx - rx - 1, hcy + 6, 3, 2.4)]), o.hair);
    if (o.style === "puff") P(ellipse(hcx - 1, hcy - 3, rx + 1.6, ry), o.hair);
    // head and jaw
    const head = ellipse(hcx, hcy, rx, ry);
    ellipse(hcx + 1.5, hcy + 2, rx - 1, ry - 2.5, head);
    P(head, sk);
    // nose (second pass: three shapes), ear with an inner shade, cheek and jaw line
    const nose = o.nose ?? 0;
    if (nose === 0) { S(rx, 0, sk); S(rx + 1, 1, sk); S(rx, 1, sk + "S"); }
    else if (nose === 1) { S(rx, -1, sk); S(rx + 1, 0, sk); S(rx + 1, 1, sk); S(rx, 1, sk + "S"); S(rx + 1, 2, sk + "S"); }
    else { S(rx, 0, sk); S(rx + 1, 0, sk); S(rx + 1, 1, sk); S(rx, 1, sk + "S"); S(rx + 2, 1, sk + "S"); }
    S(-1, 0, sk + "S"); S(-1, 1, sk + "S"); S(-2, 0, sk); S(-2, 1, sk + "S");
    S(1, 2, sk + "S");
    if (o.jaw) { S(0, 3, sk + "S"); S(1, 4, sk + "S"); }
    S(2, -3, sk + "L"); S(3, 1, sk + "L");
    // hair cap
    if (o.style !== "bald") {
      const cap = new Set();
      for (const k of ellipse(hcx - 0.5, hcy - 1, rx + 0.6, ry + 0.4)) { const [x, y] = k.split(",").map(Number); if (o.style === "short" ? (y <= hcy - ry + 2 || (x <= hcx - rx + 2 && y <= hcy - 1)) : (y <= hcy - ry + 3 || (x <= hcx - 1 && y <= hcy + (o.style === "crop" ? 1 : 3)))) cap.add(k); }
      if (o.style === "puff") for (const k of ellipse(hcx - 1, hcy - 3, rx + 1.6, ry)) { const [, y] = k.split(",").map(Number); if (y <= hcy - 1) cap.add(k); }
      P(cap, o.hair);
      S(-1, 0, sk + "S");
    } else { S(-2, -ry + 1, sk + "L"); S(0, -ry + 1, sk + "L"); }
    // eye and brow
    const eyeX = 2, eyeY = -1;
    if (pose.dazed) { S(eyeX, eyeY, "line"); S(eyeX + 1, eyeY - 1, "line"); S(eyeX + 1, eyeY + 1, "line"); }
    else if (pose.happy) { S(eyeX, eyeY, "line"); S(eyeX + 1, eyeY - 1, "line"); S(eyeX + 2, eyeY, "line"); }
    else { S(eyeX + 1, eyeY, "eye"); S(eyeX + 2, eyeY, "line"); }
    if (o.brows !== false) { S(eyeX + 1, eyeY - 2, o.hair || "line"); S(eyeX + 2, eyeY - 2, o.hair || "line"); if (o.heavyBrow) S(eyeX, eyeY - 2, o.hair || "line"); }
    if (o.lined) { S(eyeX - 1, eyeY + 1, sk + "S"); S(eyeX + 3, eyeY + 2, sk + "S"); }
    // mouth
    if (pose.happy) { S(2, 3, "line"); S(3, 4, "line"); S(4, 4, "line"); S(5, 3, "line"); }
    else { S(3, 3, sk + "S"); S(4, 3, sk + "S"); if (o.lips) S(4, 4, sk + "L"); }
    if (o.beard) { for (const [x, y] of [[-1, 2], [0, 3], [1, 4], [2, 4], [3, 5], [4, 5], [5, 4], [0, 2], [1, 3], [5, 3]]) S(x, y, o.beard); }
    if (o.glasses) { S(eyeX, eyeY, "line"); S(eyeX + 1, eyeY, "line"); S(eyeX + 2, eyeY, "line"); S(eyeX + 3, eyeY, "line"); S(eyeX + 1, eyeY + 1, "line"); S(eyeX + 3, eyeY + 1, "line"); S(eyeX - 1, eyeY - 1, "line"); S(-1, -1, "line"); }
    if (o.earring) S(-1, 2, o.earring);
    // hats
    const hc = o.hatColor;
    if (o.hat === "tophat") {
      P(rect(hcx - rx - 1, hcy - ry - 1, rx * 2 + 3, 2), hc);
      P(rect(hcx - rx + 1, hcy - ry - 9, rx * 2 - 1, 8), hc);
      for (let x = Math.round(hcx - rx + 1); x < hcx + rx; x++) px.set(x, hcy - ry - 3, idx(o.band));
    } else if (o.hat === "straw") {
      P(poly([[hcx - rx - 5, hcy - ry + 2], [hcx + rx + 6, hcy - ry + 2], [hcx + rx + 3, hcy - ry], [hcx - rx - 2, hcy - ry]]), hc);
      P(ellipse(hcx, hcy - ry - 1, rx - 0.5, 3), hc);
      for (let x = Math.round(hcx - rx + 1); x < hcx + rx; x++) px.set(x, hcy - ry + 1, idx(o.band));
    } else if (o.hat === "wrap") {
      const w = ellipse(hcx - 0.5, hcy - ry + 1, rx + 1, 3.6);
      ellipse(hcx - rx, hcy - ry - 1, 2.4, 2.2, w);
      P(w, hc);
      for (const [x, y] of [[-3, -ry], [0, -ry + 1], [3, -ry], [-1, -ry - 1]]) S(x, y, o.band);
    } else if (o.hat === "cap") {
      P(ellipse(hcx - 0.5, hcy - ry + 1.5, rx + 0.6, 3), hc);
      P(rect(hcx + 1, hcy - ry + 2, rx + 4, 2), hc);
    } else if (o.hat === "kufi") {
      // a small round flat-topped cap
      P(rect(hcx - rx, hcy - ry - 1, rx * 2 + 1, 4), hc);
      if (o.band) for (let x = Math.round(hcx - rx); x <= hcx + rx; x += 2) px.set(x, hcy - ry + 1, idx(o.band));
    } else if (o.hat === "brim") {
      // wide flat brim, low crown
      P(rect(hcx - rx - 4, hcy - ry + 1, rx * 2 + 10, 2), hc);
      P(rect(hcx - rx + 1, hcy - ry - 4, rx * 2 - 1, 5), hc);
      for (let x = Math.round(hcx - rx + 1); x < hcx + rx; x++) px.set(x, hcy - ry, idx(o.band));
    } else if (o.hat === "bucket") {
      P(ellipse(hcx, hcy - ry, rx, 3.2), hc);
      P(poly([[hcx - rx - 3, hcy - ry + 4], [hcx + rx + 4, hcy - ry + 4], [hcx + rx + 1, hcy - ry + 1], [hcx - rx, hcy - ry + 1]]), hc);
      if (o.band) for (let x = Math.round(hcx - rx); x <= hcx + rx; x++) px.set(x, hcy - ry + 1, idx(o.band));
    } else if (o.hat === "tallwrap") {
      // a tall stacked head wrap
      const w = ellipse(hcx - 0.5, hcy - ry + 1, rx + 1, 3.6);
      rect(hcx - rx, hcy - ry - 8, rx * 2 + 1, 9, w);
      P(w, hc);
      for (let y = Math.round(hcy - ry - 7); y <= hcy - ry + 1; y += 3) for (let x = Math.round(hcx - rx); x <= hcx + rx; x++) px.set(x, y, idx(o.band));
    }
  };
}
