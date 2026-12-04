// Jump, dash, dash-jump and back attacks, and the thrust on fallen enemies.
// Cases 9 and 10 are research's (docs/research/heroes.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, stepWorld, runFrames, heroesOf } from "../game/sim/world.js";
import { knockDown } from "../game/sim/combat.js";
import { tuning } from "../game/tuning.js";

const hero = (w) => heroesOf(w)[0];
const foe = (w, i = 0) => w.actors.filter((a) => a.kind === "enemy")[i];
const pts = (a) => (a.health.bars - 1) * a.health.perBar + a.health.points;

function setup({ role = "fighter", dx = 40, kind = "soldierA", variant = 3, more = [] } = {}) {
  return createWorld({ heroes: [{ role, x: 100, z: 40 }], enemies: [{ active: false, kind, variant, x: 100 + dx, z: 40 }, ...more] });
}

// Double tap right, then keep holding: running by the end.
function startRun(w) {
  stepWorld(w, [{ right: true }]); stepWorld(w, [{}]); stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).state, "run");
}

test("standing jump attack: ignored at take-off, hits for 6 low in the jump, knocks down", () => {
  const w = setup({ dx: 36 });
  const e = foe(w), before = pts(e);
  stepWorld(w, [{ jump: true }]);
  stepWorld(w, [{ attack: true }]); // still rising faster than 5: ignored
  assert.equal(hero(w).move, null);
  runFrames(w, 40, [{}]); // on the way down
  stepWorld(w, [{ attack: true }]);
  assert.equal(hero(w).move.name, "jumpAttack");
  runFrames(w, 6, [{}]);
  assert.equal(before - pts(e), tuning.move.moves.jumpAttack.power);
  assert.equal(e.state, "knocked");
  runFrames(w, 80, [{}]);
  assert.equal(hero(w).y, 0);
  assert.equal(hero(w).move, null);
});

test("a jump attack high in the jump passes over a standing enemy (boxes measured up from the hero)", () => {
  const w = setup({ dx: 36 });
  const e = foe(w), before = pts(e);
  stepWorld(w, [{ jump: true }]);
  runFrames(w, 22, [{}]); // near the top
  stepWorld(w, [{ attack: true }]);
  runFrames(w, 6, [{}]);
  assert.equal(pts(e), before);
});

test("jump attack swings once: no second hit from the same jump", () => {
  const w = setup({ dx: 36 });
  stepWorld(w, [{ jump: true }]); runFrames(w, 8, [{}]);
  stepWorld(w, [{ attack: true }]); runFrames(w, 3, [{}]);
  stepWorld(w, [{ attack: true }]);
  assert.equal(hero(w).move.name, "jumpAttack");
  assert.ok(hero(w).move.t > 2);
});

test("case 9: running jump with attack held thrusts down for 12 until landing", () => {
  const w = setup({ dx: 300 });
  startRun(w);
  stepWorld(w, [{ right: true, jump: true }]);
  stepWorld(w, [{ right: true, attack: true }]); // rising too fast: ignored
  assert.equal(hero(w).move, null);
  runFrames(w, 14, [{ right: true }]);
  stepWorld(w, [{ right: true, attack: true }]);
  runFrames(w, 6, [{ right: true, attack: true }]);
  assert.equal(hero(w).move.name, "dashJumpThrust");
  let landed = false;
  for (let i = 0; i < 120 && !landed; i++) {
    stepWorld(w, [{ right: true, attack: true }]);
    if (hero(w).state !== "jump") landed = true;
    else assert.equal(hero(w).move.name, "dashJumpThrust");
  }
  assert.ok(landed);
});

test("thrust hits a standing enemy near the feet for 12, as the hero comes down", () => {
  const w = setup({ dx: 255 });
  const e = foe(w), before = pts(e);
  startRun(w);
  stepWorld(w, [{ right: true, jump: true }]);
  runFrames(w, 10, [{ right: true }]);
  stepWorld(w, [{ right: true }]); runFrames(w, 4, [{ right: true }]);
  for (let i = 0; i < 120 && hero(w).state === "jump"; i++) stepWorld(w, [{ right: true, attack: true }]);
  assert.equal(before - pts(e), tuning.move.moves.dashJumpThrust.power);
});

test("letting go of attack after the thrust starts leaves the falling pose: no hit", () => {
  const w = setup({ dx: 200 });
  const e = foe(w), before = pts(e);
  startRun(w);
  stepWorld(w, [{ right: true, jump: true }]);
  runFrames(w, 14, [{ right: true }]);
  stepWorld(w, [{ right: true, attack: true }]);
  runFrames(w, 6, [{ right: true, attack: true }]);
  stepWorld(w, [{ right: true }]);
  assert.equal(hero(w).move.name, "fall");
  for (let i = 0; i < 120 && hero(w).state === "jump"; i++) stepWorld(w, [{ right: true }]);
  assert.equal(pts(e), before);
});

test("no down-stab: the thrust does nothing to an enemy lying down", () => {
  const w = setup({ dx: 255 });
  const e = foe(w), before = pts(e);
  startRun(w);
  stepWorld(w, [{ right: true, jump: true }]);
  runFrames(w, 15, [{ right: true }]);
  knockDown(w, e, 1);
  for (let i = 0; i < 40 && e.state !== "down"; i++) stepWorld(w, [{ right: true, attack: true }]);
  assert.equal(e.state, "down");
  e.x = 355; // where the thrust comes down
  for (let i = 0; i < 120 && hero(w).state === "jump"; i++) stepWorld(w, [{ right: true, attack: true }]);
  assert.equal(pts(e), before);
});

