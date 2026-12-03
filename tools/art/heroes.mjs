// Draws the three heroes in code and writes:
//   game/art/heroes.js     sprite data the game draws from (palette + rows of palette letters)
//   docs/art/heroes.png    preview sheet (5x) with palettes
// Run: node tools/art/heroes.mjs
// Heroes (owner, 2026-12-02): Mike = fighter role (balanced), Joe = amazon role (strong magic),
// Cretched = dwarf role (strong attacks). Faces from the owner's headshots; our own designs.
import { Pix, mask, rect, ellipse, limb, poly, writePNG, hex } from "./pix.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

export const W = 64, H = 64, FOOT = { x: 32, y: 62 }; // feet rest on FOOT in every frame
const D = Math.PI / 180;

// ---------- palettes ----------
// Shared outline + skin; each hero adds its own. Max 16 colours each (index 0 clear).
const SKIN = { skin: "#f0b48c", skinS: "#c27e5e", skinL: "#ffd2b0" };
const HEROES = {
  mike: {
    role: "fighter", colors: {
      ...SKIN, skinD: "=bootS", line: "#1c1018",
      cap: "#efe8d8", capS: "#b8ad98", logo: "=bootS",
      beard: "#c08a62", beardS: "#8e5e44",
      glass: "=line",
      pants: "#2f64c8", pantsS: "#1e3f88", pantsL: "#5a92f0",
      boot: "#7a4a2c", bootS: "#4e2e1c", fur: "=cap",
      steel: "#c8d4e0", steelS: "#7888a0",
    },
    build: { thigh: 10, shin: 9, hipY: 39, chest: 17, waist: 11, neck: 2, headR: [5.5, 6], arm: [8, 7], limbW: 5.5, armW: 4.2 },
  },
  joe: {
    role: "amazon", colors: {
      ...SKIN, skinD: "=bootS", line: "#1c1018",
      hair: "#8c7a68", hairS: "#5e5044",
      beard: "#a8988a", beardS: "=hairS",
      eye: "=cape",
      pants: "#b02838", pantsS: "#741826", pantsL: "=pants",
      boot: "#5a3a26", bootS: "#3a2418", fur: "=beard",
      cape: "#1f8a7a", capeS: "#125a50",
      steel: "#d0dae6", steelS: "#7a8aa4",
    },
    build: { thigh: 10, shin: 9, hipY: 39, chest: 15, waist: 10, neck: 2, headR: [5.2, 6], arm: [8, 7], limbW: 4.8, armW: 3.6 },
  },
  cretched: {
    role: "dwarf", colors: {
      ...SKIN, skinD: "=boot", line: "#1c1018",
      helm: "#9aa6b4", helmS: "#5c6676",
      horn: "#e8dcc0", hornS: "=beardL",
      beard: "#8a7462", beardS: "#5a4a3e", beardL: "#b8a490",
      glass: "=line",
      sash: "#4f8a3a", sashS: "#2f5a22",
      pants: "#6a4630", pantsS: "=boot",
      boot: "#3e2a1e", bootS: "=line",
      steel: "#c4ced8", steelS: "=helmS",
    },
    build: { thigh: 6, shin: 6, hipY: 48, chest: 20, waist: 16, neck: 0, headR: [6, 6], arm: [7, 6], limbW: 6, armW: 4.6 },
  },
};

// ---------- poses ----------
// Angles in degrees from straight down; + is forward (right). bend = knee/elbow bend.
// bob lifts the whole body above the hips (not the feet).
const STAND = [
  { name: "stand0", bob: 0, near: { a: 8, bend: 4 }, far: { a: -8, bend: 4 }, arm: { near: 0, far: -10 } },
  { name: "stand1", bob: 1, near: { a: 8, bend: 6 }, far: { a: -8, bend: 6 }, arm: { near: 2, far: -8 } },
];
const WALK = [
  { name: "walk0", bob: 0, near: { a: 24, bend: 6 }, far: { a: -20, bend: 10 }, arm: { near: -4, far: 18 } },
  { name: "walk1", bob: 1, near: { a: 2, bend: 4 }, far: { a: 10, bend: 28 }, arm: { near: 0, far: 4 } },
  { name: "walk2", bob: 0, near: { a: -20, bend: 10 }, far: { a: 24, bend: 6 }, arm: { near: 6, far: -18 } },
  { name: "walk3", bob: 1, near: { a: 10, bend: 28 }, far: { a: 2, bend: 4 }, arm: { near: 2, far: -4 } },
];

