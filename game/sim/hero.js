// Heroes: making one, and moving it one frame (walk, run, jump, dash).
// Plain JSON state; numbers come from tuning.hero. Frames are 1/60 s, speeds px per frame.
//
// Space: x grows to the right, depth (z) grows toward the viewer (down the screen), height (y) grows up.
// "up" on the stick walks into the screen (depth goes down).

import { tuning } from "../tuning.js";
import { stepReaction } from "./combat.js";
import { fullHealth, stepDeath } from "./run.js";
import { stepMagicButton } from "./magic.js";
import { stepRiderBusy, startBeastAttack } from "./mount.js";
import { startAttack, stepAttack, startAirAttack, stepAirAttack, stepDashHit, startBackAttack, stepBackAttack } from "./moves.js";

export const ROLES = ["amazon", "fighter", "dwarf"];

export function createHero({ id, role, x = 0, z = 0, facing = 1, life = tuning.score.lifeOption.default }) {
  if (!ROLES.includes(role)) throw new Error(`Unknown hero role: ${role}`);
  return {
    id, kind: "hero", role,
    x, z, y: 0, gy: 0,           // ground point, height above the floor under it, that floor's height (terrain.js)
    vx: 0, vz: 0, vy: 0,
    facing,                      // 1 right, -1 left
    state: "stand",              // stand, walk, run, jump, dash, bounce, attack, back, sleep (camp), or a hit reaction (combat.js)
    t: 0,                        // frames in this state
    body: tuning.hero.body[role].slice(), // [centre in front, centre up, half width, half height]
    guard: 0,                    // frames still unhittable after getting up
    life,                        // the Life option: bars per life (3, 4 or 5)
    health: fullHealth(life),
    lives: tuning.score.startLives,
    continues: tuning.score.continues,
    deaths: 0,                   // lives lost, for the strength rating
    score: 0,
    pots: 0,
    magicLevel: null,            // the level being chosen while magic is held
    magicHeld: 0, lastSpell: 0,
    invincible: 0,               // frames left of the respawn blink
    move: null,                  // the attack being played (moves.js)
    combo: { count: 0, lastHitFrame: -1000, targetId: null, alt: false },
    heldBy: null, lastHitBy: null, gone: false,
    runJump: false,              // this jump started from a run
    tap: { dir: 0, frame: -1000 }, // last sideways press, for the double tap
    held: { dirX: 0, attack: false, jump: false, magic: false },
  };
}

const NO_INPUT = { left: false, right: false, up: false, down: false, attack: false, jump: false, magic: false, back: false };

function setState(h, state) { h.state = state; h.t = 0; }

// One frame for one hero. `input` is { left, right, up, down, attack, jump, magic } (held this frame),
// plus `back` if the reader already found the back attack (attack and jump together).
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
  // Back attack: attack and jump both down, one of them new this frame (same as game/input.js).
  pressed.back = inp.back || (inp.attack && inp.jump && (pressed.attack || pressed.jump));

  // Double tap: a new press in the same direction within the window starts a run.
  let doubleTap = false;
  if (dirX !== 0 && dirX !== h.held.dirX) {
    if (h.tap.dir === dirX && frame - h.tap.frame <= T.runTapWindow) doubleTap = true;
    h.tap = { dir: dirX, frame };
  }

  // Asleep at the camp (thief.js): any button or push wakes this hero.
  if (h.state === "sleep") {
    if (pressed.attack || pressed.jump || pressed.magic || (dirX && dirX !== h.held.dirX) || dirZ) setState(h, "stand");
    h.held = { dirX, attack: inp.attack, jump: inp.jump, magic: inp.magic };
    return h;
  }
  if (h.invincible > 0) h.invincible--;
  if (stepDeath(world, h)) {
    h.held = { dirX, attack: inp.attack, jump: inp.jump, magic: inp.magic };
    return h;
  }
  if (stepRiderBusy(world, h)) { h.held = { dirX, attack: inp.attack, jump: inp.jump, magic: inp.magic }; return h; }
  const busy = stepReaction(world, h);

  if (!busy) stepMagicButton(world, h, inp.magic, pressed.magic);
  if (h.state === "cast") { h.held = { dirX, attack: inp.attack, jump: inp.jump, magic: inp.magic }; return h; }
  if (!busy && h.state === "attack") stepAttack(world, h, pressed, dirX);
  if (!busy && h.state === "back" && stepBackAttack(world, h)) setState(h, dirX || dirZ ? "walk" : "stand");

  const grounded = !busy && h.y <= 0 && (h.state === "stand" || h.state === "walk" || h.state === "run");
  if (grounded) {
    if (doubleTap) { h.facing = dirX; if (h.state !== "run") setState(h, "run"); }
    if (h.state === "run" && dirX !== h.facing) setState(h, dirX || dirZ ? "walk" : "stand");

    if (h.riding && pressed.attack) {
      if (dirX) h.facing = dirX;
      startBeastAttack(world, h);
    } else if (pressed.back && !h.riding) {
      if (dirX) h.facing = dirX;
      startBackAttack(world, h);
    } else if (pressed.jump) {
      const fromRun = h.state === "run";
      h.runJump = fromRun;
      h.vy = h.riding ? tuning.mount.riddenJumpLaunch : (fromRun ? T.runJumpLaunch : T.jumpLaunch)[h.role];
      h.vx = fromRun ? h.facing * T.run[h.role] : dirX * T.airSteer;
      h.vz = dirZ * T.walkDepth;
      setState(h, "jump");
    } else if (pressed.attack && h.state === "run" && !h.riding) {
      setState(h, "dash"); h.dashHit = null;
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
    if (pressed.attack && !h.riding) startAirAttack(world, h);
    if (!h.runJump && h.t > 0) h.vx = dirX * T.airSteer; // steer a standing jump while holding a direction
    h.x += h.vx; h.z += h.vz; h.y += h.vy;
    h.vy = Math.max(h.vy - T.gravity, -T.maxFall);
    if (h.move) stepAirAttack(world, h, inp.attack);
    if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = 0; h.vz = 0; h.runJump = false; h.move = null; setState(h, dirX || dirZ ? "walk" : "stand"); }
    else h.t++;
  } else if (h.state === "dash") {
    // A short hop that keeps run speed for dashFrames, then back on the ground. A hit bounces the hero back.
    const n = T.dashFrames, k = h.t + 1;
    h.vx = h.facing * T.run[h.role]; h.vz = 0;
    h.x += h.vx;
    const arc = (j) => (j >= n || j <= 0 ? 0 : (4 * T.dashHop[h.role] * j * (n - j)) / (n * n));
    h.y += arc(k) - arc(k - 1); // by change, so a dash off an edge keeps the drop (terrain.js)
    if (k >= n && h.y < 0.001) h.y = 0;
    if (stepDashHit(world, h)) {
      h.dashHit = null;
      h.vx = -h.facing * T.run[h.role] * T.dashBounce.backOfRun;
      h.vy = T.dashBounce.up;
      setState(h, "bounce");
    } else if (k >= n) { h.vx = 0; h.dashHit = null; setState(h, dirX || dirZ ? "walk" : "stand"); }
    else h.t = k;
  } else if (h.state === "bounce") {
    h.x += h.vx; h.y += h.vy;
    h.vy = Math.max(h.vy - T.gravity, -T.maxFall);
    if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = 0; setState(h, dirX || dirZ ? "walk" : "stand"); }
    else h.t++;
  } else if (!busy && h.state !== "attack" && h.state !== "back") {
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
