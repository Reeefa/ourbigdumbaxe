// Enemies: making one from tuning.enemy.kinds, and its frame: reactions first, then its attack, dash or
// rush, then thinking and moving (ai.js). The thrower's weapon is a "shot" actor, stepped here too.

import { tuning } from "../tuning.js";
import { endOf, makeHealth, stepReaction, applyHit, hittable, bodyBox, moveBox, overlaps, touches, throwActor } from "./combat.js";
import { think, speedOf, liveHeroes } from "./ai.js";
import { stepGoingFor, stepRiderBusy, startBeastAttack } from "./mount.js";
import { stepThief } from "./thief.js";
import { BOSS_MOVES, overlordChoice, startBossMove, stepBossMove } from "./boss.js";
import { groundAt } from "./terrain.js";

const byVariant = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v);

export function createEnemy({ id, kind, variant = 0, x = 0, z = 0, facing = -1, difficulty = "normal", group = null, active = true }) {
  const K = tuning.enemy.kinds[kind];
  if (!K) throw new Error(`Unknown enemy kind: ${kind}`);
  let bars = K.bars[Math.min(variant, K.bars.length - 1)];
  if (difficulty === "easy") bars = Math.max(1, bars + tuning.enemy.easierSettingBars);
  return {
    id, kind: "enemy", type: kind, variant, group,
    x, z, y: 0, gy: 0, vx: 0, vz: 0, vy: 0, facing,
    body: K.body.slice(),
    health: makeHealth(bars, tuning.score.healthPointsPerBar.enemy),
    state: "stand", t: 0, move: null,
    mode: null, targetId: null, pause: 0, farFor: 0, entered: false,
    active,                      // false: stands and takes hits only (tests, not yet in play)
    heldBy: null, lastHitBy: null, gone: false,
    carry: kind === "thrower" ? { items: Array(tuning.magic.throwerPots).fill("pot") } : null, // items dropped one per knockdown
  };
}

const heroesHit = (world, e, box, hitList, power, type) => {
  for (const h of world.actors) {
    if (h.kind !== "hero" || hitList.includes(h.id) || !hittable(h) || !touches(world, box, h)) continue;
    if (type === 5 && (e.move.victim || h.riding)) continue; // a grab holds one hero, never a rider
    applyHit(world, e, h, { power, type }, e.facing);
    hitList.push(h.id);
    if (type === 5) e.move.victim = h.id;
  }
};

// This enemy's script for a move: { total, hits: [[start, frames, power, type], ...] } for its colour variant.
export function scriptOf(e, name) {
  const E = tuning.enemy, anim = E.moveAnims[e.type]?.[name];
  const list = anim && E.hitsByVariant[e.type]?.[anim];
  return list ? list[Math.min(e.variant, list.length - 1)] : null;
}

export function startEnemyAttack(world, e, name) {
  e.state = name === "dash" || name === "leap" || name === "hopAttack" ? "dash" : "attack"; e.t = 0;
  const S = scriptOf(e, name);
  e.move = { name, t: 0, hits: (S?.hits ?? [0]).map(() => []), thrown: false, leaping: false, victim: null };
  if (name === "dash" || name === "leap") {
    const h = world.actors.find((a) => a.id === e.targetId);
    e.facing = Math.sign((h?.x ?? e.x + e.facing) - e.x) || e.facing;
  }
  if (name === "leap") {
    // The knight's leap: runs to a spot past the hero, then jumps (knightJump).
    const K = tuning.enemy.knight, h = world.actors.find((a) => a.id === e.targetId);
    e.move.phase = "run"; e.move.spot = (h?.x ?? e.x) + e.facing * K.leapRunsPast;
  }
  if (name === "hopAttack") { e.move.phase = "crouch"; }
}

