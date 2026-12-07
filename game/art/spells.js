// Spell scenes, frame by frame: what the screen shows while a hero's magic plays. Our own pictures (art).
// The effect sprites are in magic.js (made by tools/art/items.mjs); this file says when and where they go.
//
//   drawSpellScene(g, v)   once a frame while a spell runs, after everyone is drawn. v:
//     t, sceneStart, damageAt, end     the spell's frames (world.spell: frame 0 = the cast)
//     heroId, level                    who cast it ("mike", "joe", "cretched") and how many pots
//     caster: { x, y }                 the caster's feet on the screen
//     targets: [{ x, y }]              every enemy's feet on the screen
//     W, H, floorTop, floorBottom      the screen and the street's far and near edges
//
// Timeline (magic.md): everyone freezes, the screen dims in 4 steps to half (17 frames), a pause (10),
// then the scene builds up to the damage frame, a flash and a shake as it lands, the scene winds down,
// the screen brightens (15) and play goes on. Scene names for the docs are in magic.js SPELLS.

import { EFFECTS } from "./magic.js";
import { unpackRow } from "./sprites.js";

const cache = new Map();
function sprite(id, n, flip = false) {
  const key = `${id}/${n}/${flip}`;
  if (cache.has(key)) return cache.get(key);
  const fx = EFFECTS[id], fr = fx.frames[n % fx.frames.length];
  const c = document.createElement("canvas");
  c.width = fr.w; c.height = fr.h;
  const x = c.getContext("2d"), img = x.createImageData(fr.w, fr.h);
  const rgb = fx.palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  fr.rows.forEach((row, j) => unpackRow(row).forEach((p, i) => {
    if (!p || !rgb[p - 1]) return;
    const o = (j * fr.w + (flip ? fr.w - 1 - i : i)) * 4;
    [img.data[o], img.data[o + 1], img.data[o + 2]] = rgb[p - 1]; img.data[o + 3] = 255;
  }));
  x.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}
// Draw effect `id`, picture n, with its anchor on (x, y). `grow` 0..1 shows only the bottom part (rising up).
function fx(g, id, n, x, y, { grow = 1, flip = false, alpha = 1 } = {}) {
  const e = EFFECTS[id], fr = e.frames[n % e.frames.length], c = sprite(id, n, flip);
  const w = fr.w, h = fr.h;
  let dx = Math.round(x - w / 2), dy;
  if (e.anchor === "bottom") dy = Math.round(y - h);
  else if (e.anchor === "top") dy = Math.round(y);
  else dy = Math.round(y - h / 2);
  if (alpha < 1) g.globalAlpha = Math.max(0, alpha);
  if (grow >= 1) g.drawImage(c, dx, dy);
  else if (grow > 0 && e.anchor === "bottom") { const sh = Math.max(1, Math.round(h * grow)); g.drawImage(c, 0, 0, w, sh, dx, dy + h - sh, w, sh); }
  else if (grow > 0) g.drawImage(c, dx, dy);
  g.globalAlpha = 1;
}
const pic = (id, t) => Math.floor(t / (EFFECTS[id].each || 4));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- the parts every scene shares ----------

// Dim: 4 steps of 4 frames down to half, held, then up again over the last 18 frames.
function dimAmount(v) {
  const steps = Math.min(4, Math.floor(Math.max(0, v.t - 1) / 4) + (v.t > 1 ? 1 : 0));
  const down = steps / 8;
  const left = v.end - v.t;
  return left < 18 ? down * clamp((left - 3) / 15) : down;
}
// Shift everything already drawn (a shake), filling the edge it leaves.
let copy = null;
function shake(g, v, dx, dy) {
  if (!dx && !dy) return;
  copy ??= document.createElement("canvas");
  if (copy.width !== v.W || copy.height !== v.H) { copy.width = v.W; copy.height = v.H; }
  const c = copy.getContext("2d");
  c.clearRect(0, 0, v.W, v.H); c.drawImage(g.canvas, 0, 0, v.W, v.H, 0, 0, v.W, v.H);
  g.fillStyle = "#0a0614"; g.fillRect(0, 0, v.W, v.H);
  g.drawImage(copy, dx, dy);
}
function flash(g, v, k, colour = "255,255,240") {
  if (k <= 0) return;
  g.fillStyle = `rgba(${colour},${Math.min(0.85, k)})`; g.fillRect(0, 0, v.W, v.H);
}
function tint(g, v, rgba) { g.fillStyle = rgba; g.fillRect(0, 0, v.W, v.H); }
// A glow on the caster's raised hands while the scene builds.
function casterGlow(g, v, s, colour) {
  const r = 10 + Math.sin(s / 4) * 2;
  const x = v.caster.x, y = v.caster.y - 62;
  const grad = g.createRadialGradient(x, y, 1, x, y, r);
  grad.addColorStop(0, `rgba(${colour},0.9)`); grad.addColorStop(1, `rgba(${colour},0)`);
  g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// Little rising motes (embers, sparks, dust) round a point.
function motes(g, x, y, s, colour, n = 6, spread = 14, rise = 30) {
  g.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const k = ((s * 0.9 + i * (60 / n)) % 60) / 60;
    g.globalAlpha = 1 - k;
    g.fillRect(Math.round(x + (rnd(i, 3) - 0.5) * spread * 2 + Math.sin(s / 6 + i) * 2), Math.round(y - k * rise), 1, 2);
  }
  g.globalAlpha = 1;
}
// Storm clouds darkened to fit a night sky.
function darkClouds(g, v, k) { const gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, `rgba(14,18,48,${0.6 * k})`); gr.addColorStop(1, `rgba(14,18,48,0)`); g.fillStyle = gr; g.fillRect(0, 0, v.W, 60); }
function rain(g, v, s, k, colour = "rgba(168,216,255,.55)") {
  g.strokeStyle = colour; g.lineWidth = 1; g.beginPath();
  const n = Math.round(70 * k);
  for (let i = 0; i < n; i++) {
    const x = (rnd(i, 1) * (v.W + 40) + s * 2) % (v.W + 40) - 20, y = (rnd(i, 2) * v.H + s * 9) % v.H;
    g.moveTo(Math.round(x), Math.round(y)); g.lineTo(Math.round(x - 3), Math.round(y + 7));
  }
  g.stroke();
}
// Ground cracks under a point, opening with k.
function crack(g, x, y, k, seed) {
  if (k <= 0) return;
  g.strokeStyle = "#1c1018"; g.lineWidth = 1; g.beginPath();
  for (let a = 0; a < 3; a++) {
    let px = x, py = y; g.moveTo(px, py);
    const dir = (a - 1) * 1.1 + (rnd(seed, a) - 0.5);
    for (let j = 0; j < 4 * k; j++) { px += Math.cos(dir) * 5 + (rnd(seed + j, a) - 0.5) * 3; py += Math.sin(dir) * 1.2; g.lineTo(Math.round(px), Math.round(py)); }
  }
  g.stroke();
}