// ---------- drawing ----------
function draw(id, pose) {
  const h = HEROES[id], b = h.build, C = h.colors;
  const names = Object.keys(C).filter((n) => !C[n].startsWith("="));
  const real = (n) => (C[n]?.startsWith("=") ? C[n].slice(1) : n);
  const idx = (n) => names.indexOf(real(n)) + 1;
  const px = new Pix(W, H);
  const P = (m, n, s = n + "S", l = n + "L") => px.paint(m, idx(n), C[s] ? idx(s) : idx(n), C[l] ? idx(l) : idx(n));
  const sword = (gx, gy, a, len, w, shine) => swordAt(px, idx, gx, gy, a, len, w, shine);
  const near = (m, n = "skin") => px.paint(m, idx(n), idx(n + "S"), C[n + "L"] ? idx(n + "L") : idx(n), idx("skinS"));
  const far = (m) => px.paint(m, idx("skinS"), idx("skinD"), idx("skin"));

  const lift = -pose.bob; // screen y grows down
  const hipX = FOOT.x, hipY = b.hipY + lift;
  // legs: solve so the foot lands on the ground whatever the angle
  const leg = (side, ox) => {
    const { a, bend } = pose[side];
    const kx = hipX + ox + Math.sin(a * D) * b.thigh, ky = hipY + Math.cos(a * D) * b.thigh;
    const sa = a - bend;
    let ax = kx + Math.sin(sa * D) * b.shin, ay = ky + Math.cos(sa * D) * b.shin;
    return { kx, ky, ax, ay };
  };
  const bootH = id === "cretched" ? 6 : 6;
  const drawLeg = (side, ox, dark) => {
    const L = leg(side, ox);
    const groundY = FOOT.y - bootH + 2;
    // ankles never go below the boot line; feet planted on the ground unless lifted by a bent knee
    const lifted = pose[side].bend > 20;
    const ay = lifted ? Math.min(L.ay, groundY - 3) : groundY;
    const thigh = limb(hipX + ox, hipY, L.kx, L.ky, b.limbW, b.limbW - 0.5);
    const shin = limb(L.kx, L.ky, L.ax, ay, b.limbW - 0.5, b.limbW - 1);
    if (dark) { far(thigh); far(shin); } else { near(thigh); near(shin); }
    // knee cap and the front of the shin catch the light
    px.set(L.kx + 1, L.ky, idx(dark ? "skin" : "skinL"));
    px.set(L.kx + 1, L.ky + 1, idx("skinS"));
    // boot: shaft + foot, toe forward, fur cuff on top
    const bx = L.ax, by = ay;
    const boot = rect(Math.round(bx - b.limbW / 2), Math.round(by - 2), Math.round(b.limbW) + 1, bootH - 1);
    rect(Math.round(bx - b.limbW / 2), Math.round(by + bootH - 4), Math.round(b.limbW) + 4, 3, boot);
    P(boot, "boot");
    // strap across the shaft, a sole, a lit toe
    const x0 = Math.round(bx - b.limbW / 2), sw = Math.round(b.limbW) + 1;
    for (let x = x0; x < x0 + sw; x++) px.set(x, Math.round(by) + 1, idx("bootS"));
    for (let x = x0; x < x0 + sw + 3; x++) px.set(x, FOOT.y, idx("bootS"));
    px.set(x0 + sw + 1, FOOT.y - 2, idx(C.fur ? "fur" : "steel"));
    if (C.fur) P(rect(x0 - 1, Math.round(by - 3), sw + 1, 2), "fur");
    if (dark && real("bootS") !== "line") shadeAll(boot, idx("bootS"));
  };
  const shadeAll = (m, c) => { for (const k of m) { const [x, y] = k.split(",").map(Number); px.set(x, y, c); } };

  const chestY = hipY - (id === "cretched" ? 16 : 17);
  const shoulderY = chestY + 2;
  const nearSh = { x: hipX + 2, y: shoulderY }, farSh = { x: hipX - (id === "cretched" ? 6 : 4), y: shoulderY };
  const arm = (sh, swing, reach) => {
    const ua = swing, fa = swing + reach;
    const ex = sh.x + Math.sin(ua * D) * b.arm[0], ey = sh.y + Math.cos(ua * D) * b.arm[0];
    const hx = ex + Math.sin(fa * D) * b.arm[1], hy = ey + Math.cos(fa * D) * b.arm[1];
    return { ex, ey, hx, hy };
  };
  const drawArm = (A, sh, isFar) => {
    const paint = isFar ? far : near;
    const upper = limb(sh.x, sh.y, A.ex, A.ey, b.armW + 0.5, b.armW);
    ellipse((sh.x + A.ex) / 2 + 0.8, (sh.y + A.ey) / 2, b.armW / 2 + 0.3, b.armW / 2 + 0.6, upper); // biceps
    paint(upper);
    paint(limb(A.ex, A.ey, A.hx, A.hy, b.armW, b.armW - 0.4));
    const fist = ellipse(A.hx, A.hy, 1.8, 1.6);
    paint(fist);
    px.set(A.hx + 1, A.hy - 1, idx(isFar ? "skin" : "skinL"));
  };

  // far arm (behind): hangs back, a little darker
  const farA = arm(farSh, pose.arm.far, id === "cretched" ? 70 : 10);
  if (id !== "cretched") { drawArm(farA, farSh, true); }

  // Joe's cape hangs behind
  if (id === "joe") P(poly([[farSh.x - 1, shoulderY - 2], [hipX + 1, shoulderY - 2], [hipX - 3, hipY + 3], [farSh.x - 6 - pose.bob, hipY + 1]]), "cape");
  if (id === "joe") for (let y = shoulderY + 2; y < hipY; y += 1) { px.set(farSh.x - 2 - Math.round((y - shoulderY) * 0.25), y, idx("capeS")); if (y > shoulderY + 6) px.set(hipX - 2 - Math.round((y - shoulderY) * 0.15), y, idx("capeS")); }

  drawLeg("far", -2, true);
  drawLeg("near", 1, false);

  // torso: broad shoulders tapering to the waist, deltoid, pecs and abs
  const half = b.chest / 2;
  const torso = poly([
    [hipX - half - 1, chestY + 1], [hipX - half + 2, chestY - 1], [hipX + half - 2, chestY - 1], [hipX + half + 1, chestY + 2],
    [hipX + half, chestY + 7], [hipX + b.waist / 2, hipY], [hipX - b.waist / 2 - 1, hipY], [hipX - half, chestY + 8],
  ]);
  P(torso, "skin");
  P(ellipse(nearSh.x + 1, nearSh.y + 1, 2.6, 2.6), "skin");
  for (let x = hipX - 2; x <= hipX + 1; x++) px.set(x, chestY + 1, idx("skinS")); // collarbone
  px.set(hipX + 3, chestY + 3, idx("skinL")); px.set(hipX + 4, chestY + 3, idx("skinL")); px.set(hipX - 2, chestY + 3, idx("skinL"));
  if (id !== "cretched") px.set(hipX + 3, hipY - 3, idx("skinD")); // navel
  const pecY = chestY + (id === "cretched" ? 5 : 6);
  for (let x = hipX - 3; x <= hipX + half - 1; x++) px.set(x, pecY + (x > hipX + 1 ? 0 : 1), idx("skinS"));
  if (id !== "cretched") for (let y = pecY + 3; y < hipY - 3; y += 2) { px.set(hipX + 2, y, idx("skinS")); px.set(hipX + 4, y + 1, idx("skinS")); }
  for (let y = chestY + 3; y < hipY - 2; y++) px.set(hipX - half + 1 + Math.round((y - chestY) * 0.15), y, idx("skinS"));

  // trunks / short pants
  const pants = poly([[hipX - b.waist / 2 - 2, hipY - 2], [hipX + b.waist / 2 + 1, hipY - 2], [hipX + b.waist / 2 + 2, hipY + 2], [hipX + 1, hipY + 3], [hipX - b.waist / 2 - 2, hipY + 3]]);
  if (id === "cretched") { pants.clear(); poly([[hipX - b.waist / 2 - 2, hipY - 2], [hipX + b.waist / 2 + 1, hipY - 2], [hipX + b.waist / 2 + 2, hipY + 7], [hipX + 1, hipY + 7], [hipX, hipY + 4], [hipX - 1, hipY + 7], [hipX - b.waist / 2 - 2, hipY + 7]], pants); }
  P(pants, "pants");
  if (id !== "cretched") for (let x = hipX - b.waist / 2 - 1; x <= hipX + b.waist / 2; x++) px.set(x, hipY - 1, idx("pantsS"));
  px.set(hipX + 1, hipY + 1, idx("pantsS")); px.set(hipX, hipY + 2, idx("pantsS"));

  if (id === "mike") { // leather strap over the shoulder and a belt
    P(limb(farSh.x + 1, chestY + 1, hipX + 5, hipY - 3, 2), "boot");
    P(rect(hipX - b.waist / 2 - 2, hipY - 3, b.waist + 4, 2), "boot");
    px.set(hipX + 2, hipY - 3, idx("steel"));
  }
  if (id === "joe") { // bracer belt and cape clasp
    P(rect(hipX - b.waist / 2 - 2, hipY - 3, b.waist + 4, 2), "boot");
    P(rect(hipX - 4, chestY - 1, 7, 2), "cape");
    px.set(hipX + 2, chestY - 1, idx("steel"));
  }
  if (id === "cretched") { // the sash, shoulder to hip, knotted at the hip
    P(limb(farSh.x, chestY, hipX + 6, hipY - 2, 4.5), "sash");
    P(ellipse(hipX + 6, hipY - 1, 2.2, 2), "sash");
    P(limb(hipX + 6, hipY, hipX + 8, hipY + 6, 2, 1.6), "sash");
    P(rect(hipX - b.waist / 2 - 2, hipY - 3, b.waist + 4, 2), "boot");
  }

  // head (faces from the owner's headshots)
  const [rx, ry] = b.headR;
  const hcx = hipX + 3, hcy = chestY - b.neck - ry - (id === "cretched" ? 0 : 1);
  P(rect(hcx - 3, chestY - b.neck - 2, 5, b.neck + 3), "skin");
  const head = ellipse(hcx, hcy, rx, ry);
  px.paint(head, idx("skin"), idx("skinS"), idx("skinL"), idx("skinS"));
  const S = (x, y, n) => px.set(hcx + x, hcy + y, idx(n));
  const row = (x1, x2, y, n) => { for (let x = x1; x <= x2; x++) S(x, y, n); };
  // ear, nose
  S(-2, 0, "skinS"); S(-2, 1, "skinS"); S(-1, 1, "skinS");
  S(6, 0, "skin"); S(6, 1, "skinS"); S(5, 2, "skinS");
  if (id === "mike") {
    // stubble beard: sideburn, jaw, chin, moustache
    row(-1, 0, 1, "beardS"); row(-1, 0, 2, "beardS"); row(1, 2, 2, "beard"); row(3, 6, 2, "beard");
    row(-1, 6, 3, "beard"); row(-1, 5, 4, "beard"); row(0, 4, 5, "beardS"); row(1, 3, 6, "beardS");
    S(4, 3, "skinD"); S(5, 3, "skinD"); S(2, 1, "skinL"); S(1, 4, "beardS"); S(3, 4, "beardS");
    // black rectangular glasses: frame round a lens on each side, arm back to the ear
    row(-1, 5, -1, "glass"); S(1, 0, "glass"); S(4, 0, "glass"); S(5, 0, "glass"); S(2, 0, "skinL"); S(3, 0, "line"); S(6, -1, "glass");
    // white trucker cap: crown, dark patch on the front panel, curved brim forward
    const cap = ellipse(hcx, hcy - 3, rx + 0.6, 4);
    for (const k of [...cap]) if (+k.split(",")[1] > hcy - 2) cap.delete(k);
    P(cap, "cap");
    P(rect(hcx + 1, hcy - 5, 4, 2), "logo");
    P(rect(hcx + 3, hcy - 2, 6, 1), "cap", "capS", "cap");
    S(9, -1, "capS"); row(3, 8, -1, "capS");
    row(3, 5, -1, "glass");
  }
  if (id === "joe") {
    // short greying crop, higher at the temple
    const hair = ellipse(hcx - 1, hcy - 3, rx, 3.2);
    rect(hcx - rx, hcy - 2, 3, 4, hair);
    for (const k of [...hair]) { const [x, y] = k.split(",").map(Number); if (x > hcx + 2 && y > hcy - 5) hair.delete(k); }
    P(hair, "hair");
    for (const [x, y] of [[-3, -3], [-1, -4], [1, -5], [-4, -1], [0, -3], [-2, -2]]) S(x, y, "hairS");
    S(-1, 1, "hairS"); S(-1, 0, "hair");
    // brow, light blue-green eye, nose
    row(3, 5, -2, "hairS"); S(3, -1, "skinL"); S(4, -1, "eye"); S(5, -1, "line"); S(4, 0, "skinS");
    // short grey beard and moustache
    row(3, 6, 2, "beard"); S(4, 3, "skinD"); S(5, 3, "beard"); row(0, 5, 4, "beard"); row(1, 4, 5, "beardS"); row(2, 3, 6, "beardS"); S(-1, 2, "beardS"); S(-1, 3, "beardS"); S(0, 3, "beard"); S(3, 1, "skinL");
  }
  if (id === "cretched") {
    // short, full, trimmed beard hugging the jaw, joined to the moustache (as in his photo)
    const B = [[-1, 1, 0], [-1, 2, 1], [-1, 3, 6], [-1, 4, 6], [0, 5, 6], [0, 6, 5], [1, 7, 4]];
    for (const [x1, y, x2] of B) row(x1, x2, y, "beard");
    row(3, 6, 2, "beard"); S(4, 3, "skinD"); S(5, 3, "skinD"); // moustache, mouth
    row(1, 4, 7, "beardS"); row(0, 5, 6, "beardS"); S(-1, 4, "beardS"); S(-1, 3, "beardS");
    S(6, 2, "beardL"); S(6, 4, "beardL"); S(5, 5, "beardL"); S(2, 4, "beardL"); S(0, 3, "beardL"); S(2, 1, "skinL");
    // thin glasses
    row(-1, 5, 0, "glass"); S(1, 1, "glass"); S(5, 1, "glass"); S(3, 1, "line"); S(4, 1, "skinL");
    // horned helmet: dome, rim, horns curving up and out
    const helm = ellipse(hcx, hcy - 3, rx + 0.6, 5);
    for (const k of [...helm]) if (+k.split(",")[1] > hcy - 3) helm.delete(k);
    P(helm, "helm");
    P(rect(hcx - rx - 1, hcy - 3, rx * 2 + 3, 2), "helm", "helmS", "helm");
    S(1, -6, "helmS"); S(1, -5, "helmS"); S(1, -7, "helmS");
    P(poly([[hcx - 4, hcy - 6], [hcx - 7, hcy - 8], [hcx - 9, hcy - 14], [hcx - 6, hcy - 11], [hcx - 3, hcy - 9]]), "horn");
    P(poly([[hcx + 4, hcy - 7], [hcx + 7, hcy - 9], [hcx + 8, hcy - 14], [hcx + 9, hcy - 9], [hcx + 6, hcy - 5]]), "horn");
  }

  // near arm + weapon
  if (id === "mike") {
    const A = arm(nearSh, 28 + pose.arm.near, 60);
    sword(A.hx, A.hy, 58, 18, 3, idx("cap"));
    drawArm(A, nearSh);
  }
  if (id === "joe") {
    const A = arm(nearSh, 20 + pose.arm.near, 70);
    sword(A.hx, A.hy, 30, 16, 2);
    drawArm(A, nearSh);
  }
  if (id === "cretched") {
    // both hands on a big axe held across the body, head up in front
    const A = arm(nearSh, 30 + pose.arm.near, 80);
    const F = { hx: A.hx - 4, hy: A.hy + 3 };
    const ang = 28 * D, hx0 = F.hx - Math.sin(ang) * 6, hy0 = F.hy + Math.cos(ang) * 6;
    const tx = A.hx + Math.sin(ang) * 14, ty = A.hy - Math.cos(ang) * 14;
    P(limb(hx0, hy0, tx, ty, 2), "boot");
    // double blade
    P(poly([[tx - 1, ty - 3], [tx + 5, ty - 7], [tx + 7, ty - 2], [tx + 6, ty + 4], [tx + 1, ty + 3]]), "steel");
    P(poly([[tx - 1, ty - 3], [tx - 5, ty - 4], [tx - 6, ty + 1], [tx - 4, ty + 4], [tx, ty + 2]]), "steel");
    for (let i = -1; i <= 3; i++) px.set(tx + 7 - (i < 0 ? 1 : 0), ty + i, idx("horn"));
    for (let i = -3; i <= 1; i++) px.set(tx - 6, ty + i, idx("horn"));
    px.set(tx, ty - 1, idx("helmS")); px.set(tx, ty, idx("helmS"));
    drawArm(farA, farSh, true);
    drawArm(A, nearSh);
  }

  px.outline(idx("line"));
  return { px, names };
}

