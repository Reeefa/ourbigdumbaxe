// Beasts: three kinds to ride (tail, breath, sweep). Walk into a free one to climb on (20 frames); the
// rider's attack button makes the beast attack; any hit on a rider knocks it off with no damage. A free
// beast stands still, never attacks, and runs off after 300 frames or 3 knock-offs. Enemies go for free
// beasts on the screen and ride them by the same rules. Numbers from tuning.mount (research: mounts.md).

import { tuning } from "../tuning.js";
import { stepPit } from "./terrain.js";
import { makeHealth, bodyBox, moveBox, overlaps, hittable, applyHit, knockDown } from "./combat.js";

const MT = () => tuning.mount;
export const BEASTS = ["tailBeast", "breathBeast", "sweepBeast"];

export function createBeast(world, { type, x, z = 40, facing = 1 }) {
  if (!BEASTS.includes(type)) throw new Error(`Unknown beast: ${type}`);
  const H = MT().health;
  const b = {
    id: `b${world.nextId++}`, kind: "beast", type, x, z, y: 0, gy: 0, vy: 0, facing,
    body: MT().body[type].slice(),
    health: { ...makeHealth(H.bars, tuning.score.healthPointsPerBar.enemy), points: H.points },
    state: "idle", t: 0, move: null,
    riderId: null, knockoffs: 0, wait: MT().idleWait, gone: false,
  };
  world.actors.push(b);
  return b;
}

const beastOf = (world, a) => (a.riding ? world.actors.find((b) => b.id === a.riding) : null);
const canMount = (a) => ["stand", "walk", "run"].includes(a.state) && !a.riding && a.y === 0 && !a.calm && !a.inPortal;

// Off the beast: the rider is knocked down, the beast is free again and starts its wait over.
export function knockOff(world, rider, dir = -rider.facing || 1) {
  const b = beastOf(world, rider);
  rider.riding = null;
  if (b) { b.riderId = null; b.knockoffs++; b.wait = MT().idleWait; b.state = "idle"; b.t = 0; b.move = null; }
  knockDown(world, rider, dir);
}

// A rider is hit: no damage, knocked off (combat.applyHit calls this first).
export function hitRider(world, attacker, rider, dir) {
  rider.lastHitBy = attacker.id;
  knockOff(world, rider, dir);
}

// The rider's attack button: the beast attacks (the rider waits until it ends).
export function startBeastAttack(world, rider) {
  const b = beastOf(world, rider);
  if (!b || b.state === "attack") return false;
  b.state = "attack"; b.t = 0;
  b.move = { t: 0, hits: [], turned: false }; // whoever it hits once is left alone till the attack ends
  if (b.type === "tailBeast") { b.facing = -b.facing; rider.facing = b.facing; } // turns round first
  rider.state = "rideAttack"; rider.t = 0; rider.vx = rider.vz = 0;
  return true;
}

const opponentsOf = (world, rider) => world.actors.filter((a) => a !== rider && (rider.kind === "hero" ? a.kind === "enemy" || (world.versus && a.kind === "hero") : a.kind === "hero") && !a.gone);

// The beast's hit box at this point of its attack.
function attackBox(b, step) {
  const M = MT();
  if (b.type === "tailBeast") { const [cx, cy, hw, hh] = M.tailBeast.hitBox; return moveBox(b, [-cx, cy, hw, hh]); } // already turned: in front now
  if (b.type === "sweepBeast") return moveBox(b, M.sweepBeast.hitBox);
  const reach = M.breathBeast.reach[step], hh = M.breathBeast.halfHeight;
  return moveBox(b, [reach / 2, hh, reach / 2, hh]);
}

function stepBeastAttack(world, b, rider) {
  const M = MT(), mv = b.move, T = { tailBeast: M.tailBeast, breathBeast: M.breathBeast, sweepBeast: M.sweepBeast }[b.type];
  if (b.type === "sweepBeast" && mv.t === M.sweepTurnAt) { b.facing = -b.facing; if (rider) rider.facing = b.facing; }
  M.attackHits[b.type].forEach(([start, len, step = 0]) => {
    if (mv.t < start || mv.t >= start + len) return;
    const box = attackBox(b, step);
    for (const a of opponentsOf(world, rider ?? b)) {
      if (mv.hits.includes(a.id) || !(hittable(a) || a.riding) || !overlaps(box, bodyBox(a))) continue;
      applyHit(world, rider ?? b, a, { power: M.power, type: 4 }, b.facing);
      mv.hits.push(a.id);
    }
  });
  mv.t++; b.t++;
  if (mv.t >= T.frames) {
    b.move = null; b.state = rider ? "ridden" : "idle"; b.t = 0;
    if (rider && rider.state === "rideAttack") { rider.state = "stand"; rider.t = 0; }
  }
}

