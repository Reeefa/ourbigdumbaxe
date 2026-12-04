// Enemy minds: who attacks whom (two per hero, one each side), how attackers and the waiting crowd
// move, and which attack each kind picks. Numbers from tuning.enemy (research: enemies.md
// "Movement rules in full"). Works for any number of heroes. Randomness only from world.rng.

import { tuning } from "../tuning.js";
import { beaten } from "./combat.js";

const E = () => tuning.enemy;
const byVariant = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);

// Heroes enemies can go after: on the field and not beaten.
export const liveHeroes = (world) => world.actors.filter((a) => a.kind === "hero" && !a.gone && !beaten(a)
  && a.state !== "dead" && a.state !== "out");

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
export function spacingOf(e) {
  const S = E().spacing[e.riding ? "riding" : e.type] ?? E().spacing.soldierA;
  return { near: S.near, attackUnder: S.attackUnder, far: byVariant(S.far, e.variant), lineUp: byVariant(S.lineUp, e.variant) };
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
  if (e.mode === "wait") { waitStep(world, e, h); return null; }
  if (h.invincible > 0) { stand(e); e.facing = Math.sign(h.x - e.x) || e.facing; return null; }

  const side = e.mode === "right" ? 1 : e.mode === "left" ? -1 : Math.sign(e.x - h.x) || 1;
  const dx = e.x - h.x, adx = Math.abs(dx), dz = h.z - e.z, adz = Math.abs(dz);
  const sp = spacingOf(e), v = speedOf(e);
  e.facing = Math.sign(-dx) || e.facing;

  if (Math.sign(dx || side) !== side) return wrongSide(world, e, h, side, v);

  const linedUp = adz < sp.lineUp;
  e.farFor = linedUp && adx >= sp.far ? (e.farFor ?? 0) + 1 : 0;
  if (linedUp && !untouchable(h)) {
    const pick = pickAttack(world, e, adx, sp);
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
    case "soldierA": case "soldierB":
      if (e.farFor >= E().farFramesBeforeDash) return "dash";
      if (adx >= sp.near && adx < sp.attackUnder) return "doubleSwing";
      return null;
    case "giant": {
      const h = world.actors.find((a) => a.id === e.targetId);
      if (adx < E().giantGrabRange && h && !h.riding) return "grab";
      if (adx < E().giantAttackRange) return "bigSwing";
      return null;
    }
    default:
      return null; // other kinds come with their stages
  }
}

function stand(e) { if (e.state !== "stand") { e.state = "stand"; e.t = 0; } }
function setWalk(e) { if (e.state !== "walk") { e.state = "walk"; e.t = 0; } }
