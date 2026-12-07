// The rest of the enemy cast, drawn on the general rig (tools/art/rig.mjs). Imported by
// tools/art/enemies.mjs, which writes everything into game/art/enemies.js.
//   dog      = thrower (kind 4): our own animatronic chef dog who throws pizza pans.
//   aliens   (owner, 2026-12-03: biological, not robots), our own designs:
//     gulper = hulk (5), stalker = tall soldier (2), skitter = small fighter (6), spore = knight (7).
//   locals   (owner, 2026-12-03): people of the place the portal opens on, from the owner's sprite
//            sheets. They fight the heroes by mistake, are never killed (knocked down, sit up dazed,
//            get up), and turn friendly once the robots show up (cheer).
import { Pix, rect, ellipse, limb, poly } from "./pix.mjs";
import { draw, humanHead, POSES, EXTRA, W, H, FOOT, BIG } from "./rig.mjs";
import { TWEENS, resolvePose } from "./tween.mjs";

const D = Math.PI / 180;
// a small number that changes from picture to picture (smoke, glances, wobbles): stable per pose name
const phase = (name = "", n = 4) => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
const LINE = "#1c1018";

// ---------------- weapons ----------------
const pan = (steel = "steel") => ({
  drops: true,
  draw: ({ gx, gy, wd, P, px, idx, dot }) => {
    const [dx, dy] = wd;
    P(limb(gx - dx * 2, gy - dy * 2, gx + dx * 5, gy + dy * 5, 2), "pin");
    const cx = gx + dx * 10, cy = gy + dy * 10;
    const disc = ellipse(cx, cy, 5.6, 5.6);
    px.paint(disc, idx(steel), idx(steel + "S"), idx(steel + "L"));
    const top = ellipse(cx, cy, 3.6, 3.6); px.paint(top, idx("sauce"), idx("sauce"), idx("cheese"));
    dot(cx - 1, cy - 1, "cheese"); dot(cx + 1, cy + 1, "cheese");
  },
});
const broom = {
  drops: true,
  draw: ({ gx, gy, wd, P, dot }) => {
    const [dx, dy] = wd, nx = -dy, ny = dx;
    P(limb(gx - dx * 8, gy - dy * 8, gx + dx * 12, gy + dy * 12, 1.8), "stick");
    const Q = (u, v) => [gx + dx * u + nx * v, gy + dy * u + ny * v];
    P(poly([Q(12, -2), Q(12, 2), Q(20, 4), Q(20, -4)]), "straw");
    for (const v of [-2, 0, 2]) { const [x, y] = Q(18, v); dot(x, y, "strawS"); }
  },
};
const fryingPan = {
  drops: true,
  draw: ({ gx, gy, wd, P, px, idx }) => {
    const [dx, dy] = wd;
    P(limb(gx - dx * 2, gy - dy * 2, gx + dx * 6, gy + dy * 6, 1.8), "shoe");
    px.paint(ellipse(gx + dx * 11, gy + dy * 11, 5, 5), idx("shoe"), idx("line"), idx("pan"));
  },
};
// a shopping bag or small case swung by its handle (owner's third sheet: people carrying their shopping)
const bag = {
  drops: true,
  draw: ({ gx, gy, wd, P, dot }) => {
    const [dx, dy] = wd, nx = -dy, ny = dx;
    const Q = (u, v) => [gx + dx * u + nx * v, gy + dy * u + ny * v];
    P(limb(...Q(-1, -2), ...Q(4, -3), 1.1), "bagS"); P(limb(...Q(-1, 2), ...Q(4, 3), 1.1), "bagS");
    P(poly([Q(4, -4), Q(4, 4), Q(15, 5), Q(15, -5)]), "bag");
    for (const v of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) { const [x, y] = Q(5, v); dot(x, y, "bagS"); }
  },
};
const orbStaff = {
  draw: ({ gx, gy, wd, P, px, idx, dot }) => {
    const [dx, dy] = wd;
    P(limb(gx - dx * 10, gy - dy * 10, gx + dx * 8, gy + dy * 8, 1.8), "stalk");
    const cx = gx + dx * 12, cy = gy + dy * 12;
    px.paint(ellipse(cx, cy, 3.4, 3.4), idx("glow"), idx("glowS"), idx("glowL"));
    dot(cx - 1, cy - 1, "glowL");
  },
};

// ---------------- the thrower: a chef dog mascot ----------------
const dog = {
  kind: "thrower", robot: true, colors: {
    line: LINE, eye: "#f4ecdc",
    skin: "#d8883c", skinS: "#9a5a24", skinL: "#f0b064",
    jacket: "#f0ece0", jacketS: "#b8b0a0",
    ear: "#5a3420", earS: "=line",
    hat: "=jacket", hatS: "=jacketS",
    pants: "#2a2a34", pantsS: "=line", check: "=jacket",
    scarf: "#d43a2a",
    steel: "#b8c2ce", steelS: "#6a7488", steelL: "=jacket",
    sauce: "=scarf", cheese: "#f4c632", pin: "=ear",
  },
  build: { thigh: 9, shin: 8, hipH: 20, chest: 16, waist: 14, torso: 17, arm: [8, 7], limbW: 5, armW: 4, hunch: 4, head: [5.5, 5.5], hand: 2.2 },
  idle: { sw: 30, bend: 50, w: 70 }, farIdle: { sw: -6, bend: 14 },
  legs: { thigh: "pants", shoe: "jacket", sole: "jacketS" },
  top: {
    mat: "jacket",
    pattern: ({ T, hipX, hipY, chestY }) => { for (let y = chestY + 4; y <= hipY - 2; y += 3) { T(hipX + 4, y, "jacketS"); T(hipX + 1, y, "jacketS"); } },
    after: ({ P, px, idx, hipX, hipY, b }) => {
      // checked chef trousers seen over the hips
      for (let y = hipY - 1; y <= hipY + 3; y++) for (let x = Math.round(hipX - b.waist / 2); x <= hipX + b.waist / 2; x++) if (px.get(x, y)) px.set(x, y, idx((x + y) % 2 ? "pants" : "check"));
    },
  },
  arms: { sleeve: "jacket", sleeveLen: 1.6, skin: "skin", handColor: "jacket" },
  head: ({ P, S, dark, hcx, hcy, rx, ry, pose, px, idx }) => {
    P(rect(hcx - 2, hcy + 3, 5, 3), "scarf");
    S(2, 5, "scarf"); S(3, 6, "scarf"); S(1, 6, "scarf");
    dark(ellipse(hcx - 3, hcy + 1, 2.4, 4), "ear");                 // far ear
    P(ellipse(hcx, hcy, rx, ry), "skin");
    const snout = poly([[hcx + 1, hcy - 1], [hcx + 9, hcy], [hcx + 10, hcy + 3], [hcx + 4, hcy + 5], [hcx, hcy + 4]]);
    P(snout, "skin");
    for (let x = 3; x <= 9; x++) S(x, 4, "skinL");
    S(9, 0, "line"); S(10, 0, "line"); S(10, 1, "line"); S(9, 1, "line");  // nose
    if (pose.name === "hurt0") { for (let x = 3; x <= 9; x++) { S(x, 3, "line"); S(x, 4, "line"); } S(9, 5, "skinS"); }
    else for (let x = 4; x <= 9; x++) S(x, 3, "line");                    // mouth (drops open when hit)
    S(1, 3, "steel"); S(1, 4, "steelS");                                  // jaw hinge
    // worn costume: fur rubbed off the cheek to the metal, rivets, a scorch on the hat
    S(0, 0, "steelS"); S(1, 0, "steel"); S(0, 1, "steel"); S(2, -4, "steelS"); S(6, 1, "skinS"); S(7, 2, "skinS");
    S(3, -2, "eye"); S(4, -2, "line"); S(3, -3, "line"); S(4, -3, "line");
    P(ellipse(hcx - 1, hcy + 1, 2.4, 4.4), "ear"); S(-1, 4, "earS");       // near ear, floppy
    // tall chef hat, a bit squashed (worn out)
    P(rect(hcx - rx, hcy - ry - 1, rx * 2 + 1, 3), "hat");
    const puff = ellipse(hcx - 0.5, hcy - ry - 6, rx + 1, 4.6); ellipse(hcx + 2, hcy - ry - 8, 3, 3, puff);
    P(puff, "hat");
    S(-2, -ry - 6, "hatS"); S(1, -ry - 5, "hatS"); S(3, -ry - 8, "hatS"); S(-3, -ry - 3, "earS");
  },
  weapon: pan(),
  extra: ["throw0", "throw1"], anim: ["throw"],
};

