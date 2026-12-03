// A game on one device: people taking turns (pass-and-play) and computer players.
//
//   import { createLocalMatch, resumeLocalMatch } from "./engine/local.js";
//   const match = createLocalMatch({ game, players, settings, onChange });
//   match.act({ type: "place", ... })   -> { ok, error }      a move by whoever's turn it is
//   match.view()                        the state as the person at the screen may see it
//   match.handoff                       null, or { to: player } while the device is being passed
//   match.confirmHandoff()              the next person pressed "show my turn"
//
// players: [{ name, type: "human" | "ai", level?, team? }]. Ids and seats are filled in.
// onChange(match, info) runs after every move and every handoff change.
//   info = { action, by, ai, error }  (by = player id; ai = it was a computer move)
//
// Computer players move on their own, one action at a time, with the game's aiDelay
// (setSpeed("fast") quarters it, "instant" plays without waiting, e.g. for tests).
// The game saves itself after every move (store key "<game id>-local") and is removed
// when it ends. resumeLocalMatch() picks a saved game back up.
//
// Game clocks (settings.clock = { base, inc }, see clock.js): match.clock is the clock as the
// screen shows it (clockView), or null. When someone runs out, the game's timeout rule ends
// the game and onChange gets info.timeout = their id. stop() pauses the clock, resume()
// restarts it, and time while the page was closed doesn't count.
//
// Any-time games (game.anyTime, kit 1.1.0): no turns and no passing the device.
// match.act(action, playerId) acts for that person (default: the first person); computer
// players act on their own every aiDelay; the world ticks every tickMs (game.tick). It saves
// at most every 2 seconds, and on stop() or match.save().

import { store } from "./store.js";
import { newSeed } from "./rng.js";
import { newClock, moveMade, timeLeft, deadline, flag, pauseClock, resumeClock, clockView, cleanControl } from "./clock.js";

const SPEED = { normal: 1, fast: 0.25, instant: 0 };

export function createLocalMatch({ game, players, settings = {}, seed = newSeed(), onChange = () => {}, autosave = true }) {
  const list = players.map((p, i) => ({
    id: p.id ?? `p${i + 1}`, name: p.name ?? game.defaultNames[i] ?? `Player ${i + 1}`,
    type: p.type === "ai" ? "ai" : "human", level: p.type === "ai" ? (p.level ?? "normal") : undefined,
    team: p.team ?? null, seat: i,
  }));
  if (list.length < game.minPlayers) throw new Error(`${game.name} needs at least ${game.minPlayers} players`);
  game.validateStart(list, settings);
  settings = { ...settings, clock: cleanControl(settings.clock, game.timeControls) };
  const state = game.createGame({ players: list, seed, settings: { ...game.defaultSettings, ...settings } });
  const clock = settings.clock ? newClock(list, settings.clock) : null;
  return startMatch({ game, players: list, settings, state, clock, onChange, autosave, handoff: null, lastHuman: null });
}

export function resumeLocalMatch({ game, onChange = () => {}, autosave = true }) {
  const saved = store(game.id).get("local");
  if (!saved?.state || game.isOver(saved.state)) return null;
  const clock = saved.clock ?? null;
  if (clock) { pauseClock(clock, saved.savedAt ?? Date.now()); resumeClock(clock, Date.now()); } // time while closed doesn't count
  return startMatch({ game, ...saved, clock, onChange, autosave });
}

export const hasSavedMatch = (game) => { const s = store(game.id).get("local"); return !!s?.state && !game.isOver(s.state); };
export const clearSavedMatch = (game) => store(game.id).remove("local");

