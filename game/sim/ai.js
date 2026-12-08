// Enemy minds: who attacks whom (two per hero, one each side), how attackers and the waiting crowd
// move, and which attack each kind picks. Numbers from tuning.enemy (research: enemies.md
// "Movement rules in full"). Works for any number of heroes. Randomness only from world.rng.

import { tuning } from "../tuning.js";
import { beaten } from "./combat.js";
import { feet } from "./terrain.js";
import { rngOf } from "../engine/rng.js";

const E = () => tuning.enemy;
const byVariant = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);

// Heroes enemies can go after: on the field and not beaten.
export const liveHeroes = (world) => world.actors.filter((a) => a.kind === "hero" && !a.gone && !beaten(a)
  && a.state !== "dead" && a.state !== "out" && !a.inPortal && a.state !== "pit");

// Enemies the planner hands out: on the field, not busy being hit or thrown, not a local who has
// stopped fighting, not riding (riders come with mounts).
const FREE = new Set(["stand", "walk", "attack", "dash", "rush"]);
const plannable = (e) => e.kind === "enemy" && !e.gone && !beaten(e) && FREE.has(e.state) && e.active !== false && !e.calm && !e.goingFor && e.type !== "thief"; // thieves keep to themselves (thief.js)

export const gap = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

// Every frame: the nearest enemies attack (up to attackersPerHero each hero, one from each side);
// everyone else waits near the hero it was listed with. Sets e.targetId and e.mode:
//   "right" / "left": attacks from that side; "lone": attacks from the side it's on; "wait".
export function plan(world) {
  const heroes = liveHeroes(world);
  const enemies = world.actors.filter(plannable);
  if (!heroes.length) { for (const e of enemies) { e.mode = "wait"; e.targetId = null; } return; }
  const pairs = [];
  for (const e of enemies) for (const h of heroes) pairs.push({ e, h, d: gap(e, h) });
  pairs.sort((a, b) => a.d - b.d || (a.e.id < b.e.id ? -1 : 1));
  const taken = new Map(heroes.map((h) => [h.id, []])), placed = new Set();
  for (const { e, h } of pairs) {
    if (placed.has(e.id) || taken.get(h.id).length >= E().attackersPerHero) continue;
    taken.get(h.id).push(e); placed.add(e.id);
  }
  for (const h of heroes) assignSides(h, taken.get(h.id));
  for (const e of enemies) {
    if (placed.has(e.id)) continue;
    let best = null;
    for (const h of heroes) if (!best || gap(e, h) < gap(e, best)) best = h;
    e.mode = "wait"; e.targetId = best.id;
  }
}

function assignSides(h, list) {
  for (const e of list) e.targetId = h.id;
  if (list.length === 1) { list[0].mode = "lone"; return; }
  if (list.length !== 2) return;
  const [a, b] = list;
  const keep = (a.mode === "right" && b.mode === "left") || (a.mode === "left" && b.mode === "right");
  if (keep && Math.abs(gap(a, h) - gap(b, h)) < E().movement.keepSidesIfDistanceGapUnder) return;
  const [r, l] = a.x - h.x >= b.x - h.x ? [a, b] : [b, a];
  r.mode = "right"; l.mode = "left";
}

// Spacing and speed for this enemy (by kind and colour variant).
// The hulk and the overlord line up a little more loosely near the screen's edges.
export function spacingOf(e, world = null) {
  const S = E().spacing[e.riding ? "riding" : e.type] ?? E().spacing.soldierA;
  let lineUp = byVariant(S.lineUp, e.variant);
  const C = world?.camera;
  if (S.lineUpAtEdge && C && (e.x - C.x < E().nearEdge || C.x + C.width - e.x < E().nearEdge)) lineUp = S.lineUpAtEdge;
  return { near: S.near, attackUnder: S.attackUnder, far: byVariant(S.far, e.variant), lineUp };
}

