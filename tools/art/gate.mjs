// The portal between levels (owner, 2026-12-06): drawn from the light column (tools/art/flashout.mjs).
// A low wide burst on the ground, squeezed to a column of light that shoots up into the sky, which then opens out
// into a standing doorway of light, gold at the edges, white at the heart, lilac and pink bands rising through it,
// sparks lifting off the ground ring. Our own picture, drawn in code.
// How it plays (the renderer's side; FOOT on the gate's ground point, never flipped):
//   end of a stage: after the pizza restaurant's final fight, "open" once, then "stand" loops. A hero who walks
//     in: "take" plays once over the gate (from its first frame on, that hero isn't drawn), then back to "stand".
//     When everyone is through: "close" once, then nothing.
//   start of a stage: "stand" loops where the heroes come in; they step out of it walking right (draw them over
//     the gate); when they're all out, "close" once.
// Writes:
//   game/art/gate.js        palette, frames, animations, timings
//   docs/art/gate.png       every frame, 2x
//   docs/art/gate.gif       end of a stage (opens, a hero walks in) and start of the next (steps out, it closes), 3x
// Run: node tools/art/gate.mjs   (the gif needs python3 with Pillow)
import { Pix, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SIZE = { w: 112, h: 208 }, FOOT = { x: 56, y: 200 };
// 1 deep gold edge, 2 gold, 3 pale yellow, 4 cream, 5 white (the flash-out's), 6 lilac, 7 pink, 8 plum halo, 9 pale lilac
const PAL = ["#b8661c", "#f0a830", "#ffe48a", "#fff6d8", "#ffffff", "#cca1db", "#ff8ad8", "#8d3a77", "#f2e0fd"];
const frac = (v) => v - Math.floor(v);
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const FX = FOOT.x, FY = FOOT.y;
const HW = 17, TOP = FY - 116; // the open doorway: 35 wide, 116 tall (heroes are about 76)
const put = (px, x, y, c) => { if (c > px.get(Math.round(x), Math.round(y))) px.set(x, y, c); };

function glow(px, cx, cy, rx, ry, core = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const r = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (r > 1) continue;
    put(px, x, y, r < 0.45 * core ? 5 : r < 0.7 * core ? 4 : r < 0.86 ? 3 : r < 0.95 ? 2 : 1);
  }
}
// a thin upright beam, white core, gold edges, from top to bottom
function beam(px, w, top, bottom) {
  for (let y = top; y <= bottom; y++) {
    const hw = Math.max(0.6, w * Math.min(1, (y - top) / 12 + 0.3));
    for (let x = Math.floor(FX - hw - 1); x <= FX + hw + 1; x++) {
      const d = Math.abs(x + 0.5 - FX) / hw;
      if (d <= 1.15) put(px, x, y, d < 0.4 ? 5 : d < 0.7 ? 4 : d < 0.95 ? 3 : 2);
    }
  }
}
function star(px, x, y, n, c) {
  px.set(x, y, 5);
  for (let k = 1; k <= n; k++) { const e = k === n ? c : k === n - 1 ? 3 : 4; px.set(x + k, y, e); px.set(x - k, y, e); px.set(x, y + k, e); px.set(x, y - k, e); }
}
// a flat ring on the ground, dotted when `dots`
function ring(px, rx, ry, c, dots = 0, ph = 0) {
  const n = Math.ceil(rx * 7);
  for (let i = 0; i < n; i++) { if (dots && (i + ph) % dots === 0) continue; const a = (i / n) * Math.PI * 2; px.set(FX + Math.cos(a) * rx, FY + Math.sin(a) * ry, c); }
}
// the doorway: hw half-width, its top rounded; ph moves the bands up; lift brightens it (the take flare)
function door(px, hw, ph, lift = 0) {
  const top = TOP - lift * 2;
  // a plum halo, every other pixel, just outside
  for (let y = top - 3; y <= FY; y++) {
    const w = edge(hw + 3, top - 3, y, ph); if (w <= 0) continue;
    for (const s of [-1, 1]) { const x = Math.round(FX + s * w); if ((x + y) % 2 === 0 && !px.get(x, y)) px.set(x, y, 8); }
  }
  for (let y = top; y <= FY; y++) {
    const w = edge(hw, top, y, ph); if (w <= 0) continue;
    for (let x = Math.floor(FX - w - 1); x <= FX + w + 1; x++) {
      const d = Math.abs(x + 0.5 - FX) / w;
      if (d > 1) continue;
      let c = d > 0.9 - lift * 0.05 ? 1 : d > 0.78 ? 2 : d > 0.6 ? 3 : d > 0.36 - lift * 0.1 ? 4 : 5;
      // bands of lilac and pink rising through the inside, a chevron that points up
      const b = (y + Math.abs(x - FX) * 0.5 + ph * 3) % 21;
      if (d > 0.34 && d < 0.74 && b < 2 && !lift && y < FY - 8) c = b < 1 ? 9 : ((Math.floor((y + ph * 3) / 21) % 2) ? 6 : 7);
      px.set(x, y, c);
    }
  }
}
// half-width of the doorway at row y: rounded top, straight sides, flared at the foot
function edge(hw, top, y, ph) {
  const r = hw, cy = top + r;
  let w = y >= cy ? hw : (y < top ? 0 : Math.sqrt(Math.max(0, r * r - (cy - y) ** 2)));
  if (y > FY - 12) w += (y - (FY - 12)) * 0.45; // flares out where it meets the ground
  return w;
}
// the pool of light on the ground under it
function pool(px, rx, ph = 0) {
  glow(px, FX, FY, rx, 4, 0.9);
  ring(px, rx + 7, 6, 3, 5, ph); ring(px, rx + 4, 5, 4, 7, ph + 2);
}
// sparks rising round it; ph steps them up, keep thins them out
function sparks(px, n, spread, ph, keep = 1, from = FY) {
  for (let i = 0; i < n; i++) {
    if (hash(i, 9) > keep) continue;
    const span = 150, h = (hash(i, 2) * span + ph * (2 + hash(i, 3) * 2)) % span;
    const side = i % 2 ? 1 : -1, x = FX + side * (HW * 0.6 + hash(i, 1) * spread + h * 0.08 * hash(i, 5)), y = from - 4 - h;
    const c = i % 3 === 0 ? 7 : i % 3 === 1 ? 6 : 3;
    if (hash(i, 4) < 0.22 && h < 110) star(px, x, y, 2, c); else { px.set(x, y, c); if (h < 60) px.set(x, y + 1, 2); }
  }
}

