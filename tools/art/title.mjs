// Title-screen heroes: Mike, Joe and Cretched facing the viewer in hero poses, drawn in code.
// Writes game/art/title/<id>.png (1x, clear background) and docs/art/title-heroes.png (3x preview).
// Run: node tools/art/title.mjs
// Faces from the owner's headshots (2026-12-02). Light from the upper left.
import { Pix, ellipse, limb, poly, rect, writePNG, hex } from "./pix.mjs";
import { mkdirSync } from "node:fs";

const W = 144, H = 192, GROUND = 188;

const SKIN = { skin: "#eeac86", skinS: "#c47c5a", skinL: "#ffd4b4", skinD: "#8a4a38" };
const COMMON = { ...SKIN, line: "#1a0e16", white: "#f6f2ea", steel: "#c6d2de", steelS: "#7a8aa2", steelL: "#f4f8ff", steelD: "#4a5670" };

function canvas(colors) {
  const names = Object.keys(colors);
  const px = new Pix(W, H);
  const idx = (n) => { const i = names.indexOf(n); if (i < 0) throw new Error("no colour " + n); return i + 1; };
  const has = (n) => names.includes(n);
  // fill a shape with a colour ramp: n, nS, nL, nD
  const F = (m, n, o = {}) => px.paintBand(m, {
    base: idx(n), shade: idx(has(n + "S") ? n + "S" : n), light: idx(has(n + "L") ? n + "L" : n),
    deep: has(n + "D") ? idx(n + "D") : 0, band: o.band ?? 2, sep: o.sep ? idx(o.sep) : 0, flip: true,
  });
  const S = (x, y, n) => px.set(x, y, idx(n));
  const L = (x1, y1, x2, y2, n) => px.line(x1, y1, x2, y2, idx(n));
  return { px, names, idx, F, S, L, colors };
}

