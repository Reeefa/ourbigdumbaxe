// The screens over a game in play: pause, continue, and game over with the score.
// Like the menus, each works with a gamepad, the keyboard, a mouse or a finger: up and down move,
// attack or start picks, jump goes back.
//
//   const pause = openPause({ input, prefs, onResume, onQuit });        // the game stops under it
//   const ask = openContinue({ input, slot: 1, players, hero, onYes, onNo }); // one player is out
//   const end = openGameOver({ input, heroes, settings, onDone });       // everyone is out
//   each has close(); pass `input` and it reads the controls itself, or call step(frames) each frame.
//
// The top half is plain logic (tests use it); the open...() functions at the bottom draw the screens.

import tuning from "../tuning.js";
import { OPTIONS, cleanOptions, stepOption, optionText, wrap } from "./menus.js";
import { heroById } from "./roster.js";
import { strength } from "../sim/run.js";
import { play, unlock, applyVolumes } from "../sound.js";

const T = () => tuning.ui;

// Options that can change in the middle of a run: volumes and how you play, never the run's rules.
export const PAUSE_OPTIONS = ["sound", "music", "layout", "touch"];

// The strength rating is kept ×10 (500 shows as 50.0).
export const strengthText = (x10) => (Math.max(0, x10) / 10).toFixed(1);

// Grade for a strength (×10): 8 grades, from the top (research, rules.md). Index 0 is the best.
export function gradeFor(x10) {
  const { gradeAt, gradeNames } = T();
  const i = gradeAt.findIndex((min) => x10 >= min);
  const index = i < 0 ? gradeAt.length : i;
  return { index, name: gradeNames[index] };
}

// Seconds left on the continue countdown, from frames since it started (60 a second).
export const continueLeft = (frames) => Math.max(0, Math.ceil(T().continueSeconds - frames / 60));

// One player's line on the score screen.
export function scoreLine(hero, { slot = 1, heroId } = {}) {
  const pick = heroById(heroId ?? { fighter: "mike", amazon: "joe", dwarf: "cretched" }[hero.role]);
  const x10 = strength({ points: hero.score ?? 0, deaths: hero.deaths ?? 0, life: hero.life });
  return { slot, name: pick.name, colour: pick.colour, points: hero.score ?? 0, deaths: hero.deaths ?? 0, strength: strengthText(x10), grade: gradeFor(x10) };
}

export const scoreLines = (heroes, settings = {}) =>
  heroes.map((h, i) => scoreLine(h, { slot: i + 1, heroId: settings.heroes?.[i]?.id }));

// ---------- in the browser ----------

// A full-screen panel with buttons you move through. `html()` draws it; buttons with data-do call act().
// While any overlay is up, the touch buttons hide (they're tapped directly), as in the menus.
let open = 0;
const cover = (on) => { open = Math.max(0, open + (on ? 1 : -1)); document.body.classList.toggle("in-menus", open > 0); };

// `timeout` (frames): if nobody picks anything by then, it goes back (the duel's results hold 300 frames).
function panel({ root, cls, html, act, back, input, player = null, keys = true, timeout = 0 }) {
  let frames = 0;
  const el = document.createElement("div");
  el.className = `menus overlay ${cls}`;
  root.append(el);
  cover(true);
  let focus = 0, raf = 0, closed = false;
  const stops = () => [...el.querySelectorAll(".menu-list > button, .option .option-value")]; // page order
  const highlight = () => stops().forEach((b, i) => b.classList.toggle("focus", i === focus));
  const render = (keep = true) => { if (!keep) focus = 0; el.innerHTML = html(); highlight(); };
  const pick = (b) => { if (!b) return; unlock(); play(b.dataset.do === "step" ? "move" : "pick"); act(b.dataset, b); };

  el.addEventListener("click", (e) => pick(e.target.closest("[data-do]")));
  el.addEventListener("pointermove", (e) => {
    const i = stops().indexOf(e.target.closest("button"));
    if (i >= 0 && i !== focus) { focus = i; highlight(); }
  });
  const onKey = (e) => { if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); back?.(); } };
  if (keys) addEventListener("keydown", onKey); // not for a continue box: Escape would answer every one

  function step(polled = []) {
    if (closed) return;
    if (timeout && ++frames >= timeout) { back?.(); return; }
    const frames_ = polled;
    const mine = player == null ? frames_ : frames_.slice(player, player + 1);
    const any = (k) => mine.some((f) => f?.pressed?.[k]);
    const list = stops();
    if (any("up") || any("down")) { focus = wrap(focus, any("up") ? -1 : 1, list.length); highlight(); play("move"); }
    const row = list[focus]?.closest(".option");
    if (row && (any("left") || any("right"))) pick(row.querySelector(`[data-dir="${any("left") ? -1 : 1}"]`));
    if (any("attack") || any("start")) pick(list[focus]);
    else if (any("jump")) { play("back"); back?.(); }
  }
  if (input) { const loop = () => { raf = requestAnimationFrame(loop); step(input.poll()); }; raf = requestAnimationFrame(loop); }

  render(false);
  return {
    el, render, step,
    close() { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKey); el.remove(); cover(false); },
  };
}

