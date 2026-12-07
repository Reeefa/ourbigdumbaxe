// Draws the three heroes in every pose in code and writes:
//   game/art/heroes.js        sprite data the game draws from (palette + cropped, run-length rows)
//   docs/art/heroes-<id>.png  pose sheet per hero (4x), docs/art/heroes.png (stand + walk, 5x)
// Run: node tools/art/heroes.mjs   (then python3 tools/art/preview.py for the gif)
// Heroes (owner, 2026-12-02): Mike = fighter role (balanced), Joe = amazon role (strong magic),
// Cretched = dwarf role (strong attacks). Faces from the owner's headshots; our own designs.
import { Pix, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

export const W = 96, H = 80, FOOT = { x: 48, y: 76 }; // feet rest on FOOT in every ground frame
const D = Math.PI / 180;

// ---------- palettes ----------
// Max 15 colours each (index 0 clear). "=name" reuses another colour's slot.
const SKIN = { skin: "#f0b48c", skinS: "#c27e5e", skinL: "#ffd2b0" };
const HEROES = {
  mike: {
    role: "fighter", colors: {
      ...SKIN, skinD: "=bootS", line: "#1c1018",
      cap: "#efe8d8", capS: "#b8ad98", logo: "=bootS",
      beard: "#c08a62", beardS: "#8e5e44", glass: "=line",
      pants: "#2f64c8", pantsS: "#1e3f88", pantsL: "#5a92f0",
      boot: "#7a4a2c", bootS: "#4e2e1c", fur: "=cap",
      steel: "#c8d4e0", steelS: "#7888a0",
    },
    build: { thigh: 10, shin: 9, hipH: 23, chest: 17, waist: 11, neck: 2, headR: [5.5, 6], arm: [8, 7], limbW: 5.5, armW: 4.2 },
    idle: { sw: 28, bend: 60, w: 58 },
    weapon: { kind: "sword", len: 18, w: 3, shine: "cap" },
  },
  joe: {
    role: "amazon", colors: {
      ...SKIN, skinD: "=bootS", line: "#1c1018",
      hair: "#8c7a68", hairS: "#5e5044", beard: "#a8988a", beardS: "=hairS", eye: "=cape",
      pants: "#b02838", pantsS: "#741826", pantsL: "=pants",
      boot: "#5a3a26", bootS: "#3a2418", fur: "=beard",
      cape: "#1f8a7a", capeS: "#125a50",
      steel: "#d0dae6", steelS: "#7a8aa4",
    },
    build: { thigh: 10, shin: 9, hipH: 23, chest: 15, waist: 10, neck: 2, headR: [5.2, 6], arm: [8, 7], limbW: 4.8, armW: 3.6 },
    idle: { sw: 20, bend: 70, w: 30 },
    weapon: { kind: "sword", len: 16, w: 2 },
  },
  cretched: {
    role: "dwarf", colors: {
      ...SKIN, skinD: "=boot", line: "#1c1018",
      helm: "#9aa6b4", helmS: "#5c6676", horn: "#e8dcc0", hornS: "=beardL",
      beard: "#8a7462", beardS: "#5a4a3e", beardL: "#b8a490", glass: "=line",
      sash: "#4f8a3a", sashS: "#2f5a22",
      pants: "#6a4630", pantsS: "=boot", boot: "#3e2a1e", bootS: "=line",
      steel: "#c4ced8", steelS: "=helmS",
    },
    build: { thigh: 6, shin: 6, hipH: 14, chest: 20, waist: 16, neck: 0, headR: [6, 6], arm: [7, 6], limbW: 6, armW: 4.6 },
    idle: { sw: 30, bend: 80, w: 28 },
    weapon: { kind: "axe", two: true },
  },
};

// ---------- poses ----------
// Legs: a = thigh angle from straight down (+ forward), bend = knee bend; lift = foot off the ground
// (planted feet sit on the ground line). air = the whole pose is off the ground (legs free).
// Arms: sw = upper arm angle from straight down (+ forward, 180 = straight up), bend = elbow.
// w = weapon angle from straight up (+ forward, 90 = pointing ahead, 180 = down).
// "idle" arm means the hero's own resting grip. lean tilts the upper body forward round the hips.
// bob raises the body (negative crouches). rot turns the whole drawing (+ clockwise), with
// place: "ground" (lowest point on the ground line) or "air".
const L0 = { near: { a: 8, bend: 4 }, far: { a: -8, bend: 4 } };
const LUNGE = { near: { a: 30, bend: 10 }, far: { a: -24, bend: 14 } };
const BRACE = { near: { a: 18, bend: 8 }, far: { a: -20, bend: 10 } };
const TUCK = { near: { a: 60, bend: 100 }, far: { a: 30, bend: 100 } };
const IDLE = "idle";
const POSES = [
  // stand, walk (4 x 12), run (4)
  { name: "stand0", ...L0, arm: IDLE, farArm: { sw: -10 } },
  { name: "stand1", bob: 1, near: { a: 8, bend: 6 }, far: { a: -8, bend: 6 }, arm: IDLE, armOff: 2, farArm: { sw: -8 } },
  { name: "walk0", near: { a: 24, bend: 6 }, far: { a: -20, bend: 10 }, arm: IDLE, armOff: -4, farArm: { sw: 18 } },
  { name: "walk1", bob: 1, near: { a: 2, bend: 4 }, far: { a: 10, bend: 28, lift: true }, arm: IDLE, farArm: { sw: 4 } },
  { name: "walk2", near: { a: -20, bend: 10 }, far: { a: 24, bend: 6 }, arm: IDLE, armOff: 6, farArm: { sw: -18 } },
  { name: "walk3", bob: 1, near: { a: 10, bend: 28, lift: true }, far: { a: 2, bend: 4 }, arm: IDLE, armOff: 2, farArm: { sw: -4 } },
  { name: "run0", lean: 12, near: { a: 34, bend: 10 }, far: { a: -30, bend: 50, lift: true }, arm: IDLE, armOff: -14, farArm: { sw: 40, bend: 60 } },
  { name: "run1", lean: 12, bob: 2, near: { a: 6, bend: 6 }, far: { a: 26, bend: 80, lift: true }, arm: IDLE, armOff: -4, farArm: { sw: 10, bend: 60 } },
  { name: "run2", lean: 12, near: { a: -30, bend: 50, lift: true }, far: { a: 34, bend: 10 }, arm: IDLE, armOff: 8, farArm: { sw: -30, bend: 60 } },
  { name: "run3", lean: 12, bob: 2, near: { a: 26, bend: 80, lift: true }, far: { a: 6, bend: 6 }, arm: IDLE, armOff: 2, farArm: { sw: -10, bend: 60 } },
  // jump: rise, peak, fall (held), land
  { name: "jump0", air: true, near: { a: 40, bend: 70 }, far: { a: 10, bend: 60 }, arm: IDLE, armOff: -10, farArm: { sw: -40, bend: 20 } },
  { name: "jump1", air: true, ...TUCK, arm: IDLE, armOff: 10, farArm: { sw: 60, bend: 40 } },
  { name: "jump2", air: true, near: { a: 22, bend: 22 }, far: { a: -10, bend: 30 }, arm: IDLE, armOff: 20, farArm: { sw: 120, bend: 20 } },
  { name: "land0", bob: -4, lean: 16, near: { a: 36, bend: 54 }, far: { a: -6, bend: 44 }, arm: IDLE, armOff: 10, farArm: { sw: 20, bend: 40 } },
  // slash (opener): wind-up, hit, follow-through
  { name: "slash0", lean: -6, ...BRACE, arm: { sw: 160, bend: 10 }, w: -30, farArm: { sw: -20, bend: 30 } },
  { name: "slash1", lean: 12, ...LUNGE, arm: { sw: 72, bend: 6 }, w: 112, farArm: { sw: -30, bend: 20 } },
  { name: "slash2", lean: 8, ...LUNGE, arm: { sw: 40, bend: 20 }, w: 150, farArm: { sw: -20, bend: 30 } },
  // jab: pull back, thrust
  { name: "jab0", lean: -3, ...BRACE, arm: { sw: 10, bend: 100 }, w: 90, farArm: { sw: 20, bend: 60 } },
  { name: "jab1", lean: 14, ...LUNGE, arm: { sw: 86, bend: 4 }, w: 90, farArm: { sw: -40, bend: 10 } },
  // combo hit: low wind back, rising cut
  { name: "combo0", lean: 2, ...BRACE, arm: { sw: -50, bend: 30 }, w: -122, farArm: { sw: 40, bend: 40 } },
  { name: "combo1", lean: 8, ...LUNGE, arm: { sw: 112, bend: 10 }, w: 28, farArm: { sw: -30, bend: 20 } },
  // finisher: big overhead, smash down, recover
  { name: "fin0", lean: -12, bob: 1, ...BRACE, arm: { sw: 172, bend: 30 }, w: -70, farArm: { sw: 150, bend: 40 } },
  { name: "fin1", lean: 22, bob: -3, near: { a: 36, bend: 30 }, far: { a: -26, bend: 30 }, arm: { sw: 62, bend: 0 }, w: 160, farArm: { sw: 50, bend: 10 } },
  { name: "fin2", lean: 10, bob: -1, ...LUNGE, arm: { sw: 40, bend: 30 }, w: 140, farArm: { sw: 10, bend: 30 } },
  // heavy swing: wind to the side, sweeping cut
  { name: "heavy0", lean: -8, ...BRACE, arm: { sw: -60, bend: 40 }, w: -100, farArm: { sw: 30, bend: 60 } },
  { name: "heavy1", lean: 16, ...LUNGE, arm: { sw: 92, bend: 0 }, w: 96, farArm: { sw: -50, bend: 10 } },
  // grab, hold (lifted), throw (heave over)
  { name: "grab0", lean: 12, ...LUNGE, arm: { sw: 80, bend: 0 }, w: 170, farArm: { sw: 84, bend: 0 }, farFree: true },
  { name: "hold0", lean: -4, ...BRACE, arm: { sw: 168, bend: 10 }, w: 10, farArm: { sw: 164, bend: 10 }, farFree: true },
  { name: "throw0", lean: -20, ...BRACE, arm: { sw: 205, bend: 0 }, w: -30, farArm: { sw: 200, bend: 0 }, farFree: true },
  // jump attack: wind-up, hit (held to landing)
  { name: "jatk0", air: true, ...TUCK, arm: { sw: 150, bend: 20 }, w: -40, farArm: { sw: -20, bend: 30 } },
  { name: "jatk1", air: true, lean: 14, near: { a: 40, bend: 60 }, far: { a: -6, bend: 50 }, arm: { sw: 72, bend: 0 }, w: 122, farArm: { sw: -40, bend: 20 } },
  // dash attack hop, dash-jump downward thrust (also the down-stab)
  { name: "dash0", air: true, lean: 20, near: { a: 46, bend: 30 }, far: { a: -40, bend: 40 }, arm: { sw: 82, bend: 0 }, w: 86, farArm: { sw: -40, bend: 20 } },
  { name: "thrust0", air: true, lean: 6, ...TUCK, arm: { sw: 14, bend: 0 }, w: 180, farArm: { sw: 20, bend: 20 } },
  // down-stab on an enemy lying at the hero's feet (owner, 2026-12-03): raise the blade point down, stab into the ground ahead
  { name: "stab0", lean: -6, bob: 1, ...BRACE, arm: { sw: 140, bend: 20 }, w: 172, farArm: { sw: 130, bend: 30 }, farFree: true },
  { name: "stab1", lean: 20, bob: -6, near: { a: 40, bend: 50 }, far: { a: -18, bend: 40 }, arm: { sw: 62, bend: 0 }, w: 176, farArm: { sw: 56, bend: 10 }, farFree: true },
  // back attack: hit behind, hit in front (low sweep)
  { name: "back0", lean: -10, ...BRACE, arm: { sw: -72, bend: 0 }, w: -100, farArm: { sw: 30, bend: 40 }, farFree: true },
  { name: "back1", lean: 16, ...LUNGE, arm: { sw: 76, bend: 10 }, w: 122, farArm: { sw: -40, bend: 20 } },
  // magic: raise (held while choosing), release
  { name: "cast0", lean: -6, bob: 1, ...L0, arm: { sw: 176, bend: 4 }, w: 0, farArm: { sw: 170, bend: 6 }, farFree: true },
  { name: "cast1", lean: 10, ...BRACE, arm: { sw: 112, bend: 0 }, w: 70, farArm: { sw: 100, bend: 0 }, farFree: true },
  // hit reactions
  { name: "hurt0", lean: -16, near: { a: 12, bend: 8 }, far: { a: -14, bend: 10 }, arm: IDLE, armOff: -24, farArm: { sw: -40, bend: 20 } },
  { name: "fly0", air: true, near: { a: 30, bend: 40 }, far: { a: 10, bend: 20 }, arm: { sw: 150, bend: 20 }, w: -20, farArm: { sw: 130, bend: 20 }, farFree: true, rot: -60, place: "air" },
  { name: "lie0", air: true, near: { a: 6, bend: 0 }, far: { a: -4, bend: 4 }, arm: { sw: 150, bend: 10 }, w: 170, farArm: { sw: 160, bend: 10 }, farFree: true, rot: -90, place: "ground" },
  { name: "getup0", air: true, lean: -6, near: { a: 84, bend: 96 }, far: { a: 74, bend: 104 }, arm: { sw: -20, bend: 30 }, w: 120, farArm: { sw: -30, bend: 10 }, farFree: true, rot: -30, place: "ground" },
  { name: "getup1", bob: -7, lean: 24, near: { a: 54, bend: 96 }, far: { a: -6, bend: 86 }, arm: IDLE, armOff: 20, farArm: { sw: 40, bend: 20 } },
  { name: "thrown0", air: true, ...TUCK, arm: { sw: 120, bend: 60 }, w: 0, farArm: { sw: 100, bend: 60 }, farFree: true, rot: 150, place: "air" },
  { name: "held0", air: true, lean: -4, near: { a: 10, bend: 20 }, far: { a: -12, bend: 30 }, arm: { sw: 130, bend: 40 }, w: 40, farArm: { sw: 110, bend: 50 }, farFree: true },
  // beasts: climb on, ride (seated; the beast does the rest)
  { name: "mount0", lean: 10, near: { a: 82, bend: 80, lift: true }, far: { a: -6, bend: 4 }, arm: { sw: 120, bend: 20 }, w: 60, farArm: { sw: 110, bend: 20 }, farFree: true },
  { name: "ride0", air: true, near: { a: 80, bend: 82 }, far: { a: 70, bend: 80 }, arm: IDLE, farArm: { sw: 20, bend: 40 } },
  // riding attack: seated, swing ahead while the beast attacks (fight's request)
  { name: "ride1", air: true, lean: 12, near: { a: 84, bend: 86 }, far: { a: 72, bend: 82 }, arm: { sw: 96, bend: 0 }, w: 100, farArm: { sw: -20, bend: 30 } },
  // camp: asleep on the side, knees up, weapon hugged close; sleep1 breathes in (thief camp)
  { name: "sleep0", air: true, asleep: true, near: { a: 64, bend: 90 }, far: { a: 52, bend: 96 }, arm: { sw: 6, bend: 24 }, w: 178, farArm: { sw: -6, bend: 20 }, farFree: true, rot: -90, place: "ground" },
  { name: "sleep1", air: true, asleep: true, bob: 1, near: { a: 64, bend: 90 }, far: { a: 52, bend: 96 }, arm: { sw: 8, bend: 24 }, w: 178, farArm: { sw: -4, bend: 20 }, farFree: true, rot: -90, place: "ground" },
  // end of stage
  { name: "win0", near: { a: 14, bend: 4 }, far: { a: -14, bend: 4 }, arm: { sw: 176, bend: 0 }, w: 0, farArm: { sw: 20, bend: 130 }, farFree: true },
];

// In-between poses (second pass, owner 2026-12-06): `mix` blends two poses, so walks, runs, breathing and
// get-ups have twice the pictures; attacks get an anticipation picture before the wind-up and a smear picture
// (`smear` = the pose the blade came from: a motion trail is drawn behind it) at the start of the hit.
const mixOf = (name, a, b, t, more = {}) => ({ name, mix: [a, b, t], ...more });
POSES.push(
  mixOf("standM", "stand0", "stand1", 0.5),
  mixOf("walk0m", "walk0", "walk1", 0.5), mixOf("walk1m", "walk1", "walk2", 0.5),
  mixOf("walk2m", "walk2", "walk3", 0.5), mixOf("walk3m", "walk3", "walk0", 0.5),
  mixOf("run0m", "run0", "run1", 0.5), mixOf("run1m", "run1", "run2", 0.5),
  mixOf("run2m", "run2", "run3", 0.5), mixOf("run3m", "run3", "run0", 0.5),
  mixOf("slashA", "stand0", "slash0", 0.55, { lean: -4, bob: -1 }), { name: "slash1s", from: "slash1", smear: "slash0" },
  { name: "jab1s", from: "jab1", smear: "jab0" },
  { name: "combo1s", from: "combo1", smear: "combo0" },
  mixOf("finA", "stand0", "fin0", 0.55, { bob: -2 }), { name: "fin1s", from: "fin1", smear: "fin0" },
  mixOf("heavyA", "stand0", "heavy0", 0.55, { bob: -1 }), { name: "heavy1s", from: "heavy1", smear: "heavy0" },
  { name: "jatk1s", from: "jatk1", smear: "jatk0" },
  { name: "back1s", from: "back1", smear: "back0" },
  { name: "stab1s", from: "stab1", smear: "stab0" },
  mixOf("getupM", "getup0", "getup1", 0.5), mixOf("getupN", "getup1", "stand0", 0.5),
  mixOf("landM", "land0", "stand0", 0.5),
);

// Animations for fight: frame names in order, `hit` = index of the pose that can hit.
// `each` is frames per pose where the original fixes it; fight sets attack timings from tuning.
// `times` (attacks) keeps the old 8-frame beat: the hit picture still starts where it always did.
const ANIM = {
  stand: { frames: ["stand0", "standM", "stand1", "standM"], each: 15 },
  walk: { frames: ["walk0", "walk0m", "walk1", "walk1m", "walk2", "walk2m", "walk3", "walk3m"], each: 6 },
  run: { frames: ["run0", "run0m", "run1", "run1m", "run2", "run2m", "run3", "run3m"], each: { amazon: 3.5, fighter: 4, dwarf: 2 } },
  jump: { frames: ["jump0", "jump1", "jump2"] },
  land: { frames: ["land0", "landM"], each: 3 },
  slash: { frames: ["slashA", "slash0", "slash1s", "slash1", "slash2"], times: [3, 5, 3, 5, 8], hit: 2 },
  jab: { frames: ["jab0", "jab1s", "jab1"], times: [8, 3, 5], hit: 1 },
  combo: { frames: ["combo0", "combo1s", "combo1"], times: [8, 3, 5], hit: 1 },
  finisher: { frames: ["finA", "fin0", "fin1s", "fin1", "fin2"], times: [3, 5, 3, 5, 8], hit: 2 },
  heavy: { frames: ["heavyA", "heavy0", "heavy1s", "heavy1"], times: [3, 5, 3, 5], hit: 2 },
  grab: { frames: ["grab0"] }, hold: { frames: ["hold0"] }, throw: { frames: ["throw0"] },
  jumpAttack: { frames: ["jatk0", "jatk1s", "jatk1"], times: [8, 3, 5], hit: 1 },
  dash: { frames: ["dash0"] },
  thrust: { frames: ["thrust0"] },
  downStab: { frames: ["stab0", "stab1s", "stab1", "stand0"], times: [8, 3, 5, 8], hit: 1 },
  back: { frames: { amazon: ["back1s", "back0"], fighter: ["back1s", "back0", "back1s", "jatk1"], dwarf: ["back0", "back1s"] } },
  cast: { frames: ["cast0", "cast1"] },
  hurt: { frames: ["hurt0"], each: 12 },
  knocked: { frames: ["fly0", "lie0"] },
  getUp: { frames: ["getup0", "getupM", "getup1", "getupN"], each: 5 },
  thrown: { frames: ["thrown0", "lie0"] },
  held: { frames: ["held0"] },
  mount: { frames: ["mount0"] },
  ride: { frames: ["ride0"] },
  rideAttack: { frames: ["ride1"] },
  win: { frames: ["win0"] },
  sleep: { frames: ["sleep0", "sleep1"], each: 50 },
};

// Resolve a pose for one hero: the idle grip becomes real angles, mixes are blended, smears copied.
const BYNAME = Object.fromEntries(POSES.map((p) => [p.name, p]));
const lerp = (a, b, t) => a + (b - a) * t;
function resolve(id, name) {
  const p = BYNAME[name], h = HEROES[id];
  if (p.from) return { ...resolve(id, p.from), name: p.name, smear: p.smear };
  if (p.mix) {
    const [A, B] = [resolve(id, p.mix[0]), resolve(id, p.mix[1])], t = p.mix[2];
    const leg = (a, b) => ({ a: lerp(a.a, b.a, t), bend: lerp(a.bend, b.bend, t), lift: a.lift || b.lift });
    const num = (k) => lerp(A[k] || 0, B[k] || 0, t);
    const out = { ...(t < 0.5 ? A : B), name: p.name, lean: num("lean"), bob: Math.round(num("bob")), w: num("w"),
      near: leg(A.near, B.near), far: leg(A.far, B.far),
      arm: { sw: lerp(A.arm.sw, B.arm.sw, t), bend: lerp(A.arm.bend, B.arm.bend, t) },
      farArm: { sw: lerp(A.farArm?.sw ?? -10, B.farArm?.sw ?? -10, t), bend: lerp(A.farArm?.bend ?? 10, B.farArm?.bend ?? 10, t) } };
    // never both feet off the ground in a standing picture: the foot planted in the first pose stays down
    if (!out.air && out.near.lift && out.far.lift) { if (!A.near.lift) out.near.lift = false; else out.far.lift = false; }
    for (const k of ["lean", "bob"]) if (p[k] !== undefined) out[k] = (out[k] || 0) + p[k];
    return out;
  }
  if (p.arm === IDLE) return { ...p, arm: { sw: h.idle.sw + (p.armOff || 0), bend: h.idle.bend }, w: h.idle.w + (p.armOff || 0) };
  return p;
}

// ---------- drawing ----------
function draw(id, pose) {
  const h = HEROES[id], b = h.build, C = h.colors;
  const names = Object.keys(C).filter((n) => !C[n].startsWith("="));
  const real = (n) => (C[n]?.startsWith("=") ? C[n].slice(1) : n);
  const idx = (n) => names.indexOf(real(n)) + 1;
  let px = new Pix(W, H);
  const P = (m, n, s = n + "S", l = n + "L") => px.paint(m, idx(n), C[s] ? idx(s) : idx(n), C[l] ? idx(l) : idx(n));
  const near = (m, n = "skin") => px.paint(m, idx(n), idx(n + "S"), C[n + "L"] ? idx(n + "L") : idx(n), idx("skinS"));
  const far = (m) => px.paint(m, idx("skinS"), idx("skinD"), idx("skin"));
  const shadeAll = (m, c) => { for (const k of m) { const [x, y] = k.split(",").map(Number); px.set(x, y, c); } };

  const hipX = FOOT.x, hipY = FOOT.y - b.hipH - (pose.bob || 0) - (pose.air ? 8 : 0);
  // the upper body leans round the hips
  const lean = (pose.lean || 0) * D;
  const U = (x, y) => { const dx = x - hipX, dy = y - hipY; return [hipX + dx * Math.cos(lean) - dy * Math.sin(lean), hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };

  // ---- legs ----
  const bootH = 6, groundY = FOOT.y - bootH + 2;
  const drawLeg = (side, ox, dark) => {
    const { a, bend, lift } = pose[side];
    const kx = hipX + ox + Math.sin(a * D) * b.thigh, ky = hipY + Math.cos(a * D) * b.thigh;
    const sa = a - bend;
    const ax = kx + Math.sin(sa * D) * b.shin;
    let ay = ky + Math.cos(sa * D) * b.shin;
    if (!pose.air) ay = lift ? Math.min(ay, groundY - 3) : groundY;
    const thigh = limb(hipX + ox, hipY, kx, ky, b.limbW, b.limbW - 0.5);
    const shin = limb(kx, ky, ax, ay, b.limbW - 0.5, b.limbW - 1);
    // calf: a bulge on the back of the upper shin
    const cx = kx + (ax - kx) * 0.35, cy = ky + (ay - ky) * 0.35, sl = Math.hypot(ax - kx, ay - ky) || 1;
    ellipse(cx - ((ay - ky) / sl) * 1.2, cy + ((ax - kx) / sl) * 0.4, b.limbW / 2 + 0.3, 2.2, shin);
    if (dark) { far(thigh); far(shin); } else {
      near(thigh); near(shin);
      // thigh muscle light down the front, a shade line where the calf meets the shin
      const tl = Math.hypot(kx - hipX - ox, ky - hipY) || 1, nx2 = (ky - hipY) / tl, ny2 = -(kx - hipX - ox) / tl;
      for (let t = 0.2; t < 0.8; t += 0.12) px.set(hipX + ox + (kx - hipX - ox) * t + nx2 * 1.2, hipY + (ky - hipY) * t + ny2 * 1.2, idx("skinL"));
      px.set(cx - ((ay - ky) / sl) * 0.2, cy + 2, idx("skinS"));
    }
    px.set(kx + 1, ky, idx(dark ? "skin" : "skinL"));
    px.set(kx + 1, ky + 1, idx("skinS"));
    // boot: shaft + foot, toe forward, strap, sole, cuff
    const x0 = Math.round(ax - b.limbW / 2), sw = Math.round(b.limbW) + 1, by = Math.round(ay);
    const boot = rect(x0, by - 2, sw, bootH - 1);
    rect(x0, by + bootH - 4, sw + 3, 3, boot);
    P(boot, "boot");
    for (let x = x0; x < x0 + sw; x++) px.set(x, by + 1, idx("bootS"));
    for (let x = x0; x < x0 + sw + 3; x++) px.set(x, by + bootH - 2, idx("bootS"));
    px.set(x0 + sw + 1, by + bootH - 4, idx(C.fur ? "fur" : "steel"));
    if (!dark) { for (let y = by - 1; y < by + bootH - 4; y += 2) px.set(x0 + sw - 2, y, idx("bootS")); px.set(x0 + 1, by + 2, idx("boot")); }
    if (C.fur) P(rect(x0 - 1, by - 3, sw + 1, 2), "fur");
    if (dark && real("bootS") !== "line") shadeAll(boot, idx("bootS"));
  };

  // ---- upper body frame ----
  const chestY = hipY - (id === "cretched" ? 16 : 17);
  const shoulderY = chestY + 2;
  const [nsx, nsy] = U(hipX + 2, shoulderY), [fsx, fsy] = U(hipX - (id === "cretched" ? 6 : 4), shoulderY);
  const nearSh = { x: nsx, y: nsy }, farSh = { x: fsx, y: fsy };
  const armAt = (sh, sw, bend) => {
    const ex = sh.x + Math.sin(sw * D) * b.arm[0], ey = sh.y + Math.cos(sw * D) * b.arm[0];
    const fa = sw + bend;
    return { ex, ey, hx: ex + Math.sin(fa * D) * b.arm[1], hy: ey + Math.cos(fa * D) * b.arm[1] };
  };
  // two-bone reach for the far hand onto the axe haft
  const reach = (sh, tx, ty) => {
    const [l1, l2] = b.arm, dx = tx - sh.x, dy = ty - sh.y, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
    const base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const e = base + k; // elbow bends down/back
    const ex = sh.x + Math.cos(e) * l1, ey = sh.y + Math.sin(e) * l1;
    const f = Math.atan2(ty - ey, tx - ex);
    return { ex, ey, hx: ex + Math.cos(f) * l2, hy: ey + Math.sin(f) * l2 };
  };
  const drawArm = (A, sh, isFar) => {
    const paint = isFar ? far : near;
    const upper = limb(sh.x, sh.y, A.ex, A.ey, b.armW + 0.5, b.armW);
    ellipse((sh.x + A.ex) / 2 + 0.8, (sh.y + A.ey) / 2, b.armW / 2 + 0.3, b.armW / 2 + 0.6, upper);
    paint(upper);
    if (!isFar) { px.set((sh.x + A.ex) / 2 + 0.6, (sh.y + A.ey) / 2 - 0.6, idx("skinL")); px.set((sh.x + A.ex) / 2 + 1.2, (sh.y + A.ey) / 2 + 0.4, idx("skinL")); }
    paint(limb(A.ex, A.ey, A.hx, A.hy, b.armW, b.armW - 0.4));
    if (!isFar) px.set(A.ex + 0.5, A.ey, idx("skinS"));
    paint(ellipse(A.hx, A.hy, 1.8, 1.6));
    px.set(A.hx + 1, A.hy - 1, idx(isFar ? "skin" : "skinL"));
  };

  // the near arm and weapon angle
  const arm = pose.arm === IDLE ? { sw: h.idle.sw + (pose.armOff || 0), bend: h.idle.bend } : pose.arm;
  const wAng = pose.arm === IDLE ? h.idle.w + (pose.armOff || 0) : pose.w;
  const nearA = armAt(nearSh, arm.sw, arm.bend);
  const wd = [Math.sin(wAng * D), -Math.cos(wAng * D)];
  const weaponBehind = wd[0] < -0.35;
  // far hand: on the haft for the two-handed axe, else free
  const two = h.weapon.two && !pose.farFree;
  const fa = pose.farArm || { sw: -10 };
  const farA = two ? reach(farSh, nearA.hx - wd[0] * 6, nearA.hy - wd[1] * 6) : armAt(farSh, fa.sw, fa.bend ?? 10);

  const drawWeapon = () => {
    const gx = nearA.hx, gy = nearA.hy, [dx, dy] = wd, nx = -dy, ny = dx;
    if (h.weapon.kind === "sword") {
      const { len, w } = h.weapon;
      const blade = limb(gx + dx * 2, gy + dy * 2, gx + dx * len, gy + dy * len, w, Math.max(1, w - 1));
      px.paint(blade, idx("steel"), idx("steelS"), idx("steel"));
      if (h.weapon.shine) for (let t = 5; t < len - 3; t++) px.set(gx + dx * t + 0.4, gy + dy * t - 0.4, idx(h.weapon.shine));
      else for (let t = 4; t < len - 4; t += 1) px.set(gx + dx * t, gy + dy * t, idx("steelS"));
      if (pose.smear) { const tx = gx + dx * (len - 2), ty = gy + dy * (len - 2); px.set(tx + nx, ty + ny, idx(h.weapon.shine || "steel")); }
      px.paint(limb(gx + dx * 2 + nx * 3, gy + dy * 2 + ny * 3, gx + dx * 2 - nx * 3, gy + dy * 2 - ny * 3, 1.6), idx("boot"), idx("bootS"), idx("boot"));
      px.set(gx - dx * 2, gy - dy * 2, idx("steel"));
    } else {
      // big double-bladed axe: haft below and above the hand, head at the top
      const tx = gx + dx * 14, ty = gy + dy * 14;
      P(limb(gx - dx * 8, gy - dy * 8, tx + dx * 2, ty + dy * 2, 2), "boot");
      const Q = (u, v) => [tx + dx * u + nx * v, ty + dy * u + ny * v];
      for (const s of [1, -1]) {
        P(poly([[-3, 1], [-5, 5], [-4, 7], [3, 7], [5, 5], [3, 1]].map(([u, v]) => Q(u, v * s))), "steel");
        for (let u = -3; u <= 3; u++) { const [ex, ey] = Q(u, 7 * s); px.set(ex, ey, idx("horn")); }
      }
      const [cx, cy] = Q(0, 0); px.set(cx, cy, idx("helmS"));
    }
  };

  // ---- paint, back to front ----
  if (weaponBehind) drawWeapon();
  drawArm(farA, farSh, true);
  if (id === "joe") { // cape hangs behind
    // flow: how far the cape streams back (more when moving, lunging or in the air)
    const n = pose.name || "";
    const flow = n.startsWith("run") ? 9 : n.startsWith("walk") ? 3 + (n.length % 2) * 2 : pose.air ? 7 : Math.max(0, (pose.lean || 0) * 0.35) + (pose.smear ? 5 : 1);
    const wave = (n.charCodeAt(n.length - 1) % 3) - 1;
    const pts = [[hipX - 5, shoulderY - 2], [hipX + 1, shoulderY - 2], [hipX - 2, hipY + 2], [hipX - 4, hipY + 7 - flow * 0.5],
      [hipX - 8 - flow * 0.8, hipY + 6 - flow * 0.9 + wave], [hipX - 11 - flow * 1.3, hipY + 3 - flow * 1.2], [hipX - 8 - flow * 0.6, hipY - 4 - flow * 0.5]].map(([x, y]) => U(x, y));
    P(poly(pts), "cape");
    // folds
    for (const f of [0, 1]) for (let t = 0.2; t < 0.95; t += 0.05) { const [x, y] = U(hipX - 4 - f * 3 - t * (2 + flow * (0.6 + f * 0.5)), shoulderY + 2 + t * (hipY + 4 - shoulderY - flow * (0.4 + f * 0.4))); px.set(x, y, idx("capeS")); }
  }
  drawLeg("far", -2, true);
  drawLeg("near", 1, false);

  const half = b.chest / 2;
  const torsoBand = (m) => px.paintBand(m, { base: idx("skin"), shade: idx("skinS"), light: idx("skinL"), band: 2 });
  torsoBand(poly([
    [hipX - half - 1, chestY + 1], [hipX - half + 2, chestY - 1], [hipX + half - 2, chestY - 1], [hipX + half + 1, chestY + 2],
    [hipX + half, chestY + 7], [hipX + b.waist / 2, hipY], [hipX - b.waist / 2 - 1, hipY], [hipX - half, chestY + 8],
  ].map(([x, y]) => U(x, y))));
  P(ellipse(nearSh.x + 1, nearSh.y + 1, 2.6, 2.6), "skin");
  const T = (x, y, n) => { const [ux, uy] = U(x, y); px.set(ux, uy, idx(n)); };
  const pecY = chestY + (id === "cretched" ? 5 : 6);
  // collarbone
  for (let x = hipX - 1; x <= hipX + 2; x++) T(x, chestY + 1, "skinS");
  // pecs: lit mass on top, a shadow band under the curve
  const pc = hipX + half / 2 - 1;
  for (let x = hipX - 3; x <= hipX + half - 1; x++) {
    const y = pecY + Math.round(((x - pc) * (x - pc)) / 16);
    T(x, y, "skinS"); if (x > hipX - 2) T(x, y + 1, "skinS");
    if (x >= pc - 1 && x <= pc + 2) { T(x, y - 3, "skinL"); if (x > pc - 1 && x < pc + 2) T(x, y - 2, "skinL"); }
  }
  if (id !== "cretched") {
    // abs: a centre groove, three pairs of blocks lit on the front, navel
    for (let y = pecY + 3; y < hipY - 2; y++) T(hipX + 2, y, "skinS");
    for (let y = pecY + 4; y < hipY - 3; y += 3) {
      T(hipX, y, "skinS"); T(hipX + 1, y, "skinS"); T(hipX + 3, y, "skinS"); T(hipX + 4, y, "skinS");
      T(hipX + 4, y - 1, "skinL"); T(hipX + 5, y - 1, "skinL");
    }
    T(hipX + 2, hipY - 3, "skinD");
  } else {
    // the dwarf's barrel belly: one round highlight and a shadow under it
    for (const [dx, dy] of [[3, 0], [4, 0], [3, 1], [4, 1], [5, 1]]) T(hipX + dx, pecY + 4 + dy, "skinL");
    for (let x = hipX - 2; x <= hipX + 5; x++) T(x, hipY - 3, "skinS");
  }
  // obliques: the side of the waist
  for (let y = pecY + 2; y < hipY - 2; y++) T(hipX - half + 2 + Math.round((y - chestY) * 0.2), y, "skinS");

  // pants (they move with the hips, not the lean)
  const pants = id === "cretched"
    ? poly([[hipX - b.waist / 2 - 2, hipY - 2], [hipX + b.waist / 2 + 1, hipY - 2], [hipX + b.waist / 2 + 2, hipY + 7], [hipX + 1, hipY + 7], [hipX, hipY + 4], [hipX - 1, hipY + 7], [hipX - b.waist / 2 - 2, hipY + 7]])
    : poly([[hipX - b.waist / 2 - 2, hipY - 2], [hipX + b.waist / 2 + 1, hipY - 2], [hipX + b.waist / 2 + 2, hipY + 2], [hipX + 1, hipY + 3], [hipX - b.waist / 2 - 2, hipY + 3]]);
  P(pants, "pants");
  if (id !== "cretched") for (let x = hipX - b.waist / 2 - 1; x <= hipX + b.waist / 2; x++) px.set(x, hipY - 1, idx("pantsS"));
  px.set(hipX + 1, hipY + 1, idx("pantsS")); px.set(hipX, hipY + 2, idx("pantsS"));
  const belt = () => P(rect(hipX - b.waist / 2 - 2, hipY - 3, b.waist + 4, 2), "boot");
  if (id === "mike") {
    P(limb(...U(hipX - 3, chestY + 1), ...U(hipX + 5, hipY - 3), 2), "boot");
    belt(); px.set(hipX + 2, hipY - 3, idx("steel"));
  }
  if (id === "joe") {
    belt();
    const [cx, cy] = U(hipX - 1, chestY); P(rect(cx - 3, cy - 1, 7, 2), "cape"); px.set(cx + 3, cy - 1, idx("steel"));
  }
  if (id === "cretched") {
    P(limb(...U(hipX - 6, chestY), ...U(hipX + 6, hipY - 2), 4.5), "sash");
    P(ellipse(hipX + 6, hipY - 1, 2.2, 2), "sash");
    P(limb(hipX + 6, hipY, hipX + 8, hipY + 6, 2, 1.6), "sash");
    belt();
  }

  // raised arms go behind the head so the face stays clear
  const raised = arm.sw >= 135;
  const front = () => { if (!weaponBehind) drawWeapon(); drawArm(nearA, nearSh); if (two) drawArm(farA, farSh, false); };
  if (raised) front();

  // ---- head (faces from the owner's headshots) ----
  const [rx, ry] = b.headR;
  const [hcx, hcy] = U(hipX + 3, chestY - b.neck - ry - (id === "cretched" ? 0 : 1)).map(Math.round);
  const [nkx, nky] = U(hipX + 3, chestY - b.neck - 2);
  P(rect(nkx - 3, nky, 5, b.neck + 3), "skin");
  px.paint(ellipse(hcx, hcy, rx, ry), idx("skin"), idx("skinS"), idx("skinL"), idx("skinS"));
  const S = (x, y, n) => px.set(hcx + x, hcy + y, idx(n));
  const row = (x1, x2, y, n) => { for (let x = x1; x <= x2; x++) S(x, y, n); };
  S(-2, 0, "skinS"); S(-2, 1, "skinS"); S(-1, 1, "skinS");
  S(6, 0, "skin"); S(6, 1, "skinS"); S(5, 2, "skinS");
  if (id === "mike") {
    row(-1, 0, 1, "beardS"); row(-1, 0, 2, "beardS"); row(1, 2, 2, "beard"); row(3, 6, 2, "beard");
    row(-1, 6, 3, "beard"); row(-1, 5, 4, "beard"); row(0, 4, 5, "beardS"); row(1, 3, 6, "beardS");
    S(4, 3, "skinD"); S(5, 3, "skinD"); S(2, 1, "skinL"); S(1, 4, "beardS"); S(3, 4, "beardS");
    row(-1, 5, -1, "glass"); S(1, 0, "glass"); S(4, 0, "glass"); S(5, 0, "glass"); S(2, 0, "skinL"); S(3, 0, "line"); S(6, -1, "glass");
    const cap = ellipse(hcx, hcy - 3, rx + 0.6, 4);
    for (const k of [...cap]) if (+k.split(",")[1] > hcy - 2) cap.delete(k);
    P(cap, "cap");
    P(rect(hcx + 1, hcy - 5, 4, 2), "logo");
    P(rect(hcx + 3, hcy - 2, 6, 1), "cap", "capS", "cap");
    S(9, -1, "capS"); row(3, 8, -1, "capS");
    row(3, 5, -1, "glass");
  }
  if (id === "joe") {
    const hair = ellipse(hcx - 1, hcy - 3, rx, 3.2);
    rect(hcx - rx, hcy - 2, 3, 4, hair);
    for (const k of [...hair]) { const [x, y] = k.split(",").map(Number); if (x > hcx + 2 && y > hcy - 5) hair.delete(k); }
    P(hair, "hair");
    for (const [x, y] of [[-3, -3], [-1, -4], [1, -5], [-4, -1], [0, -3], [-2, -2]]) S(x, y, "hairS");
    S(-1, 1, "hairS"); S(-1, 0, "hair");
    row(3, 5, -2, "hairS"); S(3, -1, "skinL"); if (pose.asleep) { S(4, -1, "line"); S(5, -1, "line"); } else { S(4, -1, "eye"); S(5, -1, "line"); } S(4, 0, "skinS");
    row(3, 6, 2, "beard"); S(4, 3, "skinD"); S(5, 3, "beard"); row(0, 5, 4, "beard"); row(1, 4, 5, "beardS"); row(2, 3, 6, "beardS"); S(-1, 2, "beardS"); S(-1, 3, "beardS"); S(0, 3, "beard"); S(3, 1, "skinL");
  }
  if (id === "cretched") {
    const B = [[-1, 1, 0], [-1, 2, 1], [-1, 3, 6], [-1, 4, 6], [0, 5, 6], [0, 6, 5], [1, 7, 4]];
    for (const [x1, y, x2] of B) row(x1, x2, y, "beard");
    row(3, 6, 2, "beard"); S(4, 3, "skinD"); S(5, 3, "skinD");
    row(1, 4, 7, "beardS"); row(0, 5, 6, "beardS"); S(-1, 4, "beardS"); S(-1, 3, "beardS");
    S(6, 2, "beardL"); S(6, 4, "beardL"); S(5, 5, "beardL"); S(2, 4, "beardL"); S(0, 3, "beardL"); S(2, 1, "skinL");
    row(-1, 5, 0, "glass"); S(1, 1, "glass"); S(5, 1, "glass"); S(3, 1, "line"); S(4, 1, "skinL");
    const helm = ellipse(hcx, hcy - 3, rx + 0.6, 5);
    for (const k of [...helm]) if (+k.split(",")[1] > hcy - 3) helm.delete(k);
    P(helm, "helm");
    P(rect(hcx - rx - 1, hcy - 3, rx * 2 + 3, 2), "helm", "helmS", "helm");
    S(1, -6, "helmS"); S(1, -5, "helmS"); S(1, -7, "helmS");
    P(poly([[hcx - 4, hcy - 6], [hcx - 7, hcy - 8], [hcx - 9, hcy - 14], [hcx - 6, hcy - 11], [hcx - 3, hcy - 9]]), "horn");
    P(poly([[hcx + 4, hcy - 7], [hcx + 7, hcy - 9], [hcx + 8, hcy - 14], [hcx + 9, hcy - 9], [hcx + 6, hcy - 5]]), "horn");
  }

  // ---- near arm and weapon in front ----
  if (!raised) front();

  // ---- turn the whole figure (falls, throws) ----
  if (pose.rot) {
    px = px.rotate(pose.rot, hipX, hipY - 8);
    if (pose.place === "ground") { const bb = px.bounds(); px = px.shift(0, FOOT.y - bb.y1); }
  }
  // nothing goes below the ground in standing frames (a blade striking the floor stops there)
  if (!pose.air) for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
  px.outline(idx("line"));
  if (pose.smear) smear(px, id, pose, idx);
  return { px, names };
}

// A motion trail behind the blade: the tip's path from the pose it came from, solid near the blade and
// broken up further back. Only on clear pixels, so it never covers the hero.
function smear(px, id, pose, idx) {
  const h = HEROES[id], b = h.build, from = resolve(id, pose.smear);
  const len = h.weapon.kind === "sword" ? h.weapon.len : 19;
  const tip = (p) => {
    const hipX = FOOT.x, hipY = FOOT.y - b.hipH - (p.bob || 0) - (p.air ? 8 : 0), lean = (p.lean || 0) * D;
    const chestY = hipY - (id === "cretched" ? 16 : 17);
    const dx0 = 2, dy0 = chestY + 2 - hipY;
    const sx = hipX + dx0 * Math.cos(lean) - dy0 * Math.sin(lean), sy = hipY + dx0 * Math.sin(lean) + dy0 * Math.cos(lean);
    const ex = sx + Math.sin(p.arm.sw * D) * b.arm[0], ey = sy + Math.cos(p.arm.sw * D) * b.arm[0];
    const hx = ex + Math.sin((p.arm.sw + p.arm.bend) * D) * b.arm[1], hy = ey + Math.cos((p.arm.sw + p.arm.bend) * D) * b.arm[1];
    return { hx, hy, w: p.w };
  };
  const A = tip(from), B = tip(pose);
  let dw = B.w - A.w; if (Math.abs(dw) < 20) dw = dw < 0 ? -40 : 40;
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = (B.w - dw) + dw * t, hx = lerp(A.hx, B.hx, t), hy = lerp(A.hy, B.hy, t);
    const dx = Math.sin(w * D), dy = -Math.cos(w * D);
    const inner = len * (0.55 - 0.15 * t), outer = len + 1;
    for (let u = inner; u <= outer; u += 0.5) {
      const x = Math.round(hx + dx * u), y = Math.round(hy + dy * u);
      if (px.get(x, y) || (!pose.air && y > FOOT.y)) continue;
      const edge = u > outer - 2;
      if (t < 0.45 && (x + y) % 2) continue; // broken up at the old end
      px.set(x, y, idx(edge || t > 0.8 ? "steel" : "steelS"));
    }
  }
}

// ---------- pack: crop to the drawn area, run-length rows ----------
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

// ---------- build ----------
const out = {}, sheets = [];
for (const id of Object.keys(HEROES)) {
  const frames = {}, packed = {};
  let names;
  for (const p0 of POSES) {
    const pose = resolve(id, p0.name);
    const r = draw(id, pose);
    names = r.names;
    frames[pose.name] = r.px;
    packed[pose.name] = { ...pack(r.px), ground: !pose.air || pose.place === "ground" };
  }
  out[id] = { role: HEROES[id].role, palette: names.map((n) => HEROES[id].colors[n]), frames: packed };
  sheets.push({ id, frames, palette: out[id].palette });
}

mkdirSync("game/art", { recursive: true });
mkdirSync("docs/art", { recursive: true });
writeFileSync("game/art/heroes.js",
  `// Hero sprites, drawn in code by tools/art/heroes.mjs: don't edit by hand, run the tool.\n` +
  `// Frames are ${W}x${H}, facing right, feet on FOOT in ground frames. Each frame is cropped: x, y, w and\n` +
  `// rows; rows are run-length ("12." = twelve clear, "3B" = three of palette[1]); "." clear, A = palette[0].\n` +
  `export const SIZE = { w: ${W}, h: ${H} };\nexport const FOOT = ${JSON.stringify(FOOT)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const HEROES = ${JSON.stringify(out)};\n`);

// pose sheets: one per hero, 4x, eight to a row; and the stand + walk sheet at 5x
function sheet(file, list, palette, Z, cols) {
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
for (const s of sheets) sheet(`docs/art/heroes-${s.id}.png`, Object.values(s.frames), s.palette, 3, 8);
console.log(`wrote game/art/heroes.js (${POSES.length} poses each) and docs/art/heroes-<id>.png`);