function swordAt(px, idx, gx, gy, angleDeg, len, w, shine) {
  const a = angleDeg * D, dx = Math.sin(a), dy = -Math.cos(a);
  const blade = limb(gx + dx * 2, gy + dy * 2, gx + dx * len, gy + dy * len, w, Math.max(1, w - 1));
  px.paint(blade, idx("steel"), idx("steelS"), idx("steel"));
  if (shine) for (let t = 5; t < len - 3; t++) px.set(gx + dx * t + 0.4, gy + dy * t - 0.4, shine);
  // crossguard and pommel
  const nx = -dy, ny = dx;
  px.paint(limb(gx + dx * 2 + nx * 3, gy + dy * 2 + ny * 3, gx + dx * 2 - nx * 3, gy + dy * 2 - ny * 3, 1.6), idx("boot"), idx("bootS"), idx("boot"));
  px.set(gx - dx * 2, gy - dy * 2, idx("steel"));
}

// ---------- build ----------
const out = {}, sheets = [];
for (const id of Object.keys(HEROES)) {
  const frames = {};
  let names;
  for (const pose of [...STAND, ...WALK]) {
    const r = draw(id, pose);
    names = r.names;
    frames[pose.name] = r.px;
  }
  const chars = ".ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  out[id] = {
    role: HEROES[id].role,
    palette: names.map((n) => HEROES[id].colors[n]),
    names,
    frames: Object.fromEntries(Object.entries(frames).map(([k, p]) => [k, p.rows(chars)])),
  };
  sheets.push({ id, frames, palette: out[id].palette });
}