// ---------- the big-magic kit (art, 2026-12-06: "extravagant" pass) ----------
// Everything below draws in whole pixels so it sits with the sprites. Light is added ("lighter") so it glows.
const TAU = Math.PI * 2;
const P = (g, x, y, w = 1, h = 1) => g.fillRect(Math.round(x), Math.round(y), w, h);
function pline(g, x0, y0, x1, y1, w = 1) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= n; i++) { const k = n ? i / n : 0; P(g, x0 + (x1 - x0) * k - (w >> 1), y0 + (y1 - y0) * k - (w >> 1), w, w); }
}
function lit(g, fn) { g.save(); g.globalCompositeOperation = "lighter"; fn(); g.restore(); }
function glowAt(g, x, y, r, rgb, a = 1, squash = 1) {
  if (r <= 0 || a <= 0) return;
  g.save(); g.translate(x, y); g.scale(1, squash);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, `rgba(${rgb},${Math.min(1, a)})`); gr.addColorStop(0.35, `rgba(${rgb},${Math.min(1, a) * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
// The sky turns: a gradient from the top of the screen down to the street.
function sky(g, v, top, low, k) {
  if (k <= 0) return;
  const gr = g.createLinearGradient(0, 0, 0, v.floorTop + 12);
  gr.addColorStop(0, `rgba(${top},${0.88 * k})`); gr.addColorStop(1, `rgba(${low},${0.3 * k})`);
  g.fillStyle = gr; g.fillRect(0, 0, v.W, v.floorTop + 12);
}
// A summoning circle flat on the street: two rings, turning runes, and each spell's own sigil in the middle
// (owner, 2026-12-06: a symbol of its own for every spell). Sigils are lines in a unit circle seen from above.
const RUNES = [[1, 0, 1, 1, 1, 1], [1, 1, 0, 1, 0, 1], [0, 1, 0, 1, 1, 1], [1, 1, 1, 0, 1, 0], [1, 0, 1, 0, 1, 1], [1, 1, 1, 1, 0, 1]];
const arc = (r, a0, a1, n = 12, cx = 0, cy = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * (i / n); return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
const SIGILS = {
  // Joe's fire pillars: a wheel of five curling flame tongues round a small ring
  flame() {
    const out = [arc(0.17, 0, TAU, 14)];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, L = [], R = [];
      for (let j = 0; j <= 8; j++) { const t = j / 8, r = 0.2 + 0.5 * t, w = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - 0.6 * t), c = a + 0.9 * t * t; L.push([Math.cos(c + w) * r, Math.sin(c + w) * r]); R.push([Math.cos(c - w * 0.5) * r * 0.97, Math.sin(c - w * 0.5) * r * 0.97]); }
      out.push([...L, ...R.reverse()]);
      out.push([[Math.cos(a + 0.25) * 0.3, Math.sin(a + 0.25) * 0.3], [Math.cos(a + 0.45) * 0.45, Math.sin(a + 0.45) * 0.45]]);
    }
    return out;
  },
  // Joe's fire bird: spread wings, a fanned tail, a crested head, round a small ring
  wings() {
    const out = [];
    out.push([[0, -0.3], [0.08, -0.12], [0.07, 0.1], [0, 0.24], [-0.07, 0.1], [-0.08, -0.12], [0, -0.3]]); // body
    out.push(arc(0.06, 0, TAU, 8, 0, -0.36), [[0, -0.42], [-0.04, -0.54]], [[0.02, -0.42], [0.04, -0.56]], [[0.05, -0.38], [0.11, -0.5]]); // head, crest
    const bez = (t) => [(1 - t) ** 2 * 0.07 + 2 * (1 - t) * t * 0.3 + t * t * 0.72, (1 - t) ** 2 * -0.1 + 2 * (1 - t) * t * -0.5 + t * t * -0.4];
    for (const sd of [-1, 1]) {
      out.push(Array.from({ length: 13 }, (_, i) => { const [u, w] = bez(i / 12); return [u * sd, w]; }));
      for (const [t, len] of [[0.3, 0.34], [0.5, 0.36], [0.68, 0.3], [0.84, 0.22], [0.97, 0.12]]) {
        const [u, w] = bez(t); out.push([[u * sd, w], [(u + 0.04 + 0.05 * t) * sd, w + len]]);
      }
    }
    for (let j = -1; j <= 1; j++) out.push([[j * 0.03, 0.22], [j * 0.16, 0.45], [j * 0.24 + 0.04, 0.62], [j * 0.18 + 0.1, 0.66]]); // tail
    return out;
  },
  // Joe's falling sun: a disc with an eclipse crescent, twelve rays long and short
  sun() {
    const out = [arc(0.27, 0, TAU, 16), arc(0.2, -2.2, 0.6, 10, 0.06, 0.04)];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 2 ? 0.5 : 0.7, w = 0.1; out.push([[Math.cos(a - w) * 0.32, Math.sin(a - w) * 0.32], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + w) * 0.32, Math.sin(a + w) * 0.32]]); }
    return out;
  },
  // Mike's sparks: a small ring throwing six zigzag sparks
  spark() {
    const out = [arc(0.18, 0, TAU, 12), arc(0.08, 0, TAU, 8)];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, pt = (r, o) => [Math.cos(a + o) * r, Math.sin(a + o) * r]; out.push([pt(0.22, 0), pt(0.36, 0.16), pt(0.46, -0.1), pt(0.6, 0.1), pt(0.7, -0.02)]); }
    return out;
  },
  // Mike's lightning: one great bolt across a broken ring
  bolt() {
    const out = [[[-0.12, -0.66], [0.26, -0.66], [0.06, -0.14], [0.32, -0.14], [-0.22, 0.66], [-0.04, 0.06], [-0.3, 0.06], [-0.12, -0.66]]];
    for (let i = 0; i < 6; i++) out.push(arc(0.56, (i / 6) * TAU + 0.12, ((i + 1) / 6) * TAU - 0.12, 4));
    return out;
  },
  // Mike's thunderstorm: a three-armed vortex with a small bolt in the eye
  storm() {
    const out = [];
    for (let k = 0; k < 3; k++) out.push(Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = (k / 3) * TAU + t * TAU * 0.75, r = 0.1 + 0.6 * t; return [Math.cos(a) * r, Math.sin(a) * r]; }));
    out.push([[-0.02, -0.14], [0.06, -0.02], [-0.04, 0.0], [0.03, 0.14]], arc(0.72, 0, TAU, 20).filter((_, i) => i % 3 !== 2));
    return out;
  },
  // Cretched's quake: a stepped stone block seen from above, cracks running out from its corners
  stone() {
    const sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]];
    const out = [sq(0.48), sq(0.26), sq(0.1)];
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { out.push([[cx * 0.1, cy * 0.1], [cx * 0.48, cy * 0.48]]); out.push([[cx * 0.48, cy * 0.48], [cx * 0.56, cy * 0.6], [cx * 0.62, cy * 0.55], [cx * 0.68, cy * 0.66]]); }
    for (const [cx, cy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) out.push([[cx * 0.48, cy * 0.48], [cx * 0.58 + cy * 0.05, cy * 0.58 + cx * 0.05], [cx * 0.66, cy * 0.66]]);
    return out;
  },
};
const SIGIL_CACHE = {};
const sigilLines = (name) => (SIGIL_CACHE[name] ??= SIGILS[name]());
const SPIN = { flame: 0.018, wings: 0.006, sun: 0.01, spark: -0.03, bolt: 0.008, storm: -0.05, stone: 0.004 };
let SIGIL = "flame";
export function drawCircle(g, x, y, r, s, k, rgb, seed = 0, sigil = SIGIL, sq = 0.34) {
  if (k <= 0) return;
  const rr = r * ease(clamp(k * 1.6)), a = clamp(k * 2), rot = s * (SPIN[sigil] ?? 0.01) + seed;
  const pr = ([u, w]) => [x + (u * Math.cos(rot) - w * Math.sin(rot)) * rr, y + (u * Math.sin(rot) + w * Math.cos(rot)) * rr * sq];
  lit(g, () => {
    glowAt(g, x, y, rr * 1.35, rgb, 0.4 * a, sq);
    glowAt(g, x, y, rr * 0.5, "255,255,255", 0.18 * a * (0.7 + 0.3 * Math.sin(s / 6)), sq);
    // the rings: outer double, inner dotted turning the other way
    const n = Math.max(24, Math.round(rr * 3.6));
    g.fillStyle = `rgba(${rgb},${0.95 * a})`;
    for (let i = 0; i < n; i++) { const t = (i / n) * TAU; P(g, x + Math.cos(t) * rr, y + Math.sin(t) * rr * sq, 2, 1); }
    g.fillStyle = `rgba(${rgb},${0.55 * a})`;
    for (let i = 0; i < n; i++) { const t = (i / n) * TAU; P(g, x + Math.cos(t) * rr * 0.93, y + Math.sin(t) * rr * 0.93 * sq); }
    for (let i = 0; i < n; i += 2) { const t = (i / n) * TAU - s * 0.012; P(g, x + Math.cos(t) * rr * 0.78, y + Math.sin(t) * rr * 0.78 * sq); }
    // the sigil, with a bright pulse running round its lines
    const lines = sigilLines(sigil), pulse = (s * 0.6) % 40;
    lines.forEach((ln, li) => {
      const pts = ln.map(pr);
      for (let i = 0; i + 1 < pts.length; i++) {
        g.fillStyle = Math.abs(((i + li * 3) % 40) - pulse) < 2 ? `rgba(255,255,255,${a})` : `rgba(${rgb},${0.85 * a})`;
        pline(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      }
    });
    // runes between the rings, turning
    g.fillStyle = `rgba(255,255,255,${0.75 * a})`;
    const nr = Math.max(8, Math.round(rr / 3.2));
    for (let i = 0; i < nr; i++) {
      const t = (i / nr) * TAU + s * 0.025 + seed, rx = x + Math.cos(t) * rr * 0.86, ry = y + Math.sin(t) * rr * 0.86 * sq;
      const rune = RUNES[Math.floor(rnd(i, seed + 3 + sigil.length) * RUNES.length)];
      rune.forEach((on, j) => { if (on) P(g, rx - 1 + (j % 3), ry - 1 + Math.floor(j / 3)); });
    }
    // motes of light drifting up off the rim
    for (let i = 0; i < 10 * a; i++) {
      const life = 40, f = ((s + i * 9) % life) / life, t = rnd(i, seed + 11) * TAU;
      g.fillStyle = `rgba(${i % 3 ? rgb : "255,255,255"},${(1 - f) * a})`;
      P(g, x + Math.cos(t) * rr, y + Math.sin(t) * rr * sq - f * (14 + rr * 0.4), 1, 1 + (f < 0.3));
    }
  });
}
const circle = (g, x, y, r, s, k, rgb, seed = 0) => drawCircle(g, x, y, r, s, k, rgb, seed, SIGIL);
// A soft upright beam of light from the ground up.
function column(g, x, yBase, w, h, rgb, a) {
  if (a <= 0 || h <= 0) return;
  lit(g, () => {
    const gr = g.createLinearGradient(x - w, 0, x + w, 0);
    gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.5, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(Math.round(x - w), Math.round(yBase - h), Math.round(w * 2), Math.round(h));
    g.fillStyle = `rgba(255,255,255,${a * 0.3})`; g.fillRect(Math.round(x - Math.max(1, w * 0.12)), Math.round(yBase - h), Math.max(1, Math.round(w * 0.24)), Math.round(h));
  });
}
// A shock ring spreading flat across the street.
function ring(g, x, y, r, rgb, a, sq = 0.3) {
  if (a <= 0 || r <= 0) return;
  lit(g, () => {
    g.fillStyle = `rgba(${rgb},${Math.min(1, a)})`;
    const n = Math.max(16, Math.round(r * 3));
    for (let i = 0; i < n; i++) { const t = (i / n) * TAU; P(g, x + Math.cos(t) * r, y + Math.sin(t) * r * sq, 2, 2); }
    g.fillStyle = `rgba(255,255,255,${Math.min(1, a) * 0.8})`;
    for (let i = 0; i < n; i += 2) { const t = (i / n) * TAU; P(g, x + Math.cos(t) * (r - 2), y + Math.sin(t) * (r - 2) * sq); }
  });
}
// Light rays fanning out of a point, turning slowly.
function rays(g, x, y, n, len, s, rgb, a, spin = 0.004) {
  if (a <= 0) return;
  lit(g, () => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU + s * spin, w = 0.05 + 0.05 * rnd(i, 4), l = len * (0.6 + 0.4 * rnd(i, 5));
      const gr = g.createRadialGradient(x, y, 0, x, y, l);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + Math.cos(t - w) * l, y + Math.sin(t - w) * l); g.lineTo(x + Math.cos(t + w) * l, y + Math.sin(t + w) * l); g.closePath(); g.fill();
    }
  });
}
// A column of flame, row by row: white core, yellow, orange, red edge; tongues break off at the top.
const FLAME = ["#c8321e", "#f07828", "#ffd050", "#fff8dc"];
function flame(g, x, yBase, w, h, s, seed, pal = FLAME) {
  if (h < 1 || w < 0.5) return;
  for (let j = 0; j < h; j++) {
    const t = j / h, y = yBase - j;
    if (t > 0.62 && rnd(Math.floor(j / 3) + seed * 17, Math.floor(s / 3)) < (t - 0.62) * 2.2) continue;
    const hw = w * Math.pow(1 - t, 0.55) * (0.82 + 0.18 * Math.sin(j * 0.31 - s * 0.55 + seed)) + 0.5;
    const cx = x + Math.sin(j * 0.07 - s * 0.21 + seed) * w * 0.35 * t;
    if (t > 0.5) { g.fillStyle = "#7a1c14"; g.fillRect(Math.round(cx - hw - 1), y, Math.max(1, Math.round(hw * 2 + 2)), 1); }
    for (let b = 0; b < pal.length; b++) {
      const bw = hw * [1, 0.75, 0.5, 0.26][b];
      if (bw < 0.5) break;
      g.fillStyle = pal[b]; g.fillRect(Math.round(cx - bw), y, Math.max(1, Math.round(bw * 2)), 1);
      // dither the edge into the band outside it, every other pixel, crawling upward
      if (b > 0 && bw > 1.5 && (j + Math.floor(s / 2)) % 2 === 0) { g.fillRect(Math.round(cx - bw) - 1, y, 1, 1); g.fillRect(Math.round(cx + bw), y, 1, 1); }
    }
    if (t < 0.85 && rnd(j + seed * 7, Math.floor(s / 4)) < 0.05) { g.fillStyle = pal[pal.length - 1]; g.fillRect(Math.round(cx + (rnd(j, seed) - 0.5) * hw), y, 1, 2); }
  }
}
// Rising sparks/embers over an area. k how many (0..1).
function embers(g, s, n, x0, x1, yBase, rise, cols, k = 1, seed = 0) {
  for (let i = 0; i < n * k; i++) {
    const life = 50 + rnd(i, seed + 1) * 60, f = ((s + rnd(i, seed + 2) * life) % life) / life;
    const x = x0 + rnd(i, seed + 3) * (x1 - x0) + Math.sin(s / 9 + i) * 4 * f, y = yBase - rnd(i, seed + 4) * 20 - f * rise;
    g.fillStyle = cols[i % cols.length]; g.globalAlpha = 1 - f;
    P(g, x, y, 1, f < 0.4 ? 2 : 1);
  }
  g.globalAlpha = 1;
}
// A burst of pieces flying out from a point under gravity: a = frames since it went off.
function debris(g, x, y, a, n, speed, cols, seed = 0, size = 2, grav = 0.12) {
  for (let i = 0; i < n; i++) {
    const t = rnd(i, seed) * TAU, sp = speed * (0.4 + 0.6 * rnd(i, seed + 1));
    const px = x + Math.cos(t) * sp * a, py = y + Math.sin(t) * sp * a * 0.7 - sp * a * 0.6 + grav * a * a;
    g.fillStyle = cols[i % cols.length]; P(g, px, py, size, size);
  }
}
// Lightning: a jagged path between two points (seeded, so it can re-crackle every few frames), with forks.
function boltPath(x0, y0, x1, y1, seed, rough = 0.32, depth = 5) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < depth; d++) {
    const out = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], len = Math.hypot(bx - ax, by - ay) || 1;
      const o = (rnd(seed + d * 31, i) - 0.5) * len * rough;
      out.push([(ax + bx) / 2 - ((by - ay) / len) * o, (ay + by) / 2 + ((bx - ax) / len) * o], pts[i + 1]);
    }
    pts = out;
  }
  return pts;
}
function bolt(g, x0, y0, x1, y1, seed, w = 2, rgb = "120,190,255", forks = 3, a = 1) {
  const pts = boltPath(x0, y0, x1, y1, seed);
  const all = [pts];
  for (let f = 0; f < forks; f++) {
    const i = 4 + Math.floor(rnd(seed, f + 40) * (pts.length - 10)), [fx0, fy0] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0) * (0.15 + 0.25 * rnd(seed, f + 50)), ang = Math.atan2(y1 - y0, x1 - x0) + (rnd(seed, f + 60) - 0.5) * 1.8;
    all.push(boltPath(fx0, fy0, fx0 + Math.cos(ang) * len, fy0 + Math.sin(ang) * len, seed + f * 7, 0.4, 4));
  }
  lit(g, () => {
    all.forEach((p, n) => {
      const ww = n ? Math.max(1, w - 1) : w;
      g.fillStyle = `rgba(${rgb},${0.45 * a})`;
      for (let i = 0; i + 1 < p.length; i++) pline(g, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], ww + 2);
      g.fillStyle = `rgba(255,255,255,${a})`;
      for (let i = 0; i + 1 < p.length; i++) pline(g, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], ww);
    });
    glowAt(g, x1, y1, 26 + w * 4, rgb, 0.6 * a);
  });
}
// A stone spike out of the street, row by row: lit face, shaded face, dark edge. k 0..1 how far it's out.
function stoneSpike(g, x, y, w, h, k, lean = 0) {
  const hh = Math.round(h * k);
  for (let j = 0; j < hh; j++) {
    const t = j / h, hw = Math.max(0.5, w * (1 - t)), cx = x + lean * t * h;
    const yy = y - j;
    g.fillStyle = "#2a1c18"; g.fillRect(Math.round(cx - hw - 1), yy, Math.round(hw * 2 + 2), 1);
    g.fillStyle = "#c4b4a0"; g.fillRect(Math.round(cx - hw), yy, Math.max(1, Math.round(hw)), 1);
    g.fillStyle = "#7a6a5c"; g.fillRect(Math.round(cx), yy, Math.max(1, Math.round(hw)), 1);
    if (j % 7 === 3) { g.fillStyle = "#5a4c40"; g.fillRect(Math.round(cx - hw * 0.6), yy, Math.max(1, Math.round(hw * 0.5)), 1); }
  }
}
// A glowing crack of molten rock along a path (points), open by w.
function fissure(g, pts, w, s, a = 1) {
  if (w <= 0) return;
  g.fillStyle = "#1c1018";
  for (let i = 0; i + 1 < pts.length; i++) pline(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.round(w) + 2);
  lit(g, () => {
    g.fillStyle = `rgba(240,90,20,${a})`;
    for (let i = 0; i + 1 < pts.length; i++) pline(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.max(1, Math.round(w)));
    g.fillStyle = `rgba(255,220,120,${a * (0.7 + 0.3 * Math.sin(s / 5))})`;
    for (let i = 0; i + 1 < pts.length; i++) pline(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.max(1, Math.round(w / 3)));
    for (let i = 0; i < pts.length; i += 4) glowAt(g, pts[i][0], pts[i][1], 6 + w * 3, "255,110,30", 0.25 * a, 0.5);
  });
}
function crackPath(x0, y0, x1, y1, seed) { return boltPath(x0, y0, x1, y1, seed, 0.25, 4); }
// Smoke (or dust) puffs rising and spreading after a blast: a = frames since; cols dark to light.
function smoke(g, x, y, a, n, seed, cols = ["#2a2228", "#4a4048", "#6a6068"], rise = 0.6) {
  for (let i = 0; i < n; i++) {
    const d = a - rnd(i, seed) * 10; if (d < 0) continue;
    const f = clamp(d / 70), px = x + (rnd(i, seed + 1) - 0.5) * 30 + (rnd(i, seed + 2) - 0.5) * d * 0.5, py = y - d * rise * (0.6 + 0.6 * rnd(i, seed + 3));
    const r = 3 + d * 0.18 + rnd(i, seed + 4) * 3;
    g.globalAlpha = 0.55 * (1 - f);
    g.fillStyle = cols[0]; g.beginPath(); g.arc(Math.round(px), Math.round(py), r, 0, TAU); g.fill();
    g.fillStyle = cols[1]; g.beginPath(); g.arc(Math.round(px - r * 0.25), Math.round(py - r * 0.25), r * 0.7, 0, TAU); g.fill();
    g.fillStyle = cols[2]; g.beginPath(); g.arc(Math.round(px - r * 0.4), Math.round(py - r * 0.4), r * 0.3, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
// Rock chunks flying out of a blast, shaded: lit top-left, dark bottom-right.
function chunks(g, x, y, a, n, speed, seed) {
  for (let i = 0; i < n; i++) {
    const t = -Math.PI * (0.1 + 0.8 * rnd(i, seed)), sp = speed * (0.5 + 0.5 * rnd(i, seed + 1)), sz = 2 + Math.floor(rnd(i, seed + 2) * 4);
    const px = x + Math.cos(t) * sp * a, py = y + Math.sin(t) * sp * a + 0.15 * a * a;
    if (py > y + 30) continue;
    g.fillStyle = "#2a1c18"; P(g, px - 1, py - 1, sz + 2, sz + 2);
    g.fillStyle = "#7a6a5c"; P(g, px, py, sz, sz);
    g.fillStyle = "#c4b4a0"; P(g, px, py, sz - 1, 1); P(g, px, py, 1, sz - 1);
  }
}
// Speed lines rushing in from the screen edges to a point, for a few frames on a big hit.
function speedLines(g, v, x, y, a, rgb) {
  if (a < 0 || a > 14) return;
  lit(g, () => {
    g.fillStyle = `rgba(${rgb},${0.7 * (1 - a / 14)})`;
    for (let i = 0; i < 40; i++) {
      const t = rnd(i, 71) * TAU, r0 = 120 + rnd(i, 72) * 140 - a * 4, r1 = r0 - 30 - rnd(i, 73) * 50;
      pline(g, x + Math.cos(t) * r0, y + Math.sin(t) * r0 * 0.75, x + Math.cos(t) * Math.max(30, r1), y + Math.sin(t) * Math.max(30, r1) * 0.75);
    }
  });
}
// A lens flare: a long thin streak through a bright point and rings along the line to the screen's middle.
function flare(g, v, x, y, a, rgb = "255,220,160") {
  if (a <= 0) return;
  lit(g, () => {
    const gr = g.createLinearGradient(x - 200, 0, x + 200, 0);
    gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.5, `rgba(255,255,255,${0.8 * a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - 200, Math.round(y) - 1, 400, 2);
    g.fillStyle = `rgba(${rgb},${0.25 * a})`; g.fillRect(x - 120, Math.round(y) - 2, 240, 4);
    const cx = v.W / 2, cy = v.H / 2;
    [[0.5, 6, "255,180,90"], [0.8, 3, "180,220,255"], [1.25, 10, "255,140,200"], [1.6, 5, "255,230,150"]].forEach(([f, r, c]) => glowAt(g, x + (cx - x) * f * 2, y + (cy - y) * f * 2, r * 2, c, 0.5 * a));
  });
}
const hands = (v) => ({ x: v.caster.x + 4, y: v.caster.y - 60 });