const optionRow = (options, key) => {
  const o = OPTIONS.find((x) => x.key === key);
  return `<div class="option" data-key="${key}">
    <span class="option-label">${o.label}</span>
    <button data-do="step" data-key="${key}" data-dir="-1" aria-label="${o.label}: previous">‹</button>
    <button data-do="step" data-key="${key}" data-dir="1" class="option-value">${optionText(key, options[key])}</button>
    <button data-do="step" data-key="${key}" data-dir="1" aria-label="${o.label}: next">›</button>
  </div>`;
};

// Pause: resume, options (buttons and touch only), quit to the title.
export function openPause({ root = document.body, input, prefs, onResume, onQuit } = {}) {
  play("pause");
  let options = cleanOptions(prefs?.get("options"));
  let screen = "pause";
  const html = () => screen === "pause" ? `
      <div class="menu-screen">
        <h2>Paused</h2>
        <div class="menu-list">
          <button data-do="resume" class="primary">Resume</button>
          <button data-do="options">Options</button>
          <button data-do="quit" class="quiet">Quit to title</button>
        </div>
      </div>` : screen === "quit" ? `
      <div class="menu-screen">
        <h2>Quit to the title?</h2>
        <p class="hint">This run ends and its score is lost.</p>
        <div class="menu-list">
          <button data-do="keep" class="primary">Keep playing</button>
          <button data-do="sure">Quit</button>
        </div>
      </div>` : `
      <div class="menu-screen">
        <h2>Options</h2>
        <div class="menu-list options">
          ${PAUSE_OPTIONS.map((k) => optionRow(options, k)).join("")}
          <p class="hint">Difficulty and health bars are set before a run starts.</p>
          <button data-do="back" class="quiet">Back</button>
        </div>
      </div>`;
  const go = (s) => { screen = s; p.render(false); };
  const back = () => (screen === "pause" ? done() : go("pause"));
  const done = () => { p.close(); onResume?.(); };
  const p = panel({ root, cls: "pause", html, input, back, act(d) {
    if (d.do === "resume") done();
    if (d.do === "options") go("options");
    if (d.do === "quit") go("quit");
    if (d.do === "keep") go("pause");
    if (d.do === "sure") { p.close(); onQuit?.(); }
    if (d.do === "back") go("pause");
    if (d.do === "step") {
      options = stepOption(options, d.key, +d.dir);
      prefs?.set("options", options);
      if (d.key === "layout") input?.setLayout(options.layout);
      if (d.key === "touch") input?.showTouch(options.touch === "auto" ? null : options.touch === "on");
      if (d.key === "sound" || d.key === "music") applyVolumes(options);
      p.render();
    }
  } });
  return { ...p, get options() { return { ...options }; } };
}