// ---------- shared body parts ----------
function legs(c, r) {
  const { F } = c;
  for (const s of ["L", "R"]) {
    const hip = r.hip[s], knee = r.knee[s], ank = r.ank[s];
    F(limb(hip[0], hip[1], knee[0], knee[1], r.legW[0], r.legW[1]), "skin", { band: 3 });
    F(limb(knee[0], knee[1], ank[0], ank[1], r.legW[1] - 0.5, r.legW[2]), "skin", { band: 3, sep: "skinS" });
    // knee cap and the line down the front of the thigh
    c.S(knee[0], knee[1] - 1, "skinL"); c.S(knee[0] + 1, knee[1] - 1, "skinL"); c.S(knee[0], knee[1] + 1, "skinS"); c.S(knee[0] - 1, knee[1] + 1, "skinS");
    const mx = (hip[0] + knee[0]) / 2, my = (hip[1] + knee[1]) / 2;
    c.L(mx + 1, my - 6, knee[0] + 1, knee[1] - 4, "skinS");
    boot(c, r, ank, s === "L" ? -1 : 1);
  }
}
function boot(c, r, [ax, ay], side) {
  const { F, S, L } = c, w = r.bootW;
  const shaft = rect(Math.round(ax - w / 2), Math.round(ay - 6), w, GROUND - 5 - (ay - 6));
  const foot = poly([[ax - w / 2, GROUND - 7], [ax + w / 2, GROUND - 7], [ax + w / 2 + (side > 0 ? 4 : 1), GROUND - 2], [ax + w / 2 + (side > 0 ? 3 : 1), GROUND],
    [ax - w / 2 - (side < 0 ? 3 : 1), GROUND], [ax - w / 2 - (side < 0 ? 4 : 1), GROUND - 2]]);
  for (const k of foot) shaft.add(k);
  F(shaft, "boot", { band: 3 });
  // straps, sole, toe light
  for (const yy of [ay, ay + 6]) L(ax - w / 2, yy, ax + w / 2 - 1, yy + 1, "bootD");
  L(ax - w / 2 - 3, GROUND, ax + w / 2 + 3, GROUND, "bootD");
  S(ax + side * 2, GROUND - 4, "bootL"); S(ax + side * 2 + 1, GROUND - 4, "bootL");
  if (r.cuff) F(ellipse(ax, ay - 6, w / 2 + 1.5, 2.6), r.cuff, { band: 1 });
}
function arm(c, a, w, o = {}) {
  const { F } = c;
  const up = limb(a.sh[0], a.sh[1], a.el[0], a.el[1], w[0], w[0] - 1);
  // biceps bulge on the inside of the upper arm
  ellipse((a.sh[0] * 0.45 + a.el[0] * 0.55), (a.sh[1] * 0.45 + a.el[1] * 0.55), w[0] / 2 + 0.8, w[0] / 2 + 1.5, up);
  F(up, "skin", { band: 3, sep: "skinS" });
  F(limb(a.el[0], a.el[1], a.ha[0], a.ha[1], w[1], w[1] - 1.5), "skin", { band: 3, sep: "skinS" });
  if (o.bracer) { const t = 0.7, bx = a.el[0] + (a.ha[0] - a.el[0]) * t, by = a.el[1] + (a.ha[1] - a.el[1]) * t; F(limb(a.el[0] + (a.ha[0] - a.el[0]) * 0.45, a.el[1] + (a.ha[1] - a.el[1]) * 0.45, bx, by, w[1] + 1), o.bracer, { band: 2 }); }
  if (!o.noFist) fist(c, a.ha[0], a.ha[1], o.fistR ?? 4.2);
}
function fist(c, x, y, r) {
  c.F(ellipse(x, y, r, r * 0.9), "skin", { band: 2, sep: "skinS" });
  for (let i = -2; i <= 2; i += 2) c.S(x + i, y - 1, "skinS"); // knuckles
  c.S(x + 1, y - 2, "skinL"); c.S(x - 1, y - 2, "skinL");
}
function torso(c, r) {
  const { F, S, L } = c;
  F(poly(r.torso), "skin", { band: 3 });
  // deltoids
  for (const s of ["L", "R"]) F(ellipse(r.sh[s][0], r.sh[s][1] + 2, r.delt, r.delt + 1), "skin", { band: 2, sep: "skinS" });
  const cx = r.cx, py = r.pecY;
  // pecs: lower edge of each, a lit top
  for (let x = 2; x <= r.pecW; x++) {
    const y = py + Math.round(Math.sin((x / r.pecW) * Math.PI) * 3);
    S(cx - x, y, "skinS"); S(cx + x, y, "skinS");
    if (x > 3 && x < r.pecW - 2) { S(cx - x, y - 5, "skinL"); S(cx + x - 1, y - 6, "skinL"); }
  }
  L(cx, py - 8, cx, py + 2, "skinS");
  // abs: centre line and three rows, obliques
  if (r.abs) {
    L(cx, py + 4, cx, r.navel - 2, "skinS");
    for (const [i, yy] of [[0, py + 7], [1, py + 12], [2, py + 17]]) if (yy < r.navel - 1) { L(cx - 6 + i, yy, cx - 2, yy + 1, "skinS"); L(cx + 2, yy + 1, cx + 6 - i, yy, "skinS"); }
    L(cx - r.pecW + 2, py + 6, cx - 8, r.navel + 2, "skinS"); L(cx + r.pecW - 2, py + 6, cx + 8, r.navel + 2, "skinS");
    S(cx, r.navel, "skinD"); S(cx, r.navel + 1, "skinS");
  }
  // collarbones
  L(cx - 3, r.sh.L[1] - 2, cx - 12, r.sh.L[1] - 4, "skinS"); L(cx + 3, r.sh.R[1] - 2, cx + 12, r.sh.R[1] - 4, "skinS");
}
function neck(c, x, y1, y2, w) {
  c.F(rect(x - w / 2, y1, w, y2 - y1), "skin", { band: 3 });
  c.L(x - 2, y1 + 2, x - 3, y2, "skinS"); c.L(x + 2, y1 + 2, x + 3, y2, "skinS");
}
function head(c, x, y, rx, ry) {
  c.F(ellipse(x, y, rx, ry), "skin", { band: 3 });
  // ears
  for (const s of [-1, 1]) { c.F(ellipse(x + s * (rx + 0.5), y + 1, 1.8, 3.2), "skin", { band: 1, sep: "skinS" }); c.S(x + s * (rx + 0.5), y + 1, "skinD"); }
  // jaw shadow
  for (let i = -rx + 2; i <= rx - 2; i++) c.S(x + i, y + ry + 1, "skinS");
}
function nose(c, x, y, big = false) {
  c.L(x - 1, y - 3, x - 1, y + 2, "skinS");
  c.S(x - 2, y + 3, "skinS"); c.S(x - 1, y + 3, "skinD"); c.S(x, y + 3, "skinS"); c.S(x + 1, y + 3, "skinD"); c.S(x + 2, y + 3, "skinS");
  c.S(x + 1, y - 1, "skinL"); c.S(x + 1, y, "skinL");
  if (big) { c.S(x - 3, y + 2, "skinS"); c.S(x + 3, y + 2, "skinS"); }
}
function eye(c, x, y, iris, look = 0) {
  // white, iris, pupil, lid
  c.S(x - 1, y, "white"); c.S(x, y, iris); c.S(x + 1, y, iris); c.S(x + 2, y, "white");
  c.S(x + (look > 0 ? 1 : 0), y + (look < 0 ? 0 : 0), "line");
  c.L(x - 1, y - 1, x + 2, y - 1, "skinD");
}
function beardMask(x, y, rx, ry, top, side, extra = 1) {
  // beard over the lower face: below `top`, or below `side` near the edges of the face
  const m = ellipse(x, y + extra * 0.6, rx + 0.4, ry + extra);
  for (const k of [...m]) {
    const [px, py] = k.split(",").map(Number), dy = py - y, dx = Math.abs(px - x);
    if (!(dy >= top || (dx >= rx - 2.5 && dy >= side))) m.delete(k);
  }
  return m;
}
function speckle(c, m, n, every = 3) {
  let i = 0;
  for (const k of m) { const [x, y] = k.split(",").map(Number); if ((x * 7 + y * 13 + i++) % every === 0) c.S(x, y, n); }
}