// ---------- the scenes ----------
// Each gets s (frames into the scene), D (frames to the damage), A (frames after it), and v.
// Shape of every scene: a summoning circle forms under the caster and the sky turns; the power gathers and
// reaches the enemies; it climbs to a peak just before the hit; the hit is a white flash, a shock ring and a
// spray; the scene burns down through the brighten.

const SCENES = {
  // Joe, levels 1-6: a fire circle under Joe; fireballs arc out and land on every enemy, lighting a circle
  // there; flames lick up and build, then erupt into pillars taller than the screen. From level 4 more pillars
  // burst along the street; at 6 a wall of fire runs along the front.
  pillars(g, v, s, D) {
    const k = clamp(s / D), lv = Math.min(1, v.level / 6), h = hands(v);
    sky(g, v, "40,6,0", "200,60,10", ease(clamp(s / 70)));
    circle(g, v.caster.x, v.caster.y + 1, 42, s, clamp(s / 40), "255,150,40");
    column(g, v.caster.x, v.caster.y, 14, 90 * ease(clamp(s / 60)), "255,140,40", 0.35);
    lit(g, () => glowAt(g, h.x, h.y, 12 + Math.sin(s / 4) * 3 + 10 * k, "255,200,80", 0.9));
    embers(g, s, 50, 0, v.W, v.floorBottom, 160, ["#ffd050", "#f07828", "#ff9a40"], 0.2 + 0.8 * k, 2);
    const spots = v.targets.map((t, i) => ({ ...t, i }));
    if (v.level >= 4) {
      const extra = (v.level - 3) * 2;
      for (let i = 0; i < extra; i++) spots.push({ x: ((i + 0.5) / extra) * v.W, y: v.floorTop + 8 + rnd(i, v.level) * (v.floorBottom - v.floorTop - 16), late: true, i: i + 9 });
    }
    spots.sort((a, b) => a.y - b.y);
    for (const p of spots) {
      // the fireball: leaves Joe's hands, arcs over, lands on the spot
      const t0 = D * (0.18 + 0.05 * (p.i % 5)) + (p.late ? D * 0.12 : 0), fl = 40, f = (s - t0) / fl;
      if (f > 0 && f < 1) {
        const bx = h.x + (p.x - h.x) * f, by = h.y + (p.y - 8 - h.y) * f - Math.sin(f * Math.PI) * 50;
        for (let j = 6; j >= 0; j--) { const ff = Math.max(0, f - j * 0.025); const tx = h.x + (p.x - h.x) * ff, ty = h.y + (p.y - 8 - h.y) * ff - Math.sin(ff * Math.PI) * 50; g.fillStyle = FLAME[Math.min(3, 3 - Math.floor(j / 2))]; P(g, tx - 1, ty - 1, 3 - (j > 3), 3 - (j > 3)); }
        lit(g, () => glowAt(g, bx, by, 14, "255,170,60", 0.9));
        g.fillStyle = "#fff8dc"; P(g, bx - 2, by - 2, 4, 4);
      }
      const on = s - (t0 + fl);
      if (on < 0) continue;
      const ck = clamp(on / 30);
      circle(g, p.x, p.y + 1, 18 + 4 * lv, s + p.i * 9, ck, "255,120,30", p.i);
      if (on < 12) ring(g, p.x, p.y, on * 2.5, "255,200,100", 1 - on / 12);
      // flames build, then erupt on the hit
      const build = clamp(on / Math.max(1, D - t0 - fl));
      let fh = 6 + 34 * ease(build), fw = 4 + 4 * build;
      if (s > D - 16) { const e = ease(clamp((s - (D - 16)) / 16)); fh += e * (v.H + 40 - fh) * (0.7 + 0.3 * lv); fw += e * (6 + 6 * lv); }
      if (s > D + 30) { const o = clamp((s - D - 30) / 40); fh *= 1 - o; fw *= 1 - o * 0.6; }
      lit(g, () => glowAt(g, p.x, p.y - fh * 0.4, fw * 3 + fh * 0.2, "255,110,20", 0.45));
      flame(g, p.x, p.y + 1, fw, fh, s, p.i);
      embers(g, s + p.i * 13, 10, p.x - fw * 2, p.x + fw * 2, p.y, 30 + fh, ["#ffd050", "#fff8dc", "#f07828"], 1, p.i);
    }
    if (v.level >= 6 && s > D - 10) {
      const e = ease(clamp((s - (D - 10)) / 20)) * (1 - clamp((s - D - 40) / 30));
      for (let x = 4; x < v.W; x += 9) flame(g, x, v.floorBottom + 4, 5, 26 * e * (0.7 + 0.3 * rnd(x, 2)), s, x);
    }
    if (s >= D) {
      const a = s - D;
      rays(g, v.W / 2, v.floorTop + 30, 14, 260, s, "255,190,90", 0.35 * (1 - a / 40));
      for (const p of spots) { smoke(g, p.x, p.y - 30, a, 7, p.i); ring(g, p.x, p.y, a * 4, "255,180,80", 1 - a / 30); fx(g, "burst", pic("burst", a + p.i), p.x, p.y + 2, { alpha: 1 - a / 40 }); debris(g, p.x, p.y - 20, a, 14, 1.8, FLAME, p.i); }
    }
  },

  // Joe, level 7: a fire column bursts up behind Joe and the fire bird is born out of it; it climbs, wheels
  // across the sky trailing a ribbon of flame, then dives along the street setting a wall of fire behind it,
  // and every enemy goes up in a pillar.
  firebird(g, v, s, D) {
    const h = hands(v), fromLeft = v.caster.x < v.W / 2, dir = fromLeft ? 1 : -1;
    sky(g, v, "30,4,10", "190,50,10", ease(clamp(s / 80)));
    embers(g, s, 70, 0, v.W, v.floorBottom, 200, ["#ffd050", "#f07828", "#ff9a40", "#fff8dc"], clamp(s / D), 5);
    circle(g, v.caster.x, v.caster.y + 1, 52, s, clamp(s / 40), "255,150,40");
    // the birth: a column of flame climbs out of the circle (0 to 0.28), the egg of light, the bird bursts out
    const born = D * 0.28;
    if (s < born + 30) {
      const ck = ease(clamp(s / born)), fade = 1 - clamp((s - born) / 30);
      flame(g, v.caster.x, v.caster.y + 1, 10 * ck * fade + 1, (v.caster.y + 10) * ck * fade, s, 3);
      lit(g, () => { glowAt(g, v.caster.x, v.caster.y - 70, 20 + 30 * ck, "255,200,90", ck * fade); glowAt(g, v.caster.x, v.caster.y - 90, 8 + 6 * ck, "255,255,230", ck * fade); });
    }
    if (s >= born && s < born + 14) { flash(g, v, 0.4 * (1 - (s - born) / 14), "255,220,150"); rays(g, v.caster.x, v.caster.y - 90, 16, 220, s, "255,210,120", 0.5 * (1 - (s - born) / 14)); }
    // the flight: a path through the sky (born to 0.78), then a dive along the street (0.78 to D)
    const path = (t) => {
      if (t < born) return null;
      if (t < D * 0.78) {
        const k = (t - born) / (D * 0.78 - born);
        const m = ease(clamp(k * 3)), cx = v.W / 2 + Math.cos(k * TAU * 1.5 + (fromLeft ? 0 : Math.PI)) * 120;
        const x = v.caster.x + (cx - v.caster.x) * m, y = v.caster.y - 90 - 40 * m + Math.sin(k * TAU * 1.5) * 34 * m;
        return [x, y];
      }
      const k = (t - D * 0.78) / (D * 0.22);
      const xs = fromLeft ? v.W / 2 - 120 : v.W / 2 + 120, xe = fromLeft ? v.W + 60 : -60, ys = v.caster.y - 130;
      return [xs + (xe - xs) * k, ys + (v.floorTop + 30 - ys) * ease(clamp(k * 2.5))];
    };
    const now = path(s);
    if (now && s < D + 4) {
      // the ribbon: where it's just been
      for (let j = 24; j >= 1; j--) {
        const p = path(s - j * 2); if (!p) continue;
        const r = (24 - j) / 24;
        lit(g, () => glowAt(g, p[0], p[1], 6 + r * 14, "255,120,30", 0.35 * r));
        g.fillStyle = FLAME[Math.min(3, Math.floor(r * 4))]; P(g, p[0] - 1, p[1] - 1 + Math.sin(j + s / 3) * 2, 3, 3);
      }
      const prev = path(s - 2) ?? now, goingRight = now[0] >= prev[0];
      lit(g, () => { glowAt(g, now[0], now[1], 60, "255,140,40", 0.55); glowAt(g, now[0], now[1], 22, "255,240,190", 0.6); });
      fx(g, "firebird", Math.floor(s / 6) % 2, now[0], now[1], { flip: !goingRight });
      embers(g, s, 20, now[0] - 50, now[0] + 50, now[1] + 20, 40, ["#ffd050", "#fff8dc"], 1, 8);
    }
    // the dive: a wall of fire rises behind it along the street, enemies it passes catch light
    if (s > D * 0.78) {
      const bx = path(Math.min(s, D))[0];
      for (let x = 4; x < v.W; x += 8) {
        const passed = fromLeft ? x < bx : x > bx; if (!passed) continue;
        const since = Math.abs(bx - x) / 6, e = ease(clamp(since / 20)) * (1 - clamp((s - D - 6) / 14));
        flame(g, x, v.floorBottom + 2, 5, (18 + 14 * rnd(x, 3)) * e, s, x);
      }
      for (const [i, p] of v.targets.entries()) {
        const passed = fromLeft ? bx > p.x : bx < p.x; if (!passed) continue;
        const e = ease(clamp(Math.abs(bx - p.x) / 80));
        let fh = 20 + 50 * e, fw = 6 + 4 * e;
        if (s >= D) { fh = v.H; fw = 14; }
        flame(g, p.x, p.y + 1, fw, fh * (1 - clamp((s - D - 6) / 14)), s, i);
        circle(g, p.x, p.y + 1, 22, s, e, "255,120,30", i);
      }
    }
    if (s >= D) { const a = s - D; rays(g, v.W / 2, v.floorTop, 18, 300, s, "255,200,110", 0.5 * (1 - a / 20)); for (const [i, p] of v.targets.entries()) { smoke(g, p.x, p.y - 30, a * 2, 6, i); ring(g, p.x, p.y, a * 5, "255,200,100", 1 - a / 20); debris(g, p.x, p.y - 30, a, 18, 2.2, FLAME, i + 3); } }
  },

  // Joe, level 8: day turns to a blood-red dusk, the street glows; a burning sun comes down out of the sky,
  // swelling and throwing turning rays, the street catches as it nears; it touches down and the screen goes
  // white, a shock ring sweeps the street and fire stands everywhere.
  sun(g, v, s, D) {
    const k = clamp(s / D);
    sky(g, v, "20,0,8", "220,60,20", ease(clamp(s / 90)));
    lit(g, () => { const gr = g.createLinearGradient(0, v.floorTop, 0, v.H); gr.addColorStop(0, `rgba(255,120,30,${0.35 * k})`); gr.addColorStop(1, `rgba(255,60,10,${0.1 * k})`); g.fillStyle = gr; g.fillRect(0, v.floorTop, v.W, v.H - v.floorTop); });
    circle(g, v.caster.x, v.caster.y + 1, 46, s, clamp(s / 40), "255,200,90");
    column(g, v.caster.x, v.caster.y, 12, 110, "255,220,130", 0.4 * clamp(s / 50) * (1 - clamp((s - D) / 10)));
    embers(g, s, 80, 0, v.W, v.floorBottom, 200, ["#ffd050", "#f07828", "#fff8dc"], 0.3 + 0.7 * k, 7);
    const dk = ease(clamp((s - 30) / (D - 50))), sx = v.W / 2, sy = -60 + dk * (v.floorTop + 40), r = 16 + 34 * dk;
    if (s < D) {
      lit(g, () => { glowAt(g, sx, sy, r * 4, "255,120,30", 0.55); glowAt(g, sx, sy, r * 2, "255,210,120", 0.6); });
      rays(g, sx, sy, 20, r * 4.5, s, "255,200,100", 0.4 + 0.3 * dk, 0.01);
      rays(g, sx, sy, 9, r * 3, -s, "255,250,220", 0.25 + 0.2 * dk, 0.02);
      for (let i = 0; i < 24; i++) { const f = ((s * 1.5 + i * 11) % 60) / 60, tx = sx + (rnd(i, 31) - 0.5) * r * 1.6, ty = sy - r * 0.8 - f * 70; g.fillStyle = i % 3 ? "#ffd050" : "#fff8dc"; g.globalAlpha = 1 - f; P(g, tx, ty, 1, 2); }
      g.globalAlpha = 1;
      // the sun itself: bands from the edge in, wobbling with heat
      for (let j = -r; j <= r; j++) {
        const wob = Math.sin(j * 0.6 + s * 0.4), y = Math.round(sy + j);
        [[1, "#e04818"], [0.86, "#ffa030"], [0.66, "#ffe080"], [0.42, "#fffbe8"]].forEach(([f, c]) => {
          const rr = r * f; if (Math.abs(j) > rr) return;
          const hw = Math.sqrt(rr * rr - j * j) + wob * f;
          g.fillStyle = c; g.fillRect(Math.round(sx - hw), y, Math.round(hw * 2), 1);
        });
      }
      flare(g, v, sx, sy, 0.4 + 0.5 * dk);
      // flares licking off the rim
      for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU + s * 0.03, l = r * (0.3 + 0.3 * Math.sin(s / 7 + i * 2)); flame(g, sx + Math.cos(t) * r * 0.9, sy + Math.sin(t) * r * 0.9, 3, l, s, i, ["#e04818", "#ffa030", "#ffe080"]); }
      for (const [i, p] of v.targets.entries()) { circle(g, p.x, p.y + 1, 20, s, clamp((k - 0.4) * 2), "255,120,30", i); flame(g, p.x, p.y + 1, 4 + 4 * dk, 30 * dk * dk, s, i); }
      if (s > D - 20) flash(g, v, ((s - (D - 20)) / 20) * 0.5, "255,240,200");
    } else {
      const a = s - D, f = 1 - clamp(a / (v.end - v.damageAt));
      lit(g, () => glowAt(g, sx, v.floorTop + 30, 40 + a * 16, "255,250,220", f));
      rays(g, sx, v.floorTop + 30, 24, 340, s, "255,230,160", 0.7 * f, 0.02);
      ring(g, sx, v.floorTop + 40, a * 14, "255,220,140", f);
      ring(g, sx, v.floorTop + 40, a * 9, "255,160,60", f);
      for (let x = 6; x < v.W; x += 12) flame(g, x, v.floorBottom + 2 - rnd(x, 1) * 50, 6, (40 + 40 * rnd(x, 2)) * f, s, x);
      for (const [i, p] of v.targets.entries()) { flame(g, p.x, p.y + 1, 14, v.H * f, s, i); debris(g, p.x, p.y - 20, a, 20, 2.5, FLAME, i); smoke(g, p.x, p.y - 40, a * 3, 6, i); }
    }
  },

  // Mike, levels 1-2: a blue circle under Mike, his sword crackles and throws arcs about; arcs leap to every
  // enemy and wrap them in a cage of sparks, then chain enemy to enemy; on the hit every arc goes white-hot.
  sparks(g, v, s, D) {
    const k = clamp(s / D), h = hands(v), tip = { x: v.caster.x + 8, y: v.caster.y - 66 }, lv = v.level;
    sky(g, v, "6,10,40", "40,60,120", 0.6 * ease(clamp(s / 60)));
    circle(g, v.caster.x, v.caster.y + 1, 40, s, clamp(s / 40), "120,190,255");
    lit(g, () => glowAt(g, tip.x, tip.y, 10 + 14 * k + Math.sin(s / 2) * 3, "140,200,255", 0.9));
    const crackle = Math.floor(s / 3);
    for (let i = 0; i < 2 + lv * 2 * k; i++) { const t = rnd(crackle, i) * TAU, l = 10 + 20 * k * rnd(i, crackle); bolt(g, tip.x, tip.y, tip.x + Math.cos(t) * l, tip.y + Math.sin(t) * l, crackle * 7 + i, 1, "120,190,255", 0, 0.8); }
    embers(g, s, 30, 0, v.W, v.floorBottom, 120, ["#a8d8ff", "#ffffff", "#4a8cf0"], k, 4);
    for (const [i, p] of v.targets.entries()) {
      const t0 = D * (0.3 + 0.08 * i); if (s < t0) continue;
      const on = s - t0, body = { x: p.x, y: p.y - 26 };
      if ((crackle + i) % 4 !== 0 || s > D - 30) bolt(g, tip.x, tip.y, body.x, body.y, crackle * 13 + i, s > D - 30 ? 2 : 1, "120,190,255", 2, 0.9);
      if (on < 10) ring(g, p.x, p.y, on * 3, "160,220,255", 1 - on / 10);
      circle(g, p.x, p.y + 1, 18, s, clamp(on / 30), "120,190,255", i);
      for (let j = 0; j < 2 + lv; j++) { const t = rnd(crackle + j, i) * TAU, x1 = body.x + Math.cos(t) * 14, y1 = body.y + Math.sin(t) * 24; bolt(g, body.x + Math.cos(t + 2) * 10, body.y + Math.sin(t + 2) * 20, x1, y1, crackle * 5 + j + i * 3, 1, "160,220,255", 0, 0.8); }
    }
    if (s > D * 0.6) for (let i = 0; i + 1 < v.targets.length; i++) { const a = v.targets[i], b = v.targets[i + 1]; bolt(g, a.x, a.y - 26, b.x, b.y - 26, crackle * 3 + i, 1, "120,190,255", 1, 0.9); }
    if (s >= D) {
      const a = s - D, f = 1 - a / 40;
      for (const [i, p] of v.targets.entries()) { if (a < 20) bolt(g, p.x + (rnd(i, 3) - 0.5) * 30, -10, p.x, p.y - 4, i * 9 + (a >> 2), 3, "140,200,255", 3, 1 - a / 20); smoke(g, p.x, p.y - 26, a, 4, i, ["#3a3a50", "#5a5a70", "#8a8aa0"], 0.5); ring(g, p.x, p.y, a * 3.5, "160,220,255", f); debris(g, p.x, p.y - 24, a, 14, 1.6, ["#ffffff", "#a8d8ff", "#4a8cf0"], i, 1); }
    }
  },

  // Mike, levels 3-4: night falls, storm clouds roll in and boil, rain; lightning flickers inside the clouds;
  // Mike's sword sends a beam up into them and they gather into a vortex; then forked bolts come down on
  // every enemy, the street scorched in rings.
  lightning(g, v, s, D) {
    const k = clamp(s / D), tip = { x: v.caster.x + 8, y: v.caster.y - 66 };
    sky(g, v, "4,6,24", "30,40,80", ease(clamp(s / 60)));
    tint(g, v, `rgba(10,16,50,${0.15 * k})`);
    circle(g, v.caster.x, v.caster.y + 1, 42, s, clamp(s / 40), "120,190,255");
    // sheet lightning inside the clouds
    const sheet = Math.floor(s / 23);
    if (s > 30 && s % 23 < 4 && rnd(sheet, 3) < 0.5 + 0.5 * k) { lit(g, () => glowAt(g, rnd(sheet, 4) * v.W, 20, 110, "180,210,255", 0.8)); if (s % 23 < 2) flash(g, v, 0.12, "200,220,255"); }
    const fromLeft = v.caster.x < v.W / 2, ck = ease(clamp(s / 90)), off = fromLeft ? -v.W + ck * v.W : v.W - ck * v.W;
    for (let x = -80; x < v.W + 80; x += 150) fx(g, "cloud", (s >> 4) % 2, x + off + 80, 2);
    for (let x = -150; x < v.W + 80; x += 150) fx(g, "cloud", ((s >> 4) + 1) % 2, x + off * 1.2 + 80, -14);
    darkClouds(g, v, ck);
    // the vortex over the middle, turning faster as it gathers
    if (s > D * 0.45) {
      const vk = clamp((s - D * 0.45) / (D * 0.4)), cx = v.W / 2 + 40, cy = 26;
      lit(g, () => {
        glowAt(g, cx, cy, 30 + 50 * vk, "120,170,255", 0.7 * vk, 0.5);
        for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 50; i++) {
          const t = (i / 50) * TAU * 1.2 + (arm / 3) * TAU + s * 0.06 * (1 + vk * 2), rr = 3 + i * 1.8 * vk;
          g.fillStyle = i < 12 ? `rgba(255,255,255,${vk})` : `rgba(170,215,255,${vk * (1 - i / 60)})`;
          P(g, cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.4, 2, 2);
        }
      });
      // the beam from Mike's sword into it
      if (s > D * 0.55) { const bk = clamp((s - D * 0.55) / 20); bolt(g, tip.x, tip.y, cx, cy, Math.floor(s / 3) * 11, 2, "120,190,255", 2, bk); lit(g, () => glowAt(g, tip.x, tip.y, 18, "180,220,255", bk)); }
    }
    rain(g, v, s, clamp((s - 60) / 60), "rgba(168,216,255,.6)");
    for (const [i, p] of v.targets.entries()) { const on = s - D * (0.4 + 0.07 * i); if (on < 0) continue; circle(g, p.x, p.y + 1, 20, s, clamp(on / 30), "120,190,255", i); if ((Math.floor(s / 3) + i) % 5 === 0) bolt(g, p.x - 10, p.y - 30, p.x + 10, p.y - 10, Math.floor(s / 3) + i * 7, 1, "140,200,255", 0, 0.7); }
    // stray strikes off in the distance
    const st = Math.floor(s / 31);
    if (s > D * 0.15 && s < D - 20 && s % 31 < 4) bolt(g, rnd(st, 1) * v.W, 0, rnd(st, 1) * v.W + (rnd(st, 2) - 0.5) * 40, v.floorTop - 10 + rnd(st, 3) * 14, st * 7, 1, "140,200,255", 2, 0.8);
    if (s >= D - 4 && s < D + 26) {
      const a = s - (D - 4), f = 1 - clamp((a - 8) / 22);
      for (const [i, p] of v.targets.entries()) { bolt(g, v.W / 2 + 40, 26, p.x, p.y + 1, i * 17 + (a >> 2), 4, "140,200,255", 4, f); }
    }
    if (s >= D) { const a = s - D; for (const [i, p] of v.targets.entries()) { if (a < 30) bolt(g, v.W / 2 + 40, 26, p.x, p.y + 1, i * 17 + 999, 1, "190,140,255", 0, 0.35 * (1 - a / 30)); smoke(g, p.x, p.y - 4, a, 5, i, ["#1c1820", "#3a3440", "#5a5460"], 0.4); ring(g, p.x, p.y, a * 3, "160,220,255", 1 - a / 30); ring(g, p.x, p.y, a * 1.6, "255,255,255", 1 - a / 20); debris(g, p.x, p.y - 4, a, 16, 1.8, ["#ffffff", "#a8d8ff", "#ffd050"], i, 1); g.fillStyle = "rgba(20,14,20,.5)"; g.beginPath(); g.ellipse(p.x, p.y + 1, 14, 4, 0, 0, TAU); g.fill(); } }
  },

  // Mike, level 5: straight to black: the whole sky boils, rain lashes, lightning everywhere at once, a huge
  // vortex, then two great bolts on every enemy.
  storm(g, v, s, D) {
    const k = clamp(s / D);
    sky(g, v, "0,0,10", "20,30,70", ease(clamp(s / 16)));
    tint(g, v, `rgba(6,10,40,${0.25 * clamp(s / 20)})`);
    circle(g, v.caster.x, v.caster.y + 1, 48, s, clamp(s / 14), "120,190,255");
    const cx = v.W / 2, cy = 24;
    for (let x = -80; x < v.W + 80; x += 140) fx(g, "cloud", (s >> 3) % 2, x + 70, -6);
    for (let x = -40; x < v.W + 80; x += 140) fx(g, "cloud", ((s >> 3) + 1) % 2, x + 70, 8);
    darkClouds(g, v, 1);
    lit(g, () => { g.fillStyle = "rgba(160,210,255,.7)"; for (let i = 0; i < 90; i++) { const t = (i / 90) * TAU * 4 + s * 0.12, rr = 4 + i * 1.8 * clamp(s / 30); P(g, cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.3, 2, 1); } glowAt(g, cx, cy, 70, "150,200,255", 0.5 * k); });
    rain(g, v, s, 1, "rgba(168,216,255,.75)");
    const tip = { x: v.caster.x + 8, y: v.caster.y - 66 };
    bolt(g, tip.x, tip.y, cx, cy, Math.floor(s / 2) * 5, 2, "120,190,255", 3, clamp(s / 20));
    if (s < D) for (let j = 0; j < 2; j++) { const n = Math.floor(s / 7) * 2 + j; if ((s + j * 3) % 7 < 3) bolt(g, rnd(n, 5) * v.W, 0, rnd(n, 5) * v.W + (rnd(n, 7) - 0.5) * 60, v.floorTop + rnd(n, 6) * 60, n, 2, "140,200,255", 3, 0.9); }
    for (const hit of [D, D + 10]) if (s >= hit - 2 && s < hit + 8) for (const [i, p] of v.targets.entries()) bolt(g, cx + (rnd(i, hit) - 0.5) * 60, cy, p.x, p.y + 1, i * 13 + hit + (s >> 1), 6, "160,210,255", 5, 1);
    if (s >= D) { const a = s - D; for (const [i, p] of v.targets.entries()) { smoke(g, p.x, p.y - 4, a * 2, 5, i, ["#1c1820", "#3a3440", "#5a5460"], 0.4); ring(g, p.x, p.y, a * 4, "160,220,255", 1 - a / 19); debris(g, p.x, p.y - 4, a, 20, 2, ["#ffffff", "#a8d8ff"], i, 1); } }
  },

  // Cretched, levels 1-4: an amber circle, the street trembles harder and harder; a molten crack tears out
  // from Cretched and forks to every enemy, glowing; stones lift off the ground and hang in the air; rocks
  // rain down; on the hit a wave of stone spikes rips along each crack and huge spikes burst up under every
  // enemy, lava spurting, the lifted stones slamming down.
  quake(g, v, s, D) {
    const k = clamp(s / D), lv = v.level;
    sky(g, v, "30,14,6", "120,70,30", 0.7 * ease(clamp(s / 70)));
    circle(g, v.caster.x, v.caster.y + 1, 44, s, clamp(s / 40), "255,170,80");
    lit(g, () => glowAt(g, v.caster.x, v.caster.y - 50, 14 + 10 * k, "255,190,110", 0.7));
    const cracks = v.targets.map((p, i) => crackPath(v.caster.x + 10, v.caster.y + 1, p.x, p.y + 1, 50 + i * 7));
    for (const [i, pts] of cracks.entries()) {
      const open = clamp((s - D * (0.2 + 0.06 * i)) / (D * 0.3));
      if (open <= 0) continue;
      const n = Math.max(2, Math.round(pts.length * open)), w = 1 + 3 * ease(clamp((s - D * 0.5) / (D * 0.5))) + (s >= D ? 2 : 0);
      fissure(g, pts.slice(0, n), w, s + i * 5, 1 - clamp((s - D - 50) / 40));
      if (open < 1) { const [ex, ey] = pts[n - 1]; fx(g, "dust", pic("dust", s), ex, ey + 2); }
    }
    // stones lifting and hanging, then slamming down on the hit
    for (let i = 0; i < 10 + lv * 4; i++) {
      const gx = rnd(i, 21) * v.W, gy = v.floorTop + 6 + rnd(i, 22) * (v.floorBottom - v.floorTop - 10), t0 = D * (0.35 + 0.3 * rnd(i, 23));
      if (s < t0) continue;
      const up = s < D ? ease(clamp((s - t0) / 40)) * (14 + 26 * rnd(i, 24)) + Math.sin(s / 10 + i) * 2 : Math.max(0, (14 + 26 * rnd(i, 24)) - (s - D) * 6);
      const sz = 3 + Math.floor(rnd(i, 25) * 4);
      g.fillStyle = "rgba(20,14,10,.35)"; P(g, gx - sz, gy, sz * 2, 1);
      g.fillStyle = "#2a1c18"; P(g, gx - sz / 2 - 1, gy - up - 1, sz + 2, sz + 2);
      g.fillStyle = "#9a8a78"; P(g, gx - sz / 2, gy - up, sz, sz);
      g.fillStyle = "#c4b4a0"; P(g, gx - sz / 2, gy - up, Math.max(1, sz - 1), 1);
      if (s >= D && up === 0 && s - D < 12) fx(g, "dust", pic("dust", s - D), gx, gy + 2);
    }
    const rocks = 3 + lv * 3;
    for (let i = 0; i < rocks; i++) {
      const start = (D * 0.2) + rnd(i, 7) * D * 0.7, f = s - start;
      if (f < 0 || f > 60) continue;
      const tx = rnd(i, 8) * v.W, ty = v.floorTop + 6 + rnd(i, 9) * (v.floorBottom - v.floorTop - 10);
      const y = Math.min(ty - 10, -20 + f * f * 0.06);
      if (y < ty - 10) fx(g, "rock", pic("rock", f), tx, y);
      else { fx(g, "dust", pic("dust", f), tx, ty); if (f < 50) debris(g, tx, ty - 4, f - (Math.sqrt((ty + 10) / 0.06)) + 0, 6, 1, ["#9a8a78", "#c4b4a0"], i, 1); }
    }
    // the wave of spikes along each crack, then the big ones
    const wave = D - 18;
    if (s >= wave) {
      for (const [i, pts] of cracks.entries()) {
        for (let j = 2; j < pts.length - 2; j += 3) {
          const at = wave + (j / pts.length) * 18, a = s - at; if (a < 0) continue;
          const kk = clamp(a / 5) * (1 - clamp((a - 50) / 25));
          stoneSpike(g, pts[j][0], pts[j][1] + 1, 3 + rnd(j, i) * 2, 10 + rnd(i, j) * 14, kk, (rnd(j, i + 5) - 0.5) * 0.3);
        }
      }
    }
    if (s >= D) {
      const a = s - D;
      for (const [i, p] of v.targets.entries()) {
        const kk = clamp(a / 5) * (1 - clamp((a - 60) / 30));
        for (const [dx, sc, ln] of [[-12, 0.6, -0.25], [11, 0.7, 0.2], [0, 1, 0]]) stoneSpike(g, p.x + dx, p.y + 2, 7 * sc + 2, (46 + lv * 8) * sc, kk, ln);
        ring(g, p.x, p.y, a * 3.5, "255,170,80", 1 - a / 30);
        if (a < 30) for (let j = 0; j < 3; j++) flame(g, p.x + (j - 1) * 9, p.y + 1, 2, 20 * (1 - a / 30) * rnd(j, i + 9), s, j + i, ["#c83a14", "#ff8a20", "#ffd060"]);
        debris(g, p.x, p.y - 10, a, 18, 2, ["#9a8a78", "#c4b4a0", "#ff8a20"], i + 1);
        chunks(g, p.x, p.y - 6, a, 10, 2.2, i + 4);
        smoke(g, p.x, p.y, a, 8, i, ["#5a4434", "#7a6250", "#a08a70"], 0.35);
        fx(g, "dust", pic("dust", a), p.x - 16, p.y + 3); fx(g, "dust", pic("dust", a + 3), p.x + 16, p.y + 3);
      }
    }
  },

  // The overlord (enemy spell, hits the heroes): cigar smoke curls up from him, the screen turns a sickly
  // funfair purple, a prize wheel of doom rises over the street and spins, slowing, then neon bolts and a
  // shower of tickets and coins come down on every hero.
  overlord(g, v, s, D) {
    tint(g, v, `rgba(70,20,90,${0.12 + 0.16 * clamp(s / 30)})`);
    // smoke rings drifting up from the cigar
    for (let i = 0; i < 6; i++) {
      const k = ((s + i * 22) % 130) / 130, r = 3 + k * 10;
      const x = v.caster.x + 10 + Math.sin(s / 20 + i) * 6 * k, y = v.caster.y - 64 - k * 80;
      g.globalAlpha = 0.7 * (1 - k); g.strokeStyle = "#b8b0c8"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Math.round(x), Math.round(y), r, r * 0.45, 0, 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
    // the wheel: rises in, spins fast, slows to a stop on the hit
    const rise = ease(clamp((s - 4) / (D * 0.4))), wx = v.W / 2, wy = -40 + rise * 92;
    const k = clamp(s / D), spin = (1 - (1 - k) ** 3) * 14 * Math.PI;
    if (s < D + 30) {
      g.globalAlpha = s < D ? 1 : 1 - (s - D) / 30;
      g.drawImage(wheel(spin), Math.round(wx - 34), Math.round(wy - 34));
      g.globalAlpha = 1;
      g.fillStyle = "#1c1018"; g.fillRect(wx - 2, Math.round(wy - 40), 5, 7); // the pointer
      g.fillStyle = "#f4c632"; g.fillRect(wx - 1, Math.round(wy - 39), 3, 5);
      // bulbs round the rim blink
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        g.fillStyle = ((s >> 3) + i) % 2 ? "#fff4c0" : "#d43a2a";
        g.fillRect(Math.round(wx + Math.cos(t) * 33) - 1, Math.round(wy + Math.sin(t) * 33) - 1, 2, 2);
      }
    }
    // tickets and coins fall on the heroes after the hit
    if (s >= D - 4) {
      if (s < D + 26) for (const [i, p] of v.targets.entries()) fx(g, "bolt", pic("bolt", s + i), p.x, p.y + 1);
      for (let i = 0; i < 40; i++) {
        const f = s - D - rnd(i, 3) * 20; if (f < 0) continue;
        const x = rnd(i, 1) * v.W + Math.sin(f / 6 + i) * 4, y = -8 + f * (1.6 + rnd(i, 2));
        if (y > v.floorBottom) continue;
        if (i % 3) { g.fillStyle = "#f4c632"; g.fillRect(Math.round(x), Math.round(y), 3, 3); g.fillStyle = "#fff4c0"; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
        else { g.fillStyle = (f >> 2) % 2 ? "#d43a2a" : "#f06a4a"; g.fillRect(Math.round(x), Math.round(y), 5, 3); }
      }
    }
  },
};

