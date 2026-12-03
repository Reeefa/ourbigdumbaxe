// Ready for punatic.org: the page says the name from game/data/name.js, and has everything step 8
// of "How a game is made" (Games\GAMES.md) asks for.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { stale } from "../tools/web/set-name.js";
import game from "../game/rules.js";
import { ID, NAME } from "../game/data/name.js";

const read = (f) => fs.readFileSync(new URL(`../game/${f}`, import.meta.url));
const html = read("index.html").toString();

test("the page and site files match game/data/name.js", () => {
  assert.deepEqual(stale(), [], "run node tools/web/set-name.js (Build offline file.cmd does it too)");
  assert.equal(game.id, ID);
  assert.equal(game.name, NAME);
});

test("the punatic.org pieces are on the page", () => {
  assert.match(html, /Visitor counter \(Cloudflare Web Analytics\)[\s\S]*19fc6c6607cc496caa055ce079156d92/, "the visitor counter block is missing");
  assert.ok((html.match(/href="https:\/\/punatic\.org\/"[^>]*>More games at punatic\.org</g) ?? []).length >= 1, 'the "More games at punatic.org" link is missing');
});

test("the share picture and icons are there, at the right sizes", () => {
  const og = read("og-image.jpg");
  assert.equal(og[0], 0xff); assert.equal(og[1], 0xd8, "og-image.jpg isn't a JPEG");
  const sof = og.findIndex((b, i) => b === 0xff && (og[i + 1] === 0xc0 || og[i + 1] === 0xc2));
  assert.deepEqual([og.readUInt16BE(sof + 7), og.readUInt16BE(sof + 5)], [1200, 630], "og-image.jpg should be 1200 x 630");
  const icon = read("apple-touch-icon.png");
  assert.deepEqual([icon.readUInt32BE(16), icon.readUInt32BE(20)], [180, 180], "apple-touch-icon.png should be 180 x 180");
  assert.equal(read("favicon.ico").readUInt16BE(0), 0, "favicon.ico isn't an icon file");
});