// ---------- Mike: the balanced fighter, broadsword raised ----------
function mike() {
  const c = canvas({ ...COMMON,
    cap: "#f0eadc", capS: "#bdb19c", capL: "#ffffff", capD: "#8a7f6c", patch: "#28323a", patchL: "#7fa8a0",
    beard: "#c09070", beardS: "#8e6450", beardL: "#ddc4ac",
    glass: "#141016", lens: "#f2d4c0",
    pants: "#2d62c6", pantsS: "#1d3f88", pantsL: "#6a9ef2", pantsD: "#132a5c",
    boot: "#7a4a2c", bootS: "#56321e", bootL: "#a8724a", bootD: "#33200f",
    fur: "#dccdaa", furS: "#a8977a", leather: "#6a3e22", leatherS: "#46260f", leatherL: "#94603a",
    gold: "#e0b048", goldS: "#a07428",
  });
  const r = {
    cx: 72, hip: { L: [63, 128], R: [81, 128] }, knee: { L: [54, 154], R: [90, 154] }, ank: { L: [49, 175], R: [95, 175] },
    legW: [13, 10, 8], bootW: 12, cuff: "fur",
    sh: { L: [50, 87], R: [94, 87] }, delt: 6.5, pecY: 98, pecW: 14, navel: 116, abs: true,
    torso: [[52, 82], [92, 82], [99, 90], [95, 104], [88, 116], [86, 124], [58, 124], [56, 116], [49, 104], [45, 90]],
  };
  const { F, S, L } = c;
  legs(c, r);
  torso(c, r);
  // tiny blue pants with a belt and a gold buckle
  F(poly([[57, 120], [87, 120], [90, 131], [80, 136], [72, 133], [64, 136], [54, 131]]), "pants", { band: 3 });
  L(64, 134, 70, 128, "pantsS"); L(80, 134, 74, 128, "pantsS");
  F(rect(56, 118, 32, 4), "leather", { band: 1 });
  F(rect(69, 117, 6, 6), "gold", { band: 1 }); S(71, 119, "goldS"); S(72, 119, "goldS"); S(71, 120, "goldS"); S(72, 120, "goldS");
  // shoulder strap from his right shoulder to his left hip
  F(limb(55, 84, 89, 118, 4), "leather", { band: 1 });
  for (let t = 0.2; t < 1; t += 0.2) S(55 + 34 * t, 84 + 34 * t, "leatherL");
  neck(c, 72, 70, 84, 13);
  // left fist on the hip
  arm(c, { sh: r.sh.R, el: [108, 106], ha: [94, 120] }, [10, 9], { bracer: "leather" });
  // head
  const hx = 72, hy = 60, rx = 10, ry = 12;
  head(c, hx, hy, rx, ry);
  // short reddish-grey beard: jaw, chin, moustache
  const bm = beardMask(hx, hy, rx, ry, 4, 2, 1.5);
  speckle(c, bm, "beard", 2); speckle(c, bm, "beardS", 5); speckle(c, bm, "beardL", 6);
  const chinB = ellipse(hx, hy + 10, 5.5, 3.5); for (const k of [...chinB]) if (+k.split(",")[1] < hy + 8) chinB.delete(k);
  F(chinB, "beard", { band: 1 }); speckle(c, chinB, "beardL", 4); speckle(c, chinB, "beardS", 5);
  F(rect(hx - 4, hy + 5, 9, 2), "beard", { band: 1 }); // moustache
  speckle(c, rect(hx - 4, hy + 5, 9, 2), "beardL", 3);
  L(hx - 2, hy + 8, hx + 2, hy + 8, "skinD"); S(hx - 1, hy + 9, "skinS"); S(hx, hy + 9, "skinS"); S(hx + 1, hy + 9, "skinS");
  nose(c, hx, hy + 1);
  // eyes behind black rectangular glasses
  for (const s of [-1, 1]) {
    const gx = hx + s * 5;
    F(rect(gx - 3, hy - 3, 7, 5), "lens", { band: 0 });
    eye(c, gx - 1, hy - 1, "patchL");
    L(gx - 4, hy - 4, gx + 4, hy - 4, "glass"); L(gx - 4, hy + 2, gx + 4, hy + 2, "glass");
    L(gx - 4, hy - 4, gx - 4, hy + 2, "glass"); L(gx + 4, hy - 4, gx + 4, hy + 2, "glass");
    S(gx + 2, hy - 3, "white");
    L(hx + s * 9, hy - 3, hx + s * (rx + 1), hy - 2, "glass"); // arms to the ears
  }
  L(hx - 1, hy - 3, hx + 1, hy - 3, "glass");
  // white trucker cap: crown, dark front patch, curved brim casting a shadow
  const crown = ellipse(hx, hy - 8, rx + 0.4, 9);
  for (const k of [...crown]) if (+k.split(",")[1] > hy - 7) crown.delete(k);
  F(crown, "cap", { band: 2 });
  L(hx - 7, hy - 15, hx - 9, hy - 7, "capS"); L(hx + 7, hy - 15, hx + 9, hy - 7, "capS");
  S(hx, hy - 17, "capS"); // button
  F(rect(hx - 5, hy - 15, 11, 7), "patch", { band: 0 });
  // a small wave and palm on the patch (our own mark)
  L(hx - 3, hy - 10, hx - 1, hy - 11, "patchL"); L(hx, hy - 11, hx + 3, hy - 10, "patchL"); S(hx + 1, hy - 13, "patchL"); S(hx + 2, hy - 12, "patchL"); S(hx + 1, hy - 12, "patchL");
  // curved brim: dips toward the viewer in the middle, dark underside edge, shadow on the brow
  const rw = rx + 4, brim = new Set();
  for (let dx = -rw; dx <= rw; dx++) {
    const k = 1 - (dx / rw) ** 2, top = Math.round(hy - 8 + 1.2 * k), bot = Math.round(hy - 7 + 2.6 * k);
    for (let y = top; y <= bot; y++) brim.add(`${hx + dx},${y}`);
  }
  F(brim, "cap", { band: 1 });
  for (let dx = -rw + 1; dx <= rw - 1; dx++) {
    const k = 1 - (dx / rw) ** 2, bot = Math.round(hy - 7 + 2.6 * k);
    S(hx + dx, bot, "capD"); if (Math.abs(dx) < rx) S(hx + dx, bot + 1, "skinS");
  }
  // raised sword arm and the broadsword
  const ha = [40, 46];
  arm(c, { sh: r.sh.L, el: [33, 68], ha }, [10, 9], { noFist: true, bracer: "leather" });
  F(limb(40, 40, 40, 6, 6, 4), "steel", { band: 2 });
  F(poly([[37, 7], [43, 7], [40, 1]]), "steel", { band: 1 });
  L(41, 38, 41, 4, "steelL"); // shine
  L(39, 38, 39, 10, "steelS");
  F(rect(31, 39, 19, 3), "gold", { band: 1 });  // crossguard
  F(rect(38, 42, 5, 10), "leather", { band: 1 }); // grip
  F(ellipse(40, 54, 2.5, 2.5), "gold", { band: 1 }); // pommel
  fist(c, ha[0], ha[1], 4.6);
  c.px.outline(c.idx("line"));
  return c;
}

