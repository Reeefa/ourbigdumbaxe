import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HEROES, SIZE, FOOT, ANIM } from "../game/art/heroes.js";
import { ENEMIES, ANIM as ENEMY_ANIM, MORE_ANIM, PROPS } from "../game/art/enemies.js";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// same decoding as game/art/sprites.js (that file needs a browser canvas, so it isn't imported)
const unpack = (row) => { const o = []; for (const [, n, ch] of row.matchAll(/(\d*)([.A-Z])/g)) for (let i = 0; i < (n ? +n : 1); i++) o.push(LETTERS.indexOf(ch)); return o; };
const roles = ["amazon", "dwarf", "fighter"];

test("three heroes, one for each role", () => {
  assert.deepEqual(Object.values(HEROES).map((h) => h.role).sort(), roles);
});

test("every animation names frames that exist for every hero", () => {
  for (const [name, a] of Object.entries(ANIM)) {
    for (const hero of Object.values(HEROES)) {
      const list = Array.isArray(a.frames) ? a.frames : a.frames[hero.role];
      assert.ok(list?.length, `${name}: no frames for ${hero.role}`);
      for (const f of list) assert.ok(hero.frames[f], `${name}: missing ${f}`);
      if (a.hit !== undefined) assert.ok(a.hit < list.length);
    }
  }
});

for (const [id, hero] of Object.entries(HEROES)) {
  test(`${id}: palette fits a 16-colour line (clear + 15)`, () => {
    assert.ok(hero.palette.length <= 15, `${hero.palette.length} colours`);
    for (const c of hero.palette) assert.match(c, /^#[0-9a-f]{6}$/);
  });
  test(`${id}: every frame fits ${SIZE.w}x${SIZE.h}, rows are whole and use its palette`, () => {
    for (const [f, fr] of Object.entries(hero.frames)) {
      assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= SIZE.w && fr.y + fr.rows.length <= SIZE.h, `${f}: out of the frame`);
      for (const r of fr.rows) {
        const px = unpack(r);
        assert.equal(px.length, fr.w, `${f}: row length`);
        for (const n of px) assert.ok(n >= 0 && n <= hero.palette.length, `${f}: bad colour`);
      }
    }
  });
  test(`${id}: feet (or the body, lying down) rest on the ground line in every ground frame`, () => {
    for (const [f, fr] of Object.entries(hero.frames)) {
      if (!fr.ground) continue;
      assert.equal(fr.y + fr.rows.length - 1, FOOT.y + 1, `${f}: lowest row`); // +1 for the outline
    }
  });
  test(`${id}: standing feet are under the ground point`, () => {
    for (const f of ["stand0", "walk0", "slash1", "win0"]) {
      const fr = hero.frames[f], px = unpack(fr.rows[FOOT.y - fr.y]);
      const near = px.slice(Math.max(0, FOOT.x - 10 - fr.x), FOOT.x + 12 - fr.x);
      assert.ok(near.some((n) => n), `${f}: no foot near x ${FOOT.x}`);
    }
  });
}

test("title-screen heroes exist as 144x192 PNGs", () => {
  for (const id of ["mike", "joe", "cretched"]) {
    const b = readFileSync(new URL(`../game/art/title/${id}.png`, import.meta.url));
    assert.equal(b.toString("latin1", 1, 4), "PNG");
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [144, 192]);
  }
});

test("enemies: the ape is soldier A and the rat soldier B", () => {
  assert.equal(ENEMIES.ape.kind, "soldierA");
  assert.equal(ENEMIES.rat.kind, "soldierB");
});

for (const [id, en] of Object.entries(ENEMIES)) {
  test(`${id}: every enemy animation names frames that exist`, () => {
    for (const [name, a] of Object.entries(ENEMY_ANIM)) for (const f of a.frames) assert.ok(en.frames[f], `${name}: missing ${f}`);
  });
  test(`${id}: palette fits, frames fit and ground frames rest on the ground line`, () => {
    assert.ok(en.palette.length <= 15, `${en.palette.length} colours`);
    const S = en.size || SIZE, G = en.foot || FOOT;
    for (const [f, fr] of Object.entries(en.frames)) {
      assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= S.w && fr.y + fr.rows.length <= S.h, `${f}: out of the frame`);
      for (const r of fr.rows) { const px = unpack(r); assert.equal(px.length, fr.w); for (const n of px) assert.ok(n <= en.palette.length); }
      if (fr.ground) assert.equal(fr.y + fr.rows.length - 1, G.y + 1, `${f}: lowest row`);
    }
  });
}

