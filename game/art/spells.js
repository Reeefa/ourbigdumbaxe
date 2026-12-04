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

// ---------- the scenes ----------
// Each gets s (frames into the scene), D (frames to the damage), A (frames after it), and v.

const SCENES = {
  // Joe, levels 1-6: flames lick up round every enemy, then rise into pillars; from level 4 more pillars
  // burst along the street between them.
  pillars(g, v, s, D) {
    tint(g, v, "rgba(120,30,10,.12)");
    casterGlow(g, v, s, "248,192,64");
    motes(g, v.caster.x, v.caster.y - 60, s, "#f8c040", 5, 6, 20);
    const rise = ease(clamp((s - D * 0.25) / (D * 0.75)));
    const spots = v.targets.map((t) => ({ ...t }));
    if (v.level >= 4) {
      const extra = (v.level - 3) * 2;
      for (let i = 0; i < extra; i++) spots.push({ x: ((i + 0.5) / extra) * v.W, y: v.floorTop + 8 + rnd(i, v.level) * (v.floorBottom - v.floorTop - 16), late: true });
    }
    spots.sort((a, b) => a.y - b.y);
    for (const [i, p] of spots.entries()) {
      const k = p.late ? clamp((rise - 0.3) / 0.7) : rise;
      motes(g, p.x, p.y - 2, s + i * 7, "#f07828", 4, 8, 16 + 30 * k);
      if (k > 0) fx(g, "pillar", pic("pillar", s + i * 3), p.x, p.y + 1, { grow: 0.18 + 0.82 * k * (0.6 + 0.4 * Math.min(1, v.level / 6)) });
    }
    if (s >= D) for (const [i, p] of spots.entries()) fx(g, "burst", pic("burst", s - D + i), p.x, p.y + 2, { alpha: 1 - (s - D) / 40 });
  },
  // Joe, level 7: a fire bird swoops out of the caster's side and across the screen; pillars rise where it passes.
  firebird(g, v, s, D) {
    tint(g, v, "rgba(140,40,10,.16)");
    casterGlow(g, v, s, "248,192,64");
    const fromLeft = v.caster.x < v.W / 2;
    const k = clamp((s - 40) / (D - 60)), bx = fromLeft ? -60 + k * (v.W + 120) : v.W + 60 - k * (v.W + 120);
    const by = 70 + Math.sin(k * Math.PI * 2) * 22;
    for (const [i, p] of v.targets.entries()) {
      const passed = fromLeft ? bx > p.x : bx < p.x;
      if (!passed) continue;
      const since = Math.abs(bx - p.x) / ((v.W + 120) / (D - 60));
      fx(g, "pillar", pic("pillar", s + i * 2), p.x, p.y + 1, { grow: clamp(since / 30) });
    }
    if (k > 0 && k < 1) {
      fx(g, "firebird", Math.floor(s / 8) % 2, bx, by, { flip: !fromLeft });
      motes(g, bx - (fromLeft ? 40 : -40), by + 4, s, "#f8c040", 10, 20, 18);
    }
    if (s >= D) for (const p of v.targets) fx(g, "burst", pic("burst", s - D), p.x, p.y + 2, { alpha: 1 - (s - D) / 30 });
  },
  // Joe, level 8: the sky turns red, a sun drops slowly from the top and bursts on the street across the screen.
  sun(g, v, s, D) {
    const red = clamp(s / 80);
    tint(g, v, `rgba(200,70,20,${0.12 + 0.18 * red})`);
    casterGlow(g, v, s, "255,244,192");
    const k = ease(clamp((s - 30) / (D - 40))), sx = v.W / 2, sy = -50 + k * (v.floorTop + 30);
    if (s < D) {
      const r = 60 + Math.sin(s / 5) * 4, grad = g.createRadialGradient(sx, sy, 10, sx, sy, r);
      grad.addColorStop(0, "rgba(255,232,144,.5)"); grad.addColorStop(1, "rgba(255,232,144,0)");
      g.fillStyle = grad; g.fillRect(sx - r, sy - r, r * 2, r * 2);
      fx(g, "sun", Math.floor(s / 6) % 2, sx, sy);
      for (const [i, p] of v.targets.entries()) motes(g, p.x, p.y, s + i * 9, "#f07828", 4, 8, 20 * k);
    } else {
      const a = s - D;
      for (let x = 0; x < v.W + 160; x += 150) fx(g, "burst", pic("burst", a), x, v.floorBottom - 4, { alpha: 1 - a / 50 });
      for (const [i, p] of v.targets.entries()) fx(g, "pillar", pic("pillar", a + i), p.x, p.y + 1, { alpha: 1 - a / 50 });
    }
  },
  // Mike, levels 1-2: sparks crackle off his raised sword and crawl over every enemy, brighter to the hit.
  sparks(g, v, s, D) {
    casterGlow(g, v, s, "168,216,255");
    if ((s >> 2) % 3 === 0) fx(g, "spark", pic("spark", s), v.caster.x + 6, v.caster.y - 58);
    const k = clamp(s / D);
    for (const [i, p] of v.targets.entries()) {
      const n = 1 + Math.floor(k * (v.level + 1));
      for (let j = 0; j < n; j++) if (((s + i * 5 + j * 3) >> 2) % 2 === 0)
        fx(g, "spark", pic("spark", s + j), p.x + (rnd(i, j) - 0.5) * 20, p.y - 6 - rnd(j, i) * 24);
    }
    if (s >= D && s < D + 30) for (const p of v.targets) fx(g, "bolt", pic("bolt", s), p.x, p.y + 1, { alpha: 1 - (s - D) / 30 });
  },
  // Mike, levels 3-4: a storm cloud rolls in over the street from his side, rain, then a bolt hits every enemy.
  lightning(g, v, s, D) {
    tint(g, v, `rgba(20,30,70,${0.1 + 0.15 * clamp(s / 60)})`);
    casterGlow(g, v, s, "168,216,255");
    const fromLeft = v.caster.x < v.W / 2, k = ease(clamp(s / 90));
    const off = fromLeft ? -v.W + k * v.W : v.W - k * v.W;
    for (let x = -80; x < v.W + 80; x += 150) fx(g, "cloud", (s >> 4) % 2, x + off + 80, 2);
    rain(g, v, s, clamp((s - 60) / 60));
    if (s > 100 && s < D && ((s >> 3) % 7 === 0)) fx(g, "spark", pic("spark", s), v.caster.x + 6, v.caster.y - 58);
    if (s >= D - 4 && s < D + 26) for (const [i, p] of v.targets.entries()) fx(g, "bolt", pic("bolt", s + i), p.x, p.y + 1);
  },
  // Mike, level 5: the cloud covers the whole sky; bolts flicker across the street as it builds,
  // then strike every enemy twice.
  storm(g, v, s, D) {
    tint(g, v, `rgba(10,16,50,${0.15 + 0.2 * clamp(s / 30)})`);
    casterGlow(g, v, s, "168,216,255");
    for (let x = -80; x < v.W + 80; x += 140) fx(g, "cloud", (s >> 3) % 2, x + 70, 0);
    for (let x = -40; x < v.W + 80; x += 140) fx(g, "cloud", ((s >> 3) + 1) % 2, x + 70, 14);
    rain(g, v, s, 1, "rgba(168,216,255,.7)");
    if (s < D) { const j = Math.floor(s / 12); if (s % 12 < 4) fx(g, "bolt", pic("bolt", s), rnd(j, 5) * v.W, v.floorTop + 10 + rnd(j, 6) * 50); }
    for (const hit of [D, D + 10]) if (s >= hit - 2 && s < hit + 8) for (const [i, p] of v.targets.entries()) fx(g, "bolt", pic("bolt", s + i), p.x, p.y + 1);
  },
  // Cretched, levels 1-4: the ground trembles harder and harder, dust and cracks round every enemy,
  // rocks rain down (more with the level), then stone spikes burst up under them.
  quake(g, v, s, D) {
    tint(g, v, "rgba(60,40,20,.12)");
    casterGlow(g, v, s, "216,192,152");
    const k = clamp(s / D);
    for (const [i, p] of v.targets.entries()) {
      crack(g, p.x, p.y + 1, k, i + 1);
      if ((s + i * 11) % 40 < 14) fx(g, "dust", pic("dust", s), p.x + (rnd(i, s >> 5) - 0.5) * 16, p.y + 2);
    }
    const rocks = 3 + v.level * 3;
    for (let i = 0; i < rocks; i++) {
      const start = (D * 0.2) + rnd(i, 7) * D * 0.7, f = s - start;
      if (f < 0 || f > 60) continue;
      const tx = rnd(i, 8) * v.W, ty = v.floorTop + 6 + rnd(i, 9) * (v.floorBottom - v.floorTop - 10);
      const y = Math.min(ty - 10, -20 + f * f * 0.06);
      if (y < ty - 10) fx(g, "rock", pic("rock", f), tx, y);
      else if (f < 60) fx(g, "dust", pic("dust", f), tx, ty);
    }
    if (s >= D - 6) for (const [i, p] of v.targets.entries()) {
      const a = s - (D - 6);
      fx(g, "spike", Math.min(2, Math.floor(a / 3)), p.x, p.y + 2, { grow: clamp(a / 8), alpha: 1 - Math.max(0, a - 40) / 30 });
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
// How hard the screen shakes, by scene: [build-up, at the hit].
const SHAKE = { pillars: [0, 2], firebird: [0, 2], sun: [1, 4], sparks: [0, 1], lightning: [0, 2], storm: [1, 3], quake: [3, 5], overlord: [1, 3] };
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
  SCENES[name](g, v, s, D);
  g.restore();
  // flash and shake as the damage lands
  const a = s - D;
  if (a >= 0 && a < 12) flash(g, v, a < 2 ? 0.45 : (12 - a) / 40, FLASH[name]);
  if (name === "storm" && s - (D + 10) >= 0 && s - (D + 10) < 6) flash(g, v, 0.35, FLASH[name]);
  const [build, hit] = SHAKE[name];
  const amp = a >= 0 && a < 30 ? hit * (1 - a / 30) : s < D ? build * clamp(s / D) : 0;
  if (amp > 0.5) shake(g, v, Math.round((rnd(v.t, 1) - 0.5) * 2 * amp), Math.round((rnd(v.t, 2) - 0.5) * amp));
}
