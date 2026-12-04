// Hits: boxes, damage, and what getting hit does (flinch, knockdown, held, thrown, beaten).
// Shared by heroes and enemies. Numbers from tuning.move and tuning.score.
//
// Health is { bars, points, perBar }: `bars` counts the bar being emptied, so bars 0 is beaten.

import { tuning } from "../tuning.js";
import { award } from "./run.js";

export const HIT = { light: 1, combo: 3, knockdown: 4, grab: 5 };

export function makeHealth(bars, perBar) { return { bars, points: bars > 0 ? perBar : 0, perBar }; }

// Take `power` points off; reaching 0 or below empties the bar and the rest carries into the next.
export function damage(health, power) {
  health.points -= power;
  while (health.points <= 0 && health.bars > 0) {
    health.bars--;
    if (health.bars === 0) { health.points = 0; break; }
    health.points += health.perBar;
  }
  return health;
}

export const beaten = (a) => a.health.bars <= 0;

// Body box of an actor: centred over its feet, from the ground up. [cx, cy, hw, hh] in world space.
export function bodyBox(a) {
  const [hw, hh] = a.body;
  return { x: a.x, y: a.y + hh, z: a.z, hw, hh };
}

// A move's box ([centre in front, centre up, half width, half height]) placed in the world.
// `side` 1 = in front of the attacker, -1 = behind.
export function moveBox(a, box, side = 1) {
  const [cx, cy, hw, hh] = box;
  return { x: a.x + cx * a.facing * side, y: a.y + cy, z: a.z, hw, hh };
}

export function overlaps(box, body, depth = tuning.move.hitDepth) {
  return Math.abs(box.x - body.x) < box.hw + body.hw
    && Math.abs(box.y - body.y) < box.hh + body.hh
    && Math.abs(box.z - body.z) <= depth;
}

// States in which an actor can be hit by an ordinary move.
const OPEN = new Set(["stand", "walk", "run", "attack", "jump", "dash", "bounce", "back", "hurt"]);
export const hittable = (a) => !a.gone && !beaten(a) && OPEN.has(a.state) && !(a.invincible > 0);
export const lying = (a) => !a.gone && a.state === "down";

function react(a, state) { a.state = state; a.t = 0; a.move = null; }

// One hit lands. `dir` is the way the hit pushes (1 right, -1 left).
export function applyHit(world, attacker, target, { power, type, magic = false }, dir = attacker.facing) {
  const wasBeaten = beaten(target);
  damage(target.health, power);
  if (!wasBeaten && beaten(target)) award(world, attacker, target, { magic });
  target.facing = -dir;
  target.lastHitBy = attacker.id;
  if (target.state === "down") {
    // Stabbed while lying: it stays down (no new lie timer) unless that was the last of its health.
    if (beaten(target)) react(target, "dead");
    return target;
  }
  if (type === HIT.grab) {
    react(target, "held");
    target.heldBy = attacker.id;
    target.vx = target.vy = target.vz = 0;
  } else if (type === HIT.knockdown || beaten(target)) {
    knockDown(world, target, dir);
  } else {
    react(target, "hurt");
    target.vx = target.vz = 0;
  }
  return target;
}

export function knockDown(world, target, dir) {
  const S = tuning.score;
  react(target, "knocked");
  target.heldBy = null;
  target.vx = dir * (world.stage === 7 ? S.knockdownFlightStage7 : S.knockdownFlight.x);
  target.vy = S.knockdownFlight.up;
  target.vz = 0;
}

export function throwActor(target, dir) {
  const F = tuning.move.throwFlight;
  react(target, "thrown");
  target.heldBy = null;
  target.facing = -dir;
  target.vx = dir * F.x; target.vy = F.up; target.vz = 0;
}

// One frame of a hit reaction. Returns true while the actor is busy reacting (no control).
export function stepReaction(world, a) {
  const S = tuning.score, H = tuning.hero;
  switch (a.state) {
    case "hurt":
      if (++a.t >= S.flinchFrames) react(a, "stand");
      return true;
    case "knocked":
    case "thrown":
      a.x += a.vx; a.z += a.vz; a.y += a.vy;
      a.vy = Math.max(a.vy - H.gravity, -H.maxFall);
      if (a.y <= 0) {
        a.y = 0; a.vx = a.vy = 0;
        if (a.state === "thrown" && tuning.move.throwPower) damage(a.health, tuning.move.throwPower);
        react(a, beaten(a) ? "dead" : "down");
      } else a.t++;
      return true;
    case "down":
      if (++a.t >= S.lieFrames) react(a, "getup");
      return true;
    case "getup":
      if (++a.t >= S.getUpFrames) react(a, "stand");
      return true;
    case "held":
      return true; // the holder moves it
    case "dead":
      if (++a.t >= S.deathBlinkFrames) a.gone = true;
      return true;
    default:
      return false;
  }
}
