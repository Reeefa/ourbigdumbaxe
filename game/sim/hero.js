// Heroes: making one, and moving it one frame (walk, run, jump, dash).
// Plain JSON state; numbers come from tuning.hero. Frames are 1/60 s, speeds px per frame.
//
// Space: x grows to the right, depth (z) grows toward the viewer (down the screen), height (y) grows up.
// "up" on the stick walks into the screen (depth goes down).

import { tuning } from "../tuning.js";
import { makeHealth, stepReaction } from "./combat.js";
import { startAttack, stepAttack } from "./moves.js";

export const ROLES = ["amazon", "fighter", "dwarf"];

export function createHero({ id, role, x = 0, z = 0, facing = 1 }) {
  if (!ROLES.includes(role)) throw new Error(`Unknown hero role: ${role}`);
  return {
    id, kind: "hero", role,
    x, z, y: 0,                  // ground point and height
    vx: 0, vz: 0, vy: 0,
    facing,                      // 1 right, -1 left
    state: "stand",              // stand, walk, run, jump, dash, attack, or a hit reaction (combat.js)
    t: 0,                        // frames in this state
    body: [12, 28],              // half width, half height (guess until research has the heroes' bodies)
    health: makeHealth(tuning.score.lifeOption.default, tuning.score.healthPointsPerBar.hero),
    move: null,                  // the attack being played (moves.js)
    combo: { count: 0, lastHitFrame: -1000, targetId: null, alt: false },
    heldBy: null, lastHitBy: null, gone: false,
    runJump: false,              // this jump started from a run
    tap: { dir: 0, frame: -1000 }, // last sideways press, for the double tap
    held: { dirX: 0, attack: false, jump: false, magic: false },
  };
}

const NO_INPUT = { left: false, right: false, up: false, down: false, attack: false, jump: false, magic: false };

function setState(h, state) { h.state = state; h.t = 0; }

// One frame for one hero. `input` is { left, right, up, down, attack, jump, magic } (held this frame).
export function stepHero(world, h, input = NO_INPUT) {
  const T = tuning.hero, frame = world.frame, bounds = world.bounds;
  const inp = { ...NO_INPUT, ...input };
  const dirX = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const dirZ = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
  const pressed = {
    attack: inp.attack && !h.held.attack,
    jump: inp.jump && !h.held.jump,
    magic: inp.magic && !h.held.magic,
  };

  // Double tap: a new press in the same direction within the window starts a run.
  let doubleTap = false;
  if (dirX !== 0 && dirX !== h.held.dirX) {
    if (h.tap.dir === dirX && frame - h.tap.frame <= T.runTapWindow) doubleTap = true;
    h.tap = { dir: dirX, frame };
  }

  const busy = stepReaction(world, h);

  if (!busy && h.state === "attack") stepAttack(world, h, pressed, dirX);

  const grounded = !busy && (h.state === "stand" || h.state === "walk" || h.state === "run");
  if (grounded) {
    if (doubleTap) { h.facing = dirX; if (h.state !== "run") setState(h, "run"); }
    if (h.state === "run" && dirX !== h.facing) setState(h, dirX || dirZ ? "walk" : "stand");

    if (pressed.jump) {
      const fromRun = h.state === "run";
      h.runJump = fromRun;
      h.vy = (fromRun ? T.runJumpLaunch : T.jumpLaunch)[h.role];
      h.vx = fromRun ? h.facing * T.run[h.role] : dirX * T.airSteer;
      h.vz = dirZ * T.walkDepth;
      setState(h, "jump");
    } else if (pressed.attack && h.state === "run") {
      setState(h, "dash");
    } else if (pressed.attack) {
      if (dirX) h.facing = dirX;
      startAttack(world, h);
      stepAttack(world, h, { attack: false }, dirX);
    } else {
      if (dirX) h.facing = dirX;
      const speed = h.state === "run" ? T.run[h.role] : T.walkX;
      h.vx = h.state === "run" ? h.facing * speed : dirX * speed;
      h.vz = dirZ * T.walkDepth;
      if (h.state !== "run") {
        const next = dirX || dirZ ? "walk" : "stand";
        if (next !== h.state) setState(h, next);
      }
    }
  }

  if (h.state === "jump") {
    if (!h.runJump && h.t > 0) h.vx = dirX * T.airSteer; // steer a standing jump while holding a direction
    h.x += h.vx; h.z += h.vz; h.y += h.vy;
    h.vy = Math.max(h.vy - T.gravity, -T.maxFall);
    if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = 0; h.vz = 0; h.runJump = false; setState(h, dirX || dirZ ? "walk" : "stand"); }
    else h.t++;
  } else if (h.state === "dash") {
    // A short hop that keeps run speed for dashFrames, then back on the ground.
    const n = T.dashFrames, k = h.t + 1;
    h.vx = h.facing * T.run[h.role]; h.vz = 0;
    h.x += h.vx;
    h.y = k >= n ? 0 : (4 * T.dashHop[h.role] * k * (n - k)) / (n * n);
    if (k >= n) { h.vx = 0; setState(h, dirX || dirZ ? "walk" : "stand"); }
    else h.t = k;
  } else if (!busy && h.state !== "attack") {
    h.x += h.vx; h.z += h.vz;
    h.t++;
  }

  if (bounds) {
    h.x = Math.min(Math.max(h.x, bounds.xMin), bounds.xMax);
    h.z = Math.min(Math.max(h.z, bounds.zMin), bounds.zMax);
  }
  h.held = { dirX, attack: inp.attack, jump: inp.jump, magic: inp.magic };
  return h;
}
