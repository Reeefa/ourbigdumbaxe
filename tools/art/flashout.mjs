// The flash-out: a beaten local, or one knocked into a pit or water, flashes away (owner, 2026-12-06).
// Locals are never killed and no longer sit up dazed. Drawn in code, our own picture.
// How it plays (the renderer's side):
//   1. WHITE_TICKS: the local's own last picture blinks solid white (every other 2 ticks), where it lies or falls.
//   2. Then ANIM.out plays once, its FOOT on the local's ground point (in a pit: the pit's lip). From frame
//      HIDE_AT on, the local is not drawn any more. When it ends the local is gone.
// Gold-white light with the portal's lilac and pink in the sparks: they're sent safely away, not hurt.
// Writes:
//   game/art/flashout.js       palette, frames, animation, timings
//   docs/art/flashout.png      every frame, 3x
//   docs/art/flashout.gif      a local knocked down and flashing away, and one falling into a pit, 3x
// Run: node tools/art/flashout.mjs   (the gif needs python3 with Pillow)
import { Pix, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SIZE = { w: 72, h: 112 }, FOOT = { x: 36, y: 104 };
// 1 deep gold edge, 2 gold, 3 pale yellow, 4 cream, 5 white, 6 lilac spark, 7 pink spark
const PAL = ["#b8661c", "#f0a830", "#ffe48a", "#fff6d8", "#ffffff", "#cca1db", "#ff8ad8"];
const frac = (v) => v - Math.floor(v);
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const FX = FOOT.x, FY = FOOT.y;

// a soft glow blob: rings of colour from the edge in
function glow(px, cx, cy, rx, ry, core = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const r = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (r > 1) continue;
    const c = r < 0.45 * core ? 5 : r < 0.7 * core ? 4 : r < 0.86 ? 3 : r < 0.95 ? 2 : 1;
    if (c > px.get(x, y) || px.get(x, y) === 0) px.set(x, y, c);
  }
}
// an upright beam from the ground up: w half-width, top y; white core, gold edges
function beam(px, w, top, bottom = FY) {
  for (let y = top; y <= bottom; y++) {
    const taper = Math.min(1, (y - top) / 10 + 0.25); // thin at the top
    const hw = Math.max(0.6, w * taper);
    for (let x = Math.floor(FX - hw - 1); x <= FX + hw + 1; x++) {
      const d = Math.abs(x + 0.5 - FX) / hw;
      if (d > 1.15) continue;
      const c = d < 0.4 ? 5 : d < 0.7 ? 4 : d < 0.95 ? 3 : 2;
      if (c > px.get(x, y)) px.set(x, y, c);
    }
  }
}
// a four-point star
function star(px, x, y, n, c) {
  px.set(x, y, 5);
  for (let k = 1; k <= n; k++) { const e = k === n ? c : k === n - 1 ? 3 : 4; px.set(x + k, y, e); px.set(x - k, y, e); px.set(x, y + k, e); px.set(x, y - k, e); }
}
// the footprint: a flat ring of light on the ground
function ring(px, rx, ry, c) {
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; px.set(FX + Math.cos(a) * rx, FY + Math.sin(a) * ry, c); }
}
// sparks rising: t 0..1 how far up they've got
function sparks(px, t, n, spread, keep = 1) {
  for (let i = 0; i < n; i++) {
    if (hash(i, 9) > keep) continue;
    const sx = FX + (i % 2 ? 1 : -1) * (0.15 + 0.85 * hash(i, 1)) * spread * 0.5 * (0.6 + t), sy = FY - 8 - hash(i, 2) * 50 - t * (30 + hash(i, 3) * 40);
    const c = i % 3 === 0 ? 7 : i % 3 === 1 ? 6 : 3;
    if (hash(i, 4) < 0.35 && t < 0.7) star(px, sx, sy, 2, c); else { px.set(sx, sy, c); if (t < 0.5) px.set(sx, sy + 1, 2); }
  }
}

const pics = {};
// 0: the pop: a burst of white low and wide over where they lie (or fall), a ring on the ground, rays out
pics.out0 = (() => { const px = new Pix(SIZE.w, SIZE.h);
  glow(px, FX, FY - 14, 27, 18, 1.2); ring(px, 31, 6, 3); ring(px, 29, 5, 4);
  for (const [dx, dy] of [[1, -0.25], [-1, -0.25], [0.7, -0.7], [-0.7, -0.7], [0.25, -1], [-0.25, -1]]) for (let k = 4; k < 11; k++) px.set(FX + dx * (27 + k) , FY - 14 + dy * (18 + k), k < 7 ? 4 : 3);
  return px; })();
