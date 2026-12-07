// The menus before a game: title, mode select, hero select, options.
// Every screen works with a gamepad, the keyboard, a mouse or a finger: up and down (or left and
// right) move, attack or start picks, jump goes back (Escape too).
//
//   const menus = openMenus({ root, input, prefs, onStart(settings) {...} });
//   menus.show("options"); menus.close();
//
// settings, ready for the game:
//   { mode: "story" | "duel", players: 1 | 2 | 3, versus, heroes: [{ id, role }...],
//     difficulty, bars, magic: "choose" | "spendAll", layout, touch }
// The top half is plain logic (tests use it); openMenus() at the bottom draws the screens.

import tuning from "../tuning.js";
import { LAYOUTS, maxPlayers } from "../input.js";
import { NAME } from "../data/name.js";
import { HEROES, heroById, magicPots } from "./roster.js";
import { STAGES, TEST_STAGE } from "../data/stages.js";
import { play, unlock, applyVolumes, playMusic } from "../sound.js";

const cap = (s) => s[0].toUpperCase() + s.slice(1);

const VOLUMES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const volumeText = (v) => (v === 0 ? "Off" : `${v * 10}%`);

export const OPTIONS = [
  { key: "difficulty", label: "Difficulty", values: tuning.score.difficulty.levels, default: tuning.score.difficulty.default, text: cap },
  { key: "bars", label: "Health bars per life", values: tuning.score.lifeOption.choices, default: tuning.score.lifeOption.default, text: String },
  { key: "magic", label: "Magic", values: ["choose", "spendAll"], default: tuning.magic.spendAllByDefault ? "spendAll" : "choose",
    text: (v) => (v === "choose" ? "Hold to choose" : "Spend all") },
  { key: "layout", label: "Buttons", values: LAYOUTS.map((_, i) => i), default: 0,
    text: (v) => cap(LAYOUTS[v].join(", ")) },
  { key: "touch", label: "Touch buttons", values: ["auto", "on", "off"], default: "auto",
    text: (v) => ({ auto: "When you touch the screen", on: "Always", off: "Never" })[v] },
  // For play testing: start the story at any stage that's laid out (the lead, owner 2026-12-05), or the
  // terrain test (stage 0, kept out of the stage list; shown by its own title, last in the list).
  { key: "start", label: "Start at stage", values: [...Object.keys(STAGES).map(Number).sort((a, b) => a - b), TEST_STAGE], default: 1,
    text: (v) => (v === TEST_STAGE ? STAGES[TEST_STAGE].title : String(v)) },
  // Volumes 0-10; they stop at the ends rather than wrapping round.
  { key: "sound", label: "Sound volume", values: VOLUMES, default: 7, text: volumeText, clamp: true },
  { key: "music", label: "Music volume", values: VOLUMES, default: 6, text: volumeText, clamp: true },
];

export const defaultOptions = () => Object.fromEntries(OPTIONS.map((o) => [o.key, o.default]));

// Saved options from an older version or a broken save fall back to the default, one by one.
export function cleanOptions(saved) {
  const out = defaultOptions();
  for (const o of OPTIONS) if (saved && o.values.includes(saved[o.key])) out[o.key] = saved[o.key];
  return out;
}

export function stepOption(options, key, dir) {
  const o = OPTIONS.find((x) => x.key === key), i = o.values.indexOf(options[key]);
  const j = o.clamp ? Math.max(0, Math.min(o.values.length - 1, i + dir)) : (i + dir + o.values.length) % o.values.length;
  return { ...options, [key]: o.values[j] };
}

export const optionText = (key, value) => OPTIONS.find((o) => o.key === key).text(value);

export const MODES = [
  { id: "story", label: "Story", about: "Fight through seven stages.", players: 1 },
  { id: "together", label: "Two players", about: "The story together, one hero each.", players: 2 },
  // Shown only when a third player has something to play with: a gamepad (the keyboard seats two).
  { id: "three", label: "Three players", about: "The story together, all three heroes.", players: 3, needsPads: 1 },
  { id: "duel", label: "Duel", about: `${tuning.mode.duelRounds} rounds in the arena, or fight each other.` },
];

