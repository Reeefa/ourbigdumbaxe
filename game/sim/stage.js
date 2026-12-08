// A stage in play: the screen (camera) scrolling with the heroes, spawns as spots scroll into view,
// screen locks with their waves, the final fight and the stage's end. Locals (owner's story) fight by
// mistake and are never killed: beaten, or knocked into a pit or water, they flash away.
// Layouts are ours (game/data/stages.js, rule 2); numbers from tuning.stage (research: stages.md).
//
//   const w = createWorld({ heroes, stageId: 1 });   // createWorld calls startStage
//   w.camera.x, w.lock (the lock holding the screen, or null), w.stageDone

import { tuning } from "../tuning.js";
import { STAGES } from "../data/stages.js";
import { beaten, endOf } from "./combat.js";
import { createBeast } from "./mount.js";
import { dropPickup } from "./magic.js";
import { startArrive, startLeave } from "./portal.js";

const ST = () => tuning.stage;
const FLAG_OK = {
  easy: [0, 1], normal: [0, 2], hard: [0, 2, 3],
};

export function startStage(w, stageId) {
  const S = STAGES[stageId];
  if (!S) throw new Error(`No stage ${stageId}`);
  const ok = (r) => FLAG_OK[w.difficulty]?.includes(r.flag ?? 0) ?? true;
  w.stageId = stageId;
  w.bounds = { xMin: 0, xMax: ST().screenWidth, zMin: 0, zMax: S.street.depth };
  w.terrain = S.terrain ? JSON.parse(JSON.stringify(S.terrain)) : null; // terrain.js
  w.camera = { x: 0, width: ST().screenWidth, length: S.length };
  w.spawnQueue = S.spawns.filter(ok).map((r) => ({ ...r })).sort((a, b) => a.at - b.at);
  w.waiting = [];                       // spawns triggered but waiting for a free slot
  w.locks = S.locks.map((l) => ({ at: l.at, final: !!l.final, waves: (l.waves ?? []).map((g) => g.filter(ok)), wave: -1, state: "ahead" }));
  w.lock = null;                        // index of the lock holding the screen
  w.go = 0;                             // frames left of the "go on" marker
  w.stageDone = false; w.endIn = -1; w.portal = null;
  for (const h of w.actors) if (h.kind === "hero") {
    h.z = Math.min(h.z, S.street.depth);
    if (stageId === 1) h.pots = Math.max(h.pots, tuning.magic.stage1StartPots);
  }
  return w;
}

// On to the next stage (after the camp, or straight on after a stage with no camp). Heroes keep their points,
// lives, health and pots; beasts, enemies and anything left on the ground stay behind. The heroes step out
// of the portal, then walk in on their own (portal.js startArrive, then startWalkIn). Returns false when
// there is no next stage yet.
// The run's last stage: 7, or 5 on easy (research: modes.md, the short ending). No portal after it.
export const lastStage = (w) => (w.difficulty === "easy" ? 5 : 7);
export const isLastStage = (w) => w.stageId >= lastStage(w) || !STAGES[w.stageId + 1];

export function nextStage(w) {
  const id = (w.camp?.after ?? w.stageId) + 1;
  if (!STAGES[id] || id > lastStage(w)) return false;
  w.actors = w.actors.filter((a) => a.kind === "hero");
  w.camp = null; w.spell = null; w.stage = id;
  startStage(w, id);
  w.actors.forEach((h, i) => {
    Object.assign(h, { riding: null, heldBy: null, move: null, magicLevel: null, vx: 0, vy: 0, vz: 0, y: 0, gy: 0, invincible: 0 });
    const [x, z] = ST().startSpots[i % ST().startSpots.length];
    h.x = x; h.z = Math.min(z, w.bounds.zMax); h.facing = 1;
    if (h.state !== "out" && h.state !== "dead") { h.state = "stand"; h.t = 0; }
  });
  startArrive(w);
  return true;
}

// Stage start: the game holds "right" for the heroes until one is walkInUntil px into the screen, then their
// controls stay locked walkInLocked frames more (stepWorld applies it).
export function startWalkIn(w) { w.walkIn = { locked: -1 }; }

export function walkInInputs(w, inputs) {
  const W = w.walkIn, C = w.camera;
  if (W.locked < 0) {
    const heroes = w.actors.filter((a) => a.kind === "hero" && a.state !== "out");
    if (heroes.some((h) => h.x - (C?.x ?? 0) >= ST().walkInUntil)) W.locked = ST().walkInLocked;
    else return inputs.map(() => ({ right: true }));
  }
  if (W.locked-- <= 0) { w.walkIn = null; return inputs; }
  return inputs.map(() => ({}));
}

const regulars = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.gone && !a.boss && !a.extra && !a.calm && !beaten(a));
// Bosses and `extra` spawns (the mid-stage giants) take the extra slots (research: stages.md "How many at once").
const extras = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.gone && (a.boss || a.extra) && !a.calm && !beaten(a));
const fighting = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.gone && !a.calm && !beaten(a));

function spawn(w, r, addEnemy) {
  const C = w.camera, off = ST().spawnOffscreen;
  const x = r.x ?? (r.side === "left" ? C.x - off : C.x + C.width + off);
  if (r.item) { const p = dropPickup(w, { x: r.x, z: r.z ?? 40, y: 0, facing: 1 }, r.item); p.vx = 0; return p; }
  if (r.runner) return fleeing(w, r, x, addEnemy);
  let beast = null;
  if (r.beast) {
    beast = createBeast(w, { type: r.beast, x, z: r.z ?? 40, facing: r.side === "left" ? 1 : -1 });
    if (!r.kind) return beast; // a free beast standing on the street
  }
  const e = addEnemy(w, { kind: r.kind, variant: r.variant ?? 0, x, z: r.z ?? 40, facing: r.side === "left" ? 1 : -1, group: r.group ?? null });
  if (r.boss) e.boss = true;
  if (r.entrance) { e.entering = "walk"; e.state = "walk"; e.t = 0; e.facing = r.side === "left" ? 1 : -1; } // enemy.js stepEntrance
  if (r.extra) e.extra = true;
  if (beast) { e.riding = beast.id; beast.riderId = e.id; beast.state = "ridden"; }
  return e;
}

