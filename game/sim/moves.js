// Heroes' ground attacks: which move the attack button picks, and playing a move out frame by frame
// (hit boxes, the combo counter, grab and throw). Numbers from tuning.move; rules from docs/research/heroes.md.

import { tuning } from "../tuning.js";
import { HIT, applyHit, touches, bodyBox, moveBox, overlaps, hittable, lying, stabbable, beaten, throwActor } from "./combat.js";

const byRole = (v, role) => (typeof v === "object" ? v[role] : v);
const FIGHTERS = new Set(["hero", "enemy"]);
// In the two-player duel (world.versus) the other hero is a foe too.
const isFoe = (h, a, world) => FIGHTERS.has(a.kind) && (a.kind !== h.kind || (world?.versus && a !== h));
const foes = (world, h) => world.actors.filter((a) => isFoe(h, a, world) && !a.gone && !beaten(a));
const STANDING = new Set(["stand", "walk", "attack", "hurt"]);

// The target the button looks at: the last enemy hit, else the nearest one sideways.
export function targetOf(world, h) {
  const list = foes(world, h);
  const last = list.find((a) => a.id === h.combo.targetId);
  if (last) return last;
  let best = null;
  for (const a of list) if (!best || Math.abs(a.x - h.x) < Math.abs(best.x - h.x)) best = a;
  return best;
}

// A lying enemy close in front (or right underfoot), same depth: the down-stab's target.
export function lyingFoeNear(world, h) {
  const D = tuning.move.downStab;
  return world.actors.find((a) => isFoe(h, a, world) && stabbable(a)
    && (a.x - h.x) * h.facing > -8 && Math.abs(a.x - h.x) < D.range && Math.abs(a.z - h.z) < D.depth) ?? null;
}

// Which move the attack button gives right now (heroes.md, "How the attack button picks a move").
export function chooseMove(world, h) {
  const M = tuning.move, c = h.combo;
  if (lyingFoeNear(world, h)) return "downStab"; // owner's addition: stab an enemy lying at your feet
  if (world.frame - c.lastHitFrame > M.comboWindow) { c.count = 0; c.targetId = null; }
  if (c.count === 0) return "slash";
  const t = targetOf(world, h);
  const dist = t ? Math.abs(t.x - h.x) : Infinity;
  const points = t ? t.health.points : Infinity;
  if (dist < M.rangeClose) {
    const canGrab = Math.abs(t.z - h.z) <= M.grabDepth && t.y === 0 && (t.gy ?? 0) === (h.gy ?? 0) && STANDING.has(t.state) && !t.riding && t.type !== "thief" && t.kind !== "hero" && hittable(t);
    return canGrab ? "grab" : "slash";
  }
  if (dist < M.rangeReach) {
    return points >= M.finisherIfTargetPointsBelow && c.count < M.comboHitsBeforeFinisher ? "comboHit" : "finisher";
  }
  if (points < M.finisherIfTargetPointsBelow) return "heavySwing";
  c.alt = !c.alt;
  return c.alt ? "jab" : "slash";
}

export function startAttack(world, h) {
  const name = chooseMove(world, h);
  h.state = "attack"; h.t = 0;
  h.vx = h.vz = 0;
  h.move = { name, t: 0, hit: [], queued: false, victim: null, throwDir: h.facing };
  return name;
}

function connect(world, h, target, name) {
  const m = tuning.move.moves[name];
  applyHit(world, h, target, { power: byRole(m.power, h.role), type: m.type });
  if (h.move.hit.length === 0) {
    h.combo.count++;
    h.combo.lastHitFrame = world.frame;
    h.combo.targetId = target.id;
  }
  h.move.hit.push(target.id);
}

function endMove(world, h) {
  const queued = h.move.queued;
  h.move = null;
  if (queued) startAttack(world, h);
  else { h.state = "stand"; h.t = 0; }
}