export function speedOf(e) {
  const W = E().walkSpeeds[e.riding ? "riding" : e.type] ?? E().walkSpeeds.soldierA;
  const [x, z] = byVariant(W, e.variant);
  return { x, z };
}

const toward = (from, to, step) => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step);

// A hero the enemies should leave alone right now: blinking after a respawn or being held.
const untouchable = (h) => h.invincible > 0 || h.state === "held";

// One frame of thinking and moving for an enemy that is free to act. Returns an attack name to start, or null.
export function think(world, e) {
  const h = world.actors.find((a) => a.id === e.targetId);
  if (!h || !e.mode) { stand(e); return null; }
  const M = E().movement;

  // Back away from a hero coming down with the running-jump thrust.
  if (h.state === "jump" && h.move?.name === "dashJumpThrust" && Math.abs(h.z - e.z) < M.backAway.fromThrustWithinDepth) {
    const v = speedOf(e).x * M.backAway.speedFactor;
    e.x += Math.sign(e.x - h.x || 1) * v; setWalk(e); return null;
  }

  // Not on the screen yet: walk on before doing anything else (no swings from off the screen).
  if (world.camera && !e.entered) {
    const C = world.camera, mid = C.x + C.width / 2, v = speedOf(e);
    e.x += Math.sign(mid - e.x) * Math.max(v.x, 1);
    e.facing = Math.sign(mid - e.x) || e.facing;
    setWalk(e); return null;
  }
  // The hulk and the overlord back away from a hero running or dash-attacking at them, face to face.
  if (E().braces.includes(e.type) && (h.state === "run" || h.state === "dash") && Math.abs(h.z - e.z) < M.backAway.fromThrustWithinDepth
    && Math.sign(e.x - h.x) === h.facing && Math.sign(h.x - e.x) === e.facing) {
    e.x += Math.sign(e.x - h.x || 1) * speedOf(e).x * M.backAway.speedFactor; setWalk(e); return null;
  }

  if (e.mode === "wait") { waitStep(world, e, h); return null; }
  if (h.invincible > 0) { stand(e); e.facing = Math.sign(h.x - e.x) || e.facing; return null; }

  // The tall soldier spins to hit a hero behind it (twice, turning, if there's one in front too).
  if (e.type === "tallSoldier" && !e.riding) { const spin = spinPick(world, e); if (spin) return spin; }

  let side = e.mode === "right" ? 1 : e.mode === "left" ? -1 : Math.sign(e.x - h.x) || 1;
  const dx = e.x - h.x, adx = Math.abs(dx), dz = h.z - e.z, adz = Math.abs(dz);
  const sp = spacingOf(e, world), v = speedOf(e);
  // Ours: a hero backed against the screen's edge is attacked from the side with room.
  if (world.camera && e.entered && !e.riding) {
    const C = world.camera, k = E().keepOnScreen;
    const room = (s) => { const t = h.x + s * sp.near; return t >= C.x + k && t <= C.x + C.width - k; };
    if (!room(side) && room(-side)) side = -side;
  }
  e.facing = Math.sign(-dx) || e.facing;

  // A hero up on high ground: get close underneath, then jump up at it (research: terrain.md).
  if (world.terrain && !e.riding && jumpUp(world, e, h, adx, adz)) return null;
  // A hero down below: head straight for it and step off the edge (the drop is harmless).
  if (world.terrain && !e.riding && h.y <= 0 && feet(e) - (h.gy ?? 0) > tuning.terrain.stepUp) {
    const v = speedOf(e);
    if (adx > 2) e.x += Math.sign(h.x - e.x) * Math.min(adx, v.x);
    if (adz > 1) e.z += Math.sign(h.z - e.z) * Math.min(adz, v.z);
    setWalk(e); return null;
  }

  if (Math.sign(dx || side) !== side) return wrongSide(world, e, h, side, v);

  // No swinging at a hero on a floor out of reach (only in the air or on the same level).
  const linedUp = adz < sp.lineUp && !(world.terrain && h.y <= 0 && Math.abs((h.gy ?? 0) - feet(e)) > tuning.terrain.stepUp);
  e.farFor = linedUp && adx >= sp.far ? (e.farFor ?? 0) + 1 : 0;
  if (linedUp && !untouchable(h)) {
    // Held at an edge it can't back off from: it swings from where it is.
    const pick = pickAttack(world, e, e.atEdge >= world.frame - 2 ? Math.max(adx, sp.near) : adx, sp);
    if (pick) return pick;
  }

  // Walk in sideways to the attack band, back off if too close; line up in depth.
  let mx = 0;
  if (adx < sp.near) mx = side * v.x;                // back off
  else if (adx >= sp.attackUnder) mx = -side * v.x;  // walk in
  if (e.type === "thrower" && adx >= sp.attackUnder && linedUp) {
    // In throwing range it holds; between swipe and throw ranges it keeps closing.
    const R = E().throwerRanges;
    if (adx >= R.throw[0] && adx <= R.throw[1]) mx = 0;
  }
  e.x += mx;
  const zStep = adx < sp.near ? v.z * M.backOffDepthSpeed : v.z;
  if (adz >= M.stopDepthUnder) e.z = toward(e.z, h.z, zStep);
  if (mx || adz >= M.stopDepthUnder) setWalk(e); else stand(e);
  return null;
}