// 1: squeezed to a tall column of light, stars at the edges
pics.out1 = (() => { const px = new Pix(SIZE.w, SIZE.h);
  glow(px, FX, FY - 14, 16, 14, 1.1); glow(px, FX, FY - 34, 9, 30, 1.1); beam(px, 7, 10); ring(px, 18, 4, 3); ring(px, 16, 3, 4);
  star(px, FX - 14, FY - 44, 3, 6); star(px, FX + 13, FY - 20, 3, 7); star(px, FX + 9, FY - 58, 2, 6);
  return px; })();
// 2: the column thins and shoots up, sparks lift off
pics.out2 = (() => { const px = new Pix(SIZE.w, SIZE.h);
  beam(px, 4, 2); ring(px, 13, 3, 2); sparks(px, 0.15, 14, 30);
  return px; })();
// 3: a thread of light, the bottom already gone
pics.out3 = (() => { const px = new Pix(SIZE.w, SIZE.h);
  beam(px, 1.6, 0, FY - 22); sparks(px, 0.4, 14, 34); star(px, FX, FY - 22, 3, 7);
  return px; })();
// 4-5: only the sparks, rising and going out
pics.out4 = (() => { const px = new Pix(SIZE.w, SIZE.h); sparks(px, 0.7, 18, 40, 0.8); star(px, FX, 6, 2, 6); return px; })();
pics.out5 = (() => { const px = new Pix(SIZE.w, SIZE.h); sparks(px, 1, 14, 42, 0.4); return px; })();

const crop = (px) => {
  const b = px.bounds(); if (b.x1 < 0) return { x: 0, y: 0, w: 1, rows: ["."] };
  const all = px.rows(LETTERS).slice(b.y0, b.y1 + 1).map((r) => r.slice(b.x0, b.x1 + 1));
  return { x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, rows: all };
};
const frames = {};
for (const [k, px] of Object.entries(pics)) frames[k] = crop(px);
const ANIM = { out: { frames: Object.keys(pics), times: [5, 5, 4, 4, 5, 5] } };
const WHITE_TICKS = 12, HIDE_AT = 1;

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/flashout.js",
  `// The flash-out of a beaten local (or one knocked into a pit or water), drawn in code by tools/art/flashout.mjs:\n` +
  `// don't edit by hand, run the tool. Frames are ${SIZE.w}x${SIZE.h}, cropped (x, y, w; rows are plain letters,\n` +
  `// palette index 1 = A, "." clear). FOOT goes on the local's ground point (in a pit: the pit's lip).\n` +
  `// Play: the local's last picture blinks solid white for WHITE_TICKS (2 on, 2 off), then ANIM.out once (times in\n` +
  `// ticks at 60 a second); from frame HIDE_AT on the local isn't drawn. Never flipped.\n` +
  `export const SIZE = ${JSON.stringify(SIZE)}, FOOT = ${JSON.stringify(FOOT)};\n` +
  `export const WHITE_TICKS = ${WHITE_TICKS}, HIDE_AT = ${HIDE_AT};\n` +
  `export const PALETTE = ${JSON.stringify(PAL)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const FRAMES = ${JSON.stringify(frames)};\n`);

// ---------- previews ----------
mkdirSync("docs/art", { recursive: true });
{ // every frame on one sheet, 3x
  const order = Object.keys(pics), Z = 3, pad = 6;
  const SW = (order.length * (SIZE.w + pad) + pad) * Z, SH = (SIZE.h + pad * 2) * Z;
  const img = new Uint8Array(SW * SH * 4); for (let i = 0; i < SW * SH; i++) img.set([46, 40, 56, 255], i * 4);
  order.forEach((k, n) => {
    const ox = pad + n * (SIZE.w + pad), oy = pad, px = pics[k];
    for (let j = 0; j < px.h; j++) for (let i = 0; i < px.w; i++) { const c = px.get(i, j); if (!c) continue; const rgb = hex(PAL[c - 1]); for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) img.set([...rgb, 255], (((oy + j) * Z + b) * SW + (ox + i) * Z + a) * 4); }
  });
  writePNG("docs/art/flashout.png", SW, SH, img);
}
try { execFileSync("python3", ["tools/art/flashout-preview.py"], { stdio: "inherit" }); } catch { console.log("(no gif: python3 with Pillow needed)"); }
console.log("wrote game/art/flashout.js, docs/art/flashout.png, docs/art/flashout.gif");