export function buildSettings({ mode, versus = false, picks, options }) {
  const players = MODES.find((m) => m.id === mode)?.players ?? (versus ? 2 : 1);
  return {
    mode: mode === "duel" ? "duel" : "story",
    players,
    versus: mode === "duel" && versus,
    heroes: picks.slice(0, players).map((id) => ({ id, role: heroById(id).role })),
    ...cleanOptions(options),
  };
}

// Moves a highlight through n items, wrapping round.
export const wrap = (i, dir, n) => (i + dir + n) % n;

// Two players can't pick the same hero (research, modes.md "Picking heroes"): a picked hero is taken,
// the other player's ring steps off it, and moving skips it.
export const takenFor = (p, ready, picks) => ready.map((r, q) => (r && q !== p ? picks[q] : null)).filter(Boolean);

// The modes on offer with this many gamepads plugged in.
export const modesFor = (padCount) => MODES.filter((m) => !m.players || m.players <= maxPlayers(padCount));

const SEATS = [0, 1, 2];

export function stepHeroCursor(i, dir, taken, ids = HEROES.map((h) => h.id)) {
  for (let k = 1; k <= ids.length; k++) {
    const j = wrap(i, dir * k, ids.length);
    if (!taken.includes(ids[j])) return j;
  }
  return i;
}

// ---------- in the browser ----------

function placeholder(hero) {
  // A stand-in figure until art's pictures are on main.
  return `<svg class="hero-pic" viewBox="0 0 48 64" aria-hidden="true">
    <circle cx="24" cy="12" r="8" fill="${hero.colour}" />
    <path d="M12 26 q12 -6 24 0 l-3 18 h-18 z" fill="${hero.colour}" />
    <rect x="15" y="44" width="7" height="16" rx="2" fill="${hero.colour}" />
    <rect x="26" y="44" width="7" height="16" rx="2" fill="${hero.colour}" />
    <text x="24" y="38" text-anchor="middle" font-size="10" font-weight="700" fill="#16130f">${hero.name[0]}</text>
  </svg>`;
}
const heroPic = (hero) => `<img class="hero-pic" data-hero="${hero.id}" src="art/title/${hero.id}.png" alt="">`;

