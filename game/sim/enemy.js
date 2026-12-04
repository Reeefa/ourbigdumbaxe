// Enemies: making one from tuning.enemy.kinds, and its frame: reactions first, then its attack, dash or
// rush, then thinking and moving (ai.js). The thrower's weapon is a "shot" actor, stepped here too.

import { tuning } from "../tuning.js";
import { makeHealth, stepReaction, applyHit, hittable, bodyBox, moveBox, overlaps } from "./combat.js";
import { think } from "./ai.js";

const byVariant = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);

export function createEnemy({ id, kind, variant = 0, x = 0, z = 0, facing = -1, difficulty = "normal", group = null, active = true }) {
  const K = tuning.enemy.kinds[kind];
  if (!K) throw new Error(`Unknown enemy kind: ${kind}`);
  let bars = K.bars[Math.min(variant, K.bars.length - 1)];
  if (difficulty === "easy") bars = Math.max(1, bars + tuning.enemy.easierSettingBars);
  return {
    id, kind: "enemy", type: kind, variant, group,
    x, z, y: 0, vx: 0, vz: 0, vy: 0, facing,
    body: K.body.slice(),
    health: makeHealth(bars, tuning.score.healthPointsPerBar.enemy),
    state: "stand", t: 0, move: null,
    mode: null, targetId: null, pause: 0, farFor: 0,
    active,                      // false: stands and takes hits only (tests, not yet in play)
    heldBy: null, lastHitBy: null, gone: false,
  };
}

const heroesHit = (world, e, box, hitList, power, type) => {
  for (const h of world.actors) {
    if (h.kind !== "hero" || hitList.includes(h.id) || !hittable(h) || !overlaps(box, bodyBox(h))) continue;
    applyHit(world, e, h, { power, type }, e.facing);
    hitList.push(h.id);
  }
};

export function startEnemyAttack(world, e, name) {
  e.state = name === "dash" ? "dash" : "attack"; e.t = 0;
  const T = tuning.enemy.attackTimings[e.type]?.[name];
  e.move = { name, t: 0, hits: (T?.hits ?? [0]).map(() => []), thrown: false, to: null };
  if (name === "dash") {
    const h = world.actors.find((a) => a.id === e.targetId);
    const dir = Math.sign((h?.x ?? e.x + e.facing) - e.x) || e.facing;
    e.facing = dir;
    e.move.to = (h ? h.x : e.x) + dir * tuning.enemy.dashOvershoot;
  }
}

function stepEnemyAttack(world, e) {
  const E = tuning.enemy, mv = e.move, T = E.attackTimings[e.type]?.[mv.name];
  const boxes = E.moveBoxes[e.type]?.[mv.name] ?? [];
  (T?.hits ?? []).forEach(([start, len], i) => {
    if (mv.t < start || mv.t >= start + len || boxes[i] === undefined) return;
    const A = E.attackBoxes[e.type][boxes[i]];
    heroesHit(world, e, moveBox(e, A.box), mv.hits[i], A.power, A.type);
  });
  if (mv.name === "throw" && !mv.thrown && mv.t >= byVariant(E.shot.release, e.variant)) {
    mv.thrown = true;
    world.actors.push(makeShot(world, e));
  }
  mv.t++; e.t++;
  if (mv.t >= byVariant(T?.total ?? 1, e.variant)) { e.move = null; e.state = "stand"; e.t = 0; }
}

function stepDash(world, e) {
  const E = tuning.enemy, mv = e.move;
  const box = E.moveBoxes[e.type]?.dash?.[0];
  if (box !== undefined) {
    const A = E.attackBoxes[e.type][box];
    heroesHit(world, e, moveBox(e, A.box), mv.hits[0], A.power, A.type);
  }
  const step = E.dashSpeed;
  if (Math.abs(mv.to - e.x) <= step) { e.x = mv.to; e.move = null; e.state = "stand"; e.t = 0; e.farFor = 0; e.facing = -e.facing; }
  else { e.x += Math.sign(mv.to - e.x) * step; e.t++; mv.t++; }
}

function stepRush(world, e) {
  const step = tuning.enemy.movement.wrongSide.rushSpeed;
  if (Math.abs(e.rushTo - e.x) <= step) { e.x = e.rushTo; e.state = "stand"; e.t = 0; }
  else { e.x += Math.sign(e.rushTo - e.x) * step; e.t++; }
}

export function stepEnemy(world, e) {
  if (e.gone) return e;
  const before = e.state;
  const busy = stepReaction(world, e);
  if (before === "hurt" && e.state !== "hurt") e.pause = tuning.enemy.pauseAfterFlinch;
  if (busy) return e;
  if (e.pause > 0) { e.pause--; return e; }
  if (e.state === "attack") stepEnemyAttack(world, e);
  else if (e.state === "dash") stepDash(world, e);
  else if (e.state === "rush") stepRush(world, e);
  else if (e.active !== false) {
    const pick = think(world, e);
    if (pick) { startEnemyAttack(world, e, pick); if (e.state === "attack") stepEnemyAttack(world, e); }
    else e.t++;
  }
  const b = world.bounds;
  if (b) e.z = Math.min(Math.max(e.z, b.zMin), b.zMax);
  return e;
}

// ---- The thrower's weapon: flies straight at shot.speed, knocks down the first hero it touches.

function makeShot(world, e) {
  const S = tuning.enemy.shot;
  return { id: `s${world.nextId++}`, kind: "shot", from: e.id, x: e.x + e.facing * 16, z: e.z, y: S.height, x0: e.x, facing: e.facing, gone: false };
}

export function stepShot(world, s) {
  const S = tuning.enemy.shot;
  s.x += s.facing * S.speed;
  const box = { x: s.x, y: s.y, z: s.z, hw: S.box[2], hh: S.box[3] };
  for (const h of world.actors) {
    if (h.kind !== "hero" || !hittable(h) || !overlaps(box, bodyBox(h))) continue;
    const owner = world.actors.find((a) => a.id === s.from) ?? s;
    applyHit(world, owner, h, { power: S.power, type: S.type }, s.facing);
    s.gone = true;
    return;
  }
  if (Math.abs(s.x - s.x0) > S.range || s.x < world.bounds.xMin || s.x > world.bounds.xMax) s.gone = true;
}