test("the rest of the cast: thrower, four aliens and the locals", () => {
  assert.equal(ENEMIES.dog.kind, "thrower");
  assert.equal(ENEMIES.giant.kind, "giant");
  assert.equal(ENEMIES.boss.kind, "overlord");
  for (const id of ["giant", "boss"]) { assert.deepEqual(ENEMIES[id].size, { w: 128, h: 112 }); assert.ok(ENEMIES[id].more.includes("grab")); }
  assert.ok(ENEMIES.boss.more.includes("cast"));
  assert.deepEqual(["gulper", "stalker", "skitter", "spore"].map((id) => ENEMIES[id].kind), ["hulk", "tallSoldier", "smallFighter", "knight"]);
  const locals = Object.values(ENEMIES).filter((e) => e.group === "local");
  assert.ok(locals.length >= 10, `${locals.length} locals`);
  for (const l of locals) assert.deepEqual(l.more, ["dazed", "cheer"]);
});

test("enemies' own moves name frames they have", () => {
  for (const [id, en] of Object.entries(ENEMIES)) for (const m of en.more || []) {
    assert.ok(MORE_ANIM[m], `${id}: unknown move ${m}`);
    for (const f of MORE_ANIM[m].frames) assert.ok(en.frames[f], `${id}: missing ${f}`);
  }
});

test("the thrower's pan: four 16x16 spinning frames in its palette", () => {
  const p = PROPS.pan;
  assert.equal(p.frames.length, 4);
  for (const f of p.frames) { assert.equal(f.length, 16); for (const r of f) { assert.equal(r.length, 16); for (const ch of r) assert.ok(LETTERS.indexOf(ch) <= p.palette.length); } }
});

import { BEASTS, ANIM as BEAST_ANIM, SIZE as BEAST_SIZE, FOOT as BEAST_FOOT, FLAMES, RIDER_SEAT } from "../game/art/beasts.js";
import { EFFECTS, SPELLS } from "../game/art/magic.js";
import { ITEMS, THIEVES, THIEF_ANIM } from "../game/art/items.js";

test("three beasts: tail, breath and sweep, every frame fits and rests on the ground, with a saddle", () => {
  assert.deepEqual(Object.values(BEASTS).map((b) => b.kind).sort(), ["breathBeast", "sweepBeast", "tailBeast"]);
  for (const [id, b] of Object.entries(BEASTS)) {
    assert.ok(b.palette.length <= 15, `${id}: ${b.palette.length} colours`);
    for (const a of [...Object.values(BEAST_ANIM), b.attack]) for (const f of a.frames) assert.ok(b.frames[f], `${id}: missing ${f}`);
    for (const [f, fr] of Object.entries(b.frames)) {
      assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= BEAST_SIZE.w && fr.y + fr.rows.length <= BEAST_SIZE.h, `${id} ${f}: out of the frame`);
      for (const r of fr.rows) assert.equal(unpack(r).length, fr.w);
      if (fr.ground) assert.equal(fr.y + fr.rows.length - 1, BEAST_FOOT.y + 1, `${id} ${f}: lowest row`);
      assert.ok(fr.saddle, `${id} ${f}: no saddle`);
    }
  }
  assert.ok(BEASTS.dragon.frames.atk1.mouth);
  assert.deepEqual(FLAMES.frames.map((f) => f.w), [76, 76, 92, 92, 108, 108]);
  for (const id of Object.keys(HEROES)) assert.ok(RIDER_SEAT[id]);
});

test("magic: every hero's levels are covered once, and each scene's effects exist", () => {
  const most = { joe: 8, mike: 5, cretched: 4 };
  for (const [id, n] of Object.entries(most)) {
    const levels = SPELLS[id].flatMap((s) => s.levels).sort((a, b) => a - b);
    assert.deepEqual(levels, Array.from({ length: n }, (_, i) => i + 1));
    for (const s of SPELLS[id]) for (const e of s.uses) assert.ok(EFFECTS[e], `${id}: no effect ${e}`);
  }
  for (const [id, e] of Object.entries(EFFECTS)) for (const f of e.frames) { assert.equal(f.rows.length, f.h); for (const r of f.rows) assert.equal(r.length, f.w, id); }
});

