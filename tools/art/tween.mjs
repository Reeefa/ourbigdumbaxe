// In-between pictures for the second art pass (owner, 2026-12-06), shared by tools/art/enemies.mjs and
// tools/art/rig.mjs so every enemy has the same frame names.
//   mix:   a blend of two poses (walks, breathing, get-ups get twice the pictures)
//   from + smear: the hit pose again, with a motion trail drawn from the pose the weapon came from
// Robots (spec.robot) don't blend smoothly: they hold the old pose and snap, with a small overshoot,
// so the animatronics move in jerks while the aliens and people move smoothly.
export const TWEENS = [
  { name: "standM", mix: ["stand0", "stand1", 0.5], twitch: true },
  { name: "walk0m", mix: ["walk0", "walk1", 0.5] }, { name: "walk1m", mix: ["walk1", "walk2", 0.5] },
  { name: "walk2m", mix: ["walk2", "walk3", 0.5] }, { name: "walk3m", mix: ["walk3", "walk0", 0.5] },
  { name: "swingA1s", from: "swingA1", smear: "swingA0" },
  { name: "swingB1s", from: "swingB1", smear: "swingB0" },
  { name: "close1s", from: "close1", smear: "close0" },
  { name: "getupM", mix: ["getup0", "getup1", 0.5] }, { name: "getupN", mix: ["getup1", "stand0", 0.5] },
];

// The shared enemy animation table. `times` keeps the old 8-frame beat: the hit picture starts where it did.
export const ENEMY_ANIM = {
  stand: { frames: ["stand0", "standM", "stand1", "standM"], each: 15 },
  walk: { frames: ["walk0", "walk0m", "walk1", "walk1m", "walk2", "walk2m", "walk3", "walk3m"], each: 6 },
  swing1: { frames: ["swingA0", "swingA1s", "swingA1"], times: [8, 3, 5], hit: 1 },
  swing2: { frames: ["swingB0", "swingB1s", "swingB1"], times: [8, 3, 5], hit: 1 },
  close: { frames: ["close0", "close1s", "close1"], times: [8, 3, 5], hit: 1 },
  dash: { frames: ["dash0"] },
  hurt: { frames: ["hurt0"], each: 12 },
  knocked: { frames: ["fly0", "lie0"] },
  getUp: { frames: ["getup0", "getupM", "getup1", "getupN"], each: 5 },
  thrown: { frames: ["thrown0", "lie0"] },
  held: { frames: ["held0"] },
  mount: { frames: ["mount0"] },
  ride: { frames: ["ride0"] },
  rideAttack: { frames: ["ride1"] },
};

const lerp = (a, b, t) => a + (b - a) * t;
// Resolve `name` against a pose table: idle grips become real angles (idle = { sw, bend, w }),
// mixes are blended, smears copied from their hit pose. farIdle = the far arm's rest.
export function resolvePose(table, name, idle, { robot = false, farIdle = { sw: -10, bend: 10 } } = {}) {
  const p = table[name];
  if (!p) throw new Error(`no pose ${name}`);
  if (p.from) return { ...resolvePose(table, p.from, idle, { robot, farIdle }), name, smear: p.smear };
  if (p.mix) {
    const A = resolvePose(table, p.mix[0], idle, { robot, farIdle }), B = resolvePose(table, p.mix[1], idle, { robot, farIdle });
    const t = robot ? 0.12 : p.mix[2]; // robots: still on the old pose, just starting to jerk
    const leg = (a, b) => ({ a: lerp(a.a, b.a, t), bend: lerp(a.bend, b.bend, t), lift: robot ? a.lift : a.lift || b.lift });
    const fa = (q) => q.farArm || farIdle;
    const out = {
      ...(t < 0.5 ? A : B), name,
      lean: lerp(A.lean || 0, B.lean || 0, t), bob: Math.round(lerp(A.bob || 0, B.bob || 0, t)), w: lerp(A.w, B.w, t),
      near: leg(A.near, B.near), far: leg(A.far, B.far),
      arm: { sw: lerp(A.arm.sw, B.arm.sw, t), bend: lerp(A.arm.bend, B.arm.bend, t) },
      farArm: { sw: lerp(fa(A).sw, fa(B).sw, t), bend: lerp(fa(A).bend ?? 10, fa(B).bend ?? 10, t) },
    };
    // never both feet off the ground in a standing picture: the foot planted in the first pose stays down
    if (!out.air && out.near.lift && out.far.lift) { if (!A.near.lift) out.near.lift = false; else out.far.lift = false; }
    if (robot && p.twitch) out.twitch = true;
    if (p.squash) { out.squash = true; out.bob = (out.bob || 0) - 1; }
    return out;
  }
  if (p.arm === "idle") return { ...p, arm: { sw: idle.sw + (p.armOff || 0), bend: idle.bend }, w: idle.w + (p.armOff || 0) };
  return p;
}

// Where a weapon (or fist) tip would be for a pose, given a shoulder function and arm lengths.
// shoulder(p) -> { x, y }. Returns the hand point and weapon angle.
export function handAt(p, shoulder, arm) {
  const D = Math.PI / 180, sh = shoulder(p);
  const ex = sh.x + Math.sin(p.arm.sw * D) * arm[0], ey = sh.y + Math.cos(p.arm.sw * D) * arm[0];
  const f = p.arm.sw + p.arm.bend;
  return { hx: ex + Math.sin(f * D) * arm[1], hy: ey + Math.cos(f * D) * arm[1], w: p.w };
}

// Draw a smear: the weapon tip's path from pose A's hand/angle to B's, on clear pixels only.
// len = weapon length (a fist: about 3), cols = [mid, edge] palette indexes.
export function drawSmear(px, A, B, len, cols, maxY = Infinity) {
  const D = Math.PI / 180;
  let dw = B.w - A.w; if (Math.abs(dw) < 20) dw = dw < 0 ? -40 : 40;
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = (B.w - dw) + dw * t, hx = lerp(A.hx, B.hx, t), hy = lerp(A.hy, B.hy, t);
    const dx = Math.sin(w * D), dy = -Math.cos(w * D);
    const inner = Math.max(0, len * (0.6 - 0.15 * t)), outer = len + 1;
    for (let u = inner; u <= outer; u += 0.5) {
      const x = Math.round(hx + dx * u), y = Math.round(hy + dy * u);
      if (y > maxY || px.get(x, y)) continue;
      if (t < 0.45 && (x + y) % 2) continue;
      px.set(x, y, u > outer - 2 || t > 0.8 ? cols[1] : cols[0]);
    }
  }
}

// The lightest two colours of a palette (by luminance), for smears and sparks.
export function lightest(colors) {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11; };
  return Object.entries(colors).filter(([, v]) => !v.startsWith("=")).sort((a, b) => lum(b[1]) - lum(a[1])).map(([k]) => k);
}
