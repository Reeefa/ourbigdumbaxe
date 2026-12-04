// Controls: gamepad first, then keyboard and touch, for one, two or three players.
//
// The game reads input once per frame (60 a second). Each player's frame is plain JSON:
//   { x, y, held, pressed, released, run, back }
//   x: -1 left, 0, 1 right.  y: -1 up (away), 0, 1 down (toward you). Digital, 8 ways.
//   held / pressed / released: { attack, jump, magic, start, left, right, up, down }
//     pressed = went down this frame, released = came up this frame.
//   run: -1 or 1 while running that way, else 0. A run starts when left or right is tapped twice,
//     the second tap within tuning.hero.runTapWindow frames, and lasts while that way is held.
//   back: true on the frame attack and jump are both down and one of them just went down
//     (the back attack). That frame's attack and jump presses are cleared so only the back
//     attack happens.
// Magic levels (hold to choose) are the rules' job: they read held.magic and released.magic.
//
// The top half is plain logic with no browser (tests use it). createInput() at the bottom
// wires up the real gamepads, keys and touch buttons.

import tuning from "./tuning.js";

export const BUTTONS = ["attack", "jump", "magic", "start"];
export const DIRS = ["left", "right", "up", "down"];
const ALL = [...BUTTONS, ...DIRS];

// The three action buttons sit left, middle, right (on a pad: X, A, B; on keys: J, K, L).
// Six layouts, like the original's options. Layout 0 is the original's default: magic, attack, jump.
export const LAYOUTS = [
  ["magic", "attack", "jump"],
  ["magic", "jump", "attack"],
  ["attack", "magic", "jump"],
  ["attack", "jump", "magic"],
  ["jump", "magic", "attack"],
  ["jump", "attack", "magic"],
];

export const emptyRaw = () => Object.fromEntries(ALL.map((k) => [k, false]));

// Several devices can drive one player; any of them holding a button counts.
export function mergeRaw(...raws) {
  const out = emptyRaw();
  for (const r of raws) if (r) for (const k of ALL) if (r[k]) out[k] = true;
  return out;
}

// Turns one player's raw buttons, frame after frame, into game frames.
export function createReader({ runTapWindow = tuning.hero.runTapWindow } = {}) {
  let prev = emptyRaw(), frame = 0, lastTap = { dir: 0, frame: -Infinity }, run = 0;
  return {
    step(raw) {
      frame++;
      const held = {}, pressed = {}, released = {};
      for (const k of ALL) {
        held[k] = !!raw[k];
        pressed[k] = held[k] && !prev[k];
        released[k] = !held[k] && prev[k];
      }
      // Both ways at once cancel out.
      const x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const y = (held.down ? 1 : 0) - (held.up ? 1 : 0);

      // Run: a running hero keeps running while that way is held.
      if (run && x !== run) run = 0;
      const tap = pressed.right && x === 1 ? 1 : pressed.left && x === -1 ? -1 : 0;
      if (tap) {
        if (!run && lastTap.dir === tap && frame - lastTap.frame <= runTapWindow) {
          run = tap; lastTap = { dir: 0, frame: -Infinity };
        } else lastTap = { dir: tap, frame };
      }

      const back = held.attack && held.jump && (pressed.attack || pressed.jump);
      if (back) pressed.attack = pressed.jump = false;

      prev = held;
      return { x, y, held, pressed, released, run, back };
    },
    reset() { prev = emptyRaw(); lastTap = { dir: 0, frame: -Infinity }; run = 0; },
  };
}

// Who plays with what. Gamepads go to players first, in the order they were plugged in.
// Players without a pad share the keyboard: one player gets both key sets, two players get one
// each. Touch buttons go to the first player without a pad (player 1 if everyone has one).
// Returns, per player: { pad: index or null, keys: ["a"] | ["b"] | ["a","b"] | [], touch }.
export function assignDevices(players, padCount) {
  const seats = Array.from({ length: players }, (_, i) => ({ pad: i < padCount ? i : null, keys: [], touch: false }));
  const free = seats.filter((s) => s.pad === null);
  if (free.length === 1) free[0].keys = ["a", "b"];
  if (free.length >= 2) { free[0].keys = ["a"]; free[1].keys = ["b"]; }
  (free[0] ?? seats[0]).touch = true;
  return seats;
}

// Up to three players (owner, 2026-12-03). The keyboard has two sets, so a third player needs a pad.
export const MAX_PLAYERS = 3;
export const maxPlayers = (padCount) => Math.min(MAX_PLAYERS, padCount + Object.keys(KEYS).length);
// Every seat has something to play with.
export const seatsFilled = (players, padCount) => assignDevices(players, padCount).every((s) => s.pad !== null || s.keys.length > 0);

