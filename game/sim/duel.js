// The duel: one fixed arena screen that never scrolls.
// One player: a ladder of 15 rounds against the computer; each round's line-up comes in from the sides with
// the round's health; the hero keeps its health from round to round, with 1 life, no pots, no continues.
// The round is won when every enemy of it is beaten (no timer); losing the life ends the duel. After the last
// round the hero's bars left are added to its points.
// Two players: one fight, both heroes 10 bars, 1 life, no pots, no enemies; the first to lose the life loses.
// Numbers from tuning.mode (research: modes.md "Duel, in full"); the arena's layout is ours (rule 2).
//
//   const w = createDuel({ heroes: [{ role: "dwarf" }] });    // or { versus: true, heroes: [a, b] }
//   stepWorld(w, inputs) ...   until w.duel.state is "won" (round), "lost", "done" (all rounds) or "over" (versus)
//   nextRound(w)               after the page's round-won screen: the next round, or "done" after the last

import { tuning } from "../tuning.js";
import { createWorld, addEnemy, heroesOf } from "./world.js";
import { makeHealth, beaten } from "./combat.js";
import { createBeast } from "./mount.js";

const MD = () => tuning.mode;

export function createDuel({ heroes = [{ role: "fighter" }], versus = false, seed = 1, difficulty = "normal" } = {}) {
  const A = MD().duelArena;
  const w = createWorld({ heroes, seed, difficulty, bounds: { xMin: A.xMin, xMax: A.xMax, zMin: 0, zMax: A.depth } });
  w.camera = { x: 0, width: A.width, length: A.width };
  w.versus = versus;
  w.stage = 1;
  w.duel = { versus, round: versus ? 0 : 1, rounds: versus ? 0 : MD().duelRounds, state: "fight", winner: null, t: 0 };
  heroesOf(w).forEach((h, i) => {
    h.health = makeHealth(MD().duelHeroBars, tuning.score.healthPointsPerBar.hero);
    resetHero(h, i);
  });
  if (!versus) startRound(w);
  return w;
}

// The original's reset before each round: the hero keeps only its health (and who it is).
function resetHero(h, i) {
  const D = MD().duel, A = MD().duelArena;
  Object.assign(h, { lives: D.lives, pots: D.pots, continues: D.continues, riding: null, heldBy: null, move: null,
    magicLevel: null, vx: 0, vy: 0, vz: 0, y: 0, gy: 0, invincible: 0 });
  h.x = A.startX[i % A.startX.length]; h.z = A.startDepth; h.facing = h.x < A.width / 2 ? 1 : -1;
  if (h.state !== "out") { h.state = "stand"; h.t = 0; }
}

// The round's line-up comes in from the screen's sides, every enemy with the round's bars.
function startRound(w) {
  const d = w.duel, A = MD().duelArena, bars = MD().duelEnemyBars[d.round - 1];
  w.actors = w.actors.filter((a) => a.kind === "hero");
  heroesOf(w).forEach((h, i) => resetHero(h, i));
  MD().duelLineups[d.round - 1].forEach((r, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const x = side > 0 ? A.width + A.enterOff : -A.enterOff;
    const z = A.enterDepths[i % A.enterDepths.length];
    const e = addEnemy(w, { kind: r.kind, variant: r.variant ?? 0, x, z, facing: -side });
    e.health = makeHealth(bars, tuning.score.healthPointsPerBar.enemy);
    e.duel = true;
    if (r.beast) {
      const b = createBeast(w, { type: r.beast, x, z, facing: -side });
      e.riding = b.id; b.riderId = e.id; b.state = "ridden";
    }
  });
  d.state = "fight"; d.t = 0;
}

// After everyone has moved (stepWorld calls it while w.duel is set).
export function stepDuel(w) {
  const d = w.duel;
  if (d.state !== "fight") return;
  d.t++;
  const heroes = heroesOf(w);
  if (d.versus) {
    const loser = heroes.find((h) => h.state === "out");
    if (loser) { d.state = "over"; d.winner = heroes.find((h) => h !== loser)?.id ?? null; }
    return;
  }
  if (heroes.every((h) => h.state === "out")) { d.state = "lost"; return; }
  const left = w.actors.some((a) => a.kind === "enemy" && a.duel && !a.gone && !beaten(a));
  if (!left) d.state = "won";
}

// On after a won round: the next one, or the end of the ladder (bars left added to the points).
export function nextRound(w) {
  const d = w.duel;
  if (d.state !== "won") return false;
  if (d.round >= d.rounds) {
    for (const h of heroesOf(w)) if (h.state !== "out" && MD().duel.scoreAddsBarsLeft) h.score += h.health.bars;
    d.state = "done";
    return false;
  }
  d.round++;
  startRound(w);
  return true;
}