function stepEnemyAttack(world, e) {
  const E = tuning.enemy, mv = e.move, S = scriptOf(e, mv.name);
  const boxes = E.moveBoxes[e.type]?.[mv.name] ?? [];
  const turns = E.moveTurns?.[e.type]?.[mv.name] ?? [];
  (S?.hits ?? []).forEach(([start, len, power, type], i) => {
    if (mv.t === start && turns.includes(i)) e.facing = -e.facing; // spins round before this hit
    if (mv.t < start || mv.t >= start + len || boxes[i] === undefined) return;
    const A = E.attackBoxes[e.type][boxes[i]];
    heroesHit(world, e, moveBox(e, A.box), mv.hits[i], power ?? A.power, type ?? A.type);
  });
  if (mv.name === "throw" && !mv.thrown && mv.t >= byVariant(E.shot.release, e.variant)) {
    mv.thrown = true;
    world.actors.push(makeShot(world, e));
  }
  // The giant's grab: holds the hero up in front, then throws it at the end of the move.
  const v = mv.victim && world.actors.find((a) => a.id === mv.victim);
  if (v && (v.state !== "held" || v.heldBy !== e.id)) mv.victim = null;
  else if (v) { v.x = e.x + e.facing * E.giantHoldOffset; v.z = e.z; v.y = 0; v.gy = e.gy ?? 0; }
  mv.t++; e.t++;
  if (mv.t >= (S?.total ?? 1)) {
    if (mv.victim && v) throwActor(v, e.facing);
    e.move = null; e.state = "stand"; e.t = 0;
  }
}

// The soldiers' charge: runs at the hero (no hit), leaps from 88 px short in its close-hit pose until it lands.
// The knight's leap (run past the hero, turn, jump up 7.5 with a quarter of its run speed sideways) and hop attack
// (crouch, hop straight up 4): either one hits with its box only while falling, until it lands.
function stepKnightJump(world, e) {
  const E = tuning.enemy, K = E.knight, mv = e.move, H = tuning.hero, run = E.charge.runSpeed;
  e.t++; mv.t++;
  if (mv.phase === "run") {
    e.x += e.facing * run;
    // Past the hero: it turns and jumps back at them, diving as it falls.
    if ((mv.spot - e.x) * e.facing <= 0) { mv.phase = "air"; e.facing = -e.facing; e.vy = K.leapUp; mv.speed = run * K.leapSidewaysFactor; }
    return;
  }
  if (mv.phase === "crouch") {
    if (mv.t >= K.hopCrouch) { mv.phase = "air"; e.vy = K.hopUp; mv.speed = 0; }
    return;
  }
  if (e.vy < 0) {
    const A = E.attackBoxes.knight[E.moveBoxes.knight[mv.name][0]];
    heroesHit(world, e, moveBox(e, A.box), mv.hits[0], A.power, A.type);
  }
  e.x += e.facing * mv.speed; e.y += e.vy;
  e.vy = Math.max(e.vy - H.gravity, -H.maxFall);
  if (e.y <= 0) { e.y = 0; e.vy = 0; e.move = null; e.state = "stand"; e.t = 0; e.farFor = 0; }
}

function stepDash(world, e) {
  const E = tuning.enemy, C = E.charge, mv = e.move, H = tuning.hero;
  if (mv.name === "leap" || mv.name === "hopAttack") return stepKnightJump(world, e);
  const h = world.actors.find((a) => a.id === e.targetId);
  if (!mv.leaping) {
    e.x += e.facing * C.runSpeed;
    if (!h || (h.x - e.x) * e.facing <= C.leapAtShortOfHero) { mv.leaping = true; e.vy = C.leapUp; }
    e.t++; mv.t++;
    return;
  }
  const box = E.moveBoxes[e.type]?.[mv.name]?.[0];
  if (box !== undefined) {
    const A = E.attackBoxes[e.type][box];
    heroesHit(world, e, moveBox(e, A.box), mv.hits[0], A.power, A.type);
  }
  e.x += e.facing * (mv.speed ?? C.runSpeed); e.y += e.vy;
  e.vy = Math.max(e.vy - H.gravity, -H.maxFall);
  e.t++; mv.t++;
  if (e.y <= 0) { e.y = 0; e.vy = 0; e.move = null; e.state = "stand"; e.t = 0; e.farFor = 0; }
}

