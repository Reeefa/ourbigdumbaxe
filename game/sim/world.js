// The belt-scroll world: everyone in it, advanced one frame at a time.
// State is plain JSON, so it can be saved, replayed and tested; randomness only from world.rng.
//
//   const w = createWorld({ heroes: [{ role: "fighter" }], seed: 7 });
//   stepWorld(w, [{ right: true }]);          // one frame, one input per hero

import { createHero, stepHero } from "./hero.js";

// Default walkable area until stages bring their own (ours, rule 2). Depth band is the floor strip.
export const DEFAULT_BOUNDS = { xMin: 0, xMax: 100000, zMin: 0, zMax: 80 };

export function createWorld({ heroes = [{ role: "fighter" }], seed = 1, bounds = DEFAULT_BOUNDS } = {}) {
  return {
    frame: 0,
    rng: seed >>> 0,
    bounds: { ...bounds },
    actors: heroes.map((h, i) => createHero({ id: `p${i + 1}`, role: h.role, x: h.x ?? 60 + i * 40, z: h.z ?? 40, facing: h.facing ?? 1 })),
  };
}

export const heroesOf = (w) => w.actors.filter((a) => a.kind === "hero");

// One frame. `inputs[i]` is the held buttons of hero i ({ left, right, up, down, attack, jump, magic }).
export function stepWorld(w, inputs = []) {
  heroesOf(w).forEach((h, i) => stepHero(h, inputs[i], w.frame, w.bounds));
  w.frame++;
  return w;
}

// Run several frames with the same inputs (handy in tests).
export function runFrames(w, n, inputs = []) {
  for (let i = 0; i < n; i++) stepWorld(w, typeof inputs === "function" ? inputs(i) : inputs);
  return w;
}