// Continue? One player is out of lives. Yes spends a continue (the game calls fight's continueHero);
// no, or the countdown running out, ends that player's run. Sits over that player's part of the screen
// with two or three players (player 3 in the middle, like the HUD).
export function openContinue({ root = document.body, input, slot = 1, players = 1, hero, onYes, onNo } = {}) {
  let frames = 0, answered = false;
  const pick = heroById({ fighter: "mike", amazon: "joe", dwarf: "cretched" }[hero?.role]);
  const html = () => `
      <div class="continue-box">
        <span class="hud-tag">P${slot}</span>
        <h2>Continue?</h2>
        <div class="count" aria-live="polite">${continueLeft(frames)}</div>
        <p class="hint">${pick.name} · ${hero?.continues ?? 0} left</p>
        <div class="menu-list">
          <button data-do="yes" class="primary">Yes</button>
          <button data-do="no" class="quiet">No</button>
        </div>
      </div>`;
  const answer = (yes) => {
    if (answered) return;
    answered = true; p.close();
    (yes ? onYes : onNo)?.();
  };
  const p = panel({ root, cls: `continue p${slot}${players > 2 ? " of3" : players > 1 ? "" : " solo"}`, html, input: null, player: slot - 1, keys: players === 1, back: () => answer(false),
    act: (d) => answer(d.do === "yes") });
  let raf = 0;
  const tick = (polled) => {
    if (answered) return;
    const before = continueLeft(frames);
    frames++;
    const shown = p.el.querySelector(".count");
    if (shown) shown.textContent = continueLeft(frames);
    if (continueLeft(frames) !== before) play("tick");
    if (continueLeft(frames) <= 0) return answer(false);
    p.step(polled);
  };
  if (input) { const loop = () => { raf = requestAnimationFrame(loop); tick(input.poll()); }; raf = requestAnimationFrame(loop); }
  return { el: p.el, step: tick, close() { answered = true; cancelAnimationFrame(raf); p.close(); } };
}

// Game over, then each player's points, deaths, strength and grade. Attack or the button goes on.
// `title` is "Game over" unless the run was won ("The end" after the ending, or the easy end).
export function openGameOver({ root = document.body, input, heroes = [], settings = {}, title = "Game over", onDone } = {}) {
  const lines = scoreLines(heroes, settings);
  const html = () => `
      <div class="menu-screen">
        <h2 class="game-over">${title}</h2>
        <div class="scores">
          ${lines.map((l) => `
          <div class="score-card p${l.slot}" style="--hero:${l.colour}">
            <div class="hud-who"><span class="hud-tag">P${l.slot}</span><b>${l.name}</b></div>
            <div class="grade" title="Grade ${l.grade.index + 1} of ${T().gradeNames.length}">${l.grade.name}</div>
            <dl>
              <dt>Points</dt><dd>${l.points}</dd>
              <dt>Lives lost</dt><dd>${l.deaths}</dd>
              <dt>Strength</dt><dd>${l.strength}</dd>
            </dl>
          </div>`).join("")}
        </div>
        <div class="menu-list"><button data-do="done" class="primary">Back to title</button></div>
      </div>`;
  const finish = () => { p.close(); onDone?.(); };
  const p = panel({ root, cls: "game-over-screen", html, input, back: finish, act: finish });
  return { ...p, lines };
}

// Continues while the others play on. One box per player who is out; the game loop polls the controls
// once and hands the same frames to the game and to this (no second poll):
//
//   const continues = continueQueue({ players, onYes: (h) => continueHero(w, h), onNo: (h) => { h.continues = 0; } });
//   each step:  const polled = input.poll();
//               if (polled.some((p, i) => p.pressed?.start && !continues.seat(i))) return pause();
//               continues.step(polled);                       // counts down, reads only that player's controls
//               if (!continues.holds(heroes)) stepWorld(w, toInputs(continues.mask(polled)));
//               heroes.forEach((h, i) => { if (h.state === "out" && h.continues > 0) continues.ask(h, i); });
//   pause: stop calling step() and the countdowns stop too. close() on leaving.
export function continueQueue({ root = document.body, players = 1, onYes, onNo } = {}) {
  const boxes = new Map(); // seat (0..2) -> { hero, box }
  return {
    // Ask this hero (at seat i) to continue, unless they're already being asked.
    ask(hero, i) {
      if (boxes.has(i)) return;
      const done = (yes) => { boxes.delete(i); (yes ? onYes : onNo)?.(hero); };
      boxes.set(i, { hero, box: openContinue({ root, slot: i + 1, players, hero, onYes: () => done(true), onNo: () => done(false) }) });
    },
    step(polled = []) { for (const { box } of [...boxes.values()]) box.step(polled); },
    seat: (i) => boxes.has(i),
    get size() { return boxes.size; },
    // The game waits only when nobody is left playing (always with one player).
    holds: (heroes) => boxes.size > 0 && heroes.every((h, i) => boxes.has(i) || h.state === "out"),
    // The frames with the asked players' controls emptied, for the game (their hero is out anyway).
    mask: (polled) => polled.map((p, i) => (boxes.has(i) ? { ...p, x: 0, y: 0, held: {}, pressed: {}, back: false } : p)),
    close() { for (const { box } of boxes.values()) box.close(); boxes.clear(); },
  };
}

// ---------- the duel ----------

