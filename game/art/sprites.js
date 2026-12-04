// Turns sprite data (palette + cropped run-length rows) into canvases, once each, and draws them
// with the feet on a ground point. Pixel art: draw at whole-number scales with smoothing off.
import { HEROES, SIZE, FOOT, ANIM } from "./heroes.js";
import { ENEMIES, ANIM as ENEMY_ANIM, MORE_ANIM, PROPS } from "./enemies.js";
export { ENEMIES, ENEMY_ANIM, MORE_ANIM, PROPS };

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const cache = new Map();

// "12.3B" -> twelve clear, three of palette[1]: returns palette indexes (0 = clear).
export function unpackRow(row) {
  const out = [];
  for (const [, n, ch] of row.matchAll(/(\d*)([.A-Z])/g)) for (let i = 0; i < (n ? +n : 1); i++) out.push(LETTERS.indexOf(ch));
  return out;
}

export function spriteCanvas(heroId, frame, flip = false) {
  const key = `${heroId}/${frame}/${flip}`;
  if (cache.has(key)) return cache.get(key);
  const hero = HEROES[heroId] || ENEMIES[heroId], f = hero.frames[frame];
  const S = hero.size || SIZE; // giants and the boss use a bigger frame (enemies.js: size, foot)
  const c = document.createElement("canvas");
  c.width = S.w; c.height = S.h;
  const g = c.getContext("2d"), img = g.createImageData(S.w, S.h);
  const rgb = hero.palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  f.rows.forEach((row, j) => {
    unpackRow(row).forEach((n, i) => {
      if (!n) return;
      const x = f.x + i, o = ((f.y + j) * S.w + (flip ? S.w - 1 - x : x)) * 4;
      [img.data[o], img.data[o + 1], img.data[o + 2]] = rgb[n - 1];
      img.data[o + 3] = 255;
    });
  });
  g.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}

// The frame list for an animation and hero role (some moves differ per hero).
export function animFrames(anim, role) {
  const fr = ANIM[anim].frames;
  return Array.isArray(fr) ? fr : fr[role];
}

// Which frame of a looping animation shows after `ticks` frames (60 a second).
export function animFrame(anim, ticks, role) {
  const a = ANIM[anim], frames = animFrames(anim, role);
  const each = typeof a.each === "object" ? a.each[role] : a.each || 1;
  return frames[Math.floor(ticks / each) % frames.length];
}

// Draw with the feet on (x, y) of the screen; facing -1 flips to face left.
export function drawHero(g, heroId, frame, x, y, facing = 1, scale = 1) {
  const c = spriteCanvas(heroId, frame, facing < 0);
  const fx = facing < 0 ? SIZE.w - 1 - FOOT.x : FOOT.x;
  g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x - fx * scale), Math.round(y - FOOT.y * scale), SIZE.w * scale, SIZE.h * scale);
}

// Enemies use the same frames and ground point: drawEnemy(g, "ape", "walk0", x, y, facing, scale).
export function drawEnemy(g, enemyId, frame, x, y, facing = 1, scale = 1) {
  const e = ENEMIES[enemyId];
  if (!e.size) return drawHero(g, enemyId, frame, x, y, facing, scale);
  const c = spriteCanvas(enemyId, frame, facing < 0), S = e.size, F = e.foot;
  const fx = facing < 0 ? S.w - 1 - F.x : F.x;
  g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x - fx * scale), Math.round(y - F.y * scale), S.w * scale, S.h * scale);
}

// Which enemy frame shows after `ticks` frames of a looping enemy animation.
export function enemyFrame(anim, ticks) {
  const a = ENEMY_ANIM[anim] || MORE_ANIM[anim];
  return a.frames[Math.floor(ticks / (a.each || 1)) % a.frames.length];
}