// ---------------- aliens ----------------
const gulper = {
  extra: ["windL0", "windL1", "windL2", "longSwing0", "longSwing1", "windC0", "windC1", "closeSwing0", "closeSwing1"], anim: ["longSwing", "closeSwing"],
  kind: "hulk", colors: {
    line: LINE, skin: "#7a4890", skinS: "#542e66", skinL: "#a070b6",
    belly: "#96c46e", bellyS: "#6c9650",
    mouth: "#3c1020", tooth: "#f0ecd2",
    eye: "#fad646", eyeS: "#d2a028", pupil: "=line",
    foot: "#468c5a", footS: "#2c5e3a",
  },
  build: { band: 2, thigh: 7, shin: 7, hipH: 15, chest: 34, chestH: 15, waist: 28, belly: 6, torso: 28, arm: [8, 8], limbW: 8.5, armW: 6, hunch: 2, head: [0, 0], hand: 3.4, footW: 5, shoulderX: -4 },
  headLast: true,
  idle: { sw: 8, bend: 20, w: 0 }, farIdle: { sw: -10, bend: 20 },
  legs: { thigh: "skin", shoe: "foot" },
  top: {
    mat: "skin",
    pattern: ({ px, idx, U, hipX, hipY, P, pose }) => {
      const n = pose.name || "", wob = n === "standM" ? 1 : /m$/.test(n) ? -1 : 0;
      P(ellipse(...U(hipX + 7, hipY - 9 - wob), 11 + wob, 9 - wob), "belly");
      // wet shine: a long highlight on the back and spots on the belly
      for (const [x, y, c] of [[-8, -24, "tooth"], [-7, -25, "tooth"], [-5, -26, "skinL"], [-10, -20, "skinL"], [-11, -17, "skinL"], [6, -15, "tooth"], [7, -16, "tooth"], [11, -12, "bellyS"], [4, -6, "bellyS"], [9, -4, "bellyS"]]) {
        const [ux, uy] = U(hipX + x, hipY + y); if (px.get(ux, uy)) px.set(ux, uy, idx(c));
      }
    },
  },
  arms: { skin: "skin" },
  head: ({ P, px, idx, U, hipX, hipY, chestY, pose, dot, dark }) => {
    const [ex, ey] = U(hipX + 6, chestY + 2).map(Math.round);
    // antennae
    for (const [ox, tx] of [[-6, -10], [2, 4]]) { P(limb(ex + ox, ey - 6, ex + tx, ey - 15, 2, 1.6), "skin"); P(ellipse(ex + tx, ey - 16, 2, 2), "belly"); }
    // one big eye
    px.paint(ellipse(ex, ey, 5.5, 5.5), idx("eye"), idx("eyeS"), idx("eye"));
    const look = pose.dazed ? 0 : 2;
    px.paint(ellipse(ex + look, ey, 2.2, 2.8), idx("pupil"), idx("pupil"), idx("pupil"));
    dot(ex + look - 1, ey - 1, "tooth"); dot(ex - 3, ey - 3, "tooth"); dot(ex - 2, ey - 4, "tooth");
    if (pose.name === "hurt0" || pose.name?.startsWith("fly") || pose.name?.startsWith("lie")) for (let x = -5; x <= 5; x++) dot(ex + x, ey, "line");
    // wide mouth on the front, open when attacking
    const open = /swing|close|dash|throw/.test(pose.name || "") ? 3 : 1;
    const [mx, my] = U(hipX + 12, hipY - 14).map(Math.round);
    const m = poly([[mx - 6, my - 1], [mx + 6, my - 3], [mx + 7, my + open], [mx - 5, my + open + 1]]);
    px.paint(m, idx("mouth"), idx("mouth"), idx("mouth"));
    for (const [x, y] of [[-4, -1], [-1, -2], [2, -2], [5, -3], [-3, open], [1, open], [4, open - 1]]) dot(mx + x, my + y, "tooth");
    // drool when it opens wide
    if (open > 1) { dot(mx + 1, my + open + 2, "bellyS"); dot(mx + 1, my + open + 3, "belly"); }
  },
};

const stalker = {
  extra: ["turnBack0", "backHit0", "backHit1"], anim: ["backHit", "doubleBackHit"],
  kind: "tallSoldier", colors: {
    line: LINE, skin: "#309696", skinS: "#1c6068", skinL: "#6ec8be",
    plate: "#c8783c", plateS: "#965028",
    eye: "#fa5a46", eyeS: "#be3228",
    claw: "#e6dcbe", clawS: "#a89c80", mouth: "#28101e",
  },
  build: { thigh: 11, shin: 12, hipH: 23, thighOff: 22, shinOff: -38, chest: 12, waist: 9, torso: 18, arm: [11, 11], limbW: 4.4, armW: 3, hunch: 10, head: [5, 6], headX: 2, headY: -2, hand: 1.6 },
  idle: { sw: 14, bend: 30, w: 0 }, farIdle: { sw: -6, bend: 24 },
  legs: { thigh: "skin", shoe: "claw", foot: "claw" },
  top: {
    mat: "skin",
    pattern: ({ P, U, hipX, hipY, chestY, T }) => {
      P(poly([U(hipX - 1, chestY + 4), U(hipX + 6, chestY + 4), U(hipX + 4, hipY - 1), U(hipX, hipY - 1)]), "plate");
      for (const y of [chestY + 8, chestY + 12]) for (let x = hipX; x <= hipX + 4; x++) T(x, y, "plateS");
      T(hipX + 4, chestY + 5, "claw"); T(hipX + 3, chestY + 9, "claw"); T(hipX - 3, chestY + 4, "skinL"); T(hipX - 4, chestY + 8, "skinL");
    },
  },
  arms: { skin: "skin", hand: "claw", handColor: "claw" },
  head: ({ P, S, px, idx, hcx, hcy, rx, ry, pose, dot }) => {
    P(rect(hcx - 1, hcy + 4, 3, 4), "skin");
    // eye stalks
    for (const [bx, tx, ty] of [[-2, -5, -13], [2, 4, -14]]) {
      P(limb(hcx + bx, hcy - 4, hcx + tx, hcy + ty + 2, 1.8, 1.4), "skin");
      px.paint(ellipse(hcx + tx, hcy + ty, 2.2, 2.2), idx("eye"), idx("eyeS"), idx("eye"));
      const g = pose.dazed ? [0, 0] : [[1, 0], [1, -1], [0, 1], [-1, 0]][(phase(pose.name) + (bx > 0 ? 1 : 0)) % 4];
      dot(hcx + tx + g[0], hcy + ty + g[1], "line"); dot(hcx + tx - 1, hcy + ty - 1, "claw");
    }
    const head = ellipse(hcx, hcy, rx, ry); ellipse(hcx + 2, hcy + 2, rx - 1, ry - 2, head);
    P(head, "skin");
    // round mouth with little fangs, gaping when it attacks
    const open = /swing|close|dash/.test(pose.name || "") ? 2.4 : 1.4;
    px.paint(ellipse(hcx + 3, hcy + 2, open, open + 0.6), idx("mouth"), idx("mouth"), idx("mouth"));
    S(2, 1, "claw"); S(4, 1, "claw");
    S(-2, -2, "skinS"); S(-1, 0, "skinS"); S(1, -3, "skinL"); S(2, -4, "claw"); S(0, -4, "skinL"); S(-3, 2, "skinS");
  },
};