// ---------- Joe: strong magic, casting with sword lowered ----------
function joe() {
  const c = canvas({ ...COMMON,
    hair: "#8a7866", hairS: "#5e4e42", hairL: "#b4a494", beard: "#a6988c", beardS: "#76695e", beardL: "#cfc4b8",
    iris: "#58c6be",
    pants: "#b42a3a", pantsS: "#7a1a28", pantsL: "#e85c6c", pantsD: "#4e0e18",
    boot: "#5c3a26", bootS: "#3e2618", bootL: "#87583a", bootD: "#24140a",
    fur: "#e4d8bc", furS: "#b0a386",
    cape: "#1e8a7a", capeS: "#126054", capeL: "#3cb8a2", capeD: "#0a3c34",
    leather: "#5c3a26", leatherS: "#3e2618", leatherL: "#87583a",
    magic: "#7ff0e0", magicL: "#ffffff", magicS: "#2cb8c8", magicD: "#1a6e9a", gold: "#e6c25a", goldS: "#a8862e",
  });
  const r = {
    cx: 72, hip: { L: [64, 128], R: [80, 128] }, knee: { L: [57, 154], R: [88, 154] }, ank: { L: [52, 175], R: [93, 175] },
    legW: [12, 9, 7], bootW: 11, cuff: "fur",
    sh: { L: [52, 88], R: [92, 88] }, delt: 5.5, pecY: 99, pecW: 12, navel: 116, abs: true,
    torso: [[54, 83], [90, 83], [96, 91], [92, 104], [86, 116], [84, 124], [60, 124], [58, 116], [52, 104], [48, 91]],
  };
  const { F, S, L } = c;
  // cape behind, flaring out
  const cape = poly([[50, 82], [94, 82], [104, 104], [114, 150], [104, 160], [92, 154], [80, 162], [64, 162], [52, 154], [40, 160], [30, 150], [40, 104]]);
  F(cape, "cape", { band: 4 });
  for (const [x1, y1, x2, y2] of [[46, 100, 38, 152], [56, 104, 54, 158], [88, 104, 90, 158], [98, 100, 106, 152], [72, 124, 72, 160]]) L(x1, y1, x2, y2, "capeS");
  legs(c, r);
  torso(c, r);
  F(poly([[59, 120], [85, 120], [88, 131], [79, 136], [72, 133], [65, 136], [56, 131]]), "pants", { band: 3 });
  L(65, 134, 70, 128, "pantsS"); L(79, 134, 74, 128, "pantsS");
  F(rect(58, 118, 28, 4), "leather", { band: 1 });
  F(ellipse(72, 120, 3, 3), "gold", { band: 1 });
  neck(c, 72, 70, 85, 12);
  // cape clasps on both shoulders, joined by a cord
  for (const x of [56, 88]) F(ellipse(x, 84, 3, 3), "gold", { band: 1 });
  L(59, 85, 85, 85, "goldS");
  // sword lowered in the left hand
  const ha = [110, 124];
  F(limb(112, 128, 130, 164, 4, 2), "steel", { band: 1 });
  L(113, 131, 129, 160, "steelL");
  F(limb(105, 128, 117, 120, 2.6), "gold", { band: 1 });
  arm(c, { sh: r.sh.R, el: [104, 106], ha }, [9, 8], { bracer: "leather" });
  // head
  const hx = 72, hy = 60, rx = 9.5, ry = 12;
  head(c, hx, hy, rx, ry);
  // short grey stubble beard and moustache
  const bm = beardMask(hx, hy, rx, ry, 5, 1, 1.5);
  speckle(c, bm, "beard", 2); speckle(c, bm, "beardS", 5);
  const chin = ellipse(hx, hy + 10, 4, 3); for (const k of [...chin]) if (+k.split(",")[1] < hy + 8) chin.delete(k);
  F(chin, "beard", { band: 1 }); speckle(c, chin, "beardL", 4);
  F(rect(hx - 4, hy + 5, 9, 2), "beard", { band: 1 });
  L(hx - 2, hy + 8, hx + 2, hy + 8, "skinD"); S(hx, hy + 9, "skinL");
  nose(c, hx, hy + 1);
  // light blue-green eyes, brows; no glasses
  for (const s of [-1, 1]) {
    eye(c, hx + s * 5 - 1, hy - 1, "iris");
    L(hx + s * 2, hy - 4, hx + s * 7, hy - 5, "hairS");
    S(hx + s * 5, hy + 1, "skinS"); // under-eye
  }
  // short greying crop, receding at the temples
  const hair = ellipse(hx, hy - 6, rx + 0.8, 7);
  for (const k of [...hair]) {
    const [x, y] = k.split(",").map(Number), dx = Math.abs(x - hx), dy = y - hy;
    if (dy > -6 + (dx > rx - 2 ? 6 : 0) || (dx > 3 && dx < rx - 1 && dy > -9)) hair.delete(k);
  }
  F(hair, "hair", { band: 2 });
  speckle(c, hair, "hairS", 3); speckle(c, hair, "hairL", 5);
  // raised right hand holding a ball of magic
  arm(c, { sh: r.sh.L, el: [36, 76], ha: [33, 58] }, [9, 8], { bracer: "leather", fistR: 4.4 });
  F(ellipse(30, 46, 9, 9), "magic", { band: 3 });
  F(ellipse(29, 45, 4, 4), "magicL", { band: 0 });
  for (const [dx, dy] of [[0, -14], [12, -8], [-12, -8], [14, 4], [-14, 4], [8, -13], [-8, -13]]) L(30 + dx * 0.75, 46 + dy * 0.75, 30 + dx, 46 + dy, "magicS");
  for (const [x, y] of [[18, 34], [44, 36], [22, 60], [42, 30], [16, 48]]) S(x, y, "magic");
  // fingers curled up under the ball
  for (const x of [30, 32, 34, 36]) S(x, 54, "skinS");
  c.px.outline(c.idx("line"));
  return c;
}