// A fleeing villager: a local running across the screen, away from the trouble; can't be hit, never fights.
function fleeing(w, r, x, addEnemy) {
  const e = addEnemy(w, { kind: r.kind ?? "soldierA", x, z: r.z ?? 40, facing: r.side === "left" ? 1 : -1, group: "local" });
  const i = ["easy", "normal", "hard"].indexOf(w.difficulty);
  Object.assign(e, { calm: true, runner: true, state: "flee", t: 0, fleeSpeed: ST().fleeSpeeds[Math.max(0, i)] });
  return e;
}

const slotFree = (w, r) => r.item || r.runner || (r.beast && !r.kind)
  || (r.boss || r.extra ? extras(w).length < ST().bossSlots : regulars(w).length < ST().maxRegularEnemies);

// One frame of the stage, after everyone has moved.
export function stepStage(w, addEnemy) {
  if (!w.camera || w.stageDone) return;
  if (w.portal?.kind === "leave") { keepOnScreen(w); return; }
  const C = w.camera, T = ST();
  const heroes = w.actors.filter((a) => a.kind === "hero" && a.state !== "out");

  // Scroll (research: modes.md "Screen locks and the camera"): forward only, scrollSpeed px a frame, while the
  // heroes' midpoint (leftmost and rightmost hero) is right of scrollFrom on the screen and they are under
  // scrollGapUnder apart; so a hero behind holds the screen back. Never past the next lock not yet cleared,
  // never past the stage's end.
  if (heroes.length && w.lock === null && w.go === 0) {
    const front = Math.max(...heroes.map((h) => h.x)), back = Math.min(...heroes.map((h) => h.x));
    const next = w.locks.find((l) => l.state === "ahead");
    let stop = C.length - C.width;
    if (next) stop = Math.min(stop, next.at - C.width);
    if ((front + back) / 2 - C.x > T.scrollFrom && front - back < T.scrollGapUnder) C.x = Math.min(C.x + T.scrollSpeed, Math.max(stop, C.x));
    // Engage a lock when the screen's right edge reaches it.
    if (next && C.x + C.width >= next.at) { w.lock = w.locks.indexOf(next); next.state = "on"; }
  }
  if (w.go > 0) w.go--;

  // Spawns as their spot scrolls into view, waiting for a free slot.
  while (w.spawnQueue.length && w.spawnQueue[0].at <= C.x + C.width) w.waiting.push(w.spawnQueue.shift());
  w.waiting = w.waiting.filter((r) => (slotFree(w, r) ? (spawn(w, r, addEnemy), false) : true));

  // The overlord beaten: the knights it summoned go with it (ours), so the last fight ends with it.
  if (!STAGES[w.stageId + 1] && w.actors.some((a) => a.type === "overlord" && beaten(a))) {
    for (const e of w.actors) {
      if (e.kind !== "enemy" || e.gone || e.type === "overlord" || e.calm || beaten(e)) continue;
      e.health.bars = 0; e.health.points = 0; endOf(e);
    }
  }
  // A lock: waves one after another; cleared when nobody is left fighting on it.
  if (w.lock !== null) {
    const L = w.locks[w.lock];
    if (!fighting(w).length && !w.waiting.length) {
      if (L.wave + 1 < L.waves.length) {
        L.wave++;
        for (const r of L.waves[L.wave]) w.waiting.push({ ...r });
      } else {
        L.state = "cleared"; w.lock = null;
        if (L.final) w.endIn = T.stageEndDelay;
        else w.go = T.goMarkerFrames;
      }
    }
  }
  // The final fight's end: order is back and the next portal opens (portal.js); the last stage just ends.
  // The last stage waits for the overlord to land from its slow fall.
  if (w.endIn > 0 && isLastStage(w) && w.actors.some((a) => a.type === "overlord" && !a.gone && a.state === "knocked")) w.endIn = Math.max(w.endIn, 2);
  if (w.endIn > 0 && --w.endIn === 0) {
    if (!isLastStage(w)) startLeave(w);
    else w.stageDone = true;
  }

  keepOnScreen(w);
}

function keepOnScreen(w) {
  const C = w.camera, T = ST();
  const heroes = w.actors.filter((a) => a.kind === "hero" && a.state !== "out");
  // Keep heroes on the screen (research: modes.md, heroes held between the screen's edges; a ridden beast between
  // 48 and 272), whatever they're doing: riding, getting on, held by a giant.
  w.bounds.xMin = C.x + 8; w.bounds.xMax = C.x + C.width - 8;
  for (const h of heroes) {
    const ride = h.riding && w.actors.find((b) => b.id === h.riding);
    const [lo, hi] = ride ? [C.x + T.riddenBeastScreen[0], C.x + T.riddenBeastScreen[1]] : h.state === "held" ? [C.x, C.x + C.width] : [w.bounds.xMin, w.bounds.xMax];
    const x = Math.min(Math.max(h.x, lo), hi);
    if (x !== h.x) { h.x = x; if (ride) ride.x = x; }
  }
}

// Is this actor on the screen (for anything that leaves it)?
export const onScreen = (w, a, margin = 0) => !w.camera || (a.x >= w.camera.x - margin && a.x <= w.camera.x + w.camera.width + margin);
