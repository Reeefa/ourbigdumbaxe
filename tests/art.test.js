import { test } from "node:test";
import assert from "node:assert/strict";
import { HEROES, SIZE, FOOT, ANIM } from "../game/art/heroes.js";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";

test("three heroes, one for each role", () => {
  assert.deepEqual(Object.values(HEROES).map((h) => h.role).sort(), ["amazon", "dwarf", "fighter"]);
});

for (const [id, hero] of Object.entries(HEROES)) {
  test(`${id}: palette fits a 16-colour line (clear + 15)`, () => {
    assert.ok(hero.palette.length <= 15, `${hero.palette.length} colours`);
    for (const c of hero.palette) assert.match(c, /^#[0-9a-f]{6}$/);
  });
  test(`${id}: every animation frame exists, is ${SIZE.w}x${SIZE.h} and uses its palette`, () => {
    for (const a of Object.values(ANIM)) for (const f of a.frames) {
      const rows = hero.frames[f];
      assert.ok(rows, `missing ${f}`);
      assert.equal(rows.length, SIZE.h);
      for (const r of rows) {
        assert.equal(r.length, SIZE.w);
        for (const ch of r) assert.ok(LETTERS.indexOf(ch) <= hero.palette.length, `${f}: bad letter ${ch}`);
      }
    }
  });
  test(`${id}: feet rest on the ground point in every frame`, () => {
    for (const [f, rows] of Object.entries(hero.frames)) {
      let bottom = -1;
      rows.forEach((r, y) => { if (/[^.]/.test(r)) bottom = y; });
      assert.equal(bottom, FOOT.y + 1, `${f}: lowest pixel row ${bottom}`); // +1 for the outline
      const row = rows[FOOT.y];
      assert.ok(/[^.]/.test(row.slice(FOOT.x - 8, FOOT.x + 10)), `${f}: no foot near x ${FOOT.x}`);
    }
  });
}

import { readFileSync } from "node:fs";
test("title-screen heroes exist as 144x192 PNGs", () => {
  for (const id of ["mike", "joe", "cretched"]) {
    const b = readFileSync(new URL(`../game/art/title/${id}.png`, import.meta.url));
    assert.equal(b.toString("latin1", 1, 4), "PNG");
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [144, 192]);
  }
});