const pics = {};
const make = (f) => { const px = new Pix(SIZE.w, SIZE.h); f(px); return px; };
// opening: a spark on the ground, the wide burst, squeezed to a column that shoots up, then it opens out
pics.open0 = make((px) => { star(px, FX, FY - 3, 4, 7); ring(px, 10, 2, 3); });
pics.open1 = make((px) => { glow(px, FX, FY - 16, 32, 20, 1.2); ring(px, 38, 7, 3); ring(px, 35, 6, 4);
  for (const [dx, dy] of [[1, -0.2], [-1, -0.2], [0.72, -0.7], [-0.72, -0.7], [0.25, -1], [-0.25, -1]]) for (let k = 4; k < 13; k++) px.set(FX + dx * (32 + k), FY - 16 + dy * (20 + k), k < 8 ? 4 : 3); });
pics.open2 = make((px) => { glow(px, FX, FY - 15, 18, 15, 1.1); glow(px, FX, FY - 50, 10, 46, 1.1); beam(px, 8, 0, FY - 50); ring(px, 22, 4, 3); ring(px, 20, 3, 4);
  star(px, FX - 17, FY - 60, 3, 6); star(px, FX + 15, FY - 26, 3, 7); star(px, FX + 11, FY - 96, 2, 6); });
pics.open3 = make((px) => { beam(px, 5, 0, FY); pool(px, 8); sparks(px, 16, 22, 2, 0.8); });
pics.open4 = make((px) => { beam(px, 3, 0, TOP + 30); door(px, 9, 3); pool(px, 12); sparks(px, 18, 26, 3, 0.9); });
pics.open5 = make((px) => { beam(px, 2.5, 0, TOP + 10); door(px, 14, 4); pool(px, 17); sparks(px, 20, 28, 4); });
// standing: loops, the bands climb and the sparks lift
const STAND = 8;
for (let k = 0; k < STAND; k++) pics[`stand${k}`] = make((px) => {
  beam(px, k % 2 ? 2.2 : 1.8, 0, TOP + 8); door(px, HW, 5 + k); pool(px, HW + 2, k); sparks(px, 26, 30, 5 + k * 2.5);
});
// taking someone in: a flare
pics.take0 = make((px) => { beam(px, 4, 0, TOP + 8); door(px, HW + 3, 0, 1); glow(px, FX, FY - 44, 20, 40, 1.3); pool(px, HW + 6);
  ring(px, HW + 16, 9, 4, 3); for (const s of [-1, 1]) star(px, FX + s * (HW + 9), FY - 70, 4, s > 0 ? 7 : 6); });