function wrongSide(world, e, h, side, v) {
  const M = E().movement.wrongSide, dx = e.x - h.x, adx = Math.abs(dx), adz = Math.abs(h.z - e.z);
  if (adz >= M.rushIfDepthAtLeast && adx >= M.rushIfSidewaysAtLeast) {
    e.state = "rush"; e.t = 0; e.move = null; e.rushTo = h.x + side * M.rushPast; e.facing = Math.sign(e.rushTo - e.x) || e.facing;
    return null;
  }
  e.x += Math.sign(-dx || -side) * v.x;              // walk past the hero toward its side
  if (adz < M.stepOutToDepth) {
    const away = Math.sign(e.z - h.z) || (e.z > world.bounds.zMin + M.stepOutToDepth ? -1 : 1);
    e.z += away * v.z;
  }
  e.facing = Math.sign(-dx) || e.facing;
  setWalk(e);
  return null;
}

// The waiting crowd: every repickEvery frames pick a heading straight toward (or, inside keepOut, away
// from) its hero, sideways + depth adding up to `speed`.
function waitStep(world, e, h) {
  const W = E().movement.waiting;
  if (!(e.waitT > 0)) {
    const dx = h.x - e.x, dz = h.z - e.z, d = Math.abs(dx) + Math.abs(dz) || 1;
    const sign = d < W.keepOut ? -1 : 1;
    e.wv = { x: (sign * W.speed * dx) / d, z: (sign * W.speed * dz) / d };
    e.waitT = W.repickEvery;
  }
  e.waitT--;
  e.x += e.wv.x; e.z += e.wv.z;
  e.facing = Math.sign(h.x - e.x) || e.facing;
  setWalk(e);
}

