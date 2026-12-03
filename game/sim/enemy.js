// Enemies: making one from tuning.enemy.kinds, and its frame. Patterns (walking up, attacking) come later;
// for now an enemy stands, takes hits and reacts.

import { tuning } from "../tuning.js";
import { makeHealth, stepReaction } from "./combat.js";

export function createEnemy({ id, kind, variant = 0, x = 0, z = 0, facing = -1, difficulty = "normal" }) {
  const K = tuning.enemy.kinds[kind];
  if (!K) throw new Error(`Unknown enemy kind: ${kind}`);
  let bars = K.bars[Math.min(variant, K.bars.length - 1)];
  if (difficulty === "easy") bars = Math.max(1, bars + tuning.enemy.easierSettingBars);
  return {
    id, kind: "enemy", type: kind, variant,
    x, z, y: 0, vx: 0, vz: 0, vy: 0, facing,
    body: K.body.slice(),
    health: makeHealth(bars, tuning.score.healthPointsPerBar.enemy),
    state: "stand", t: 0, move: null,
    heldBy: null, lastHitBy: null, gone: false,
  };
}

export function stepEnemy(world, e) {
  if (e.gone) return e;
  if (stepReaction(world, e)) return e;
  e.t++;
  return e;
}