// One frame of a ground attack. `pressed` is this frame's new presses, `dirX` the stick sideways.
export function stepAttack(world, h, pressed, dirX) {
  const M = tuning.move, mv = h.move;
  if (mv.name === "grab") return stepGrab(world, h, dirX);
  if (mv.name === "downStab") return stepDownStab(world, h);
  if (pressed.attack && mv.t >= M.chainFromStep) mv.queued = true;
  const m = M.moves[mv.name];
  const [start, len] = M.active[mv.name][h.role];
  if (mv.t >= start && mv.t < start + len) {
    const box = moveBox(h, m.box[h.role]);
    for (const a of foes(world, h)) {
      if (!mv.hit.includes(a.id) && hittable(a) && touches(world, box, a)) connect(world, h, a, mv.name);
    }
  }
  mv.t++; h.t++;
  if (mv.t >= m.frames[h.role]) endMove(world, h);
}

// Down-stab (owner's addition): one low stab at lying enemies only; doesn't count toward the combo.
function stepDownStab(world, h) {
  const D = tuning.move.downStab, mv = h.move, [start, len] = D.active;
  if (mv.t >= start && mv.t < start + len) {
    const box = moveBox(h, D.box);
    for (const a of world.actors) {
      if (!isFoe(h, a, world) || mv.hit.includes(a.id) || !stabbable(a) || !overlaps(box, bodyBox(a), D.depth)) continue;
      applyHit(world, h, a, { power: D.power, type: D.type });
      mv.hit.push(a.id);
    }
  }
  mv.t++; h.t++;
  if (mv.t >= D.frames) endMove(world, h);
}

// Grab: reach in (seize), hold (left/right picks the side), throw. Phases from tuning.move.grabPhases.
function stepGrab(world, h, dirX) {
  const M = tuning.move, mv = h.move;
  const [seize, hold, heave] = M.grabPhases;
  if (!mv.victim && mv.t < seize) {
    const box = moveBox(h, M.moves.grab.box[h.role]);
    const a = foes(world, h).find((f) => hittable(f) && f.y === 0 && (f.gy ?? 0) === (h.gy ?? 0) && !f.riding && f.type !== "thief" && f.kind !== "hero"
      && Math.abs(f.z - h.z) <= M.grabDepth && overlaps(box, bodyBox(f), M.grabHitDepth));
    if (a) { connect(world, h, a, "grab"); mv.victim = a.id; }
  }
  const v = mv.victim && world.actors.find((a) => a.id === mv.victim);
  mv.t++; h.t++;
  if (!v) { if (mv.t >= seize) endMove(world, h); return; }
  if (v.state !== "held" || v.heldBy !== h.id) { endMove(world, h); return; } // knocked free
  if (mv.t > seize && mv.t <= seize + hold && dirX) mv.throwDir = dirX;
  v.x = h.x + h.facing * M.holdOffset; v.z = h.z; v.y = 0; v.gy = h.gy ?? 0;
  if (mv.t >= seize + hold + heave) {
    v.x = h.x + mv.throwDir * M.holdOffset;
    throwActor(v, mv.throwDir);
    endMove(world, h);
  }
}

// ---- Moves off the ground and the back attack (heroes.md "Dash attack", "Jump attacks", "Back attack").
// Air boxes are measured up from the hero's current height, like ground boxes, so a jump attack only
// reaches a standing enemy low in the jump. Enemies lying down can't be hit at all.

// Hit every open foe the box touches that this list hasn't hit yet. `dir` is the way the hit knocks.
// Returns how many connected.
function strike(world, h, box, name, hitList, dir = h.facing) {
  const m = tuning.move.moves[name];
  let n = 0;
  for (const a of foes(world, h)) {
    if (hitList.includes(a.id) || !hittable(a) || !touches(world, box, a)) continue;
    applyHit(world, h, a, { power: byRole(m.power, h.role), type: m.type }, dir);
    hitList.push(a.id);
    h.combo.count++; h.combo.lastHitFrame = world.frame; h.combo.targetId = a.id;
    n++;
  }
  return n;
}

