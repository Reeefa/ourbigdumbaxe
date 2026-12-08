// Terrain: high ground, steps, drop edges, pits, water and walls (research: terrain.md).
// Plain data in the stage (game/data/stages.js `terrain`), separate from the art, so it survives the
// background redesign. Numbers from tuning.terrain.
//
// Pieces are floor-space parallelograms: depth from z[0] to z[1], and at depth z the piece covers
// x[0] + skew·(z - z[0]) up to x[1] + skew·(z - z[0]) (skew 0 = a plain box).
//   platforms: [{ x: [x1, x2], z: [z1, z2], skew, h, walkUp }]   raised floor h px up (h 0 = a bridge over a
//              hole); walkUp: stairs, no wall round it, so a body walks straight up onto it (the original's
//              code snaps a body up to any higher floor where no wall stops it; every other raised area is a jump)
//   holes:     [{ x, z, skew, kind: "pit" | "water" }]     feet over one on the ground = falls in
//   walls:     [{ x, z, skew }]                             never walked or flown into
// Platforms win over holes (a bridge over water), walls win over both.
//
// Bodies keep `y` as the height above the floor they're over and `gy` as that floor's height, so every
// "landed when y <= 0" rule still works. Drawn and hit at gy + y. settle() runs once a frame after
// everyone has moved: it blocks walls and high ground, steps up low steps, and starts drops and falls.

import { tuning } from "../tuning.js";
import { respawn, award } from "./run.js";
import { endOf } from "./combat.js";

const TR = () => tuning.terrain;

const inside = (p, x, z) => {
  if (z < p.z[0] || z > p.z[1]) return false; // depth end included, so a hole reaching the street's edge has no gap
  const s = (p.skew ?? 0) * (z - p.z[0]);
  return x >= p.x[0] + s && x < p.x[1] + s;
};

// What's under (x, z): { h, hole, wall, walkUp }. h is the floor height (0 off every platform).
export function groundAt(terrain, x, z) {
  if (!terrain) return { h: 0, hole: null, wall: false };
  if ((terrain.walls ?? []).some((p) => inside(p, x, z))) return { h: Infinity, hole: null, wall: true };
  let top = null;
  for (const p of terrain.platforms ?? []) if (inside(p, x, z) && (top === null || p.h > top.h)) top = p;
  if (top !== null) return { h: top.h, hole: null, wall: false, walkUp: !!top.walkUp };
  const hole = (terrain.holes ?? []).find((p) => inside(p, x, z));
  return { h: 0, hole: hole ? hole.kind ?? "pit" : null, wall: false };
}

// Absolute height of a body's feet.
export const feet = (a) => (a.gy ?? 0) + (a.y ?? 0);

// States whose own step moves the body up and down (everything else is dropped by settle()).
function ownsAir(a) {
  switch (a.state) {
    case "knocked": case "thrown": case "jump": case "bounce": case "pit": return true;
    case "dash": return a.kind === "hero" || !!a.move?.leaping || a.move?.phase === "air";
    case "back": return a.y > 0 || a.vy !== 0;
    case "hop": return a.y > 0 || a.vy > 0;
    default: return false;
  }
}

const BODIES = new Set(["hero", "enemy", "beast", "pickup"]);

// Where everyone was at the start of the frame (stepWorld calls this first).
export function snapshot(w) {
  if (!w.terrain) return null;
  const at = new Map();
  for (const a of w.actors) if (BODIES.has(a.kind)) at.set(a.id, [a.x, a.z, a.y > 0 || ownsAir(a)]);
  return at;
}

// Can a body with its feet at height f stand at (x, z)? A hole's edge stops anyone on its own feet
// (original: no per-type flag); only bodies in the air (knocked, thrown, jumping, dashing) go in.
// `air`: the body was in the air at the start of the frame (it may have landed during its own step).
function canStand(w, a, x, z, f, air = false) {
  const g = groundAt(w.terrain, x, z);
  if (g.wall) return false;
  if (g.hole && !air && !(a.y > 0) && !ownsAir(a)) return false;
  const tol = a.y > 0 ? 0 : g.walkUp ? Infinity : TR().stepUp; // in the air: only over the top; stairs: walk up
  return g.h <= f + tol;
}

