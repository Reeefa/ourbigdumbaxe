// The portal the heroes and the robots come through at the start of stage 1 (owner's story, 2026-12-03).
// Drawn in code, our own picture. It sits over the portal painted on stage1-1.png and covers it.
// Writes:
//   game/art/portal.js       palette, frames, animations and where it stands on stage 1
//   docs/art/portal.png      every frame, 3x
//   docs/art/portal-open.gif the opening on the stage 1 background, heroes and robots coming through, 3x
// Run: node tools/art/portal.mjs   (the gif needs python3 with Pillow)
import { Pix, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SIZE = { w: 80, h: 96 }, CX = 40, CY = 48, RX = 35, RY = 43;
// 1 outline, 2 deep purple, 3 plum, 4 magenta, 5 violet, 6 lilac, 7 pale, 8 white, 9 hot pink spark, 10 gold spark
// (plum, violet, lilac and pale are picked from the portal painted on stage1-1.png so the two match)
const PAL = ["#2a0e2e", "#4e1a52", "#8d3a77", "#b8509a", "#947fb0", "#cca1db", "#f2e0fd", "#ffffff", "#ff8ad8", "#ffd870"];
const TAU = Math.PI * 2;
const frac = (v) => v - Math.floor(v);
const hash = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

// One picture of the portal. s: size 0..1 (opening), ph: spin 0..1 (one turn of the arms), glow: 0..1 extra light.
function portal(s, ph, glow = 0) {
  const px = new Pix(SIZE.w, SIZE.h);
  if (s <= 0) return px;
  const rx = RX * s, ry = RY * Math.min(1, s * 1.15);
  for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) {
    const dx = (x + 0.5 - CX) / rx, dy = (y + 0.5 - CY) / ry, r = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    // ragged rim: wisps that turn with the arms
    const rim = 1 - 0.07 * (0.5 + 0.5 * Math.sin(a * 7 + ph * TAU * 2)) - 0.05 * (0.5 + 0.5 * Math.sin(a * 13 - ph * TAU * 3));
    if (r > rim) continue;
    // three arms curling in: the band a pixel falls in is set by its angle plus how far out it is
    const v = frac((a / TAU) * 3 + r * 1.6 - ph);
    const light = (1 - r) * 1.02 + glow * 0.6 + (v < 0.45 ? 0.35 : 0) - (v > 0.8 ? 0.15 : 0);
    let c;
    if (r < 0.16 + glow * 0.12) c = 8;
    else if (light > 1.05) c = 7;
    else if (light > 0.85) c = 6;
    else if (light > 0.62) c = v < 0.45 ? 5 : 6;
    else if (light > 0.42) c = v < 0.45 ? 4 : 5;
    else if (light > 0.22) c = v < 0.45 ? 3 : 4;
    else c = v < 0.3 ? 2 : 3;
    if (r > rim - 0.07) c = Math.min(c, 3) === c ? 2 : 3; // dark edge band
    px.set(x, y, c);
  }
  // sparks round the rim, moving with the spin
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + ph * TAU * 1.5 + hash(i, 1) * 0.6, k = 1.04 + 0.12 * hash(i, 2);
    const sx = CX + Math.cos(a) * rx * k, sy = CY + Math.sin(a) * ry * k;
    if (hash(i, Math.floor(ph * 8)) < 0.6) { px.set(sx, sy, i % 3 ? 9 : 10); if (s > 0.6 && i % 2) px.set(sx + 1, sy, 7); }
  }
  px.outline(1);
  return px;
}