export function openMenus({ root = document.body, input, prefs, onStart, start = "title" } = {}) {
  const el = document.createElement("div");
  el.className = "menus";
  root.append(el);
  document.body.classList.add("in-menus"); // menus are tapped directly: no touch buttons over them

  let options = cleanOptions(prefs?.get("options"));
  applyVolumes(options);
  input?.setLayout(options.layout);
  input?.showTouch(options.touch === "auto" ? null : options.touch === "on");

  const state = { screen: start, focus: 0, mode: "story", versus: false, picks: [], cursor: [0, 1, 2], ready: [false, false, false], players: 1 };
  let pads = input?.padCount?.() ?? 0;
  let raf = 0, usingPad = false;

  const save = () => prefs?.set("options", options);

  const screens = {
    title: () => `
      <div class="menu-screen title-screen">
        <h1 class="game-name">${NAME}</h1>
        <div class="title-heroes">${HEROES.map(heroPic).join("")}</div>
        <div class="menu-list">
          <button data-do="play" class="primary">Play</button>
          <button data-do="options">Options</button>
        </div>
        <p class="hint">Gamepad, keyboard or touch. Two players can share the keyboard; a third needs a gamepad.</p>
        <p class="home-link"><a class="moregames" href="https://punatic.org/">More games at punatic.org</a></p>
      </div>`,
    mode: () => `
      <div class="menu-screen">
        <h2>Choose a mode</h2>
        <div class="menu-list">
          ${modesFor(pads).map((m) => `<button data-do="mode" data-mode="${m.id}"><b>${m.label}</b><span>${m.about}</span></button>`).join("")}
          <button data-do="back" class="quiet">Back</button>
        </div>
      </div>`,
    duel: () => `
      <div class="menu-screen">
        <h2>Duel</h2>
        <div class="menu-list">
          <button data-do="duel" data-versus="0"><b>Against the computer</b><span>${tuning.mode.duelRounds} rounds, one life, no magic. Your health carries on.</span></button>
          <button data-do="duel" data-versus="1"><b>Against each other</b><span>Two players, ${tuning.mode.duelHeroBars} bars each, one life, no magic.</span></button>
          <button data-do="back" class="quiet">Back</button>
        </div>
      </div>`,
    heroes: () => `
      <div class="menu-screen">
        <h2>Choose your hero${state.players > 1 ? "es" : ""}</h2>
        <div class="hero-cards">
          ${HEROES.map((h, i) => {
            const here = SEATS.filter((p) => p < state.players && state.cursor[p] === i);
            const taken = state.players > 1 && SEATS.some((p) => p < state.players && state.ready[p] && state.picks[p] === h.id);
            const tags = here.map((p) => `<span class="tag p${p + 1}${state.ready[p] ? " ready" : ""}">${state.ready[p] ? `P${p + 1} ready` : `P${p + 1}`}</span>`).join("");
            return `<button class="hero-card${here.length ? " here" : ""}${taken ? " taken" : ""}" data-do="hero" data-i="${i}">
              <span class="tags">${tags}</span>
              ${heroPic(h)}
              <b>${h.name}</b><span>${h.plays}</span><span class="pots">Magic: ${magicPots(h)} pots</span>
            </button>`;
          }).join("")}
        </div>
        <p class="hint">${state.players > 1 ? "Each player: left and right to choose, attack to pick." : "Left and right to choose, attack to pick."}</p>
        <div class="menu-list"><button data-do="back" class="quiet">Back</button></div>
      </div>`,
    options: () => `
      <div class="menu-screen">
        <h2>Options</h2>
        <div class="menu-list options">
          ${OPTIONS.map((o) => `<div class="option" data-key="${o.key}">
            <span class="option-label">${o.label}</span>
            <button data-do="step" data-key="${o.key}" data-dir="-1" aria-label="${o.label}: previous">‹</button>
            <button data-do="step" data-key="${o.key}" data-dir="1" class="option-value">${optionText(o.key, options[o.key])}</button>
            <button data-do="step" data-key="${o.key}" data-dir="1" aria-label="${o.label}: next">›</button>
          </div>`).join("")}
          <p class="hint">Buttons: left, middle, right are J K L on the keys, X A B on a pad.</p>
          <button data-do="back" class="quiet">Back</button>
        </div>
      </div>`,
  };

  // What up and down move through on each screen: options rows count as one stop each.
  const stops = () => [...el.querySelectorAll(state.screen === "options" ? ".option .option-value, .menu-list > button" : ".menu-list > button")];

  function render() {
    el.innerHTML = screens[state.screen]();
    for (const img of el.querySelectorAll("img.hero-pic")) {
      img.addEventListener("error", () => { img.outerHTML = placeholder(heroById(img.dataset.hero)); }, { once: true });
    }
    highlight();
  }
  function highlight() {
    const list = stops();
    state.focus = Math.min(state.focus, Math.max(0, list.length - 1));
    list.forEach((b, i) => b.classList.toggle("focus", i === state.focus && state.screen !== "heroes"));
    if (usingPad && state.screen !== "heroes") list[state.focus]?.focus({ preventScroll: true });
  }
  function show(screen, focus = 0) {
    state.screen = screen; state.focus = focus;
    if (screen === "heroes") {
      state.picks = []; state.ready = [false, false, false];
      state.cursor = SEATS.map((p) => Math.min(p, HEROES.length - 1));
      input?.setPlayers(state.players);
    } else input?.setPlayers(1);
    render();
  }

  function back() {
    if (state.screen !== "title") play("back");
    const modeAt = (id) => Math.max(0, modesFor(pads).findIndex((m) => m.id === id));
    const to = { mode: ["title", 0], duel: ["mode", modeAt("duel")], heroes: state.mode === "duel" ? ["duel", state.versus ? 1 : 0] : ["mode", modeAt(state.mode)], options: ["title", 1] }[state.screen];
    if (to) show(...to);
  }

  function pickHero(p, i) {
    if (p >= state.players) return;
    if (state.ready[p]) { state.ready[p] = false; render(); return; } // pick again
    if (takenFor(p, state.ready, state.picks).includes(HEROES[i].id)) { play("nope"); return; } // the other player has this hero
    state.cursor[p] = i; state.ready[p] = true; state.picks[p] = HEROES[i].id;
    play("ready");
    // Other players' rings step off the hero just picked.
    for (const o of SEATS) {
      if (o !== p && o < state.players && !state.ready[o] && state.cursor[o] === i) state.cursor[o] = stepHeroCursor(i, 1, takenFor(o, state.ready, state.picks));
    }
    render();
    if (state.ready.slice(0, state.players).every(Boolean)) {
      const settings = buildSettings({ mode: state.mode, versus: state.versus, picks: state.picks, options });
      onStart?.(settings);
    }
  }

  function act(btn) {
    if (!btn) return;
    unlock(); playMusic("title"); // the title tune once sound may start (a stand-in until the owner's)
    const d = btn.dataset;
    if (d.do !== "back" && d.do !== "hero") play(d.do === "step" ? "move" : "pick");
    if (d.do === "play") show("mode");
    if (d.do === "options") show("options");
    if (d.do === "back") back();
    if (d.do === "mode") {
      state.mode = d.mode;
      if (d.mode === "duel") return show("duel");
      state.versus = false; state.players = MODES.find((m) => m.id === d.mode).players;
      show("heroes");
    }
    if (d.do === "duel") { state.versus = d.versus === "1"; state.players = state.versus ? 2 : 1; show("heroes"); }
    if (d.do === "hero") {
      // A click or tap picks for the first player who hasn't picked yet.
      const p = SEATS.find((q) => q < state.players && !state.ready[q]) ?? 0;
      if (takenFor(p, state.ready, state.picks).includes(HEROES[+d.i].id)) { play("nope"); return; }
      pickHero(p, +d.i);
    }
    if (d.do === "step") {
      const focusKey = d.key;
      options = stepOption(options, d.key, +d.dir); save();
      if (d.key === "layout") input?.setLayout(options.layout);
      if (d.key === "touch") input?.showTouch(options.touch === "auto" ? null : options.touch === "on");
      if (d.key === "sound" || d.key === "music") applyVolumes(options);
      const keep = OPTIONS.findIndex((o) => o.key === focusKey);
      render(); state.focus = keep; highlight();
    }
  }

  el.addEventListener("click", (e) => { usingPad = false; act(e.target.closest("[data-do]")); });
  el.addEventListener("pointermove", (e) => {
    const b = e.target.closest("button"), i = stops().indexOf(b);
    if (i >= 0 && i !== state.focus) { state.focus = i; highlight(); }
  });
  const onKey = (e) => { if (e.key === "Escape" || e.key === "Backspace") { if (!e.target.closest?.("input")) { e.preventDefault(); back(); } } };
  addEventListener("keydown", onKey);

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!input) return;
    const frames = input.poll();
    // A gamepad plugged in or out changes what the mode screen offers.
    const nowPads = input.padCount?.() ?? 0;
    if (nowPads !== pads) { pads = nowPads; if (state.screen === "mode") { const keep = state.focus; render(); state.focus = Math.min(keep, stops().length - 1); highlight(); } }
    const any = (k) => frames.some((f) => f.pressed[k]);
    if (["up", "down", "left", "right", "attack", "jump", "start"].some(any)) { usingPad = true; unlock(); playMusic("title"); }

    if (state.screen === "heroes") {
      frames.forEach((f, p) => {
        if (p >= state.players) return;
        if (!state.ready[p] && (f.pressed.left || f.pressed.right)) { state.cursor[p] = stepHeroCursor(state.cursor[p], f.pressed.left ? -1 : 1, takenFor(p, state.ready, state.picks)); render(); play("move"); }
        if (f.pressed.attack || f.pressed.start) pickHero(p, state.cursor[p]);
        else if (f.pressed.jump) { if (state.ready[p]) { state.ready[p] = false; render(); } else back(); }
      });
      return;
    }
    const list = stops();
    if (any("up") || any("down")) { state.focus = wrap(state.focus, any("up") ? -1 : 1, list.length); highlight(); play("move"); }
    if (state.screen === "options" && (any("left") || any("right"))) {
      const row = list[state.focus]?.closest(".option");
      if (row) act(row.querySelector(`[data-dir="${any("left") ? -1 : 1}"]`));
    }
    if (any("attack") || any("start")) act(list[state.focus]);
    else if (any("jump")) back();
  }

  show(start);
  raf = requestAnimationFrame(frame);

  return {
    show,
    get screen() { return state.screen; },
    get options() { return { ...options }; },
    close() { cancelAnimationFrame(raf); removeEventListener("keydown", onKey); el.remove(); document.body.classList.remove("in-menus"); },
  };
}