// The ladder between rounds: which rounds are done, which is next, each round's enemy bars (research's
// line-up), and the health the hero carries in. `round` is the round about to start (1-15).
export function ladderView(round, heroBars, total = tuning.mode.duelRounds) {
  return {
    rungs: Array.from({ length: total }, (_, i) => ({ n: i + 1, bars: tuning.mode.duelEnemyBars[i] ?? 0, done: i + 1 < round, next: i + 1 === round })),
    heroBars, total, round,
  };
}

export function openDuelLadder({ root = document.body, input, round = 1, hero, heroId, onGo, onQuit } = {}) {
  const pick = heroById(heroId ?? { fighter: "mike", amazon: "joe", dwarf: "cretched" }[hero?.role]);
  const bars = hero?.health?.bars ?? tuning.mode.duelHeroBars;
  const v = ladderView(round, bars);
  const html = () => `
      <div class="menu-screen duel-ladder">
        <h2>${round === 1 ? "The duel" : `Round ${round} next`}</h2>
        <ol class="rungs">
          ${v.rungs.map((r) => `<li class="${r.done ? "done" : ""}${r.next ? " next" : ""}">
            <b>${r.done ? "✓" : r.n}</b><span class="pips" aria-label="${r.bars} bars each">${"<i></i>".repeat(r.bars)}</span></li>`).join("")}
        </ol>
        <div class="carry" style="--hero:${pick.colour}">
          <span class="hud-tag">P1</span><b>${pick.name}</b>
          <span class="hud-health">${Array.from({ length: Math.max(bars, 1) }, (_, i) => `<i class="bar"><i style="width:${i < bars ? 100 : 0}%"></i></i>`).join("")}</span>
          <span class="hint">${bars} bar${bars === 1 ? "" : "s"}, health carries on</span>
        </div>
        <div class="menu-list">
          <button data-do="go" class="primary">Fight round ${round}</button>
          <button data-do="quit" class="quiet">Quit to title</button>
        </div>
      </div>`;
  const p = panel({ root, cls: "duel", html, input, back: () => {}, act(d) {
    p.close();
    if (d.do === "go") onGo?.(); else onQuit?.();
  } });
  return { ...p, view: v };
}

// The duel's end. One player: how far they got, and the score with the health bonus. Versus: who won.
// Like the original, it goes back to the title by itself after 300 frames if nobody picks.
export function duelResultText({ versus = false, winner = null, round = 1, won = false, bars = 0 } = {}) {
  if (versus) return { top: winner ? `${winner} wins` : "A draw", sub: "" };
  if (won) return { top: "Duel won", sub: `All ${tuning.mode.duelRounds} rounds, ${bars} bar${bars === 1 ? "" : "s"} left` };
  return { top: "Duel over", sub: `You reached round ${round} of ${tuning.mode.duelRounds}` };
}

export function openDuelResult({ root = document.body, input, versus = false, heroes = [], settings = {}, winnerSlot = null, round = 1, won = false, onAgain, onDone } = {}) {
  const lines = scoreLines(heroes, settings);
  const win = winnerSlot ? lines[winnerSlot - 1] : null;
  const bars = heroes[0]?.health?.bars ?? 0;
  const { top, sub } = duelResultText({ versus, winner: win?.name, round, won, bars });
  const html = () => `
      <div class="menu-screen">
        <h2 class="game-over">${top}</h2>
        ${sub ? `<p class="hint">${sub}</p>` : ""}
        <div class="scores">
          ${lines.map((l) => `
          <div class="score-card p${l.slot}${win && win.slot === l.slot ? " winner" : ""}" style="--hero:${l.colour}">
            <div class="hud-who"><span class="hud-tag">P${l.slot}</span><b>${l.name}</b></div>
            ${versus ? `<div class="grade">${win?.slot === l.slot ? "Win" : "Lose"}</div>` : `<dl><dt>Points</dt><dd>${l.points}</dd></dl>`}
          </div>`).join("")}
        </div>
        <div class="menu-list">
          <button data-do="again" class="primary">${versus ? "Fight again" : "Try again"}</button>
          <button data-do="done" class="quiet">Back to title</button>
        </div>
      </div>`;
  const p = panel({ root, cls: "game-over-screen duel-result", html, input, timeout: tuning.ui.scenes.duelResults, back: () => { p.close(); onDone?.(); }, act(d) {
    p.close();
    if (d.do === "again") onAgain?.(); else onDone?.();
  } });
  return { ...p, text: { top, sub } };
}