// ---------- Cretched: strong attacks, axe held ready across the body ----------
function cretched() {
  const c = canvas({ ...COMMON,
    helm: "#9ca8b6", helmS: "#626c7c", helmL: "#dde4ec", helmD: "#3c4452",
    horn: "#ece0c4", hornS: "#b4a482", hornL: "#fffaec", hornD: "#7c6c52",
    beard: "#8c7766", beardS: "#5e4c40", beardL: "#bdab9a",
    glass: "#1a1418", lens: "#f0d2be", iris: "#5a6e7c",
    sash: "#4e8a3a", sashS: "#2f5a22", sashL: "#7cb860", sashD: "#1c3a14",
    pants: "#6a4630", pantsS: "#462c1c", pantsL: "#8e6446", pantsD: "#2c1a0e",
    boot: "#4a3222", bootS: "#2e1e14", bootL: "#6e4e36", bootD: "#1c1008",
    wood: "#7a4e2c", woodS: "#4e301a", woodL: "#a8744a",
    leather: "#3a2618", leatherS: "#22160c", leatherL: "#5a3e28", gold: "#d8a840", goldS: "#9a7424",
  });
  const r = {
    cx: 72, hip: { L: [61, 152], R: [83, 152] }, knee: { L: [55, 169], R: [89, 169] }, ank: { L: [53, 178], R: [91, 178] },
    legW: [15, 13, 11], bootW: 15,
    sh: { L: [44, 117], R: [100, 117] }, delt: 8, pecY: 128, pecW: 18, navel: 146, abs: false,
    torso: [[46, 111], [98, 111], [107, 120], [104, 134], [98, 148], [46, 148], [40, 134], [37, 120]],
  };
  const { F, S, L } = c;
  legs(c, r);
  torso(c, r);
  // belly and chest hair hint
  for (const [x, y] of [[70, 132], [73, 134], [71, 137], [74, 139], [72, 142]]) S(x, y, "skinS");
  // short pants to the knee, belt
  F(poly([[45, 144], [99, 144], [101, 166], [84, 168], [74, 156], [70, 156], [60, 168], [43, 166]]), "pants", { band: 3 });
  L(60, 166, 66, 150, "pantsS"); L(84, 166, 78, 150, "pantsS");
  F(rect(44, 142, 56, 5), "leather", { band: 1 });
  F(rect(68, 141, 9, 7), "gold", { band: 1 }); F(rect(70, 143, 5, 3), "goldS", { band: 0 });
  // the sash, his right shoulder to his left hip, knotted with hanging ends
  F(limb(48, 112, 96, 144, 9, 8), "sash", { band: 2 });
  for (let t = 0.1; t < 1; t += 0.18) L(48 + 48 * t - 3, 112 + 32 * t + 3, 48 + 48 * t + 3, 112 + 32 * t - 3, "sashS");
  F(ellipse(97, 146, 5, 4), "sash", { band: 2 });
  F(limb(96, 149, 92, 166, 4, 3), "sash", { band: 1 }); F(limb(100, 149, 104, 164, 4, 3), "sash", { band: 1 });
  // head (no neck: helmet and beard sit on the shoulders)
  const hx = 72, hy = 96, rx = 11, ry = 12;
  head(c, hx, hy, rx, ry);
  // short, full, trimmed beard close to the jaw, joined to a thick moustache
  const bm = beardMask(hx, hy, rx, ry, 5, 0, 2.5);
  F(bm, "beard", { band: 2 });
  speckle(c, bm, "beardS", 4); speckle(c, bm, "beardL", 6);
  F(rect(hx - 5, hy + 5, 11, 3), "beard", { band: 1 });
  L(hx - 5, hy + 7, hx + 5, hy + 7, "beardS");
  L(hx - 2, hy + 9, hx + 2, hy + 9, "skinD");
  nose(c, hx, hy + 1, true);
  // thin dark glasses, eyes looking down a little
  for (const s of [-1, 1]) {
    const gx = hx + s * 5;
    F(rect(gx - 3, hy - 3, 7, 5), "lens", { band: 0 });
    eye(c, gx - 1, hy, "iris");
    L(gx - 4, hy - 3, gx + 4, hy - 3, "glass"); L(gx - 4, hy + 2, gx + 4, hy + 2, "glass");
    S(gx - 4, hy - 2, "glass"); S(gx - 4, hy - 1, "glass"); S(gx - 4, hy, "glass"); S(gx - 4, hy + 1, "glass");
    S(gx + 4, hy - 2, "glass"); S(gx + 4, hy - 1, "glass"); S(gx + 4, hy, "glass"); S(gx + 4, hy + 1, "glass");
    L(hx + s * 9, hy - 2, hx + s * (rx + 1), hy - 1, "glass");
  }
  L(hx - 1, hy - 2, hx + 1, hy - 2, "glass");
  // horned helmet: horns first, then the dome, rim with rivets, centre ridge
  for (const s of [-1, 1]) {
    F(poly([[hx + s * 9, hy - 6], [hx + s * 15, hy - 9], [hx + s * 21, hy - 15], [hx + s * 23, hy - 25], [hx + s * 25, hy - 18], [hx + s * 22, hy - 9], [hx + s * 16, hy - 3], [hx + s * 10, hy - 2]]), "horn", { band: 2 });
    L(hx + s * 13, hy - 7, hx + s * 13, hy - 3, "hornS"); L(hx + s * 18, hy - 11, hx + s * 19, hy - 6, "hornS");
  }
  const dome = ellipse(hx, hy - 6, rx + 1.5, 10);
  for (const k of [...dome]) if (+k.split(",")[1] > hy - 5) dome.delete(k);
  F(dome, "helm", { band: 3 });
  F(rect(hx - 2, hy - 16, 4, 11), "helm", { band: 1 });
  F(rect(hx - rx - 2, hy - 7, rx * 2 + 5, 4), "helm", { band: 1 });
  for (let x = hx - rx; x <= hx + rx; x += 4) S(x, hy - 5, "helmL");
  S(hx - 5, hy - 12, "helmL"); S(hx - 4, hy - 13, "helmL"); S(hx - 6, hy - 11, "helmL");
  // the axe across the body: haft, then both arms gripping it, then the double head
  const A = [30, 172], B = [114, 86], at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  F(limb(...A, ...B, 4.5), "wood", { band: 1 });
  for (let t = 0.05; t < 0.95; t += 0.12) { const [x, y] = at(t); S(x - 1, y - 1, "woodS"); }
  const g1 = at(0.3), g2 = at(0.82);
  arm(c, { sh: r.sh.L, el: [32, 140], ha: g1 }, [12, 11], { bracer: "leather", fistR: 5.5 });
  arm(c, { sh: r.sh.R, el: [114, 130], ha: g2 }, [12, 11], { bracer: "leather", fistR: 5.5 });
  // wrap on the haft near the top, then the blades
  const [tx, ty] = at(1);
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [d[1], -d[0]];
  const P2 = (u, v) => [tx + u * d[0] + v * n[0], ty + u * d[1] + v * n[1]];
  for (const side of [1, -1]) {
    const blade = poly([[-5, 2], [-12, 9], [-11, 16], [0, 19], [11, 16], [12, 9], [5, 2]].map(([u, v]) => P2(u, v * side)));
    F(blade, "steel", { band: 2 });
    // lit cutting edge along the curve, a darker bevel inside it
    for (let u = -10; u <= 10; u++) { const v = 16 + 3 * (1 - (u / 11) ** 2); const [ex, ey] = P2(u, (v - 1) * side); S(ex, ey, "steelL"); const [bx, by] = P2(u, (v - 4) * side); S(bx, by, "steelS"); }
  }
  F(ellipse(tx, ty, 5, 5), "helm", { band: 1 }); S(tx - 1, ty - 1, "helmL");
  F(limb(...P2(6, 0), ...P2(12, 0), 3.5), "wood", { band: 1 }); // haft tip above the head
  c.px.outline(c.idx("line"));
  return c;
}