// Opening: a spark, a slit, then the swirl grows with a flash in the middle. Swirl: one turn in 8 pictures.
const OPEN = [[0.06, 0, 1], [0.12, 0.1, 1], [0.24, 0.2, 0.9], [0.4, 0.3, 0.8], [0.58, 0.4, 0.7], [0.74, 0.5, 0.5], [0.88, 0.6, 0.35], [1, 0.75, 0.2]];
const frames = {};
const crop = (px) => {
  const b = px.bounds(); if (b.x1 < 0) return { x: 0, y: 0, w: 1, rows: ["."] };
  const all = px.rows(LETTERS).slice(b.y0, b.y1 + 1).map((r) => r.slice(b.x0, b.x1 + 1));
  return { x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, rows: all };
};
const pics = {};
OPEN.forEach(([s, ph, glow], i) => { pics[`open${i}`] = portal(s, ph, glow); });
// the slit: a thin bright upright line before anything else
pics.open0 = (() => { const px = new Pix(SIZE.w, SIZE.h); for (let y = CY - 16; y <= CY + 16; y++) px.set(CX, y, Math.abs(y - CY) < 10 ? 8 : 7); px.set(CX - 1, CY, 7); px.set(CX + 1, CY, 7); px.outline(9); return px; })();
for (let i = 0; i < 8; i++) pics[`swirl${i}`] = portal(1, i / 8);
// spit: the swirl flares when someone comes through (two pictures, then back to swirl)
pics.spit0 = portal(1.04, 0.1, 0.55); pics.spit1 = portal(1.02, 0.2, 0.3);
for (const [k, px] of Object.entries(pics)) frames[k] = crop(px);

const ANIM = {
  open: { frames: OPEN.map((_, i) => `open${i}`), each: 5 },
  swirl: { frames: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `swirl${i}`), each: 5 },
  spit: { frames: ["spit0", "spit1"], each: 5 },
  close: { frames: OPEN.map((_, i) => `open${i}`).reverse(), each: 4 },
};

mkdirSync("game/art", { recursive: true });
writeFileSync("game/art/portal.js",
  `// The portal at the start of stage 1, drawn in code by tools/art/portal.mjs: don't edit by hand, run the tool.\n` +
  `// Frames are ${SIZE.w}x${SIZE.h}, cropped (x, y, w; rows are plain letters, palette index 1 = A, "." clear).\n` +
  `// CENTRE is the middle of the swirl in the frame. AT is where that middle goes on stage 1 (px along the stage,\n` +
  `// px down the picture): over the portal painted on stage1-1.png, which it covers.\n` +
  `// open: once (40 frames at 60 a second), then swirl loops; spit plays when someone comes through; close: once.\n` +
  `// Everyone comes out at about x 40 on the street, walking right.\n` +
  `export const SIZE = ${JSON.stringify(SIZE)}, CENTRE = { x: ${CX}, y: ${CY} }, AT = { x: 31, y: 102 };\n` +
  `export const PALETTE = ${JSON.stringify(PAL)};\n` +
  `export const ANIM = ${JSON.stringify(ANIM)};\n` +
  `export const FRAMES = ${JSON.stringify(frames)};\n`);

// ---------- previews ----------
mkdirSync("docs/art", { recursive: true });
{ // every frame on one sheet, 3x
  const order = Object.keys(pics), Z = 3, pad = 6, per = 8;
  const cols = per, rows = Math.ceil(order.length / per);
  const SW = (cols * (SIZE.w + pad) + pad) * Z, SH = (rows * (SIZE.h + pad) + pad) * Z;
  const img = new Uint8Array(SW * SH * 4); for (let i = 0; i < SW * SH; i++) img.set([46, 40, 56, 255], i * 4);
  order.forEach((k, n) => {
    const ox = pad + (n % per) * (SIZE.w + pad), oy = pad + Math.floor(n / per) * (SIZE.h + pad), px = pics[k];
    for (let j = 0; j < px.h; j++) for (let i = 0; i < px.w; i++) { const c = px.get(i, j); if (!c) continue; const rgb = hex(PAL[c - 1]); for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) img.set([...rgb, 255], (((oy + j) * Z + b) * SW + (ox + i) * Z + a) * 4); }
  });
  writePNG("docs/art/portal.png", SW, SH, img);
}
try { execFileSync("python3", ["tools/art/portal-preview.py"], { stdio: "inherit" }); } catch { console.log("(no gif: python3 with Pillow needed)"); }
console.log("wrote game/art/portal.js, docs/art/portal.png, docs/art/portal-open.gif");
