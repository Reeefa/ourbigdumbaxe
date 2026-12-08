// Hits: boxes, damage, and what getting hit does (flinch, knockdown, held, thrown, beaten).
// Shared by heroes and enemies. Boxes sit at gy + y (terrain.js: y is height above the floor under the feet). Numbers from tuning.move and tuning.score.
//
// Health is { bars, points, perBar }: `bars` counts the bar being emptied, so bars 0 is beaten.

import { tuning } from "../tuning.js";
import { award } from "./run.js";
import { dropCarried } from "./magic.js";
import { hitRider } from "./mount.js";
import { stepPit } from "./terrain.js";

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

// Body box of an actor. a.body is [centre in front, centre up from the feet, half width, half height]
// (research's boxes; soldiers float a little clear of the ground). Placed in world space.
export function bodyBox(a) {
  const [cx, cy, hw, hh] = a.state === "down" ? tuning.move.downStab.lyingBody : a.body;
  return { x: a.x + cx * a.facing, y: (a.gy ?? 0) + a.y + cy, z: a.z, hw, hh };
}

// A move's box ([centre in front, centre up, half width, half height]) placed in the world.
// `side` 1 = in front of the attacker, -1 = behind.
export function moveBox(a, box, side = 1) {
  const [cx, cy, hw, hh] = box;
  return { x: a.x + cx * a.facing * side, y: (a.gy ?? 0) + a.y + cy, z: a.z, hw, hh, floor: a.gy ?? 0, air: a.y > 0 };
}

// All three tests strict: touching edges don't hit. Depth: gap under hitDepth (grabs: grabHitDepth).
// A hit box touching a fighter, or the beast it rides: any hit on a rider or its beast knocks the rider off
// (research: mounts.md "Knocking riders off").
// Both on the ground on floors more than a step apart: no hit (high ground is defensive; terrain.md).
export function touches(world, box, a) {
  if (box.floor !== undefined && !box.air && !(a.y > 0) && Math.abs(box.floor - (a.gy ?? 0)) > tuning.terrain.stepUp) return false;
  if (overlaps(box, bodyBox(a))) return true;
  const b = a.riding && world.actors.find((x) => x.id === a.riding);
  return !!b && overlaps(box, bodyBox(b));
}

export function overlaps(box, body, depth = tuning.move.hitDepth) {
  return Math.abs(box.x - body.x) < box.hw + body.hw
    && Math.abs(box.y - body.y) < box.hh + body.hh
    && Math.abs(box.z - body.z) < depth;
}

// States in which an actor can be hit. A hit lands once per reaction: a flinching hero can be hit again
// after hittableAgainAfterFlinch frames, a flinching enemy only when the flinch ends. Knocked down: not
// while flying, lying or getting up, and a hero who just got up is guarded a little longer.
const OPEN = new Set(["stand", "walk", "run", "attack", "jump", "dash", "bounce", "back", "rush", "hurt", "rideAttack"]);
export const hittable = (a) => !a.gone && !beaten(a) && OPEN.has(a.state)
  && !(a.invincible > 0) && !(a.guard > 0) && !a.calm && !a.entering
  && !(a.state === "hurt" && a.t < flinchFrames(a, true));
export const lying = (a) => !a.gone && a.state === "down";
// A lying enemy the down-stab can still hit (once per knockdown unless tuned otherwise).
export const stabbable = (a) => lying(a) && !beaten(a) && !(tuning.move.downStab.oncePerKnockdown && a.stabbed);

const isHero = (a) => a.kind === "hero";
export const flinchFrames = (a, again = false) => isHero(a)
  ? (again ? tuning.score.hittableAgainAfterFlinch : tuning.score.flinchFrames)
  : tuning.enemy.flinchFrames;

function react(a, state) { a.state = state; a.t = 0; a.move = null; }

// A beaten enemy dies; a local is never killed (owner, 2026-12-06): it lies still for a while, then fades
// out ("flash"; tuning.stage.local). Calm from the start, so it never holds a screen lock.
export function endOf(a) {
  if (a.group === "local") { react(a, "flash"); a.calm = true; a.y = 0; a.vx = a.vy = a.vz = 0; }
  else react(a, "dead");
}