// Keyboard sets, by KeyboardEvent.code. Action keys are the three slots, left to right.
export const KEYS = {
  a: { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"],
       slots: [["KeyJ"], ["KeyK"], ["KeyL"]], start: ["Enter"] },
  b: { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"],
       slots: [["Comma", "Numpad1"], ["Period", "Numpad2"], ["Slash", "Numpad3"]],
       start: ["ShiftRight", "NumpadEnter"] },
};

export function keysToRaw(down, set, layout = 0) {
  const raw = emptyRaw(), has = (codes) => codes.some((c) => down.has(c));
  for (const d of DIRS) raw[d] = has(set[d]);
  set.slots.forEach((codes, i) => { if (has(codes)) raw[LAYOUTS[layout][i]] = true; });
  raw.start = has(set.start);
  return raw;
}

// Standard gamepad mapping: 0 A (bottom), 1 B (right), 2 X (left), 3 Y (top), 9 start, 12-15 d-pad.
// Slots left/middle/right = X, A, B, like a 3-button pad's A, B, C. Y doubles the left slot.
const PAD_SLOTS = [[2, 3], [0], [1]];
export function padToRaw(pad, layout = 0, deadZone = 0.5) {
  const raw = emptyRaw();
  if (!pad) return raw;
  const btn = (i) => !!pad.buttons?.[i]?.pressed;
  const ax = pad.axes?.[0] ?? 0, ay = pad.axes?.[1] ?? 0;
  raw.left = btn(14) || ax <= -deadZone;
  raw.right = btn(15) || ax >= deadZone;
  raw.up = btn(12) || ay <= -deadZone;
  raw.down = btn(13) || ay >= deadZone;
  PAD_SLOTS.forEach((idx, i) => { if (idx.some(btn)) raw[LAYOUTS[layout][i]] = true; });
  raw.start = btn(9);
  return raw;
}

// Touch pad: which way a finger at (dx, dy) from the pad's centre points, in 8 ways.
export function touchDir(dx, dy, deadRadius) {
  const raw = { left: false, right: false, up: false, down: false };
  if (Math.hypot(dx, dy) < deadRadius) return raw;
  const sector = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8; // 0 right, 2 down
  raw.right = sector === 7 || sector === 0 || sector === 1;
  raw.down = sector >= 1 && sector <= 3;
  raw.left = sector >= 3 && sector <= 5;
  raw.up = sector >= 5 && sector <= 7;
  return raw;
}

// ---------- in the browser ----------