// The overlord's prize wheel: 64 px across, 12 wedges red, yellow and cream, drawn pixel by pixel (cached by angle).
const wheels = new Map();
function wheel(angle) {
  const step = Math.round(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 48)) % 96;
  if (wheels.has(step)) return wheels.get(step);
  const c = document.createElement("canvas"); c.width = c.height = 68;
  const x = c.getContext("2d"), img = x.createImageData(68, 68), a0 = step * (Math.PI / 48);
  const COL = [[212, 58, 42], [244, 198, 50], [240, 232, 216], [96, 40, 120]];
  for (let j = 0; j < 68; j++) for (let i = 0; i < 68; i++) {
    const dx = i - 34, dy = j - 34, r = Math.hypot(dx, dy);
    if (r > 31) continue;
    let col;
    if (r > 29 || r < 4) col = [28, 16, 24];
    else if (r < 6) col = [244, 198, 50];
    else { const w = Math.floor(((Math.atan2(dy, dx) - a0 + Math.PI * 4) % (Math.PI * 2)) / (Math.PI / 6)); col = COL[w === 0 ? 3 : w % 3]; }
    const o = (j * 68 + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); wheels.set(step, c);
  return c;
}

// Which scene for each hero and level (the same groups as magic.js SPELLS).
export const SCENE_OF = {
  joe: [null, "pillars", "pillars", "pillars", "pillars", "pillars", "pillars", "firebird", "sun"],
  mike: [null, "sparks", "sparks", "lightning", "lightning", "storm"],
  cretched: [null, "quake", "quake", "quake", "quake"],
  overlord: [null, "overlord"],   // the boss's spell on the heroes (world.spell.byEnemy, level 1)
};
// Each spell's own sigil in its circles (owner, 2026-12-06).
export const SIGIL_OF = { pillars: "flame", firebird: "wings", sun: "sun", sparks: "spark", lightning: "bolt", storm: "storm", quake: "stone" };
// How hard the screen shakes, by scene: [build-up, at the hit].
const SHAKE = { pillars: [1, 4], firebird: [1, 5], sun: [2, 7], sparks: [0, 2], lightning: [1, 4], storm: [2, 5], quake: [4, 7], overlord: [1, 3] };
const FLASH = { pillars: "255,220,150", firebird: "255,220,150", sun: "255,244,192", sparks: "220,240,255", lightning: "235,245,255", storm: "235,245,255", quake: "240,230,210", overlord: "255,200,240" };