// Which attack this kind starts when lined up with its hero `adx` px away (null: none now).
function pickAttack(world, e, adx, sp) {
  const R = E().throwerRanges;
  if (e.riding) return adx >= sp.near && adx < sp.attackUnder ? "beast" : null; // the beast's own attack
  switch (e.type) {
    case "thrower":
      if (adx >= R.throw[0] && adx <= R.throw[1]) return "throw";
      if (adx >= R.doubleSwipe[0] && adx <= R.doubleSwipe[1]) return "doubleSwipe";
      if (adx < R.quickSwipeUnder) return "quickSwipe";
      return null;
    case "soldierA": case "soldierB": case "tallSoldier":
      if (e.farFor >= E().farFramesBeforeDash) return "dash";
      if (adx >= sp.near && adx < sp.attackUnder) return "doubleSwing";
      return null;
    case "hulk": {
      const H = E().hulkRanges;
      if (adx < H.swing) return "closeSwing";
      if (adx < H.longSwing) return "longSwing";
      return null;
    }
    case "knight": {
      const K = E().knight, [lo, hi] = E().knightLeapRange;
      // In the leap band it rolls once for a leaping attack; out of it, the roll is forgotten.
      if (adx >= lo && adx <= hi) {
        if (e.leapRoll === undefined || e.leapRoll === null) e.leapRoll = rngOf(world)() < K.leapChance;
        if (e.leapRoll) { e.leapRoll = null; return "leap"; }
      } else e.leapRoll = null;
      if (e.farFor >= E().farFramesBeforeDash) return "dash";
      if (adx < K.attackUnder) {
        // Every other attack is the low thrust; the others are drawn from a table of 8.
        if (K.alternatesLowThrust && e.lastMove !== "lowThrust2") return (e.lastMove = "lowThrust2");
        const table = Object.entries(K.randomOf8).flatMap(([m, n]) => Array(n).fill(m));
        return (e.lastMove = rngOf(world).pick(table));
      }
      return null;
    }
    case "overlord":
      return adx < tuning.overlord.closeUnder ? "sweep" : null; // summon and cast: boss.js
    case "giant": {
      if (e.farFor >= E().farFramesBeforeDash) return "dash"; // the charge, in its stomp pose
      const h = world.actors.find((a) => a.id === e.targetId);
      if (adx < E().giantGrabRange && h && !h.riding) return "grab";
      if (adx < E().giantAttackRange) return "bigSwing";
      return null;
    }
    default:
      return null; // other kinds come with their stages
  }
}

// A hero (not blinking or held) behind the tall soldier, lined up and within reach of its back hit.
function spinPick(world, e) {
  const sp = spacingOf(e, world), T = E().tallSpin;
  const near = (h, sideWanted, reach) => {
    const ahead = (h.x - e.x) * e.facing;
    return Math.abs(h.z - e.z) < sp.lineUp && !untouchable(h) && Math.sign(ahead) === sideWanted && Math.abs(ahead) < reach;
  };
  const heroes = liveHeroes(world);
  if (!heroes.some((h) => near(h, -1, T.behindUnder))) return null;
  return heroes.some((h) => near(h, 1, T.bothSidesUnder)) ? "doubleBackHit" : "backHit";
}

function jumpUp(world, e, h, adx, adz) {
  const J = tuning.terrain.enemyJump;
  if (h.y > 0 || (h.gy ?? 0) - feet(e) <= tuning.terrain.stepUp) return false;
  if (e.jumpWait > 0 || adx > J.reach || adz > E().movement.stopDepthUnder * 2) return false;
  e.state = "jump"; e.t = 0; e.move = null;
  // Aim to come down just past the edge, a little short of the hero.
  // Time until it comes back down through the top's height, then the sideways speed to be over it by then.
  const g = tuning.hero.gravity, dh = (h.gy ?? 0) - feet(e);
  const air = (J.up + Math.sqrt(Math.max(0, J.up * J.up - 2 * g * dh))) / g, to = h.x + Math.sign(e.x - h.x) * J.landShort;
  e.vy = J.up; e.vx = Math.max(-J.sideways, Math.min(J.sideways, (to - e.x) / air)); e.vz = Math.sign(h.z - e.z) * Math.min(adz, speedOf(e).z);
  e.facing = Math.sign(h.x - e.x) || e.facing;
  e.jumpWait = J.wait;
  return true;
}

function stand(e) { if (e.state !== "stand") { e.state = "stand"; e.t = 0; } }
function setWalk(e) { if (e.state !== "walk") { e.state = "walk"; e.t = 0; } }