// The overlord's entrance (tuning.overlord.entrance): walks out to its spot on the screen, then stands still
// a while; nobody can hit it (combat.hittable) and it doesn't choose anything until it's done.
function stepEntrance(world, e) {
  const N = tuning.overlord.entrance, C = world.camera, to = (C?.x ?? 0) + N.to;
  e.t++;
  if (e.entering === "walk") {
    const sp = speedOf(e).x, dx = to - e.x;
    e.facing = Math.sign(dx) || e.facing;
    if (Math.abs(dx) <= sp) { e.x = to; e.entering = "hold"; e.state = "stand"; e.t = 0; }
    else e.x += Math.sign(dx) * sp;
    return;
  }
  const h = world.actors.find((a) => a.id === e.targetId) ?? liveHeroes(world)[0];
  if (h) e.facing = Math.sign(h.x - e.x) || e.facing;
  if (e.t >= N.hold) { e.entering = null; e.state = "stand"; e.t = 0; e.bossT = 0; }
}

function stepRush(world, e) {
  const step = tuning.enemy.movement.wrongSide.rushSpeed;
  if (Math.abs(e.rushTo - e.x) <= step) { e.x = e.rushTo; e.state = "stand"; e.t = 0; }
  else { e.x += Math.sign(e.rushTo - e.x) * step; e.t++; }
}

export function stepEnemy(world, e) {
  if (e.gone) return e;
  if (stepRiderBusy(world, e)) return e;
  const before = e.state;
  const busy = stepReaction(world, e);
  if (before === "hurt" && e.state !== "hurt") e.pause = tuning.enemy.pauseAfterFlinch;
  if (busy) return e;
  if (e.health.bars <= 0 && ["stand", "walk", "attack", "dash", "rush"].includes(e.state)) { // beaten but on its feet (shouldn't happen): finish it the usual way
    endOf(e);
    return e;
  }
  const x0 = e.x, z0 = e.z;
  if (e.jumpWait > 0) e.jumpWait--;
  if (e.type === "thief") { stepThief(world, e); edgeGuard(world, e, x0, z0); return e; }
  if (e.entering) { stepEntrance(world, e); return e; }
  if (e.pause > 0) { e.pause--; keepOnScreen(world, e); return e; }
  if (e.state === "flee") { stepFlee(world, e); return e; }
  if (e.state === "attack") { if (BOSS_MOVES.has(e.move?.name)) stepBossMove(world, e); else stepEnemyAttack(world, e); }
  else if (e.state === "jump") stepJump(world, e);
  else if (e.state === "dash") stepDash(world, e);
  else if (e.state === "rush") stepRush(world, e);
  else if (e.goingFor && stepGoingFor(world, e)) e.t++;
  else if (e.active !== false) {
    const boss = e.type === "overlord" && !e.riding ? overlordChoice(world, e) : null;
    if (boss) { startBossMove(world, e, boss); keepOnScreen(world, e); return e; }
    const pick = think(world, e);
    if (pick === "beast") startBeastAttack(world, e);
    else if (pick) { startEnemyAttack(world, e, pick); if (e.state === "attack") stepEnemyAttack(world, e); }
    else e.t++;
  }
  const b = world.bounds;
  if (b) e.z = Math.min(Math.max(e.z, b.zMin), b.zMax);
  keepOnScreen(world, e);
  edgeGuard(world, e, x0, z0);
  return e;
}