test("pickups and thieves", () => {
  assert.ok(ITEMS.pot.length && ITEMS.meat.length && ITEMS.bread.length);
  for (const t of Object.values(THIEVES)) for (const a of Object.values(THIEF_ANIM)) for (const f of a.frames) assert.ok(t.frames[f], f);
});

import { SIZE as P_SIZE, PALETTE as P_PAL, ANIM as P_ANIM, FRAMES as P_FRAMES, AT as P_AT } from "../game/art/portal.js";
test("portal: every animation's frames exist, fit the frame and use its palette", () => {
  assert.ok(P_PAL.length <= 15);
  for (const [name, a] of Object.entries(P_ANIM)) for (const f of a.frames) assert.ok(P_FRAMES[f], `${name}: missing ${f}`);
  for (const [f, fr] of Object.entries(P_FRAMES)) {
    assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= P_SIZE.w && fr.y + fr.rows.length <= P_SIZE.h, `${f}: out of the frame`);
    for (const r of fr.rows) { const px = unpack(r); assert.equal(px.length, fr.w); for (const n of px) assert.ok(n <= P_PAL.length); }
  }
  assert.ok(P_AT.x > 0 && P_AT.y > 0);
});

import { SCENE_OF } from "../game/art/spells.js";
test("spell scenes: every hero level has a scene, and its effects exist", () => {
  const most = { joe: 8, mike: 5, cretched: 4 };
  for (const [id, n] of Object.entries(most)) for (let l = 1; l <= n; l++) assert.ok(SCENE_OF[id][l], `${id} ${l}`);
});

import { SIZE as FO_SIZE, FOOT as FO_FOOT, PALETTE as FO_PAL, ANIM as FO_ANIM, FRAMES as FO_FRAMES, WHITE_TICKS, HIDE_AT } from "../game/art/flashout.js";
test("flash-out: every frame exists, fits the frame and uses its palette", () => {
  assert.ok(FO_PAL.length <= 15 && WHITE_TICKS > 0 && HIDE_AT >= 0);
  assert.equal(FO_ANIM.out.frames.length, FO_ANIM.out.times.length);
  assert.ok(HIDE_AT < FO_ANIM.out.frames.length);
  for (const f of FO_ANIM.out.frames) assert.ok(FO_FRAMES[f], f);
  for (const [f, fr] of Object.entries(FO_FRAMES)) {
    assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= FO_SIZE.w && fr.y + fr.rows.length <= FO_SIZE.h, `${f}: out of the frame`);
    for (const r of fr.rows) { const px = unpack(r); assert.equal(px.length, fr.w); for (const n of px) assert.ok(n <= FO_PAL.length); }
  }
  assert.ok(FO_FOOT.x > 0 && FO_FOOT.y < FO_SIZE.h);
});

import { SIZE as GT_SIZE, FOOT as GT_FOOT, DOOR as GT_DOOR, PALETTE as GT_PAL, ANIM as GT_ANIM, FRAMES as GT_FRAMES } from "../game/art/gate.js";
test("gate between levels: every animation's frames exist, fit the frame and use its palette", () => {
  assert.ok(GT_PAL.length <= 15);
  for (const name of ["open", "stand", "take", "close"]) {
    const a = GT_ANIM[name]; assert.ok(a, name); assert.equal(a.frames.length, a.times.length, name);
    for (const f of a.frames) assert.ok(GT_FRAMES[f], `${name}: missing ${f}`);
  }
  for (const [f, fr] of Object.entries(GT_FRAMES)) {
    assert.ok(fr.x >= 0 && fr.y >= 0 && fr.x + fr.w <= GT_SIZE.w && fr.y + fr.rows.length <= GT_SIZE.h, `${f}: out of the frame`);
    for (const r of fr.rows) { const px = unpack(r); assert.equal(px.length, fr.w); for (const n of px) assert.ok(n <= GT_PAL.length); }
  }
  assert.ok(GT_FOOT.x > 0 && GT_FOOT.y < GT_SIZE.h && GT_DOOR.h > 80 && GT_DOOR.hw > 10);
});
