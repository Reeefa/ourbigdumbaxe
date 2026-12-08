// The plain bot the stage play-throughs use (not a test file itself).
import { continueHero } from "../game/sim/run.js";
import { beaten } from "../game/sim/combat.js";
import { groundAt, feet } from "../game/sim/terrain.js";
import { tuning } from "../game/tuning.js";

const fighting = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.calm && !beaten(a) && !a.gone);

// A plain bot: pick the nearest enemy still fighting, line up in depth, stand about 30 px off it, swing.
export function bot(w, h, i) {
  return w.terrain ? onTerrain(w, h, plain(w, h, i), i) : plain(w, h, i);
}

// Terrain sense for the bot: steer round pits and water to a lane with ground ahead (a bridge), and jump
// up onto high ground it walks into.
function onTerrain(w, h, inp, i) {
  // Never step up or down in depth into a hole.
  const dz = inp.down ? 1 : inp.up ? -1 : 0;
  if (dz && h.y <= 0 && groundAt(w.terrain, h.x, h.z + dz * 6).hole) inp = { ...inp, up: false, down: false };
  const dir = inp.right ? 1 : inp.left ? -1 : 0;
  if (!dir || h.y > 0) return inp;
  const ahead = (z, d = 28) => groundAt(w.terrain, h.x + dir * d, z);
  const g = ahead(h.z);
  if (g.hole) {
    let best = null;
    for (let z = w.bounds.zMin + 2; z <= w.bounds.zMax - 2; z += 2) {
      if (ahead(z).hole || ahead(z, 60).hole) continue;
      if (best === null || Math.abs(z - h.z) < Math.abs(best - h.z)) best = z;
    }
    const out = { ...inp, up: false, down: false };
    if (best !== null) { out.up = best < h.z; out.down = best > h.z; if (Math.abs(best - h.z) > 2) { out.right = out.left = false; } }
    return out;
  }
  if (g.wall) return { ...inp, up: h.z > w.bounds.zMin + 30 ? false : true, down: h.z > w.bounds.zMin + 30 };
  if (g.h > feet(h) + tuning.terrain.stepUp && !g.walkUp) {
    // Riding (a beast can't jump that high): steer to a lane with stairs or no face ahead.
    if (h.riding) {
      let best = null;
      for (let z = w.bounds.zMin + 2; z <= w.bounds.zMax - 2; z += 2) {
        const here = groundAt(w.terrain, h.x, z), q = ahead(z, 4);
        if (here.hole || here.wall || (here.h > feet(h) && !here.walkUp)) continue;
        const top = Math.max(feet(h), here.h);
        if (q.hole || q.wall || (q.h > top && !q.walkUp)) continue;
        if (best === null || Math.abs(z - h.z) < Math.abs(best - h.z)) best = z;
      }
      if (best !== null) return { ...inp, up: best < h.z, down: best > h.z, [dir > 0 ? "right" : "left"]: Math.abs(best - h.z) <= 2 };
    }
    if (i % 2 === 0) return { ...inp, jump: true };
  }
  return inp;
}

function plain(w, h, i) {
  if (h.state === "out") { continueHero(w, h); return {}; }
  const list = fighting(w).filter((e) => !["knocked", "thrown", "down", "dazed", "getup"].includes(e.state));
  if (!list.length) return { right: true };
  let t = list[0];
  for (const e of list) if (Math.abs(e.x - h.x) + Math.abs(e.z - h.z) < Math.abs(t.x - h.x) + Math.abs(t.z - h.z)) t = e;
  const dx = t.x - h.x, dz = t.z - h.z, adx = Math.abs(dx);
  // Right on top of it: turn to the open side of the screen (pinned in a corner, swinging at the wall loses).
  const mid = (w.bounds.xMin + w.bounds.xMax) / 2, side = adx < 4 ? (h.x > mid ? -1 : 1) : dx >= 0 ? 1 : -1;
  const inp = {};
  // Far off, come in on a lane beside it (out of a thrower's line); close, line up.
  const lane = adx > 60 ? (t.z > 36 ? t.z - 14 : t.z + 14) : t.z, dl = lane - h.z;
  if (Math.abs(dl) >= 4) inp[dl > 0 ? "down" : "up"] = true;
  const toward = side > 0 ? "right" : "left", away = side > 0 ? "left" : "right";
  // On another level (terrain): go to it, down off the edge or jumping up, rather than swinging at air.
  if (w.terrain && t.y <= 0 && Math.abs((t.gy ?? 0) - (h.gy ?? 0)) > tuning.terrain.stepUp) {
    const go = { [toward]: adx > 1 };
    if (Math.abs(dz) >= 1) go[dz > 0 ? "down" : "up"] = true;
    if ((t.gy ?? 0) > (h.gy ?? 0) && adx < 40 && i % 2 === 0) go.jump = true;
    return go;
  }
  if (adx > 34) inp[toward] = true;
  else if (adx < 18 && Math.abs(h.x - (side > 0 ? w.bounds.xMin : w.bounds.xMax)) > 4) inp[away] = true; // step back to swing room
  else if (adx < 18 && i % 30 === 0) { inp.jump = true; inp[toward] = true; } // no room: jump over it, out of the corner
  else if (Math.abs(dz) < 8 && i % 2 === 0) { inp.attack = true; inp[toward] = true; } // swing (pressing toward faces it)
  return inp;
}