test("down-stab (owner's addition): attack over a lying enemy stabs it once; it stays down", () => {
  const w = setup({ dx: 30 });
  const e = foe(w);
  knockDown(w, e, 1);
  for (let i = 0; i < 60 && e.state !== "down"; i++) stepWorld(w, [{}]);
  e.x = 120; // at the hero's feet
  const before = pts(e), D = tuning.move.downStab;
  stepWorld(w, [{ attack: true }]);
  assert.equal(hero(w).move.name, "downStab");
  runFrames(w, D.frames, [{}]);
  assert.equal(before - pts(e), D.power);
  assert.equal(e.state, "down");
  stepWorld(w, [{ attack: true }]); // once per knockdown: now an ordinary swing, which passes over
  assert.notEqual(hero(w).move?.name, "downStab");
  runFrames(w, 25, [{}]);
  assert.equal(before - pts(e), D.power);
});

test("down-stab finishes a lying enemy with no health left, and scores", () => {
  const w = setup({ dx: 30, variant: 0 });
  const e = foe(w);
  e.health.bars = 1; e.health.points = 2;
  knockDown(w, e, 1);
  for (let i = 0; i < 60 && e.state !== "down"; i++) stepWorld(w, [{}]);
  e.x = 120;
  stepWorld(w, [{ attack: true }]);
  runFrames(w, tuning.move.downStab.frames, [{}]);
  assert.equal(e.state === "dead" || e.gone, true);
  assert.equal(hero(w).score, 1);
});

test("no down-stab on an enemy lying behind the hero or out of range", () => {
  for (const x of [60, 170]) {
    const w = setup({ dx: 30 });
    const e = foe(w);
    knockDown(w, e, 1);
    for (let i = 0; i < 60 && e.state !== "down"; i++) stepWorld(w, [{}]);
    e.x = x;
    stepWorld(w, [{ attack: true }]);
    assert.notEqual(hero(w).move?.name, "downStab", `x ${x}`);
  }
});

test("case 10: dash attack that connects bounces back a quarter of run speed, rising 1.5", () => {
  const w = setup({ dx: 70 });
  const e = foe(w), before = pts(e);
  startRun(w);
  stepWorld(w, [{ right: true, attack: true }]);
  assert.equal(hero(w).state, "dash");
  for (let i = 0; i < 20 && hero(w).state === "dash"; i++) stepWorld(w, [{ right: true }]);
  const h = hero(w);
  assert.equal(h.state, "bounce");
  assert.equal(h.vx, -tuning.hero.run.fighter * tuning.hero.dashBounce.backOfRun);
  assert.equal(h.vy, tuning.hero.dashBounce.up);
  assert.equal(before - pts(e), tuning.move.moves.dashAttack.power);
  assert.equal(e.state, "knocked");
  runFrames(w, 40, [{}]);
  assert.equal(h.y, 0);
  assert.equal(h.state, "stand");
});

test("dash attack that misses slides 20 frames and lands", () => {
  const w = setup({ dx: 600 });
  startRun(w);
  stepWorld(w, [{ right: true, attack: true }]);
  runFrames(w, 18, [{}]);
  assert.equal(hero(w).state, "dash");
  stepWorld(w, [{}]);
  assert.equal(hero(w).state, "stand");
  assert.equal(hero(w).y, 0);
});

const BACK_SIDES = { amazon: { front: 6, behind: 6 }, fighter: { front: 6, behind: 6 }, dwarf: { front: 6, behind: 6 } };
for (const role of ["amazon", "fighter", "dwarf"]) {
  test(`${role} back attack: attack and jump together, the role's hits for 6, ends on the ground`, () => {
    const w = createWorld({
      heroes: [{ role, x: 200, z: 40 }],
      enemies: [{ active: false, kind: "soldierA", variant: 3, x: 228, z: 40 }, { active: false, kind: "soldierA", variant: 3, x: 172, z: 40 }],
    });
    const [front, back] = [foe(w, 0), foe(w, 1)];
    const p0 = [pts(front), pts(back)];
    stepWorld(w, [{ attack: true, jump: true }]);
    assert.equal(hero(w).state, "back");
    for (let i = 0; i < 120 && hero(w).state === "back"; i++) stepWorld(w, [{}]);
    assert.equal(hero(w).y, 0);
    assert.ok(["stand", "walk"].includes(hero(w).state));
    assert.equal(p0[0] - pts(front), BACK_SIDES[role].front, "front");
    assert.equal(p0[1] - pts(back), BACK_SIDES[role].behind, "behind");
  });
}

test("back attack from the reader's back flag, and not in the air", () => {
  const w = setup({ dx: 300 });
  stepWorld(w, [{ back: true }]);
  assert.equal(hero(w).state, "back");
  const w2 = setup({ dx: 300 });
  stepWorld(w2, [{ jump: true }]); runFrames(w2, 10, [{}]);
  stepWorld(w2, [{ attack: true, jump: true }]);
  assert.equal(hero(w2).state, "jump");
});