const spore = {
  extra: ["guard0", "cutA0", "cutA1", "cutB0", "cutB1", "crouch0", "thrust0", "run0", "run1", "run2", "jump0", "dive0", "hopCrouch0", "fallCut0"], anim: ["doubleCut", "tripleCut", "lowThrust", "lowThrust2", "leapRun", "leap", "hopAttack", "hop"],
  kind: "knight", colors: {
    line: LINE, skin: "#9ab47a", skinS: "#68845a", skinL: "#c4dca4",
    robe: "#d6c4a0", robeS: "#a08c6c", robeL: "#f0e4c8",
    cap: "#be3030", capS: "#821c24", capL: "#e86450", spot: "#f6ecd6",
    gill: "#6e5a50",
    glow: "#82f0be", glowS: "#46be96", glowL: "#d2ffeb", stalk: "=gill",
  },
  build: { thigh: 9, shin: 9, hipH: 21, chest: 14, waist: 12, torso: 17, arm: [8, 8], limbW: 4.4, armW: 3.4, hunch: 0, head: [5, 5], headY: 1 },
  idle: { sw: 30, bend: 60, w: 10 }, farIdle: { sw: 10, bend: 30 },
  legs: { thigh: "robe", shoe: "skin", skirt: { mat: "robe", len: 40, toFloor: true, flare: 5, pattern: (h, sk) => { for (const k of sk) { const [x, y] = k.split(",").map(Number); if ((x + 40) % 5 === 0 && y % 2) h.dot(x, y, "robeS"); } } } },
  top: { mat: "robe" },
  arms: { skin: "skin", sleeve: "robe", sleeveLen: 1.5, handColor: "skin" },
  head: ({ P, S, px, idx, hcx, hcy, rx, ry, pose, dot }) => {
    P(rect(hcx - 2, hcy + 2, 4, 5), "robe");
    // face under the cap: shadowed, two glowing eyes
    px.paint(ellipse(hcx + 1, hcy + 1, rx, ry - 1), idx("gill"), idx("gill"), idx("robeS"));
    const blink = pose.dazed;
    S(3, 0, blink ? "gill" : "glow"); S(5, 0, blink ? "gill" : "glow"); S(3, 1, "glowS"); S(5, 1, "glowS");
    // mushroom cap, wider than the shoulders, with pale spots
    const cap = new Set([...ellipse(hcx + 1, hcy - 4, 13, 8)].filter((k) => +k.split(",")[1] <= hcy - 2));
    P(cap, "cap");
    for (let x = -11; x <= 13; x++) dot(hcx + x, hcy - 1, "gill");
    for (const [x, y] of [[-6, -7], [-5, -7], [-6, -6], [1, -10], [2, -10], [1, -9], [7, -7], [8, -7], [8, -6], [-9, -4], [4, -5], [11, -3]]) S(x, y, "spot");
    for (const [x, y] of [[4, -10], [5, -10], [6, -9], [9, -5], [-2, -9]]) S(x, y, "capL");
    // spores drifting off the cap, a different drift in each picture
    if (!pose.rot) { const f = phase(pose.name, 5); for (const [x, y] of [[-14, -6], [-12, -10], [-16, -12], [14, -8], [-10, -14]]) { const yy = y - f, xx = x + (f % 2); if (!px.get(hcx + xx, hcy + yy)) S(xx, yy, f % 2 ? "spot" : "glowL"); } }
  },
  weapon: orbStaff,
};

// skitter: a low six-legged bug, drawn on its own (no rig): body, head, mandibles, legs
const skitterSpec = {
  kind: "smallFighter", colors: {
    line: LINE, shell: "#d6762a", shellS: "#96461a", shellL: "#f6aa50",
    head: "#6e3c28", headS: "#462418", headL: "#966040",
    leg: "#5a3220", legS: "=line",
    tusk: "#ebe1be", tuskS: "#b4aa8c",
    eye: "#78ff78", eyeS: "#3cc850",
  },
};
function drawSkitter(pose) {
  const C = skitterSpec.colors, names = Object.keys(C).filter((n) => !C[n].startsWith("="));
  const idx = (n) => names.indexOf(C[n]?.startsWith("=") ? C[n].slice(1) : n) + 1;
  let px = new Pix(W, H);
  const P = (m, n) => px.paint(m, idx(n), idx(C[n + "S"] ? n + "S" : n), idx(C[n + "L"] ? n + "L" : n));
  const dot = (x, y, n) => px.set(x, y, idx(n));
  const nm = pose.name;
  const walk = /^walk(\d)(m?)/.exec(nm), step = walk ? +walk[1] : 0, halfStep = walk && walk[2];
  const attack = /swing|close|dash|throw/.test(nm), hit = /A1|B1|close1|dash/.test(nm);
  const lift = nm === "close0" ? 10 : nm === "close1" ? -4 : nm === "hurt0" ? -6 : 0; // rear up / dip (degrees)
  const reach = hit ? 5 : attack ? -3 : 0;
  const cx = FOOT.x - 2 + reach, cy = FOOT.y - 21 - (pose.bob || 0) - (nm === "stand1" ? 1 : 0) - (pose.air ? 8 : 0);
  // legs: three pairs splayed out from under the shell (back, middle, front), far side darker; tripod gait
  const legs = [[-12, -1], [-2, -0.3], [9, 1]];
  const free = pose.air || pose.rot;
  const drawLegs = (far) => legs.forEach(([ox, dir], i) => {
    const ph = walk ? ((step + (i % 2 ? 2 : 0) + (far ? 2 : 0)) % 4) : 0;
    const SW = [-3, 0, 3, 0];
    const swing = halfStep ? (SW[ph] + SW[(ph + 1) % 4]) / 2 : SW[ph], up = halfStep ? (ph === 0 || ph === 1 ? 2 : 0) : ph === 1 ? 3 : 0;
    const hx = cx + ox + (far ? -2 : 0), hy = cy + 5;
    const kx = hx + dir * 9 + swing, ky = hy - 2 - (far ? 1 : 0);
    const fx = kx + dir * 4 + swing / 2 + (dir === -0.3 ? 2 : 0), fy = free ? hy + 9 : FOOT.y - up;
    const m = limb(hx, hy, kx, ky, 3.4, 3); limb(kx, ky, fx, fy, 3, 1.8, m);
    far ? px.paint(m, idx("legS"), idx("legS"), idx("leg")) : P(m, "leg");
    if (!far) { dot(kx, ky - 1, "tusk"); dot(fx, fy, "tuskS"); }
  });
  drawLegs(true);
  // carapace: a low dome with three lit plates
  const shell = ellipse(cx - 2, cy, 16, 10);
  P(shell, "shell");
  for (let y = cy - 9; y <= cy + 9; y++) dot(cx - 2, y, "shellS");
  for (const [x, y] of [[-8, -3], [-7, -4], [3, -4], [4, -5], [-3, 3], [-2, 3], [-9, -5], [-6, -6], [5, -6], [-12, 1], [8, 0]]) dot(cx + x, cy + y, "shellL");
  for (const [x, y] of [[-14, 4], [-11, 6], [6, 5], [10, 3]]) dot(cx + x, cy + y, "shellS");
  drawLegs(false);
  // head at the front, tusks, a cluster of eyes
  const hx = cx + 14, hy = cy + 2 + (lift > 0 ? -3 : 0);
  P(ellipse(hx, hy, 6.5, 6), "head");
  for (const [x, y] of [[1, -3], [3, -2], [2, -1], [4, -3]]) dot(hx + x, hy + y, pose.dazed ? "headS" : "eye");
  dot(hx + 3, hy - 3, "eyeS");
  const gape = attack ? 2 : 0;
  P(poly([[hx + 3, hy + 1], [hx + 7, hy + 1 - gape], [hx + 9, hy + 3 - gape], [hx + 5, hy + 3]]), "tusk");
  P(poly([[hx + 2, hy + 3], [hx + 6, hy + 4 + gape], [hx + 8, hy + 6 + gape], [hx + 4, hy + 6]]), "tusk");
  // turns, falls and placing on the ground
  if (lift) px = px.rotate(-lift, cx - 8, FOOT.y);
  if (pose.rot) px = px.rotate(pose.rot > 100 ? 160 : pose.rot === -90 ? 180 : pose.rot, cx, cy);
  if (pose.place === "ground" || (!pose.air && !pose.rot)) { const bb = px.bounds(); px = px.shift(0, FOOT.y - bb.y1); }
  if (!pose.air || pose.place === "ground") for (let y = FOOT.y + 1; y < H; y++) for (let x = 0; x < W; x++) px.p[y * W + x] = 0;
  px.outline(idx("line"));
  return { px, names };
}