// Attack pressed in the air. Ignored right at take-off (still rising fast) or once a jump attack has started.
export function startAirAttack(world, h) {
  if (h.move || h.vy > tuning.move.jumpAttackMaxRise) return false;
  h.move = { name: "jumpAttack", t: 0, hit: [] };
  return true;
}

// One frame of a jump attack while the jump carries on. Standing jump: wind-up, then the hitting pose
// until landing. Running jump: same, then holding attack turns it into the downward thrust until landing;
// letting go leaves the falling pose.
export function stepAirAttack(world, h, attackHeld) {
  const M = tuning.move, mv = h.move, { windUp, hit } = M.jumpAttackSteps;
  if (!mv) return;
  if (mv.name === "jumpAttack") {
    if (mv.t >= windUp && mv.t < windUp + hit) strike(world, h, moveBox(h, M.moves.jumpAttack.box[h.role]), "jumpAttack", mv.hit);
    if (mv.t + 1 >= windUp + hit && h.runJump) {
      h.move = attackHeld ? { name: "dashJumpThrust", t: 0, hit: [] } : { name: "fall", t: 0, hit: [] };
      return;
    }
  } else if (mv.name === "dashJumpThrust") {
    if (!attackHeld) { h.move = { name: "fall", t: 0, hit: [] }; return; }
    strike(world, h, moveBox(h, M.moves.dashJumpThrust.box[h.role]), "dashJumpThrust", mv.hit);
  }
  mv.t++;
}

// One frame of the dash: its hit box is out the whole slide until it connects; a connect bounces the hero back.
export function stepDashHit(world, h) {
  const [start, len] = tuning.move.dashAttackActive;
  if (h.t < start || h.t >= start + len) return false;
  h.dashHit ??= [];
  return strike(world, h, moveBox(h, tuning.move.moves.dashAttack.box[h.role]), "dashAttack", h.dashHit) > 0;
}

// Back attack (attack + jump together): the role's script from tuning.move.back (research's frames and boxes).
// Amazon hops backward and holds her last pose until landing; the fighter spins, turns round, hops and
// jump-attacks on the way down; the dwarf stays put. Hits behind knock the target the other way.
export function startBackAttack(world, h) {
  const B = tuning.move.back[h.role];
  h.state = "back"; h.t = 0;
  h.vx = h.vz = h.vy = 0;
  h.move = { name: "backAttack", t: 0, hits: B.hits.map(() => []), air: null, airHit: [] };
  if (B.launch) { h.vy = B.launch.up; h.vx = -h.facing * B.launch.back; }
}

function airborne(h) {
  const H = tuning.hero;
  h.x += h.vx; h.y += h.vy;
  h.vy = Math.max(h.vy - H.gravity, -H.maxFall);
  if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = 0; return true; } // landed
  return false;
}

// One frame of the back attack. Returns true when it has finished.
export function stepBackAttack(world, h) {
  const B = tuning.move.back[h.role], mv = h.move, t = mv.t;
  B.hits.forEach((hit, i) => {
    if (hit.turnsRoundAt === t) h.facing = -h.facing;
    const [from, to] = hit.frames;
    if (t < from || t > to) return;
    const dir = hit.box[0] < 0 ? -h.facing : h.facing;
    strike(world, h, moveBox(h, hit.box), "backAttack", mv.hits[i], dir);
  });
  if (B.hopAt === t) { h.vy = B.hop.up; h.vx = h.facing * B.hop.forward; }
  let landed = false;
  const inAir = B.launch || (B.hopAt !== undefined && t >= B.hopAt);
  if (inAir) {
    if (B.airHit && h.vy < 0) {
      mv.air = (mv.air ?? -1) + 1;
      const k = mv.air - B.airHit.afterFalling;
      if (k >= 0 && k < B.airHit.frames) strike(world, h, moveBox(h, B.airHit.box), "backAttack", mv.airHit);
    }
    landed = airborne(h) && t > 0;
  }
  mv.t++; h.t++;
  const done = B.endsOnLanding ? landed && mv.t >= (B.scriptFrames ?? 0) : mv.t >= B.frames;
  if (done) { h.move = null; return true; }
  return false;
}