// ---------- write ----------
const pics = { mike: mike(), joe: joe(), cretched: cretched() };
mkdirSync("game/art/title", { recursive: true });
const toRGBA = (c) => {
  const a = new Uint8Array(W * H * 4), pal = c.names.map((n) => hex(c.colors[n]));
  for (let i = 0; i < W * H; i++) { const v = c.px.p[i]; if (!v) continue; const [r, g, b] = pal[v - 1]; a.set([r, g, b, 255], i * 4); }
  return a;
};
for (const [id, c] of Object.entries(pics)) writePNG(`game/art/title/${id}.png`, W, H, toRGBA(c));

// 3x preview on a dusk sky with ground, the three side by side
const Z = 3, PW = W * 3 * Z, PH = H * Z;
const img = new Uint8Array(PW * PH * 4);
for (let y = 0; y < PH; y++) {
  const t = y / PH, top = hex("#2a1e3e"), bot = hex("#e88a4a");
  const col = top.map((v, i) => Math.round(v + (bot[i] - v) * Math.min(1, t * 1.15)));
  for (let x = 0; x < PW; x++) img.set(y > (GROUND + 1) * Z ? hex("#3a2a22") : col, (y * PW + x) * 4), img[(y * PW + x) * 4 + 3] = 255;
}
Object.values(pics).forEach((c, n) => {
  const rgba = toRGBA(c);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; if (!rgba[o + 3]) continue;
    for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) img.set(rgba.subarray(o, o + 4), (((y * Z + j) * PW) + (n * W + x) * Z + i) * 4);
  }
});
writePNG("docs/art/title-heroes.png", PW, PH, img);
console.log("wrote game/art/title/*.png and docs/art/title-heroes.png");