mkdirSync("game/art", { recursive: true });
mkdirSync("docs/art", { recursive: true });
writeFileSync("game/art/heroes.js",
  `// Hero sprites, drawn in code by tools/art/heroes.mjs: don't edit by hand, run the tool.\n` +
  `// Each frame is ${W}x${H}; "." is clear, A = palette[0], B = palette[1]... Feet rest on FOOT. Faces right.\n` +
  `export const SIZE = { w: ${W}, h: ${H} };\nexport const FOOT = ${JSON.stringify(FOOT)};\n` +
  `export const ANIM = { stand: { frames: ["stand0", "stand1"], each: 30 }, walk: { frames: ["walk0", "walk1", "walk2", "walk3"], each: 12 } };\n` +
  `export const HEROES = ${JSON.stringify(out, null, 1)};\n`);

// preview sheet: one row per hero, frames at 5x on a pale ground, plus the palette
const Z = 5, cols = STAND.length + WALK.length, cw = W * Z, ch = H * Z;
const SW = cw * cols, SH = ch * sheets.length + 24 * sheets.length;
const img = new Uint8Array(SW * SH * 4);
const fill = (x, y, w, h, [r, g, b2]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * SW + i) * 4; img[o] = r; img[o + 1] = g; img[o + 2] = b2; img[o + 3] = 255; } };
fill(0, 0, SW, SH, hex("#e9e4d8"));
sheets.forEach((s, row) => {
  const top = row * (ch + 24);
  fill(0, top + (FOOT.y + 1) * Z, SW, 2, hex("#b0a890"));
  Object.values(s.frames).forEach((p, col) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = p.get(x, y); if (!c) continue;
      fill(col * cw + x * Z, top + y * Z, Z, Z, hex(s.palette[c - 1]));
    }
  });
  s.palette.forEach((c, i) => fill(8 + i * 22, top + ch + 4, 18, 16, hex(c)));
});
writePNG("docs/art/heroes.png", SW, SH, img);
console.log("wrote game/art/heroes.js and docs/art/heroes.png");
