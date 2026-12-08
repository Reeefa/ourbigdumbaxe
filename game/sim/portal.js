// The portals (owner's story, 2026-12-06): the heroes come through one at the start of every stage, and the
// final fight at each pizza restaurant restores order and opens the next one, which they step into.
// Plain state on the world, numbers from tuning.stage.portal (ours), spots from the stage (data/stages.js
// `portal: { start: [x, z], end: [x, z] }`, else the defaults in tuning).
//
//   w.portal = { kind: "arrive" | "leave", x, z, state: "open" | "swirl" | "close", t, spit }
//   arrive: the portal opens, the heroes step out one by one (h.inPortal until then), then the usual walk-in;
//           everything else waits until they're all out. The portal closes behind them.
//   leave:  after the final fight's delay the portal opens near the stage's end; the game walks the heroes to it
//           and each steps in (h.inPortal). When they're all in, it closes and the stage is done.
// `spit` is the frame someone last came through (art plays its flare then).

import { tuning } from "../tuning.js";
import { STAGES } from "../data/stages.js";
import { startWalkIn } from "./stage.js";

const P = () => tuning.stage.portal;
const heroes = (w) => w.actors.filter((a) => a.kind === "hero");
const playing = (w) => heroes(w).filter((h) => h.state !== "out");

export function portalSpot(w, which) {
  const S = STAGES[w.stageId], own = S?.portal?.[which];
  if (own) return { x: own[0], z: own[1] };
  if (which === "start") return { x: P().start[0], z: P().start[1] };
  return { x: (S?.length ?? w.camera.length) - P().endInset, z: P().endZ };
}

// Stage start: everyone waits inside until the portal is open.
export function startArrive(w) {
  const { x, z } = portalSpot(w, "start");
  w.portal = { kind: "arrive", x, z, state: "open", t: 0, spit: -1, out: 0 };
  w.walkIn = null;
  heroes(w).forEach((h, i) => {
    if (h.state === "out") return;
    const sz = tuning.stage.startSpots[i % tuning.stage.startSpots.length][1];
    Object.assign(h, { inPortal: true, x, z: Math.min(sz, w.bounds.zMax), facing: 1 });
  });
}

// After the final fight: the next portal opens. Called by stepStage when the end delay runs out.
export function startLeave(w) {
  const { x, z } = portalSpot(w, "end");
  w.portal = { kind: "leave", x, z, state: "open", t: 0, spit: -1, walk: 0 };
}

// Is the world held for the portal (nothing but the portal and the heroes stepping out moves)?
export const portalHolds = (w) => w.portal?.kind === "arrive" && w.portal.state !== "close";

// Off a beast before stepping in: the beast stays behind, free.
function dismount(w, h) {
  if (!h.riding) return;
  const b = w.actors.find((a) => a.id === h.riding);
  h.riding = null;
  if (b) { b.riderId = null; b.state = "idle"; b.t = 0; b.move = null; }
}

// The inputs the game gives the heroes while leaving: walk to the portal, then step in.
export function leaveInputs(w, inputs) {
  const p = w.portal, R = P();
  return heroes(w).map((h, i) => {
    if (p.state !== "swirl" || h.inPortal || h.state === "out" || h.state === "dead") return {};
    const dx = p.x - h.x, dz = p.z - h.z;
    if (Math.abs(dx) <= R.reach && Math.abs(dz) <= R.reachZ) return {};
    return { right: dx > R.reach, left: dx < -R.reach, down: dz > R.reachZ, up: dz < -R.reachZ };
  });
}

// One frame of the portal. `stepOut(h)` steps a hero who has just come out (arrive), so they walk clear.
export function stepPortal(w, stepOut) {
  const p = w.portal, R = P();
  if (!p) return;
  p.t++;
  if (p.state === "open" && p.t >= R.openFrames) { p.state = "swirl"; p.t = 0; }
  if (p.kind === "arrive") {
    if (p.state === "swirl") {
      const inside = heroes(w).filter((h) => h.inPortal), due = p.t >= p.out * R.stepGap;
      if (inside.length && due) { inside[0].inPortal = false; p.out++; p.spit = w.frame; }
      else if (!inside.length && due) { p.state = "close"; p.t = 0; startWalkIn(w); }
      for (const h of heroes(w)) if (!h.inPortal && h.state !== "out") stepOut(h);
    } else if (p.state === "close" && p.t >= R.closeFrames) w.portal = null;
    return;
  }
  // leave
  if (p.state === "swirl") {
    p.walk++;
    for (const h of playing(w)) {
      if (h.inPortal) continue;
      const near = Math.abs(p.x - h.x) <= R.reach && Math.abs(p.z - h.z) <= R.reachZ;
      const free = ["stand", "walk", "run"].includes(h.state) && !(h.y > 0);
      if ((near && free) || (p.walk >= R.timeout && h.state !== "dead")) {
        dismount(w, h);
        Object.assign(h, { inPortal: true, x: p.x, z: p.z, vx: 0, vz: 0, move: null });
        p.spit = w.frame;
      }
    }
    const left = playing(w).filter((h) => !h.inPortal);
    if (!left.length || p.walk >= R.timeout * 2) { p.state = "close"; p.t = 0; }
  } else if (p.state === "close" && p.t >= R.closeFrames) {
    w.stageDone = true;
  }
}

// Clear the heroes' portal marks (next stage, continue).
export function clearPortal(w) {
  w.portal = null;
  for (const h of heroes(w)) h.inPortal = false;
}