// ---------------- locals ----------------
// Skin ramps (base, shade, light), shared so the cast reads as one place.
const SKIN = [
  { skin: "#7a4a32", skinS: "#563222", skinL: "#9a6446" },
  { skin: "#6a3e28", skinS: "#48291a", skinL: "#8a583c" },
  { skin: "#8c583c", skinS: "#643c28", skinL: "#ac7656" },
];
const EYE = "#f0e6d4";
const stripes = (a, b2, w = 2, gap = 4) => ({ T, torso, dot }) => {
  for (const k of torso) { const [x, y] = k.split(",").map(Number); if (y % gap < w) dot(x, y, a); else if (b2 && y % gap === w) dot(x, y, b2); }
};
const vstripes = (a, b2) => ({ torso, dot }) => {
  for (const k of torso) { const [x, y] = k.split(",").map(Number); const s = (x + 40) % 4; if (s === 0) dot(x, y, a); else if (b2 && s === 2) dot(x, y, b2); }
};
const tank = (n) => ({ torso, dot, U, hipX, chestY }) => {
  // straps: skin shows round the arm and neck
  for (const k of torso) { const [x, y] = k.split(",").map(Number); const [, cy] = U(hipX, chestY + 3); if (y < cy - 1 && Math.abs(x - hipX - 1) > 2) dot(x, y, "skin"); }
};
// cloth prints: scattered dots, a check, and the same for skirts
// m: spacing of the dots; b2 a second colour between them
const spot = (x, y, m) => { const r = ((y % m) + m) % m, c = (((x + 40 + Math.floor(y / m) * Math.ceil(m / 2)) % m) + m) % m; return r === 0 && c === 0 ? 1 : r === Math.floor(m / 2) && c === Math.floor(m / 2) ? 2 : 0; };
const dots = (a, m = 5, b2) => ({ torso, dot }) => { for (const k of torso) { const [x, y] = k.split(",").map(Number); const n = spot(x, y, m); if (n === 1) dot(x, y, a); else if (b2 && n === 2) dot(x, y, b2); } };
const check = (a) => ({ torso, dot }) => { for (const k of torso) { const [x, y] = k.split(",").map(Number); if ((x + 40) % 4 === 0 || y % 4 === 0) dot(x, y, a); } };
const skirtDots = (a, m = 5, b2) => (h, sk) => { for (const k of sk) { const [x, y] = k.split(",").map(Number); const n = spot(x, y, m); if (n === 1) h.dot(x, y, a); else if (b2 && n === 2) h.dot(x, y, b2); } };
const hem = (a, rows = 2, also) => (h, sk) => { const by = Math.max(...[...sk].map((k) => +k.split(",")[1])); for (const k of sk) { const [x, y] = k.split(",").map(Number); if (y >= by - rows + 1) h.dot(x, y, a); } if (also) also(h, sk); };
const both = (...fs) => (h) => { for (const f of fs) f(h); };
const HEAVY = { thigh: 9, shin: 8, hipH: 21, chest: 20, waist: 18, belly: 4, torso: 18, arm: [8, 7], limbW: 6.6, armW: 5, hunch: 2, head: [5.4, 5.8], hand: 2.2, footW: 3.8 };
const AVG = { thigh: 10, shin: 9, hipH: 23, chest: 16, waist: 12, torso: 18, arm: [8, 8], limbW: 5.2, armW: 3.8, hunch: 1, head: [5, 5.8], hand: 1.9 };
const SLIM = { thigh: 10, shin: 10, hipH: 24, chest: 13, waist: 10, torso: 18, arm: [8, 8], limbW: 4.4, armW: 3.2, hunch: 0, head: [4.8, 5.6], hand: 1.8 };
const AVGW = { ...AVG, chest: 15, waist: 11, limbW: 4.8, armW: 3.4, head: [4.8, 5.6] };
const HEAVYW = { ...HEAVY, chest: 19, waist: 17, belly: 4, head: [5, 5.6] };
const FISTS = { sw: 26, bend: 70, w: 0 };

