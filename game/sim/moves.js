// Heroes' ground attacks: which move the attack button picks, and playing a move out frame by frame
// (hit boxes, the combo counter, grab and throw). Numbers from tuning.move; rules from docs/research/heroes.md.

import { tuning } from "../tuning.js";
import { HIT, applyHit, bodyBox, moveBox, overlaps, hittable, beaten, throwActor } from "./combat.js";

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