// Enemies claim free beasts on the screen: the nearest enemy that is walking or deciding goes for each.
function claim(world, b) {
  const C = MT().enemyClaim, cam = world.camera;
  if (cam && (b.x - cam.x < C.onScreenFrom || b.x - cam.x > C.onScreenTo)) return;
  if (world.actors.some((e) => e.goingFor === b.id && !e.gone)) return;
  let best = null;
  for (const e of world.actors) {
    if (e.kind !== "enemy" || e.type === "thief" || e.gone || e.calm || e.riding || e.goingFor || e.active === false) continue;
    if (!["stand", "walk"].includes(e.state) || (cam && !e.entered)) continue;
    if (!best || Math.abs(e.x - b.x) + Math.abs(e.z - b.z) < Math.abs(best.x - b.x) + Math.abs(best.z - b.z)) best = e;
  }
  if (best) { best.goingFor = b.id; best.mode = null; }
}

// An enemy walking straight at the beast it claimed (called from enemy.js). Returns true while it is.
export function stepGoingFor(world, e) {
  const b = world.actors.find((a) => a.id === e.goingFor);
  if (!b || b.gone || b.riderId || b.state === "leave" || b.state === "mounting") { e.goingFor = null; return false; }
  const dx = b.x - e.x, dz = b.z - e.z, d = Math.abs(dx) + Math.abs(dz) || 1, v = MT().enemyClaim.walkSpeed;
  e.x += (v * dx) / d; e.z += (v * dz) / d;
  e.facing = Math.sign(dx) || e.facing;
  if (e.state !== "walk") { e.state = "walk"; e.t = 0; }
  return true;
}

// Getting on: standing, same height, bodies touching (for enemies, only the one going for this beast).
function tryMount(world, b) {
  for (const a of world.actors) {
    if ((a.kind !== "hero" && a.kind !== "enemy") || a.gone || !canMount(a)) continue;
    if (a.kind === "enemy" && a.goingFor !== b.id) continue;
    const cam = world.camera;
    if (a.kind === "hero" && cam && (b.x < cam.x + 8 || b.x > cam.x + cam.width - 8)) continue; // only a beast on the screen
    if (a.y !== b.y || (a.gy ?? 0) !== (b.gy ?? 0) || !overlaps(bodyBox(a), bodyBox(b))) continue;
    b.state = "mounting"; b.t = 0; b.riderId = a.id;
    a.state = "mount"; a.t = 0; a.vx = a.vz = 0; a.goingFor = null; a.move = null;
    a.x = b.x; a.z = b.z; a.facing = b.facing;
    return true;
  }
  return false;
}

// One frame of a beast (after the heroes and enemies have moved).
export function stepBeast(world, b) {
  const M = MT();
  if (b.state === "pit") { stepPit(world, b); return; }
  const rider = b.riderId && world.actors.find((a) => a.id === b.riderId);
  if (b.riderId && (!rider || rider.gone || (rider.riding !== b.id && rider.state !== "mount"))) {
    b.riderId = null; b.state = "idle"; b.t = 0; b.move = null; b.wait = M.idleWait;
  }
  if (b.state === "mounting") {
    if (++b.t >= M.mountFrames && rider) {
      rider.riding = b.id; rider.state = "stand"; rider.t = 0;
      b.state = "ridden"; b.t = 0;
    }
    return;
  }
  if (b.state === "attack") { stepBeastAttack(world, b, rider || null); if (rider) { b.x = rider.x; b.z = rider.z; } return; }
  if (rider) { b.x = rider.x; b.z = rider.z; b.y = rider.y; b.facing = rider.facing; return; }
  if (b.state === "leave") {
    b.x += b.facing * M.runAwaySpeed;
    const cam = world.camera;
    if (cam ? b.x < cam.x - 80 || b.x > cam.x + cam.width + 80 : ++b.t > 200) b.gone = true;
    return;
  }
  // Free: stands still, never attacks, counts down; runs off when the wait ends or after 3 knock-offs.
  if (!world.terrain) b.y = 0;
  if (b.knockoffs >= M.leaveAfterKnockoffs || --b.wait <= 0) { b.state = "leave"; b.t = 0; return; }
  if (!tryMount(world, b)) claim(world, b);
}

// The mounting rider waits; called from the rider's own step. Returns true while busy.
export function stepRiderBusy(world, a) {
  if (a.state === "mount") { a.t++; return true; }
  if (a.state === "rideAttack") { a.t++; return true; }
  return false;
}
