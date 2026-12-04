// Bosses: the overlord's summons, spell and sweep; the giant's charge.
// Cases from docs/research/bosses.md (3, 4) and "The Overlord, corrected".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { tuning } from "../game/tuning.js";

const OV = tuning.overlord;
const pts = (a) => (a.health.bars - 1) * a.health.perBar + a.health.points;
const boss = (w) => w.actors.find((a) => a.type === "overlord");
const knights = (w) => w.actors.filter((a) => a.type === "knight" && !a.gone);

// Heroes stand still and out of reach (unless placed); the overlord in the middle of a 320 px screen.
function arena({ heroes = [{ x: 20, z: 10 }], bx = 160, bz = 60, extra = [] } = {}) {
  return createWorld({
    heroes: heroes.map((h) => ({ role: "fighter", ...h })),
    enemies: [{ kind: "overlord", x: bx, z: bz }, ...extra],
  });
}
const idle = (w) => heroesOf(w).map(() => ({}));

test("every 180 frames with a slot free: raises the orb 35 frames, lobs it; a knight appears where it lands", () => {
  const w = arena();
  const o = boss(w);
  heroesOf(w)[0].invincible = 100000; // left alone: it stands, so only the timer drives it
  for (let i = 0; i < OV.summonEvery - 1; i++) stepWorld(w, idle(w));
  assert.notEqual(o.move?.name, "summon");
  stepWorld(w, idle(w));
  assert.equal(o.move?.name, "summon");
  assert.equal(o.move.orbUp, true);
  for (let i = 0; i < OV.orbHold; i++) stepWorld(w, idle(w));
  const orb = w.actors.find((a) => a.kind === "orb");
  assert.ok(orb, "orb lobbed after 35 frames");
  assert.equal(orb.y, OV.orb.startHeight);
  const x0 = orb.x;
  let n = 0;
  while (!orb.gone && n < 100) { stepWorld(w, idle(w)); n++; }
  assert.ok(n >= 43 && n <= 46, `landed after ${n} frames`);
  const k = knights(w)[0];
  assert.ok(k, "a knight appears");
  assert.ok(Math.abs(Math.abs(k.x - x0) - 132) < 8, `knight ${Math.abs(k.x - x0)} px from the throw`);
});

test("3: 180 frames and no slot free: it casts; each hero loses 8 points and is knocked down", () => {
  const w = arena({ heroes: [{ x: 20, z: 10 }, { x: 300, z: 10 }],
    extra: [0, 1, 2, 3].map((i) => ({ kind: "soldierA", x: 1000 + i * 40, z: 70, active: false })) });
  const before = heroesOf(w).map(pts);
  let cast = false;
  for (let i = 0; i < OV.summonEvery + 5; i++) { stepWorld(w, idle(w)); if (w.spell?.byEnemy) { cast = true; break; } }
  assert.ok(cast, "spell started");
  const sp = w.spell;
  while (w.spell) stepWorld(w, idle(w));
  assert.ok(sp.end > sp.damageAt);
  heroesOf(w).forEach((h, i) => assert.equal(before[i] - pts(h), tuning.magic.enemySpellPower, h.id));
  for (const h of heroesOf(w)) assert.ok(["knocked", "down"].includes(h.state));
  assert.equal(knights(w).length, 0);
});

test("a hero lined up 100+ px away on the screen for 25 frames: it raises the orb and casts", () => {
  const w = arena({ heroes: [{ x: 40, z: 60 }], bx: 200 });
  const o = boss(w);
  let at = -1;
  for (let i = 0; i < 120; i++) { stepWorld(w, idle(w)); if (o.move?.name === "cast") { at = i; break; } }
  assert.ok(at >= OV.castAfterLinedUpFar - 1 && at < 60, `cast chosen at ${at}`);
  for (let i = 0; i < OV.orbHold && !w.spell; i++) stepWorld(w, idle(w));
  assert.ok(w.spell?.byEnemy);
});

test("close in (under 100 px), lined up: the sweep, hit out frames 8-12, 8 power, knockdown, 19 frames", () => {
  const w = arena({ heroes: [{ x: 120, z: 60 }], bx: 200 });
  const o = boss(w), h = heroesOf(w)[0];
  const before = pts(h);
  let t0 = -1;
  for (let i = 0; i < 200; i++) { stepWorld(w, idle(w)); if (o.move?.name === "sweep") { t0 = w.frame; break; } }
  assert.ok(t0 > 0, "swept");
  assert.equal(h.state, "stand");
  while (o.move?.name === "sweep") stepWorld(w, idle(w));
  assert.equal(w.frame - t0, 18); // 19 frames from its start, counted from the frame it began
  assert.equal(before - pts(h), 8);
  assert.ok(["knocked", "down"].includes(h.state));
});

test("the giant charges a hero lined up far off, landing in its stomp pose", () => {
  const w = createWorld({ heroes: [{ role: "fighter", x: 100, z: 40 }], enemies: [{ kind: "giant", x: 300, z: 40 }] });
  const g = w.actors.find((a) => a.type === "giant");
  let dashed = false;
  for (let i = 0; i < 60; i++) { stepWorld(w, [{}]); if (g.move?.name === "dash") { dashed = true; break; } }
  assert.ok(dashed);
  assert.deepEqual(tuning.enemy.attackBoxes.giant[tuning.enemy.moveBoxes.giant.dash[0]].move, "stomp");
});