// Pits and the water stop every walker at the edge (terrain.js; original: no per-type flag): here an
// enemy on its own feet is held back and goes round, and a charge into one ends there. Knockback and
// throws aren't theirs to stop. Anyone fighting a hero up on its own level won't step down off it.
function edgeGuard(world, e, x0, z0) {
  if (!world.terrain || e.y > 0) return;
  if (!["stand", "walk", "rush", "dash", "attack", "hop", "wait", "run", "wander"].includes(e.state)) return;
  if (e.state === "dash" && (e.move?.leaping || e.move?.phase === "air")) return;
  const g = groundAt(world.terrain, e.x, e.z), floor = e.gy ?? 0, T = tuning.terrain;
  const h = world.actors.find((a) => a.id === e.targetId);
  const offEdge = !g.hole && g.h < floor - T.stepUp && h && (h.gy ?? 0) >= floor;
  if (!offEdge && !g.hole) return;
  const bad = (x, z) => { const q = groundAt(world.terrain, x, z); return q.hole || (offEdge && q.h < floor - T.stepUp); };
  const zOk = !bad(x0, e.z), x1 = e.x;
  e.atEdge = world.frame;
  e.x = x0; if (!zOk) e.z = z0;
  // Held back in x: slide in depth toward the nearest lane it could walk on, to go round.
  if (x1 !== x0) {
    for (let d = 2; d <= 72; d += 2) {
      const to = [z0 - d, z0 + d].find((z) => z >= (world.bounds?.zMin ?? 0) && z <= (world.bounds?.zMax ?? 72) && !bad(x1, z));
      if (to !== undefined) { e.z = z0 + Math.sign(to - z0) * Math.min(d, speedOf(e).z); break; }
    }
  }
  if (e.state === "rush" || (e.state === "dash" && !e.move?.leaping && e.move?.phase !== "air")) { e.state = "stand"; e.t = 0; e.move = null; }
}

// Jumping up at a hero on high ground (ai.js): an arc toward it; terrain.js lands it on the top or
// blocks it at the face. Hittable all the way (easy to knock out of the air).
function stepJump(world, e) {
  const H = tuning.hero;
  e.x += e.vx; e.z += e.vz; e.y += e.vy;
  e.vy = Math.max(e.vy - H.gravity, -H.maxFall);
  e.t++;
  if (e.y <= 0) { e.y = 0; e.vy = e.vx = e.vz = 0; e.state = "stand"; e.t = 0; }
}

// ---- The thrower's weapon: flies straight at shot.speed, knocks down the first hero it touches.

function makeShot(world, e) {
  const S = tuning.enemy.shot;
  return { id: `s${world.nextId++}`, kind: "shot", from: e.id, x: e.x + e.facing * 16, z: e.z, y: (e.gy ?? 0) + S.height, x0: e.x, facing: e.facing, gone: false };
}

export function stepShot(world, s) {
  const S = tuning.enemy.shot;
  s.x += s.facing * S.speed;
  const box = { x: s.x, y: s.y, z: s.z, hw: S.box[2], hh: S.box[3] };
  for (const h of world.actors) {
    if (h.kind !== "hero" || !hittable(h) || !touches(world, box, h)) continue;
    const owner = world.actors.find((a) => a.id === s.from) ?? s;
    applyHit(world, owner, h, { power: S.power, type: S.type }, s.facing);
    s.gone = true;
    return;
  }
  if (Math.abs(s.x - s.x0) > S.range || s.x < world.bounds.xMin || s.x > world.bounds.xMax) s.gone = true;
}

// A fleeing villager: straight across at its speed, gone once well past the far edge.
function stepFlee(world, e) {
  e.x += e.facing * e.fleeSpeed;
  e.t++;
  const C = world.camera;
  if (C ? (e.facing > 0 ? e.x > C.x + C.width + 64 : e.x < C.x - 64) : e.t > 600) e.gone = true;
}

// Once an enemy has walked onto the screen it stays on it while it fights (it can't swing from off-screen).
function keepOnScreen(world, e) {
  const C = world.camera;
  if (!C || e.calm) return;
  const k = tuning.enemy.keepOnScreen, lo = C.x + k, hi = C.x + C.width - k;
  if (!e.entered) { if (e.x >= lo && e.x <= hi) e.entered = true; else return; }
  if (["stand", "walk", "attack", "rush"].includes(e.state)) {
    const x = Math.min(Math.max(e.x, lo), hi);
    if (x !== e.x && e.state === "rush") { e.state = "stand"; e.t = 0; } // can't rush off the screen
    e.x = x;
  }
}
