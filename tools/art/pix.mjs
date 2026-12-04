// A small pixel painter for drawing sprites in code, and a PNG writer for preview sheets.
// Sprites are indexed: each pixel holds a palette index (0 = clear).
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Uint8Array(w * h); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.p[y * this.w + x]; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }
  // Paint a mask with shading: back/bottom edge = shade, front/top edge = light, inside = base.
  // Light comes from the upper front (sprites face right).
  // sep: an inner line colour where this part's edge lies over something already drawn, so a limb
  // in front of the body still reads (the outer outline only goes round the whole sprite).
  paint(mask, base, shade = base, light = base, sep = 0) {
    const out = [];
    for (const k of mask) {
      const [x, y] = k.split(",").map(Number);
      const has = (dx, dy) => mask.has(`${x + dx},${y + dy}`);
      let c = base;
      if (!has(-1, 0) || !has(0, 1)) c = shade;
      else if (!has(1, 0) || !has(0, -1)) c = light;
      if (sep) for (const [dx, dy] of [[-1, 0], [0, 1], [0, -1]])
        if (!has(dx, dy) && this.get(x + dx, y + dy)) { c = sep; break; }
      out.push([x, y, c]);
    }
    for (const [x, y, c] of out) this.set(x, y, c);
  }
  // Bigger pictures: a shade band `band` px wide on the back/bottom edge (darkest at the very edge
  // if `deep`), a 1 px light edge on the front/top, and optional inner line `sep`.
  // flip = light from the left instead (for front views lit from the upper left).
  paintBand(mask, { base, shade, light = base, deep = 0, sep = 0, band = 2, flip = false }) {
    const out = [];
    const L = flip ? 1 : -1;
    const run = (x, y, dx, dy, max) => { let n = 0; while (n <= max && mask.has(`${x + dx * (n + 1)},${y + dy * (n + 1)}`)) n++; return n; };
    for (const k of mask) {
      const [x, y] = k.split(",").map(Number);
      const back = Math.min(run(x, y, L, 0, band), run(x, y, 0, 1, band));
      const front = Math.min(run(x, y, -L, 0, 1), run(x, y, 0, -1, 1));
      let c = base;
      if (back === 0 && deep) c = deep;
      else if (back < band) c = shade;
      else if (front === 0) c = light;
      if (sep) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]])
        if (!mask.has(`${x + dx},${y + dy}`) && this.get(x + dx, y + dy)) { c = sep; break; }
      out.push([x, y, c]);
    }
    for (const [x, y, c] of out) this.set(x, y, c);
  }
  line(x1, y1, x2, y2, c) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) this.set(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, c);
  }
  // Clear-edged outline round everything drawn, in colour c (only on empty pixels).
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
    }
    for (const [x, y] of add) this.set(x, y, c);
  }
  // A copy turned by `deg` (clockwise on screen) round (cx, cy), nearest pixel.
  rotate(deg, cx, cy) {
    const out = new Pix(this.w, this.h), a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const dx = x - cx, dy = y - cy;
      const v = this.get(Math.round(cx + dx * c + dy * s), Math.round(cy - dx * s + dy * c));
      if (v) out.p[y * this.w + x] = v;
    }
    return out;
  }
  // Moved by (dx, dy).
  shift(dx, dy) {
    const out = new Pix(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const v = this.get(x - dx, y - dy); if (v) out.p[y * this.w + x] = v; }
    return out;
  }
  bounds() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.p[y * this.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1 };
  }
  rows(chars) { // palette indexes as text rows, "." for clear
    const out = [];
    for (let y = 0; y < this.h; y++) {
      let r = "";
      for (let x = 0; x < this.w; x++) r += chars[this.p[y * this.w + x]];
      out.push(r);
    }
    return out;
  }
}

// ---- shapes, each returns a Set of "x,y" keys ----
export const mask = () => new Set();
const put = (m, x, y) => m.add(`${Math.round(x)},${Math.round(y)}`);

export function rect(x, y, w, h, m = mask()) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(m, x + i, y + j);
  return m;
}
export function ellipse(cx, cy, rx, ry, m = mask()) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
      if (dx * dx + dy * dy <= 1) put(m, x, y);
    }
  return m;
}
// A limb: thick line from (x1,y1) to (x2,y2), width tapering from w1 to w2.
export function limb(x1, y1, x2, y2, w1, w2 = w1, m = mask()) {
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, r = (w1 + (w2 - w1) * t) / 2;
    ellipse(x, y, Math.max(0, r - 0.5), Math.max(0, r - 0.5), m);
  }
  return m;
}
export function poly(pts, m = mask()) { // filled polygon
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) put(m, x, y);
  }
  return m;
}

// ---- PNG ----
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
// rgba: Uint8Array w*h*4
export function writePNG(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
