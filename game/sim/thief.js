// The camp between stages 1-4: the heroes sleep, thieves hop in for the sacks, run past whoever holds
// pots, then mill about. Every hit knocks a thief down and shakes one item out of its sack; a thief that
// is knocked down with nothing left runs off. Thieves can't be beaten and never attack.
// Numbers from tuning.camp (research: stages.md "Thieves in full"); the camp's layout is ours (rule 2).
//
//   if (w.stageDone && startCamp(w)) ...   // false after stages with no camp (5 and up)
//   stepWorld(w, inputs) ...                // until w.camp.done, then on to the next stage

import { tuning } from "../tuning.js";
import { rngOf } from "../engine/rng.js";

const CP = () => tuning.camp;
const between = (rand, [lo, hi]) => lo + rand() * (hi - lo);
const framesBetween = (rand, [lo, hi]) => lo + Math.floor(rand() * (hi - lo + 1));

// Set up the camp after the stage just finished. Returns false when that stage has no camp.
export function startCamp(w) {
  const sacks = CP().after[String(w.stageId)];
  if (!sacks) return false;
  const width = tuning.stage.screenWidth;
  // Everyone but the heroes leaves: enemies, beasts, pickups and anything in the air.
  w.actors = w.actors.filter((a) => a.kind === "hero");
  w.camera = { x: 0, width, length: width };
  w.bounds = { xMin: 8, xMax: width - 8, zMin: 0, zMax: CP().depth };
  w.spawnQueue = []; w.waiting = []; w.locks = []; w.lock = null; w.go = 0; w.endIn = -1;
  w.stageDone = false;
  w.spell = null; w.portal = null;
  w.terrain = null; // the camp is flat
  w.camp = { after: w.stageId, t: 0, sacks: sacks.map((s) => s.slice()), entered: 0, nextIn: 0, started: false, done: false };
  w.actors.forEach((h, i) => {
    h.riding = null; h.heldBy = null; h.move = null; h.magicLevel = null; h.inPortal = false;
    h.vx = h.vy = h.vz = 0; h.y = 0; h.gy = 0;
    if (h.state === "out") return;
    const [x, z] = CP().sleepSpots[i % CP().sleepSpots.length];
    h.x = x; h.z = z; h.facing = x < width / 2 ? 1 : -1;
    if (h.state !== "dead") { h.state = "sleep"; h.t = 0; }
  });
  return true;
}

// One frame of the camp, after everyone has moved: thieves come in one by one; the camp ends when
// they're all gone or time runs out.
export function stepCamp(w, addEnemy) {
  const c = w.camp;
  if (!c || c.done) return;
  c.t++;
  if (!c.started && w.actors.some((h) => h.kind === "hero" && h.state !== "sleep" && h.state !== "out" && h.state !== "dead")) c.started = true;
  if (c.sacks.length && --c.nextIn <= 0) {
    enterThief(w, addEnemy, c.sacks.shift(), c.entered === 0);
    c.entered++;
    c.nextIn = CP().entryGap;
  }
  const thieves = w.actors.some((a) => a.type === "thief" && !a.gone);
  if (c.t >= CP().maxFrames || (!c.sacks.length && !thieves)) c.done = true;
}

function enterThief(w, addEnemy, items, first) {
  const rand = rngOf(w), H = CP().hop;
  const z = Math.round(between(rand, [16, CP().depth - 16]));
  const e = addEnemy(w, { kind: "thief", x: w.camera.x + CP().enterX, z, facing: 1 });
  e.carry = { items: items.slice() };
  e.state = "hop"; e.t = 0;
  e.hop = { speed: first ? H.firstSpeed : rand.pick(H.speeds), rest: first ? H.firstRest : rand.pick(H.rest), resting: 0 };
  e.entered = true;
  return e;
}

// One frame of a thief that isn't reacting to a hit (called from stepEnemy).
export function stepThief(w, e) {
  const C = CP(), rand = rngOf(w), cam = w.camera, b = w.bounds;
  e.t++;
  switch (e.state) {
    case "hop": { // hopping in from the left
      const H = C.hop;
      if (e.y > 0 || e.vy > 0) {
        e.x += e.hop.speed; e.y += e.vy;
        e.vy -= tuning.hero.gravity;
        if (e.y <= 0) { e.y = 0; e.vy = 0; e.hop.resting = e.hop.rest; }
        return;
      }
      if ((w.camp?.started || e.x >= cam.x + cam.width / 2) && e.x >= b.xMin) { e.state = "wait"; e.t = 0; return; }
      if (e.hop.resting > 0) e.hop.resting--;
      else e.vy = H.up;
      return;
    }
    case "wait":
      if (e.t >= C.becomeThiefWait) {
        // Off to each hero holding pots, from the left.
        e.potRun = w.actors.filter((h) => h.kind === "hero" && h.pots > 0 && h.state !== "out")
          .sort((a, b2) => a.x - b2.x).map((h) => h.id);
        e.state = "run"; e.t = 0;
      }
      return;
    case "run": {
      const h = w.actors.find((a) => a.id === e.potRun?.[0]);
      if (!h) { e.potRun = []; return startWander(w, e, rand); }
      const dx = h.x - e.x;
      e.facing = Math.sign(dx) || e.facing;
      if (Math.abs(dx) <= C.runToPots) { e.x = h.x; e.potRun.shift(); if (!e.potRun.length) startWander(w, e, rand); }
      else e.x += Math.sign(dx) * C.runToPots;
      return;
    }
    case "walk": // milling about, bouncing off the edges
      e.x += e.vx; e.z += e.vz;
      if (e.x < b.xMin || e.x > b.xMax) { e.vx = -e.vx; e.x = Math.min(Math.max(e.x, b.xMin), b.xMax); }
      if (e.z < b.zMin || e.z > b.zMax) { e.vz = -e.vz; e.z = Math.min(Math.max(e.z, b.zMin), b.zMax); }
      if (e.vx) e.facing = Math.sign(e.vx);
      if (e.t >= e.dur) { e.state = "stand"; e.t = 0; e.vx = e.vz = 0; e.dur = framesBetween(rand, C.standFrames); }
      return;
    case "stand": // also where it lands after getting up from a hit
      if (e.fleeing) { e.state = "flee"; e.t = 0; e.facing = -1; return; }
      if (e.dur === undefined) e.dur = framesBetween(rand, C.standFrames);
      if (e.t >= e.dur) startWander(w, e, rand);
      return;
    case "flee": // empty: off to the left, can't be hit any more
      e.x -= C.leaveSpeed; e.facing = -1;
      if (e.x < cam.x - 48) e.gone = true;
      return;
    default:
      e.state = "stand"; e.t = 0; e.dur = undefined;
  }
}

function startWander(w, e, rand) {
  const C = CP().wander, cam = w.camera, b = w.bounds;
  const sx = Math.sign(cam.x + cam.width / 2 - e.x) || (rand() < 0.5 ? -1 : 1);
  const sz = Math.sign((b.zMin + b.zMax) / 2 - e.z) || (rand() < 0.5 ? -1 : 1);
  e.vx = sx * between(rand, C.sideways);
  e.vz = sz * between(rand, C.depth);
  e.state = "walk"; e.t = 0; e.dur = framesBetween(rand, C.frames);
}