// createInput({ players: 1 | 2 | 3, layout, root })
//   poll()      -> one frame per player; call once per game frame.
//   devices()   -> what each player is using (for the menus' "Player 2: keyboard" line).
//   padCount()  -> gamepads plugged in now (the menus offer three players when one is there).
//   setPlayers(n), setLayout(i), showTouch(true | false | null for automatic), destroy()
export function createInput({ players = 1, layout = 0, root = document.body } = {}) {
  const ui = tuning.ui ?? {};
  const deadZone = ui.stickDeadZone ?? 0.5;
  const down = new Set();
  let readers = [], seats = [], padCount = 0, touchRaw = emptyRaw(), touchEl = null;
  let touchOn = null; // the player's own choice: true, false, or null to follow the device in use

  const padsNow = () => [...(navigator.getGamepads?.() ?? [])].filter((p) => p && p.connected);
  function reassign() {
    padCount = padsNow().length;
    seats = assignDevices(players, padCount);
    while (readers.length < players) readers.push(createReader());
    readers.length = players;
  }

  const gameKeys = new Set(Object.values(KEYS).flatMap((s) => [...DIRS.flatMap((d) => s[d]), ...s.slots.flat(), ...s.start]));
  const onKey = (e) => {
    if (e.target.closest?.("input, textarea, select")) return;
    if (e.type === "keydown") { down.add(e.code); autoTouch(false); }
    else down.delete(e.code);
    if (gameKeys.has(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault();
  };
  const onBlur = () => { down.clear(); touchRaw = emptyRaw(); };
  const onPad = () => reassign();
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKey);
  addEventListener("blur", onBlur);
  addEventListener("gamepadconnected", onPad);
  addEventListener("gamepaddisconnected", onPad);

  // Touch buttons: a pad on the left, attack / jump / magic on the right, with a small
  // "attack and jump" button for the back attack, since two thumbs on one side is hard.
  function buildTouch() {
    touchEl = document.createElement("div");
    touchEl.className = "touch-pad";
    touchEl.hidden = true;
    touchEl.innerHTML = `
      <div class="touch-dir" aria-hidden="true"><span class="touch-knob"></span></div>
      <div class="touch-buttons">
        <button type="button" data-act="magic">Magic</button>
        <button type="button" data-act="attack">Attack</button>
        <button type="button" data-act="jump">Jump</button>
        <button type="button" data-act="back" class="touch-both">Attack + jump</button>
      </div>
      <button type="button" class="touch-start" data-act="start">Pause</button>`;
    root.append(touchEl);
    const dirEl = touchEl.querySelector(".touch-dir"), knob = touchEl.querySelector(".touch-knob");
    const fingers = new Map(); // pointerId -> "dir" | action

    function recompute() {
      const raw = emptyRaw();
      for (const [, f] of fingers) {
        if (f.kind === "dir") Object.assign(raw, touchDir(f.dx, f.dy, f.r * 0.25));
        else if (f.act === "back") raw.attack = raw.jump = true;
        else if (f.act) raw[f.act] = true;
      }
      touchRaw = raw;
      const lit = new Set([...fingers.values()].map((f) => f.act));
      for (const b of touchEl.querySelectorAll("[data-act]")) b.classList.toggle("on", lit.has(b.dataset.act));
    }
    function track(e) {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      if (f.kind === "dir") {
        const b = dirEl.getBoundingClientRect();
        f.r = b.width / 2;
        f.dx = e.clientX - (b.left + f.r); f.dy = e.clientY - (b.top + f.r);
        const k = Math.min(1, f.r * 0.6 / (Math.hypot(f.dx, f.dy) || 1));
        knob.style.transform = `translate(${f.dx * k}px, ${f.dy * k}px)`;
      } else {
        // A thumb can slide from one button to the next.
        const btn = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".touch-pad [data-act]");
        f.act = btn?.dataset.act ?? null;
      }
      recompute();
    }
    touchEl.addEventListener("pointerdown", (e) => {
      const isDir = !!e.target.closest(".touch-dir");
      const btn = e.target.closest("[data-act]");
      if (!isDir && !btn) return;
      e.preventDefault();
      try { touchEl.setPointerCapture(e.pointerId); } catch { /* still works without capture */ }
      fingers.set(e.pointerId, isDir ? { kind: "dir", dx: 0, dy: 0, r: 1 } : { kind: "btn", act: btn.dataset.act });
      track(e);
    });
    touchEl.addEventListener("pointermove", track);
    const lift = (e) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      if (f.kind === "dir") knob.style.transform = "";
      fingers.delete(e.pointerId); recompute();
    };
    touchEl.addEventListener("pointerup", lift);
    touchEl.addEventListener("pointercancel", lift);
    touchEl.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  buildTouch();

  // Touch buttons show on touch screens and hide when a key or pad is used, unless the
  // player chose (options) to always or never show them.
  function showTouch(on) { touchOn = on; touchEl.hidden = on === null ? touchEl.hidden : !on; }
  function autoTouch(on) { if (touchOn === null) touchEl.hidden = !on; }
  const firstTouch = (e) => { if (e.pointerType === "touch") autoTouch(true); };
  addEventListener("pointerdown", firstTouch, { capture: true });
  if (globalThis.matchMedia?.("(pointer: coarse)").matches) autoTouch(true);

  reassign();

  return {
    poll() {
      const pads = padsNow();
      if (pads.length !== padCount) reassign();
      return seats.map((s, i) => {
        const padRaw = s.pad !== null ? padToRaw(pads[s.pad], layout, deadZone) : null;
        // Someone picked up a pad: hide the touch buttons (unless the player chose them).
        if (padRaw && ALL.some((k) => padRaw[k])) autoTouch(false);
        const raw = mergeRaw(
          padRaw,
          ...s.keys.map((k) => keysToRaw(down, KEYS[k], layout)),
          s.touch && !touchEl.hidden ? touchRaw : null,
        );
        return readers[i].step(raw);
      });
    },
    devices() {
      return seats.map((s) => [s.pad !== null ? "gamepad" : null, s.keys.length ? "keyboard" : null, s.touch && !touchEl.hidden ? "touch" : null].filter(Boolean));
    },
    padCount: () => padsNow().length,
    setPlayers(n) { players = n; reassign(); readers.forEach((r) => r.reset()); },
    setLayout(i) { layout = i; },
    showTouch,
    destroy() {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      removeEventListener("blur", onBlur);
      removeEventListener("gamepadconnected", onPad);
      removeEventListener("gamepaddisconnected", onPad);
      removeEventListener("pointerdown", firstTouch, { capture: true });
      touchEl.remove();
    },
  };
}