pics.take1 = make((px) => { beam(px, 3, 0, TOP + 8); door(px, HW + 1, 9, 0); pool(px, HW + 4); ring(px, HW + 22, 11, 3, 2); sparks(px, 30, 34, 9); });
// closing: it narrows to a thread that shoots off up, the bottom first, and the sparks go out
pics.close0 = make((px) => { beam(px, 3, 0, TOP + 20); door(px, 9, 7); pool(px, 11); sparks(px, 22, 28, 12); });
pics.close1 = make((px) => { beam(px, 4.5, 0, FY); ring(px, 14, 3, 2); sparks(px, 18, 30, 15, 0.8); });
pics.close2 = make((px) => { beam(px, 1.6, 0, FY - 70); star(px, FX, FY - 70, 3, 7); sparks(px, 16, 34, 19, 0.6); });
pics.close3 = make((px) => { beam(px, 1, 0, 40); sparks(px, 14, 38, 24, 0.4); });
pics.close4 = make((px) => { sparks(px, 10, 40, 29, 0.25); });

const crop = (px) => {
  const b = px.bounds(); if (b.x1 < 0) return { x: 0, y: 0, w: 1, rows: ["."] };
  const all = px.rows(LETTERS).slice(b.y0, b.y1 + 1).map((r) => r.slice(b.x0, b.x1 + 1));
  return { x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, rows: all };
};
const frames = {};
for (const [k, px] of Object.entries(pics)) frames[k] = crop(px);
const ANIM = {
  open: { frames: ["open0", "open1", "open2", "open3", "open4", "open5"], times: [6, 6, 5, 5, 5, 5] },
  stand: { frames: Array.from({ length: STAND }, (_, k) => `stand${k}`), times: Array(STAND).fill(5) },
  take: { frames: ["take0", "take1"], times: [5, 6] },
  close: { frames: ["close0", "close1", "close2", "close3", "close4"], times: [5, 4, 4, 5, 6] },
};

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/gate.js",
  `// The portal between levels, drawn in code by tools/art/gate.mjs: don't edit by hand, run the tool.\n` +
  `// Frames are ${SIZE.w}x${SIZE.h}, cropped (x, y, w; rows are plain letters, palette index 1 = A, "." clear).\n` +
  `// FOOT goes on the gate's ground point; never flipped. The column runs off the top of the frame: draw it\n` +
  `// clipped to the screen. DOOR is the doorway's half-width and height (for where heroes step in and out).\n` +
  `// End of a stage: open once, then stand loops; take plays once when a hero walks in (that hero isn't drawn\n` +
  `// from its first frame on); close once when everyone is through. Start of a stage: stand loops, the heroes\n` +
  `// step out walking right (drawn over it), then close once. Times in ticks at 60 a second.\n` +
  `export const SIZE = ${JSON.stringify(SIZE)}, FOOT = ${JSON.stringify(FOOT)}, DOOR = ${JSON.stringify({ hw: HW, h: FY - TOP })};\n` +
  `export const PALETTE = ${JSON.stringify(PAL)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const FRAMES = ${JSON.stringify(frames)};\n`);

// ---------- previews ----------
mkdirSync("docs/art", { recursive: true });
{ // every frame on one sheet, 2x, two rows
  const order = Object.keys(pics), Z = 2, pad = 4, per = Math.ceil(order.length / 2);
  const SW = (per * (SIZE.w + pad) + pad) * Z, SH = (2 * (SIZE.h + pad) + pad) * Z;
  const img = new Uint8Array(SW * SH * 4); for (let i = 0; i < SW * SH; i++) img.set([46, 40, 56, 255], i * 4);
  order.forEach((k, n) => {
    const ox = pad + (n % per) * (SIZE.w + pad), oy = pad + Math.floor(n / per) * (SIZE.h + pad), px = pics[k];
    for (let j = 0; j < px.h; j++) for (let i = 0; i < px.w; i++) { const c = px.get(i, j); if (!c) continue; const rgb = hex(PAL[c - 1]); for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) img.set([...rgb, 255], (((oy + j) * Z + b) * SW + (ox + i) * Z + a) * 4); }
  });
  writePNG("docs/art/gate.png", SW, SH, img);
}
try { execFileSync("python3", ["tools/art/gate-preview.py"], { stdio: "inherit" }); } catch { console.log("(no gif: python3 with Pillow needed)"); }
console.log("wrote game/art/gate.js, docs/art/gate.png, docs/art/gate.gif");