function startMatch({ game, players, settings, state, clock = null, onChange, autosave, handoff, lastHuman }) {
  const save = store(game.id);
  const byId = new Map(players.map((p) => [p.id, p]));
  const humans = players.filter((p) => p.type === "human");
  let speed = "normal", timer = null, flagTimer = null, stopped = false;

  const current = () => (game.isOver(state) ? null : byId.get(game.currentPlayerId(state)) ?? null);
  const anyTime = !!game.anyTime;
  let tickTimer = null, saveTimer = null;

  const match = {
    game, players, settings,
    get state() { return state; },
    get over() { return game.isOver(state); },
    get current() { return current(); },
    get handoff() { return handoff; },
    get clock() { return clockView(clock, Date.now()); },

    // Whose private information the screen may show: the person whose turn it is once
    // they've confirmed, the last person during computer turns, or the only person.
    viewer() {
      if (anyTime) return humans[0]?.id ?? null;
      if (handoff) return null;
      if (humans.length === 1) return humans[0].id;
      const c = current();
      return c?.type === "human" ? c.id : lastHuman;
    },
    view(id = match.viewer()) { return game.viewFor(state, id); },

    act(action, playerId) {
      if (anyTime) {
        const p = byId.get(playerId ?? humans[0]?.id);
        if (game.isOver(state)) return { ok: false, error: "The game is over." };
        if (!p || p.type !== "human") return { ok: false, error: "That isn't a person at this screen." };
        if (!game.canAct(state, p.id)) return { ok: false, error: "You can't do that right now." };
        return apply(p, action, false);
      }
      const c = current();
      if (!c) return { ok: false, error: "The game is over." };
      if (c.type !== "human") return { ok: false, error: "It's the computer's turn." };
      if (handoff) return { ok: false, error: "Pass the device first." };
      if (clock && timeLeft(clock, c.id, Date.now()) <= 0) { timeout(c.id); return { ok: false, error: "Your time ran out." }; }
      return apply(c, action, false);
    },
    confirmHandoff() {
      if (!handoff) return;
      lastHuman = handoff.to.id;
      handoff = null;
      persist(); onChange(match, {}); schedule();
    },
    setSpeed(s) { if (s in SPEED) { speed = s; if (anyTime) { clearTimeout(timer); timer = null; } schedule(); } },
    stop() {
      stopped = true; clearTimeout(timer); clearTimeout(flagTimer); clearTimeout(tickTimer); timer = tickTimer = null;
      if (clock) pauseClock(clock, Date.now());
      if (clock || anyTime) save_();
    },
    save() { save_(); },
    resume() { stopped = false; if (clock) resumeClock(clock, Date.now()); schedule(); },
    forget() { save.remove("local"); },
  };

  function apply(player, action, ai, spent) {
    try {
      state = game.applyAction(structuredClone(state), player.id, action);
    } catch (e) {
      if (!e?.isGameError) console.error(e);
      return { ok: false, error: e.message, key: e.key, vars: e.vars };
    }
    if (clock) {
      const next = current();
      moveMade(clock, player.id, next?.id ?? null, Date.now(), { spent, ticking: next?.type !== "ai" });
    }
    if (player.type === "human") lastHuman = player.id;
    if (!anyTime) checkHandoff();
    persist();
    onChange(match, { action, by: player.id, ai });
    schedule();
    return { ok: true };
  }

  // The device is passed when the turn moves from one person to a different person.
  function checkHandoff() {
    const c = current();
    if (humans.length > 1 && c?.type === "human" && c.id !== lastHuman) handoff = { to: c };
  }

  function persist() {
    if (anyTime && !game.isOver(state)) { saveTimer ??= setTimeout(save_, 2000); return; }
    save_();
  }
  function save_() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!autosave) return;
    if (game.isOver(state)) save.remove("local");
    else save.set("local", { players, settings, state, clock, handoff, lastHuman, savedAt: Date.now() });
  }

  // Someone's time ran out: the game's own rule decides the result.
  function timeout(id) {
    if (!clock || game.isOver(state)) return;
    flag(clock, id);
    try { state = game.timeout(structuredClone(state), id) ?? state; } catch (e) { console.error(e); }
    handoff = null;
    persist();
    onChange(match, { timeout: id });
    schedule();
  }

  // Any-time games: the world's tick and the computer players run on their own timers.
  function scheduleAnyTime() {
    if (stopped || game.isOver(state)) { clearTimeout(tickTimer); clearTimeout(timer); tickTimer = timer = null; return; }
    if (game.tick && !tickTimer) tickTimer = setTimeout(function beat() {
      tickTimer = null;
      if (stopped || game.isOver(state)) return;
      let next = null;
      try { next = game.tick(structuredClone(state), Date.now()); } catch (e) { console.error("tick failed", e); }
      if (next) { state = next; persist(); onChange(match, { tick: true }); }
      scheduleAnyTime();
    }, game.tickMs);
    if (timer) return; // the computers already have their next go lined up
    const ai = players.filter((p) => p.type === "ai" && game.canAct(state, p.id));
    if (!ai.length) return;
    const wait = Math.min(...ai.map((p) => game.aiDelay(state, p.id))) * SPEED[speed];
    timer = setTimeout(() => {
      timer = null;
      if (stopped) return;
      let moved = false;
      for (const p of players.filter((x) => x.type === "ai" && game.canAct(state, x.id))) {
        let action = null;
        try { action = game.chooseAction(structuredClone(state), p.id, { level: p.level, timeLeft: null }); }
        catch (e) { console.error("computer move failed", e); }
        if (!action) continue;
        try { state = game.applyAction(structuredClone(state), p.id, action); moved = true; }
        catch (e) { if (!e?.isGameError) console.error(e); }
        if (game.isOver(state)) break;
      }
      if (moved) { persist(); onChange(match, { ai: true }); }
      scheduleAnyTime();
    }, Math.max(1, wait)); // never spin without a breath
  }

  function schedule() {
    if (anyTime) return scheduleAnyTime();
    clearTimeout(timer); clearTimeout(flagTimer);
    const c = current();
    const due = clock && !stopped ? deadline(clock) : null;
    if (due != null && c) flagTimer = setTimeout(function check() {
      if (stopped || current() !== c) return;
      if (timeLeft(clock, c.id, Date.now()) <= 0) timeout(c.id);
      else flagTimer = setTimeout(check, Math.max(10, deadline(clock) - Date.now()));
    }, Math.max(0, due - Date.now()));
    if (stopped || !c || c.type !== "ai") return;
    const wait = game.aiDelay(state, c.id) * SPEED[speed];
    const move = () => {
      if (stopped || current() !== c) return;
      let action;
      const t0 = Date.now(), left = clock ? timeLeft(clock, c.id, t0) : null;
      try { action = game.chooseAction(structuredClone(state), c.id, { level: c.level, timeLeft: left }); }
      catch (e) { console.error("computer move failed", e); }
      const spent = Date.now() - t0;
      if (clock && spent >= left) return timeout(c.id);       // the computer thought too long
      const res = action ? apply(c, action, true, spent) : { ok: false };
      if (!res.ok && game.fallbackAction) {
        const fb = apply(c, game.fallbackAction(state, c.id), true, spent);
        if (!fb.ok) onChange(match, { error: `The computer is stuck: ${fb.error}`, by: c.id, ai: true });
      } else if (!res.ok) onChange(match, { error: `The computer is stuck: ${res.error ?? "no move"}`, by: c.id, ai: true });
    };
    timer = wait > 0 ? setTimeout(move, wait) : setTimeout(move, 0);
  }

  if (!anyTime && handoff === null && lastHuman === null) checkHandoff();
  persist();
  queueMicrotask(() => { onChange(match, {}); schedule(); });
  return match;
}