// second pass: each local gets their own face (nose shape, jaw line, brow, lips, a few lines) from their name
function faceFor(id) { const h = phase(id, 48); return { nose: h % 3, jaw: (h >> 1) % 2 === 1, heavyBrow: (h >> 2) % 2 === 1, lips: (h >> 3) % 2 === 0, lined: h % 5 === 0 }; }
function local(id, o) {
  const heavy = o.build.belly > 0;
  return [id, {
    kind: heavy ? "soldierA" : "soldierB", group: "local",
    colors: { line: LINE, eye: EYE, ...SKIN[o.skin || 0], ...o.colors },
    build: o.build, idle: o.weapon ? { sw: 24, bend: 56, w: 50 } : FISTS, farIdle: { sw: -6, bend: 14 },
    legs: { sole: "shoeS", knee: o.legs.thigh === "pants" ? "pantsS" : undefined, ...o.legs }, top: o.top, arms: { skin: "skin", ...o.arms },
    head: humanHead({ hair: "hair", ...faceFor(id), ...o.head }),
    weapon: o.weapon, extra: ["dazed0", "dazed1", "cheer0", "cheer1"], anim: ["dazed", "cheer"],
  }];
}
const LOCALS = Object.fromEntries([
  // from the owner's first sheet
  local("bigBeige", { skin: 1, build: HEAVY,
    colors: { hair: "#201410", shirt: "#d8c4ae", shirtS: "#a8927e", pants: "#3c5a7a", pantsS: "#263c56", pantsL: "#5a7ea2", shoe: "#f0ece4", shoeS: "#a8a49c" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt" },
    head: { style: "bald", beard: "hair", glasses: true } }),
  local("purpleSkirt", { skin: 2, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#ece6dc", shirtS: "#b8b0a2", skirt: "#8a6a9a", skirtS: "#5e4670", shoe: "#2a2028", shoeS: "=line" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 13, flare: 3 } }, top: { mat: "shirt", pattern: tank() },
    head: { style: "bun", glasses: true, earring: "shirt" } }),
  local("tealTop", { skin: 0, build: HEAVYW,
    colors: { hair: "#2a1a12", shirt: "#7ac8b0", shirtS: "#4e9682", sleeve: "#c83a2a", sleeveS: "#8c2418", pants: "#3e5c82", pantsS: "#283e5c", shoe: "#f0ece4", shoeS: "#c83a2a" },
    legs: { thigh: "pants", shin: "skin", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "sleeve" },
    head: { style: "crop" } }),
  local("bigOrange", { skin: 1, build: { ...HEAVY, belly: 3 },
    colors: { hair: "#1a100c", shirt: "#f0962e", shirtS: "#c06a1a", shirtL: "#f8b65a", pants: "#4a6a9a", pantsS: "#2e486e", pantsL: "#6a8cba", shoe: "#f0c832", shoeS: "#b48e1c" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt" },
    head: { style: "crop", beard: "hair", glasses: true } }),
  local("lilacTop", { skin: 2, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#c8c4e8", shirtS: "#9690c0", skirt: "#5a5a8e", skirtS: "#3c3c64", skirtL: "#7a7ab0", shoe: "#e8e4ec", shoeS: "#a8a4b0" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 20, flare: 2 } }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.4 },
    head: { style: "bun" } }),
  // from the owner's second sheet
  local("stripedSlim", { skin: 0, build: SLIM,
    colors: { hair: "#1a100c", shirt: "#e8b42a", shirtS: "#b08218", stripe: "#c8321e", pants: "#2e4670", pantsS: "#1c2e4e", shoe: "#ece8e0", shoeS: "#a8a49c" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: vstripes("stripe", "shirtS") }, arms: { sleeve: "shirt" },
    head: { style: "bald", beard: "hair" } }),
  local("topHat", { skin: 1, build: AVG,
    colors: { hair: "#1a100c", shirt: "#f0ece6", shirtS: "#bcb4aa", stripe: "#c8321e", pants: "#22222c", pantsS: "=line", shoe: "#e89a2a", shoeS: "#a8661a", hat: "#26222a", hatS: "=line" },
    legs: { thigh: "pants", shoe: "shoe", belt: "stripe" }, top: { mat: "shirt", pattern: (h) => { tank()(h); for (let x = -3; x <= 3; x++) h.T(h.hipX + x, h.chestY + 10, "stripe"); } },
    head: { style: "crop", beard: "hair", hat: "tophat", hatColor: "hat", band: "stripe" } }),
  local("headwrap", { skin: 1, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#b8282e", shirtS: "#7e1820", print: "#f0c8a0", skirt: "#6a3e2e", skirtS: "#46281e", hem: "#d0402a", shoe: "#8a5a3a", shoeS: "#5a3a24", stick: "=shoeS", straw: "=print", strawS: "=shoe" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 18, flare: 3, pattern: (h, sk) => { const by = Math.max(...[...sk].map((k) => +k.split(",")[1])); for (const k of sk) { const [x, y] = k.split(",").map(Number); if (y >= by - 2) h.dot(x, y, "hem"); } } } },
    top: { mat: "shirt", pattern: ({ torso, dot }) => { for (const k of torso) { const [x, y] = k.split(",").map(Number); if ((x * 3 + y * 5) % 7 === 0) dot(x, y, "print"); } } }, arms: { sleeve: "shirt", sleeveLen: 0.4 },
    head: { style: "crop", hat: "wrap", hatColor: "shirt", band: "print" }, weapon: broom }),
  local("greySkirt", { skin: 0, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#dcd8d0", shirtS: "#a8a298", skirt: "#9a72aa", skirtS: "#6c4c7e", skirtL: "#ba94c8", shoe: "#6a3e2a", shoeS: "#46281c" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 24, flare: 2 } }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.45 },
    head: { style: "puff", earring: "shirt" } }),
  local("strawHat", { skin: 2, build: HEAVYW,
    colors: { hair: "#1a100c", shirt: "#f08a2a", shirtS: "#bc5e16", skirt: "#7a4a2c", skirtS: "#52301c", shoe: "#e8b42a", shoeS: "#a87e18", hat: "#e8b45a", hatS: "#b07e30", band: "=shirtS", pan: "#5a5a66" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 18, flare: 2 } }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.4 },
    head: { style: "crop", hat: "straw", hatColor: "hat", band: "band" }, weapon: fryingPan }),
  local("shirtless", { skin: 1, build: { ...AVG, chest: 17, limbW: 5.6, armW: 4.2 },
    colors: { hair: "#1a100c", shirt: "=skin", pants: "#8cacc8", pantsS: "#5e7e9c", pantsL: "#b0cce2", shoe: "#4a3a30", shoeS: "#2e241e", hat: "#2a2228", hatS: "=line" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" },
    top: { mat: "skin", pattern: ({ T, hipX, chestY, hipY }) => { T(hipX + 1, chestY + 6, "skinS"); T(hipX + 4, chestY + 6, "skinS"); T(hipX + 2, chestY + 11, "skinS"); T(hipX + 2, chestY + 14, "skinS"); T(hipX + 2, chestY + 3, "skinL"); T(hipX + 5, chestY + 3, "skinL"); } },
    head: { style: "crop", beard: "hair", hat: "cap", hatColor: "hat" } }),
  local("redCap", { skin: 0, build: HEAVY,
    colors: { hair: "#1a100c", shirt: "#d6322a", shirtS: "#962018", shirtL: "#ee5a46", pants: "#6e7048", pantsS: "#4a4c2e", shoe: "#d6322a", shoeS: "#962018", cap: "=shirt", capS: "=shirtS" },
    legs: { thigh: "pants", shin: "skin", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt" },
    head: { style: "crop", glasses: true, hat: "cap", hatColor: "shirt" } }),
  local("darkJacket", { skin: 2, build: AVG,
    colors: { hair: "#1a100c", shirt: "#2e3a40", shirtS: "#1c2428", shirtL: "#46565e", lining: "#e8962a", inner: "#8a4a2a", pants: "#1e1e26", pantsS: "=line", shoe: "#f0ece4", shoeS: "#a8a49c" },
    legs: { thigh: "pants", shoe: "shoe" },
    top: { mat: "shirt", pattern: ({ T, hipX, chestY, hipY }) => { for (let y = chestY + 1; y <= hipY; y++) { T(hipX + 3, y, "lining"); T(hipX + 4, y, "inner"); T(hipX + 5, y, "inner"); } } },
    arms: { sleeve: "shirt", sleeveLen: 1.7, handColor: "skin" },
    head: { style: "crop", beard: "hair" } }),
  local("orangeTrousers", { skin: 0, build: SLIM,
    colors: { hair: "#1a100c", shirt: "#c4bcb4", shirtS: "#928a82", shirtL: "#e2dcd6", pants: "#e08a2a", pantsS: "#a85e18", pantsL: "#f4ac4e", shoe: "#5a3a26", shoeS: "#3a2418", watch: "#f0c832" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.7 },
    head: { style: "crop" } }),
  local("bigStripes", { skin: 1, build: { ...HEAVY, chest: 21, belly: 5 },
    colors: { hair: "#1a100c", shirt: "#2e4a9a", shirtS: "#1e306a", stripe: "#d6322a", stripe2: "#f0c832", pants: "#22324e", pantsS: "#141e32", shoe: "#f0b42a", shoeS: "#b07e18", sock: "=stripe" },
    legs: { thigh: "pants", shin: "sock", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: vstripes("stripe", "stripe2") }, arms: { sleeve: "shirt" },
    head: { style: "bald", beard: "hair", glasses: true } }),
  // from the owner's third sheet (2026-12-06; the small child on the stool left out, adults only)
  local("khakiTunic", { skin: 1, build: { ...AVG, chest: 18, waist: 15 },
    colors: { hair: "#1a100c", shirt: "#6e6a3e", shirtS: "#4a4628", shirtL: "#8e8a58", inner: "#e0d6b8", pants: "#aaa2ba", pantsS: "#7c7690", shoe: "#f0ece4", shoeS: "#a8a49c", cap: "#f0ece4" },
    legs: { thigh: "pants", shoe: "shoe", skirt: { mat: "shirt", len: 9, flare: 1 } },
    top: { mat: "shirt", pattern: ({ T, hipX, chestY }) => { for (let y = chestY + 1; y <= chestY + 6; y++) T(hipX + 4, y, "inner"); } }, arms: { sleeve: "shirt", sleeveLen: 0.8 },
    head: { style: "bald", beard: "hair", hat: "kufi", hatColor: "cap" } }),
  local("redDress", { skin: 2, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#c8322a", shirtS: "#8c2018", print: "#f0c040", print2: "#2a2a5a", shoe: "#6a2a1e", shoeS: "#46180e" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "shirt", len: 24, flare: 2, pattern: skirtDots("print", 5, "print2") } },
    top: { mat: "shirt", pattern: both(tank(), dots("print", 6)) },
    head: { style: "bun", earring: "print" } }),
  local("yellowDress", { skin: 0, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#e8b02a", shirtS: "#b07e18", print: "#7a4a22", wrap: "#7a3a5a", wrapS: "#52243c", shoe: "#6a3e2a", shoeS: "#46281c", bag: "#d03a2e", bagS: "#8c2018" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "shirt", len: 24, flare: 2, pattern: skirtDots("print", 6) } },
    top: { mat: "shirt", pattern: dots("print", 6) }, arms: { sleeve: "shirt", sleeveLen: 0.3 },
    head: { style: "crop", hat: "wrap", hatColor: "wrap", band: "print" }, weapon: bag }),
  local("barechest", { skin: 1, build: { ...AVG, chest: 18, limbW: 5.8, armW: 4.4 },
    colors: { hair: "#1a100c", shirt: "=skin", pants: "#3a3024", pantsS: "#221a12", pantsL: "#5a4c38", stripe: "#8a7a52", shoe: "#c89a3a", shoeS: "#8a6420" },
    legs: { thigh: "pants", shoe: "shoe", belt: "stripe" },
    top: { mat: "skin", pattern: ({ T, hipX, chestY }) => { T(hipX + 1, chestY + 6, "skinS"); T(hipX + 4, chestY + 6, "skinS"); T(hipX + 2, chestY + 10, "skinS"); T(hipX + 2, chestY + 13, "skinS"); T(hipX + 2, chestY + 3, "skinL"); T(hipX + 5, chestY + 3, "skinL"); } },
    head: { style: "crop", beard: "hair" } }),
  local("plaidJacket", { skin: 1, build: { ...HEAVY, belly: 2 },
    colors: { hair: "#1a100c", shirt: "#c8322a", shirtS: "#8c2018", check: "#e8b42a", inner: "#ece6da", pants: "#34442a", pantsS: "#1e2a18", shoe: "#d04a2a", shoeS: "#8c2a18" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" },
    top: { mat: "shirt", pattern: both(check("check"), ({ T, hipX, chestY, hipY }) => { for (let y = chestY + 1; y <= hipY - 2; y++) { T(hipX + 4, y, "inner"); T(hipX + 5, y, "inner"); } }) }, arms: { sleeve: "shirt", sleeveLen: 1.8 },
    head: { style: "bald", beard: "hair" } }),
  local("goldDress", { skin: 2, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#f0b42a", shirtS: "#b8801a", shirtL: "#f8d060", print: "#c8641e", wrap: "#f0c032", wrapS: "#b88a1a", shoe: "#8a5a2a", shoeS: "#5a3a1a" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "shirt", len: 26, flare: 3, pattern: skirtDots("print", 7) } },
    top: { mat: "shirt", pattern: ({ torso, dot, U, hipX, chestY }) => { const [, cy] = U(hipX, chestY + 4); for (const k of torso) { const [x, y] = k.split(",").map(Number); if (y < cy) dot(x, y, "skin"); } } },
    head: { style: "crop", hat: "tallwrap", hatColor: "wrap", band: "print", earring: "wrap" } }),
  local("purpleRobe", { skin: 1, build: AVG,
    colors: { hair: "#1a100c", shirt: "#5e4a9a", shirtS: "#3c2e6a", print: "#c8b8f0", inner: "#f0b42a", pants: "#4a3a7a", pantsS: "=shirtS", shoe: "#ece8e0", shoeS: "#a8a49c", hat: "#7a5a3a", hatS: "#52381e" },
    legs: { thigh: "pants", shoe: "shoe", skirt: { mat: "shirt", len: 10, flare: 2, pattern: skirtDots("print", 5) } },
    top: { mat: "shirt", pattern: both(dots("print", 5), ({ T, hipX, chestY, hipY }) => { for (let y = chestY + 1; y <= hipY; y++) { T(hipX + 3, y, "inner"); T(hipX + 4, y, "inner"); } }) }, arms: { sleeve: "shirt", sleeveLen: 1.6 },
    head: { style: "crop", beard: "hair", hat: "brim", hatColor: "hat", band: "hatS" } }),
  local("purpleKaftan", { skin: 1, build: { ...HEAVY, belly: 3 },
    colors: { hair: "#1a100c", shirt: "#6a5aa8", shirtS: "#463a78", print: "#2e2a5a", hemC: "#f0b42a", pants: "#26305a", pantsS: "#161c3a", shoe: "#e8e4dc", shoeS: "#a8a49c" },
    legs: { thigh: "pants", shoe: "shoe", skirt: { mat: "shirt", len: 13, flare: 2, pattern: hem("hemC", 2, skirtDots("print", 4)) } },
    top: { mat: "shirt", pattern: dots("print", 4) }, arms: { sleeve: "shirt", sleeveLen: 1.6 },
    head: { style: "crop", beard: "hair" } }),
  local("redBlouse", { skin: 0, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#c83a2e", shirtS: "#8c2418", print: "#2a1a3a", skirt: "#4a3a7a", skirtS: "#2e2450", print2: "#c83a2e", shoe: "#d8a82a", shoeS: "#9a7418" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 20, flare: 2, pattern: skirtDots("print2", 6) } },
    top: { mat: "shirt", pattern: dots("print", 4) }, arms: { sleeve: "shirt", sleeveLen: 0.35 },
    head: { style: "puff", earring: "shoe" } }),
  local("redShirt", { skin: 1, build: SLIM,
    colors: { hair: "#1a100c", shirt: "#d8382a", shirtS: "#9a2418", shirtL: "#f06048", inner: "=pants", pants: "#e6dac0", pantsS: "#b4a88c", shoe: "#b08a5a", shoeS: "#7a5a34", hat: "#e2d0a6", hatS: "=pantsS", band: "#3a2a20" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" },
    top: { mat: "shirt", pattern: ({ T, hipX, chestY }) => { for (let y = chestY + 1; y <= chestY + 8; y++) T(hipX + 4, y, "inner"); } }, arms: { sleeve: "shirt", sleeveLen: 1.6 },
    head: { style: "crop", hat: "brim", hatColor: "hat", band: "band" } }),
  local("purpleDress", { skin: 1, build: HEAVYW,
    colors: { hair: "#1a100c", shirt: "#7a4a9a", shirtS: "#52306c", shirtL: "#9a6aba", sock: "#5a3a7a", shoe: "#8a5a2a", shoeS: "#5a3a1a", bead: "#e8b42a" },
    legs: { thigh: "skin", shin: "sock", shoe: "shoe", skirt: { mat: "shirt", len: 17, flare: 2 } },
    top: { mat: "shirt", pattern: tank() },
    arms: { bands: [["fore", 0.82, 0.95]], wrap: "bead" },
    head: { style: "bun", earring: "bead" } }),
  local("orangeVest", { skin: 2, build: { ...HEAVY, belly: 4 },
    colors: { hair: "#1a100c", shirt: "#f0962e", shirtS: "#c06a1a", shirtL: "#f8b65a", pants: "#22222a", pantsS: "=line", shoe: "#8a5a2a", shoeS: "#5a3a1a" },
    legs: { thigh: "pants", shin: "skin", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: tank() },
    head: { style: "crop", beard: "hair" } }),
  local("yellowTee", { skin: 0, build: AVG,
    colors: { hair: "#1a100c", shirt: "#f0c232", shirtS: "#c0901a", pants: "#8aa6d8", pantsS: "#5e7aac", shoe: "#f0ece4", shoeS: "#a8a49c", cap: "#2a3a7a", bag: "#8a5a32", bagS: "#5a3a1e" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.5 },
    head: { style: "crop", beard: "hair", hat: "kufi", hatColor: "cap" }, weapon: bag }),
  local("bucketHat", { skin: 1, build: { ...SLIM, thigh: 8, shin: 8, hipH: 20, torso: 16, chest: 14, waist: 11 },
    colors: { hair: "#1a100c", shirt: "#8a8e90", shirtS: "#5e6264", shirtL: "#aeb2b4", pants: "#a8905e", pantsS: "#7a643a", shoe: "#2a2a30", shoeS: "=line", hat: "#6a7ad0", hatS: "#4652a0" },
    legs: { thigh: "pants", shin: "skin", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt" }, arms: { sleeve: "shirt", sleeveLen: 0.6 },
    head: { style: "crop", hat: "bucket", hatColor: "hat", band: "hatS" } }),
  local("orangeSkirt", { skin: 2, build: AVGW,
    colors: { hair: "#1a100c", shirt: "#ece0c8", shirtS: "#b8aa90", skirt: "#e0782a", skirtS: "#a8521a", print: "#b8281e", print2: "#f0c040", wrap: "#8a2a4a", wrapS: "#5e1a30", shoe: "=print", shoeS: "=skirtS" },
    legs: { thigh: "skin", shoe: "shoe", skirt: { mat: "skirt", len: 22, flare: 2, pattern: skirtDots("print", 4, "print2") } },
    top: { mat: "shirt", pattern: ({ torso, dot, U, hipX, chestY }) => { tank()({ torso, dot, U, hipX, chestY }); const [, cy] = U(hipX, chestY + 11); for (const k of torso) { const [x, y] = k.split(",").map(Number); if (y > cy) dot(x, y, "skin"); } } },
    head: { style: "crop", hat: "wrap", hatColor: "wrap", band: "print2" } }),
  local("checkShirt", { skin: 2, build: AVG,
    colors: { hair: "#1a100c", shirt: "#c8322a", shirtS: "#8c2018", check: "#7a1a14", pants: "#2e6a4a", pantsS: "#1c4630", shoe: "#3a5aa0", shoeS: "#24386a", cap: "#6a4228", bag: "#e0582a", bagS: "=check" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: check("check") }, arms: { sleeve: "shirt", sleeveLen: 0.6 },
    head: { style: "crop", beard: "hair", hat: "kufi", hatColor: "cap" }, weapon: bag }),
  local("creamVest", { skin: 1, build: { ...HEAVY, belly: 4 },
    colors: { hair: "#1a100c", shirt: "#ecd2a8", shirtS: "#b89c74", pants: "#6a4632", pantsS: "#46281c", pantsL: "#8a6248", shoe: "#3a9a8a", shoeS: "#246458", cap: "#e8922a", capS: "#b0661a" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: tank() },
    head: { style: "crop", beard: "hair", glasses: true, hat: "kufi", hatColor: "cap" } }),
  local("orangePrint", { skin: 1, build: { ...HEAVY, belly: 2 },
    colors: { hair: "#1a100c", shirt: "#e0983a", shirtS: "#a86a1e", print: "#7a3a1a", print2: "#f0d070", pants: "#6a6a2e", pantsS: "#46461a", shoe: "#d8902a", shoeS: "=shirtS", wrap: "#e88a2a", wrapS: "=shirtS" },
    legs: { thigh: "pants", shoe: "shoe", belt: "pantsS" }, top: { mat: "shirt", pattern: dots("print", 4, "print2") }, arms: { sleeve: "shirt", sleeveLen: 0.6 },
    head: { style: "crop", beard: "hair", hat: "kufi", hatColor: "wrap", band: "print" } }),
]);


// ---------------- the giant (owner's design, 2026-12-03) and the final boss ----------------
// Giant: huge heavy wrestler, short white hair, grey goatee, black trunks with hanging straps,
// dark wraps on the upper arms and forearms, bare chest and legs. Our own drawing from the owner's picture.
const GIANT_BUILD = { thigh: 18, shin: 17, hipH: 36, chest: 30, chestH: 12, waist: 26, belly: 6, torso: 35, arm: [16, 15], limbW: 12, armW: 9, hunch: 4, head: [8, 9], headY: 3, headX: 2, bellyX: 6, bellyIn: 6, bellyUp: 3, band: 2, hand: 4.2, footW: 6 };
const giant = {
  kind: "giant", frame: BIG, colors: {
    line: LINE, eye: "#f0e6d4",
    skin: "#c88e5a", skinS: "#94603a", skinL: "#e6b07a",
    hair: "#ece6d8", hairS: "#bab2a2", beard: "#a8a094",
    pants: "#24202a", pantsS: "=line", pantsL: "#3c3644",
    wrap: "#3a3040", wrapS: "#201a24", wrapL: "#54485a",
    shoe: "=pants", shoeS: "=line",
  },
  build: GIANT_BUILD,
  idle: { sw: 18, bend: 30, w: 0 }, farIdle: { sw: -8, bend: 20 },
  legs: { thigh: "skin", shoe: "shoe" },
  top: {
    mat: "skin",
    pattern: ({ T, hipX, chestY, hipY }) => {
      for (const [x, y] of [[2, 9], [3, 9], [8, 9], [9, 9]]) T(hipX + x, chestY + y, "skinS");   // chest
      // pecs: a curved shadow under each, a lit top; ribs and a lit belly
      for (let x = -4; x <= 12; x++) { const y = 10 + Math.round(((x - 4) * (x - 4)) / 24); T(hipX + x, chestY + y, "skinS"); if (x > -2 && x < 10) T(hipX + x, chestY + y + 1, "skinS"); }
      for (const [x, y] of [[2, 5], [3, 5], [4, 5], [3, 6], [8, 5], [9, 5], [-2, 6], [-1, 5]]) T(hipX + x, chestY + y, "skinL");
      for (const y of [14, 17, 20]) { T(hipX - 6, chestY + y, "skinS"); T(hipX - 5, chestY + y, "skinS"); T(hipX - 7, chestY + y - 1, "skinL"); }
      for (const [x, y] of [[8, 16], [9, 16], [10, 17], [9, 21], [10, 21]]) T(hipX + x, chestY + y, "skinL");
      for (let y = chestY + 11; y < hipY - 2; y += 2) T(hipX + 5, y, "skinS");                  // belly line
      T(hipX + 5, hipY - 6, "skinS"); T(hipX - 4, chestY + 4, "skinL"); T(hipX + 1, chestY + 3, "skinL");
    },
    after: ({ P, dot, px, idx, hipX, hipY, b, pose }) => {
      // black trunks, with straps hanging down the thighs
      const w = b.waist / 2;
      P(poly([[hipX - w, hipY - 5], [hipX + w, hipY - 5], [hipX + w - 2, hipY + 4], [hipX + 3, hipY + 9], [hipX - 5, hipY + 9], [hipX - w + 2, hipY + 4]]), "pants");
      for (let x = Math.round(hipX - w); x <= hipX + w; x++) dot(x, hipY - 5, "pantsL");
      if (!pose.rot) for (const ox of [-8, -3, 6, 11]) for (let y = hipY + 6; y <= hipY + 15; y++) if (px.get(hipX + ox, y)) dot(hipX + ox, y, "pants");
    },
  },
  arms: { skin: "skin", wrap: "wrap", bands: [["upper", 0.45, 0.95], ["fore", 0.3, 0.55], ["fore", 0.72, 0.92]] },
  head: (h) => {
    humanHead({ hair: "hair", style: "short", beard: "beard" })(h);
    // a fuller goatee and heavy brow at this size
    for (const [x, y] of [[2, 4], [3, 5], [4, 5], [5, 5], [6, 4], [3, 6], [4, 6], [5, 6], [4, 7], [1, 3], [6, 3]]) h.S(x, y, "beard");
    h.S(4, 4, "skinS"); h.S(5, 3, "line"); h.S(4, 3, "line");
    for (const x of [2, 3, 4, 5]) h.S(x, -3, "skinS");
    h.S(3, -1, "eye"); h.S(4, -1, "line"); h.S(9, 1, "skinS");
  },
  extra: ["grab0", "grab1", "throw0", "throw1"], anim: ["grab", "throw"],
};

// Final boss: the rat crossed with the giant. Huge furry rat body on the giant's frame, rat head (torn ear,
// glowing red eye, steel jaw bolt), the giant's black trunks and arm wraps, a waistcoat with a watch chain,
// a cigar and a bowler hat (owner, 2026-12-03).
// the boss's walking cane: long black shaft, gold knob, steel tip (gives the long sweep the original's boss has)
const cane = {
  drops: true,
  draw: ({ gx, gy, wd, P, dot }) => {
    const [dx, dy] = wd;
    P(limb(gx - dx * 4, gy - dy * 4, gx + dx * 30, gy + dy * 30, 2.4, 2), "pants");
    P(ellipse(gx - dx * 5, gy - dy * 5, 2.6, 2.6), "gold");
    dot(gx - dx * 6 - 1, gy - dy * 6 - 1, "smoke");
    for (const t of [29, 30, 31]) dot(gx + dx * t, gy + dy * t, "steel");
  },
};
const boss = {
  kind: "overlord", frame: BIG, colors: {
    line: LINE,
    skin: "#c8985a", skinS: "#8a6436", skinL: "#ecc88e",
    pink: "#ea9a94", pinkS: "#b0625e",
    vest: "#7a2a4a", vestS: "#4e1a30", gold: "#f0c040",
    pants: "#24202a", pantsS: "=line", hat: "=pants",
    wrap: "#3a3040", wrapS: "=pants",
    glow: "#ff4030", cigar: "#7a4a2a", smoke: "#d8d4cc", steel: "#9aa4b4",
  },
  build: { ...GIANT_BUILD, head: [9, 8], headY: 2 },
  idle: { sw: 30, bend: 24, w: 168 }, farIdle: { sw: -8, bend: 20 },
  weapon: cane,
  legs: { thigh: "skin", shoe: "pink" },
  tail: ({ P, dot, hipX, hipY }) => {
    const pts = [[hipX - 8, hipY - 1], [hipX - 18, hipY + 4], [hipX - 25, hipY + 14], [hipX - 28, hipY + 24], [hipX - 36, hipY + 28]];
    for (let i = 0; i + 1 < pts.length; i++) P(limb(...pts[i], ...pts[i + 1], 5 - i, 4.4 - i), "pink");
    for (const [x, y] of pts.slice(1, 4)) dot(x, y, "pinkS");
  },
  top: {
    mat: "vest",
    pattern: ({ T, hipX, chestY, hipY, P, U, half, b, pose }) => {
      // open waistcoat over a furry belly
      P(ellipse(...U(hipX + 7, hipY - 12), 9, 13), "skin");
      P(limb(...U(hipX + 5, chestY - 1), ...U(hipX + 1, chestY + 6), 4, 3), "skin");
      for (const y of [chestY + 8, chestY + 14, chestY + 20]) T(hipX - 1, y, "gold");
      // watch chain across the belly
      const sag = 4 + phase(pose.name, 3) - 1;
      for (let i = 0; i <= 10; i++) T(hipX + i, chestY + 21 + Math.sin(i / 10 * Math.PI) * sag, "gold");
      T(hipX + 5, chestY + 22 + sag, "gold"); T(hipX + 5, chestY + 23 + sag, "steel");
    },
    after: ({ P, dot, hipX, hipY, b }) => {
      const w = b.waist / 2;
      P(poly([[hipX - w, hipY - 4], [hipX + w, hipY - 4], [hipX + w - 2, hipY + 4], [hipX + 3, hipY + 9], [hipX - 5, hipY + 9], [hipX - w + 2, hipY + 4]]), "pants");
    },
  },
  arms: { skin: "skin", wrap: "wrap", bands: [["upper", 0.5, 0.95], ["fore", 0.35, 0.85]], handColor: "pink" },
  head: ({ P, S, dark, px, idx, hcx, hcy, pose, dot }) => {
    P(rect(hcx - 5, hcy + 4, 10, 6), "skin");
    // ears stick out from under the hat: far one behind, near one torn
    dark(ellipse(hcx - 9, hcy - 6, 5, 5.4), "skin"); S(-9, -6, "pinkS");
    const ear = ellipse(hcx - 4, hcy - 8, 5.4, 5.8);
    for (const [x, y] of [[-8, -12], [-7, -13], [-8, -11], [-9, -10]]) ear.delete(`${hcx + x},${hcy + y}`);
    P(ear, "skin");
    px.paint(ellipse(hcx - 4, hcy - 8, 3.2, 3.8), idx("pink"), idx("pinkS"), idx("pink"));
    P(ellipse(hcx, hcy, 9, 8), "skin");
    // long snout, pink nose
    P(poly([[hcx + 3, hcy - 3], [hcx + 11, hcy - 2], [hcx + 20, hcy + 1], [hcx + 20, hcy + 5], [hcx + 9, hcy + 7], [hcx + 1, hcy + 7]]), "skin");
    for (let x = 4; x <= 18; x++) S(x, 6, "skinL");
    for (const [x, y] of [[20, 1], [21, 1], [21, 2], [20, 2], [22, 2], [21, 3]]) S(x, y, "pink");
    for (let x = 7; x <= 18; x++) S(x, 4, x > 16 ? "skinS" : "line");
    S(3, 4, "steel"); S(3, 5, "steel"); S(4, 4, "line");             // jaw bolt
    // eye: dark socket, glowing red (shut when dazed), heavy brow
    for (const [x, y] of [[5, -3], [8, -3], [6, -2], [7, -2]]) S(x, y, "line");
    S(6, -3, pose.dazed ? "line" : "glow"); S(7, -3, pose.dazed ? "line" : "glow");
    for (let x = 4; x <= 9; x++) S(x, -5, "skinS");
    for (const [x, y] of [[14, 2], [15, 1], [16, 0], [14, 3]]) S(x, y, "skinS");  // whisker dots
    // cigar from the corner of the mouth, glowing tip, a curl of smoke
    P(limb(hcx + 14, hcy + 5, hcx + 23, hcy + 3, 2.4, 2.2), "cigar");
    const f = phase(pose.name, 4);
    S(24, 3, "glow"); S(24, 2, f % 2 ? "gold" : "glow"); S(23, 2, "line"); S(22, 3, "gold");
    if (!pose.rot) for (const [x, y] of [[24, 0], [25, -2], [24, -4], [25, -6], [26, -7], [27, -9]]) S(x + Math.round(Math.sin((y + f * 2) / 2)), y - f, "smoke");
    // bowler hat: round black crown, curled brim, plum band, a shine
    const crown = ellipse(hcx - 1, hcy - 9, 7.5, 6.5);
    P(new Set([...crown].filter((k) => +k.split(",")[1] <= hcy - 6)), "hat");
    P(rect(hcx - 11, hcy - 6, 21, 2), "hat");
    S(-11, -7, "hat"); S(9, -7, "hat");
    for (let x = -7; x <= 5; x++) S(x, -7, "vest");
    S(-4, -13, "smoke"); S(-3, -14, "smoke");
  },
  extra: ["grab0", "grab1", "throw0", "throw1", "cast0", "cast1"], anim: ["grab", "throw", "cast"],
};

export const CAST = { dog, giant, boss, gulper, stalker, skitter: { ...skitterSpec, custom: drawSkitter }, spore, ...LOCALS };
export const PROP_PALETTE = ["#1c1018", "#b8c2ce", "#6a7488", "#f0ece0", "#d43a2a", "#f4c632"];

// Every frame for one cast member: the shared poses plus its extras.
export function drawCast(id) {
  const spec = CAST[id], frames = {};
  let names;
  const poses = [...POSES, ...TWEENS, ...(spec.extra || []).map((n) => ({ name: n, ...EXTRA[n] }))];
  const table = Object.fromEntries(poses.map((p) => [p.name, p]));
  const idle = spec.idle || { sw: 20, bend: 40, w: 40 }, opts = { robot: !!spec.robot, farIdle: spec.farIdle || { sw: -8, bend: 10 } };
  spec.smearFrom = (n) => resolvePose(table, n, idle, opts);
  for (const p0 of poses) {
    const pose = resolvePose(table, p0.name, idle, opts);
    const r = spec.custom ? spec.custom(pose) : draw(spec, pose);
    names = r.names; frames[pose.name] = { px: r.px, ground: !pose.air || pose.place === "ground" };
  }
  return { kind: spec.kind, group: spec.group, frame: spec.frame, palette: names.map((n) => spec.colors[n]), frames, anim: spec.anim || [] };
}

// The boss's summoning orb: a glowing spore pod that lands and becomes a spore knight. 4 frames, 16x16.
export const ORB_PALETTE = ["#1c1018", "#be3030", "#821c24", "#e86450", "#82f0be", "#f6ecd6"];
export function drawOrb() {
  const out = [];
  for (let t = 0; t < 4; t++) {
    const px = new Pix(16, 16);
    px.paint(ellipse(8, 8, 5.5, 5.5), 2, 3, 4);
    const a = (t * Math.PI) / 2;
    for (const k of [0, 1, 2]) { const b = a + (k * 2 * Math.PI) / 3; px.set(8 + Math.cos(b) * 3, 8 + Math.sin(b) * 3, 6); }
    px.set(8, 8, 5); px.set(7, 7, t % 2 ? 5 : 6);
    px.outline(1);
    out.push(px);
  }
  return out;
}

// The thrower's pizza pan in flight: four turns of a spinning disc (16x16 frames, centre 8,8).
export function drawPan() {
  const out = [];
  for (let t = 0; t < 4; t++) {
    const px = new Pix(16, 16), rx = [6, 4, 1.5, 4][t];
    px.paint(ellipse(8, 8, rx, 6), 2, 3, 4);
    if (rx > 2) { px.paint(ellipse(8, 8, Math.max(1, rx - 2), 4), 5, 5, 6); px.set(8 + (t === 1 ? 1 : -1), 7, 6); }
    px.outline(1);
    out.push(px);
  }
  return out;
}
