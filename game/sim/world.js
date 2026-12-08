// The belt-scroll world: everyone in it, advanced one frame at a time.
// State is plain JSON, so it can be saved, replayed and tested; randomness only from world.rng.
//
//   const w = createWorld({ heroes: [{ role: "fighter" }], seed: 7 });
//   stepWorld(w, [{ right: true }]);          // one frame, one input per hero

import { tuning } from "../tuning.js";
import { createHero, stepHero } from "./hero.js";
import { createEnemy, stepEnemy, stepShot } from "./enemy.js";
import { plan } from "./ai.js";
import { stepSpell, stepPickup } from "./magic.js";
import { stepBeast } from "./mount.js";
import { startStage, stepStage, walkInInputs, startWalkIn } from "./stage.js";
import { stepCamp } from "./thief.js";
import { stepOrb } from "./boss.js";
import { stepDuel } from "./duel.js";
import { snapshot, settle } from "./terrain.js";
import { startArrive, stepPortal, portalHolds, leaveInputs } from "./portal.js";

// Default walkable area until stages bring their own (ours, rule 2). Depth band is the floor strip.
export const DEFAULT_BOUNDS = { xMin: 0, xMax: 100000, zMin: 0, zMax: 80 };

export function createWorld({ heroes = [{ role: "fighter" }], enemies = [], seed = 1, bounds = DEFAULT_BOUNDS, stage = 1, difficulty = "normal", life = tuning.score.lifeOption.default, stageId = null, walkIn = false, portal = false } = {}) {
  const w = {
    frame: 0,
    rng: seed >>> 0,
    stage, difficulty, life,
    bounds: { ...bounds },
    actors: heroes.map((h, i) => createHero({ id: `p${i + 1}`, role: h.role, x: h.x ?? 60 + i * 40, z: h.z ?? 40, facing: h.facing ?? 1, life })),
    nextId: 1,
    spell: null,
  };
  if (stageId !== null) { w.stage = stage === 1 ? stageId : stage; startStage(w, stageId); }
  if (stageId !== null && portal) startArrive(w); // heroes step out of the portal, then walk in (portal.js)
  else if (stageId !== null && walkIn) startWalkIn(w); // heroes walk in on their own, as at every stage start
  for (const e of enemies) addEnemy(w, e);
  return w;
}

export function addEnemy(w, spec) {
  const e = createEnemy({ difficulty: w.difficulty, ...spec, id: `e${w.nextId++}` });
  w.actors.push(e);
  return e;
}

export const enemiesOf = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.gone);

export const heroesOf = (w) => w.actors.filter((a) => a.kind === "hero");

// One frame. `inputs[i]` is the held buttons of hero i ({ left, right, up, down, attack, jump, magic }).
export function stepWorld(w, inputs = []) {
  if (portalHolds(w)) {
    // Stepping out of the portal: everything else waits; each hero walks clear as they come out.
    const at = snapshot(w);
    stepPortal(w, (h) => stepHero(w, h, h.x < w.portal.x + tuning.stage.portal.clear ? { right: true } : {}));
    settle(w, at);
    w.frame++;
    return w;
  }
  if (w.portal?.kind === "leave") inputs = leaveInputs(w, inputs);
  if (w.walkIn) inputs = walkInInputs(w, heroesOf(w).map((_, i) => inputs[i] ?? {}));
  if (w.spell) {
    // A spell is playing: everyone else is frozen; only the buttons are remembered.
    heroesOf(w).forEach((h, i) => {
      const inp = inputs[i] ?? {};
      h.held = { dirX: (inp.right ? 1 : 0) - (inp.left ? 1 : 0), attack: !!inp.attack, jump: !!inp.jump, magic: !!inp.magic };
      if (!inp.magic && h.id !== w.spell.casterId) h.magicLevel = null;
    });
    stepSpell(w);
    w.frame++;
    return w;
  }
  const before = snapshot(w);
  heroesOf(w).forEach((h, i) => { if (!h.inPortal) stepHero(w, h, inputs[i]); });
  if (w.spell) { settle(w, before); w.frame++; return w; } // a spell just started
  plan(w);
  for (const e of w.actors.slice()) {
    if (e.kind === "enemy") stepEnemy(w, e);
    else if (e.kind === "shot") stepShot(w, e);
    else if (e.kind === "pickup") stepPickup(w, e);
    else if (e.kind === "orb") stepOrb(w, e, addEnemy);
  }
  for (const b of w.actors.slice()) if (b.kind === "beast") stepBeast(w, b);
  if (w.camp) stepCamp(w, addEnemy); else if (!w.duel) stepStage(w, addEnemy);
  if (w.duel) stepDuel(w);
  if (w.portal) stepPortal(w, () => {});
  settle(w, before);
  w.actors = w.actors.filter((a) => !(a.gone && a.kind !== "hero"));
  w.frame++;
  return w;
}

// Run several frames with the same inputs (handy in tests).
export function runFrames(w, n, inputs = []) {
  for (let i = 0; i < n; i++) stepWorld(w, typeof inputs === "function" ? inputs(i) : inputs);
  return w;
}
