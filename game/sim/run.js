// The run: lives, the death blink, respawn, continues, points and the strength rating.
// Numbers from tuning.score; rules from docs/research/rules.md.

import { tuning } from "../tuning.js";
import { makeHealth } from "./combat.js";

// Bars a life starts with. The original stores the Life option as 0, 1, 2 and adds respawnHealthBonus,
// which comes to the option's own bars (3, 4 or 5).
export function lifeBars(life = tuning.score.lifeOption.default) {
  const S = tuning.score, i = S.lifeOption.choices.indexOf(life);
  return (i < 0 ? 0 : i) + S.respawnHealthBonus;
}

export const fullHealth = (life) => makeHealth(lifeBars(life), tuning.score.healthPointsPerBar.hero);

// Back on the spot with full health, blinking and unhittable for a while.
export function respawn(h) {
  h.health = fullHealth(h.life);
  h.state = "stand"; h.t = 0; h.y = 0;
  h.vx = h.vy = h.vz = 0;
  h.move = null; h.heldBy = null; h.runJump = false;
  h.invincible = tuning.score.respawnInvincibleFrames;
}

// One frame of a hero who has been beaten. Returns true while dead or out (no control).
// dead: blinks for deathBlinkFrames, then loses a life and respawns, or is out when none are left.
export function stepDeath(world, h) {
  if (h.state === "out") return true;
  if (h.state !== "dead") return false;
  if (++h.t < tuning.score.deathBlinkFrames) return true;
  h.lives--; h.deaths++;
  if (h.lives > 0) respawn(h);
  else { h.state = "out"; h.t = 0; }
  return true;
}

// The continue screen's yes: spends a continue for a fresh set of lives. False when none are left.
export function continueHero(world, h) {
  if (h.state !== "out" || h.continues <= 0) return false;
  h.continues--;
  h.lives = tuning.score.livesOnContinue;
  respawn(h);
  return true;
}

// Out with no continues left: that player's game is over.
export const finished = (h) => h.state === "out" && h.continues <= 0;

// Points for beating an enemy: its kind's value × the stage's multiplier, × 3 if magic finished it.
export function pointsFor(world, enemy, { magic = false } = {}) {
  const E = tuning.enemy, K = E.kinds[enemy.type];
  if (!K) return 0;
  const mult = E.scoreStageMultiplier[Math.min(world.stage, E.scoreStageMultiplier.length) - 1] ?? 1;
  return K.score * mult * (magic ? tuning.score.magicFinishMultiplier : 1);
}

export function award(world, hero, enemy, opts) {
  if (hero?.kind !== "hero" || enemy.kind !== "enemy") return 0;
  const p = pointsFor(world, enemy, opts);
  hero.score += p;
  return p;
}

// The final rating, kept ×10 (500 shows as 50.0): points × 10 ÷ deaths (at least 1), plus the Life option bonus.
export function strength({ points, deaths, life = tuning.score.lifeOption.default }) {
  const S = tuning.score.strength;
  return Math.floor((points * S.perKill) / Math.max(1, deaths)) + (S.barBonus[life] ?? 0);
}