export function drawSpellScene(g, v) {
  // the dim, over everything
  const dim = dimAmount(v);
  if (dim > 0) { g.fillStyle = `rgba(10,6,20,${dim})`; g.fillRect(0, 0, v.W, v.H); }
  const name = SCENE_OF[v.heroId]?.[v.level];
  if (!name) return;
  const s = v.t - v.sceneStart, D = v.damageAt - v.sceneStart;
  // the scene keeps showing through the brighten (some scenes end right on the hit), gone for the last 3 frames
  const sceneEnd = v.end - 3;
  if (s < 0 || v.t > sceneEnd) return;
  g.save();
  SIGIL = SIGIL_OF[name] ?? "flame";
  SCENES[name](g, v, s, D);
  g.restore();
  // flash and shake as the damage lands; on the big ones an impact frame (the screen inverts for 2 frames)
  // and speed lines rushing in
  const a = s - D;
  const IMPACT = { pillars: v.level >= 4, firebird: true, sun: true, sparks: false, lightning: true, storm: true, quake: true };
  if (IMPACT[name] && (a === 1 || a === 2 || (name === "storm" && s - D - 10 === 1))) { g.save(); g.globalCompositeOperation = "difference"; g.fillStyle = "#ffffff"; g.fillRect(0, 0, v.W, v.H); g.restore(); }
  if (IMPACT[name] || name === "sparks") { const n = v.targets.length || 1, cx = v.targets.reduce((m, p) => m + p.x, 0) / n || v.W / 2, cy = v.targets.reduce((m, p) => m + p.y, 0) / n || v.H / 2; speedLines(g, v, cx, cy - 30, a, FLASH[name]); }
  if (a >= 0 && a < 12) flash(g, v, a < 2 ? 0.45 : (12 - a) / 40, FLASH[name]);
  if (name === "storm" && s - (D + 10) >= 0 && s - (D + 10) < 6) flash(g, v, 0.35, FLASH[name]);
  const [build, hit] = SHAKE[name];
  const amp = a >= 0 && a < 30 ? hit * (1 - a / 30) : s < D ? build * clamp(s / D) : 0;
  if (amp > 0.5) shake(g, v, Math.round((rnd(v.t, 1) - 0.5) * 2 * amp), Math.round((rnd(v.t, 2) - 0.5) * amp));
}