// One frame of terrain for everyone, after they've all moved.
export function settle(w, before) {
  if (!w.terrain || !before) {
    // Flat ground: still bring down anyone left in the air by a cut-short move (a flinch mid-dash).
    for (const a of w.actors) {
      if ((a.kind === "hero" || a.kind === "enemy") && !a.gone && a.y > 0 && !ownsAir(a)
        && !["held", "mount", "out", "rideAttack"].includes(a.state) && !a.riding) drop(a);
    }
    return;
  }
  for (const a of w.actors) {
    if (!BODIES.has(a.kind) || a.gone || !before.has(a.id)) continue;
    if (a.kind === "beast" && a.riderId) continue;          // follows its rider (below)
    if (["held", "pit", "mount", "out", "dead", "flash"].includes(a.state)) continue;
    settleOne(w, a, before.get(a.id));
  }
  for (const b of w.actors) {
    if (b.kind !== "beast" || !b.riderId) continue;
    const r = w.actors.find((a) => a.id === b.riderId);
    if (r) { b.gy = r.gy ?? 0; if (r.state === "pit" && b.state !== "pit") startPit(w, b); }
  }
}

function settleOne(w, a, [px, pz, air]) {
  const f = feet(a);
  const ok = (x, z) => canStand(w, a, x, z, f, air);
  // Blocked: try keeping the sideways move, then the depth move, else stay put.
  // Knocked and thrown bodies lose their speed against a face and slide down it; a jump keeps going.
  // Put somewhere it can't be (spawned or set down inside raised ground): onto the top, not stuck.
  if (!ok(a.x, a.z) && !ok(px, pz) && !groundAt(w.terrain, a.x, a.z).wall) {
    a.gy = groundAt(w.terrain, a.x, a.z).h; a.y = 0;
    return;
  }
  if (!ok(a.x, a.z)) {
    const stop = ["knocked", "thrown", "bounce"].includes(a.state);
    if (ok(a.x, pz)) { a.z = pz; if (stop) a.vz = 0; }
    else if (ok(px, a.z)) { a.x = px; if (stop) a.vx = 0; climb(w, a, px); }
    else { a.x = px; a.z = pz; if (stop) { a.vx = 0; a.vz = 0; } }
  }
  const g = groundAt(w.terrain, a.x, a.z);
  if (!g.hole) {
    a.gy = g.h; a.y = Math.max(0, f - g.h);             // up a step, onto a top, or off an edge
  }
  // Over a hole on the ground: in.
  if (g.hole && a.y <= 0) { startPit(w, a, g.hole); return; }
  // Safe ground to come back to: not right on the lip of a hole.
  if (!g.hole && a.y <= 0 && a.kind !== "pickup" && clearOfHoles(w, a.x, a.z)) a.safe = { x: a.x, z: a.z, gy: a.gy };
  if (a.y > 0 && !ownsAir(a) && a.kind !== "pickup") drop(a);
}

// An enemy walking into a face it can't step up: it jumps up (tuning.terrain.enemyJump), then waits.
function climb(w, a, px) {
  const J = TR().enemyJump, dir = Math.sign(a.facing || 1);
  // A charge that runs into a face ends there.
  if (a.kind === "enemy" && (a.state === "rush" || (a.state === "dash" && !a.move?.leaping && a.move?.phase !== "air"))) {
    a.state = "stand"; a.t = 0; a.move = null; return;
  }
  if (a.kind !== "enemy" || a.y > 0 || a.state !== "walk" || (a.jumpWait ?? 0) > 0 || a.riding) return;
  if (groundAt(w.terrain, px + dir * 6, a.z).wall) return;
  a.state = "jump"; a.t = 0; a.move = null;
  a.vy = J.up; a.vx = dir * J.sideways * 0.75; a.vz = 0; a.jumpWait = J.wait;
}

// Off an edge without a jump of its own: a hero falls as from a standing jump (no steering, keeps its
// way); anyone else drops straight down at the same gravity, still doing what it was doing.
function drop(a) {
  const H = tuning.hero;
  if (a.kind === "hero" && ["stand", "walk", "run"].includes(a.state) && !a.riding) {
    a.state = "jump"; a.t = 1; a.vy = 0; a.runJump = true; a.move = null;
    return;
  }
  a.dropV = Math.max((a.dropV ?? 0) - H.gravity, -H.maxFall);
  a.y += a.dropV;
  if (a.y <= 0) { a.y = 0; a.dropV = 0; }
}