// One hit lands. `dir` is the way the hit pushes (1 right, -1 left).
export function applyHit(world, attacker, target, { power, type, magic = false }, dir = attacker.facing) {
  // Any hit on a rider knocks it off its beast and does no damage (mounts.md).
  if (target.riding) { hitRider(world, attacker, target, dir); return target; }
  // A thief can't be beaten (its health refills) and every hit knocks it down (thief.js).
  if (target.type === "thief") {
    target.facing = -dir; target.lastHitBy = attacker.id;
    if (target.state !== "down") knockDown(world, target, dir);
    return target;
  }
  const wasBeaten = beaten(target);
  damage(target.health, power);
  // Locals are never killed (owner's story) and score nothing.
  if (!wasBeaten && beaten(target) && target.group !== "local") award(world, attacker, target, { magic });
  target.facing = -dir;
  target.lastHitBy = attacker.id;
  if (target.state === "down") {
    // The down-stab (owner's addition): it stays down; with no health left an enemy dies there.
    target.stabbed = true;
    if (beaten(target) && target.kind !== "hero") endOf(target);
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
  const S = tuning.score, E = tuning.enemy;
  react(target, "knocked");
  target.heldBy = null;
  dropCarried(world, target);
  let x, up;
  if (isHero(target)) { x = world.stage === 7 ? S.knockdownFlightStage7 : S.knockdownFlight.x; up = S.knockdownFlight.up; }
  else { x = target.type === "thief" ? E.knockdownFlight.thiefX : E.knockdownFlight.x; up = E.knockdownFlight.up; }
  target.vx = dir * x;
  target.vy = up;
  target.vz = 0;
}

// Thrown by a hero's grab (enemies: tuning.move.thrown) or by an enemy (heroes: tuning.move.throwFlight).
export function throwActor(target, dir) {
  const F = isHero(target) ? tuning.move.throwFlight : tuning.move.thrown.flight;
  react(target, "thrown");
  target.heldBy = null;
  target.facing = -dir;
  target.thrownHit = [];
  target.vx = dir * F.x; target.vy = F.up; target.vz = 0;
}

// A thrown enemy knocks down every other enemy it flies into (once each).
function thrownHits(world, a) {
  const O = tuning.move.thrown.hitsOthers, me = bodyBox(a);
  for (const b of world.actors) {
    if (b === a || b.kind !== a.kind || a.thrownHit.includes(b.id) || !hittable(b)) continue;
    if (!overlaps(me, bodyBox(b), O.depthBelow)) continue;
    a.thrownHit.push(b.id);
    const thrower = world.actors.find((x) => x.id === a.lastHitBy) ?? a;
    applyHit(world, thrower, b, { power: O.power, type: O.type }, Math.sign(a.vx) || 1);
  }
}

const lieFrames = (a) => (a.state === "down" && a.fromThrow && !isHero(a) ? tuning.move.thrown.lieFrames
  : isHero(a) ? tuning.score.lieFrames : tuning.enemy.lieFrames);
const getUpFrames = (a) => (isHero(a) ? tuning.score.getUpFrames : tuning.enemy.getUpFrames);

// Off the screen or within nearEdge of its edge (for the enemy's edge guard).
const atScreenEdge = (world, a) => {
  const C = world.camera;
  return !!C && (a.x - C.x < tuning.enemy.nearEdge || C.x + C.width - a.x < tuning.enemy.nearEdge);
};

// One frame of a hit reaction. Returns true while the actor is busy reacting (no control).
export function stepReaction(world, a) {
  const S = tuning.score, H = tuning.hero;
  if (a.guard > 0) a.guard--;
  switch (a.state) {
    case "hurt":
      if (++a.t >= flinchFrames(a)) react(a, "stand");
      return true;
    case "knocked":
    case "thrown":
      a.x += a.vx; a.z += a.vz; a.y += a.vy;
      // The overlord's last fall is slow (research: bosses.md, half gravity), then the ending.
      a.vy = Math.max(a.vy - H.gravity * (a.type === "overlord" && beaten(a) ? tuning.overlord.fallGravity : 1), -H.maxFall);
      if (a.state === "thrown" && !isHero(a)) thrownHits(world, a);
      if (a.y <= 0) {
        const thrown = a.state === "thrown";
        a.y = 0; a.vx = a.vy = 0;
        if (thrown && tuning.move.throwPower) damage(a.health, tuning.move.throwPower);
        // An enemy with no health left dies on landing; a hero lies down first, then dies.
        if (beaten(a) && !isHero(a)) endOf(a); else react(a, "down");
        a.fromThrow = thrown;
      } else a.t++;
      return true;
    case "down":
      if (++a.t >= lieFrames(a)) {
        if (beaten(a)) endOf(a);
        else react(a, "getup");
        a.stabbed = false;
        a.fromThrow = false;
      }
      return true;
    case "getup":
      if (++a.t >= getUpFrames(a)) {
        react(a, "stand");
        if (isHero(a)) a.guard = S.guardAfterGetUp;
        else if (atScreenEdge(world, a)) a.guard = tuning.enemy.edgeGuardFrames;
      }
      return true;
    case "held": {
      // The holder moves it. If the holder lost its grip (hit, beaten, gone), it drops free.
      const holder = world.actors.find((b) => b.id === a.heldBy);
      if (holder && !holder.gone && holder.move?.victim === a.id) return true;
      a.heldBy = null;
      if (beaten(a)) knockDown(world, a, -a.facing || 1); else react(a, "stand");
      return true;
    }
    case "dead":
      if (++a.t >= S.deathBlinkFrames) a.gone = true;
      return true;
    case "pit":
      return stepPit(world, a);
    case "flash": {
      const L = tuning.stage.local;
      a.fade = Math.min(1, Math.max(0, a.t - L.lieFrames) / L.fadeFrames); // 0 solid .. 1 invisible
      if (++a.t >= L.lieFrames + L.fadeFrames) a.gone = true;
      return true;
    }
    default:
      return false;
  }
}
