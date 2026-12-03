// Turns sprite data (palette + rows of palette letters) into canvases, once each, and draws them
// with the feet on a ground point. Pixel art: draw at whole-number scales with smoothing off.
import { HEROES, SIZE, FOOT, ANIM } from "./heroes.js";

const LETTERS = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const cache = new Map();

export function spriteCanvas(heroId, frame, flip = false) {
  const key = `${heroId}/${frame}/${flip}`;
  if (cache.has(key)) return cache.get(key);
  const hero = HEROES[heroId], rows = hero.frames[frame];
  const c = document.createElement("canvas");
  c.width = SIZE.w; c.height = SIZE.h;
  const g = c.getContext("2d"), img = g.createImageData(SIZE.w, SIZE.h);
  const rgb = hero.palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const n = LETTERS.indexOf(row[x]);
      if (n <= 0) continue;
      const o = (y * SIZE.w + (flip ? SIZE.w - 1 - x : x)) * 4;
      [img.data[o], img.data[o + 1], img.data[o + 2]] = rgb[n - 1];
      img.data[o + 3] = 255;
    }
  });
  g.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}

// Which frame of an animation shows after `ticks` frames (60 a second).
export function animFrame(anim, ticks) {
  const a = ANIM[anim];
  return a.frames[Math.floor(ticks / a.each) % a.frames.length];
}

// Draw with the feet on (x, y) of the screen; facing -1 flips to face left.
export function drawHero(g, heroId, frame, x, y, facing = 1, scale = 1) {
  const c = spriteCanvas(heroId, frame, facing < 0);
  const fx = facing < 0 ? SIZE.w - 1 - FOOT.x : FOOT.x;
  g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x - fx * scale), Math.round(y - FOOT.y * scale), SIZE.w * scale, SIZE.h * scale);
}
