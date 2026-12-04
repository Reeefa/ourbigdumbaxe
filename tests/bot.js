// The plain bot the stage play-throughs use (not a test file itself).
import { continueHero } from "../game/sim/run.js";
import { beaten } from "../game/sim/combat.js";

const fighting = (w) => w.actors.filter((a) => a.kind === "enemy" && !a.calm && !beaten(a) && !a.gone);

// A plain bot: pick the nearest enemy still fighting, line up in depth, stand about 30 px off it, swing.
export function bot(w, h, i) {
  if (h.state === "out") { continueHero(w, h); return {}; }
  const list = fighting(w).filter((e) => !["knocked", "thrown", "down", "dazed", "getup"].includes(e.state));
  if (!list.length) return { right: true };
  let t = list[0];
  for (const e of list) if (Math.abs(e.x - h.x) + Math.abs(e.z - h.z) < Math.abs(t.x - h.x) + Math.abs(t.z - h.z)) t = e;
  const dx = t.x - h.x, dz = t.z - h.z, side = dx >= 0 ? 1 : -1, adx = Math.abs(dx);
  const inp = {};
  // Far off, come in on a lane beside it (out of a thrower's line); close, line up.
  const lane = adx > 60 ? (t.z > 36 ? t.z - 14 : t.z + 14) : t.z, dl = lane - h.z;
  if (Math.abs(dl) >= 4) inp[dl > 0 ? "down" : "up"] = true;
  const toward = side > 0 ? "right" : "left", away = side > 0 ? "left" : "right";
  if (adx > 34) inp[toward] = true;
  else if (adx < 18 && Math.abs(h.x - (side > 0 ? w.bounds.xMin : w.bounds.xMax)) > 4) inp[away] = true; // step back to swing room
  else if (Math.abs(dz) < 8 && i % 2 === 0) { inp.attack = true; inp[toward] = true; } // swing (pressing toward faces it)
  return inp;
}

