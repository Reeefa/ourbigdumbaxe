// Heroes' ground attacks: which move the attack button picks, and playing a move out frame by frame
// (hit boxes, the combo counter, grab and throw). Numbers from tuning.move; rules from docs/research/heroes.md.

import { tuning } from "../tuning.js";
import { HIT, applyHit, bodyBox, moveBox, overlaps, hittable, lying, beaten, throwActor } from "./combat.js";

const byRole = (v, role) => (typeof v === "object" ? v[role] : v);
const foes = (world, h) => world.actors.filter((a) => a.kind !== h.kind && !a.gone && !beaten(a));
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

// Which move the attack button gives right now (heroes.md, "How the attack button picks a move").
export function chooseMove(world, h) {
  const M = tuning.move, c = h.combo;
  if (world.frame - c.lastHitFrame > M.comboWindow) { c.count = 0; c.targetId = null; }
  if (c.count === 0) return "slash";
  const t = targetOf(world, h);
  const dist = t ? Math.abs(t.x - h.x) : Infinity;
  const points = t ? t.health.points : Infinity;
  if (dist < M.rangeClose) {
    const canGrab = Math.abs(t.z - h.z) <= M.grabDepth && t.y === 0 && STANDING.has(t.state) && !t.riding && hittable(t);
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
  if (pressed.attack && mv.t >= M.chainFromStep) mv.queued = true;
  const m = M.moves[mv.name];
  const [start, len] = M.active[mv.name][h.role];
  if (mv.t >= start && mv.t < start + len) {
    const box = moveBox(h, m.box[h.role]);
    for (const a of foes(world, h)) {
      if (!mv.hit.includes(a.id) && hittable(a) && overlaps(box, bodyBox(a))) connect(world, h, a, mv.name);
    }
  }
  mv.t++; h.t++;
  if (mv.t >= m.frames[h.role]) endMove(world, h);
}

// Grab: reach in (seize), hold (left/right picks the side), throw. Phases from tuning.move.grabPhases.
function stepGrab(world, h, dirX) {
  const M = tuning.move, mv = h.move;
  const [seize, hold, heave] = M.grabPhases;
  if (!mv.victim && mv.t < seize) {
    const box = moveBox(h, M.moves.grab.box[h.role]);
    const a = foes(world, h).find((f) => hittable(f) && f.y === 0 && !f.riding
      && Math.abs(f.z - h.z) <= M.grabDepth && overlaps(box, bodyBox(f)));
    if (a) { connect(world, h, a, "grab"); mv.victim = a.id; }
  }
  const v = mv.victim && world.actors.find((a) => a.id === mv.victim);
  mv.t++; h.t++;
  if (!v) { if (mv.t >= seize) endMove(world, h); return; }
  if (v.state !== "held" || v.heldBy !== h.id) { endMove(world, h); return; } // knocked free
  if (mv.t > seize && mv.t <= seize + hold && dirX) mv.throwDir = dirX;
  v.x = h.x + h.facing * M.holdOffset; v.z = h.z; v.y = 0;
  if (mv.t >= seize + hold + heave) {
    v.x = h.x + mv.throwDir * M.holdOffset;
    throwActor(v, mv.throwDir);
    endMove(world, h);
  }
}

// ---- Moves off the ground and the back attack (heroes.md "Dash attack", "Jump attacks", "Back attack").

// Hit every open foe the box touches that this list hasn't hit yet. `low` also hits lying foes
// (the running-jump thrust is the down-stab). Returns how many connected.
function strike(world, h, box, name, hitList, { low = false } = {}) {
  const m = tuning.move.moves[name];
  let n = 0;
  for (const a of foes(world, h)) {
    if (hitList.includes(a.id) || !(hittable(a) || (low && lying(a))) || !overlaps(box, bodyBox(a))) continue;
    applyHit(world, h, a, { power: byRole(m.power, h.role), type: m.type });
    hitList.push(a.id);
    h.combo.count++; h.combo.lastHitFrame = world.frame; h.combo.targetId = a.id;
    n++;
  }
  return n;
}

// An air move's box: hangs below the hero when tuning.move.airBoxesHang (centre measured down).
const airBox = (h, [cx, cy, hw, hh]) => moveBox(h, [cx, tuning.move.airBoxesHang ? -cy : cy, hw, hh]);

// Attack pressed in the air. Ignored right at take-off (still rising fast) or once a jump attack has started.
export function startAirAttack(world, h) {
  if (h.move || h.vy > tuning.move.jumpAttackMaxRise) return false;
  h.move = { name: "jumpAttack", t: 0, hit: [], thrust: false };
  return true;
}

// One frame of a jump attack while the jump carries on. Standing jump: wind-up, then the hitting pose
// until landing. Running jump: same, then holding attack turns it into the downward thrust until landing;
// letting go leaves the falling pose.
export function stepAirAttack(world, h, attackHeld) {
  const M = tuning.move, mv = h.move, { windUp, hit } = M.jumpAttackSteps;
  if (!mv) return;
  if (mv.name === "jumpAttack") {
    if (mv.t >= windUp && mv.t < windUp + hit) strike(world, h, airBox(h, M.moves.jumpAttack.box[h.role]), "jumpAttack", mv.hit);
    if (mv.t + 1 >= windUp + hit && h.runJump) {
      h.move = attackHeld ? { name: "dashJumpThrust", t: 0, hit: [] } : { name: "fall", t: 0, hit: [] };
      return;
    }
    if (mv.t >= windUp + hit && !h.runJump) { mv.t++; return; } // holds the pose, no more hits
  } else if (mv.name === "dashJumpThrust") {
    if (!attackHeld) { h.move = { name: "fall", t: 0, hit: [] }; return; }
    strike(world, h, airBox(h, M.moves.dashJumpThrust.box[h.role]), "dashJumpThrust", mv.hit, { low: true });
  }
  mv.t++;
}

// One frame of the dash: its hit box runs during the slide; a connect bounces the hero back.
export function stepDashHit(world, h) {
  const [start, len] = tuning.move.dashAttackActive;
  if (h.t < start || h.t >= start + len) return false;
  h.dashHit ??= [];
  return strike(world, h, moveBox(h, tuning.move.moves.dashAttack.box[h.role]), "dashAttack", h.dashHit) > 0;
}

// Back attack (attack + jump together). Plays the role's script from tuning.move.back.
export function startBackAttack(world, h) {
  h.state = "back"; h.t = 0;
  h.vx = h.vz = 0;
  h.move = { name: "backAttack", t: 0, hits: [], hopHit: [], hopped: false };
}

// One frame of the back attack. Returns true when it has finished.
export function stepBackAttack(world, h) {
  const M = tuning.move, H = tuning.hero, B = M.back[h.role], mv = h.move;
  if (B.hop && !mv.hopped && mv.t >= B.hop.at) {
    mv.hopped = true;
    h.vy = B.hop.up; h.vx = h.facing * B.hop.x;
  }
  B.hits.forEach(([start, len, side], i) => {
    if (mv.t < start || mv.t >= start + len) return;
    mv.hits[i] ??= [];
    strike(world, h, moveBox(h, M.backBox[h.role], side), "backAttack", mv.hits[i]);
  });
  if (mv.hopped && B.hop.box) strike(world, h, airBox(h, M.moves[B.hop.box].box[h.role]), "backAttack", mv.hopHit);
  if (mv.hopped) {
    h.x += h.vx; h.y += h.vy;
    h.vy = Math.max(h.vy - H.gravity, -H.maxFall);
    if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = 0; }
  }
  mv.t++; h.t++;
  if (mv.t >= B.frames && h.y === 0 && (!B.hop || mv.hopped)) { h.move = null; return true; }
  return false;
}