// Where a hero who fell out comes back (original): screen x comeBackX, 8 px further left while that column
// has no floor, standing in the middle of the longest run of floor (no hole, no wall) down that column.
function comeBackSpot(w, a) {
  const b = w.bounds ?? { zMin: 0, zMax: 72 }, cx = w.camera?.x ?? 0;
  for (let x = cx + TR().comeBackX; x >= cx; x -= 8) {
    let best = null, run = null;
    for (let z = Math.ceil(b.zMin); z <= b.zMax; z++) {
      const g = groundAt(w.terrain, x, z), ok = !g.hole && !g.wall;
      if (ok && run && g.h === run.h) run.z2 = z;
      else run = ok ? { z1: z, z2: z, h: g.h } : null;
      if (run && (!best || run.z2 - run.z1 > best.z2 - best.z1)) best = { ...run };
    }
    if (best) return { x, z: Math.round((best.z1 + best.z2) / 2), gy: best.h };
  }
  return a.safe ?? { x: a.x, z: a.z, gy: 0 };
}

const clearOfHoles = (w, x, z) => [[-20, 0], [20, 0], [0, -12], [0, 12]].every(([dx, dz]) => !groundAt(w.terrain, x + dx, z + dz).hole);

// The closest spot sideways that isn't a hole or a wall (for bodies that never stood anywhere safe).
function nearestGround(w, x, z) {
  for (let d = 4; d <= 640; d += 4) for (const nx of [x - d, x + d]) {
    const g = groundAt(w.terrain, nx, z);
    if (!g.hole && !g.wall) return { x: nx, z, gy: g.h };
  }
  return null;
}

// Into a pit or the water: out of control, sinks out of sight, then whatever falling in means for it.
export function startPit(w, a, kind = "pit") {
  a.fell = kind; // stays set (sfx.js: fall or splash sound)
  // Locals are never killed: back on the lip of the pit or the water's edge, lying still, then fading out.
  if (a.kind === "enemy" && a.group === "local") {
    const s = a.safe ?? nearestGround(w, a.x, a.z);
    if (s) { a.x = s.x; a.z = s.z; a.gy = s.gy; }
    a.heldBy = null; endOf(a); return;
  }
  if (a.riding) {
    const b = w.actors.find((x) => x.id === a.riding);
    a.riding = null;
    if (b) { b.riderId = null; startPit(w, b, kind); }
  }
  a.state = "pit"; a.t = 0; a.pit = kind; a.move = null; a.heldBy = null;
  a.vx = a.vz = 0; a.vy = 0; a.y = Math.min(a.y, 0);
}

// One frame in the pit. Returns true while it lasts (hero and enemy steps treat it as a reaction).
// Falls at plain gravity for pitFrames (out of sight), then: an enemy is gone at once; a hero stays hidden
// (a.fellOut) for pitHidden frames, loses a life and comes back mid-floor at screen x comeBackX.
export function stepPit(w, a) {
  const T = TR();
  if (a.t < T.pitFrames) {
    a.vy = Math.max(a.vy - tuning.hero.gravity, -tuning.hero.maxFall);
    a.y += a.vy;
  }
  if (++a.t < T.pitFrames) return true;
  if (a.kind === "hero") {
    a.fellOut = true;
    if (a.t === T.pitFrames) { a.health = 0; a.deaths++; }
    if (a.t < T.pitFrames + T.pitHidden) return true;
    a.lives--; a.fellOut = false;
    if (a.lives > 0) {
      const s = comeBackSpot(w, a);
      a.x = s.x; a.z = s.z; a.gy = s.gy;
      respawn(a);
    } else {
      const s = a.safe ?? nearestGround(w, a.x, a.z) ?? { x: a.x, z: a.z, gy: 0 };
      Object.assign(a, { x: s.x, z: s.z, gy: s.gy, state: "out", t: 0, y: 0, vy: 0 });
    }
    return true;
  }
  // Enemies count as beaten by whoever sent them in; locals (never killed) just flash away.
  if (a.kind === "enemy" && a.group !== "local") {
    const by = w.actors.find((x) => x.id === a.lastHitBy);
    if (by) award(w, by, a);
  }
  a.gone = true;
  return true;
}
