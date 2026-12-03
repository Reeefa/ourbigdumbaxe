// Game clocks: each player has a total amount of time for the whole game (like a chess clock),
// plus an optional increment added after each of their moves. Running out of time is handled
// by the game's own timeout(state, playerId) rule (in chess: a loss, or a draw if the
// opponent can't possibly mate).
//
// Plain JSON, no timers inside, so it can be saved, sent and tested. The caller passes `now`.
// The same file is in client/ and server/ (the kit's tests check they match).
//
//   const c = newClock(players, { base: 300, inc: 2 })       5 minutes each, +2 s per move
//   moveMade(c, byId, nextId, now, { spent, ticking })        after every move (nextId null when over)
//   timeLeft(c, id, now)                                       ms left for one player right now
//   deadline(c)                                                when the player to move runs out (ms), or null
//   pauseClock(c, now) / resumeClock(c, now)                   a local game left and picked up again
//
// The clock starts with the first move: the first player's first move is free (it still earns the increment).
// For computer players pass ticking: false when it's their turn, and spent = their real
// thinking time when they move, so the pause before a computer move isn't charged.

export const TIME_CONTROLS = [
  { base: 60, inc: 0 }, { base: 180, inc: 2 }, { base: 300, inc: 0 },
  { base: 600, inc: 0 }, { base: 900, inc: 10 }, { base: 1800, inc: 0 },
];

// "5 + 2", "10 min", "1 min" (or the game's own name for it: { base, inc, label })
export const controlLabel = (tc) => !tc ? "" : tc.label ?? (tc.inc ? `${tc.base / 60} + ${tc.inc}` : `${tc.base / 60} min`);

export const sameControl = (a, b) => !!a && !!b && a.base === b.base && a.inc === b.inc;
export const cleanControl = (tc, list = TIME_CONTROLS) => (tc && list.find((x) => sameControl(x, tc))) ? { base: tc.base, inc: tc.inc } : null;

export function newClock(players, tc) {
  const base = tc.base * 1000;
  return { base, inc: tc.inc * 1000, left: Object.fromEntries(players.map((p) => [p.id, base])), running: null, since: null, ticking: true, paused: false, flagged: null };
}

// Time used by whoever is to move, up to now.
const used = (c, now) => (c.running && c.ticking && !c.paused && c.since != null ? Math.max(0, now - c.since) : 0);

export function timeLeft(c, id, now) {
  if (!c) return null;
  return Math.max(0, c.left[id] - (c.running === id ? used(c, now) : 0));
}

export function deadline(c) {
  if (!c?.running || !c.ticking || c.paused || c.since == null) return null;
  return c.since + c.left[c.running];
}

// Someone moved. Charge them for it, add the increment if the turn passed, start the next clock.
// Returns false if they were already out of time (the move should be refused and timed out).
export function moveMade(c, by, next, now, { spent, ticking = true } = {}) {
  if (c.flagged) return false;
  if (c.running === by) {
    const cost = spent ?? used(c, now);
    if (cost >= c.left[by]) { c.left[by] = 0; return false; }
    c.left[by] -= cost;
    if (next !== by) c.left[by] += c.inc;
  } else if (c.running === null && next != null && next !== by) {
    c.left[by] += c.inc;   // the free first move still earns its increment, so both sides are even
  }
  // Before the first move nothing runs (running is null), so that move is free.
  c.running = next ?? null;
  c.since = c.running ? now : null;
  c.ticking = ticking;
  return true;
}

// The player to move ran out: their clock shows 0 and stops.
export function flag(c, id) {
  c.left[id] = 0; c.flagged = id; c.running = null; c.since = null;
}

export function stopClock(c, now) {
  if (c.running) c.left[c.running] = Math.max(0, c.left[c.running] - used(c, now));
  c.running = null; c.since = null;
}

export function pauseClock(c, now) {
  if (c.paused) return;
  if (c.running) c.left[c.running] = Math.max(0, c.left[c.running] - used(c, now));
  c.paused = true; c.since = null;
}
export function resumeClock(c, now) {
  if (!c.paused) return;
  c.paused = false; c.since = now;
}

// A seat changed hands (the computer took over, or the person came back): the clock of the
// player to move runs only for people.
export function setTicking(c, on, now) {
  if (c.ticking === on) return;
  if (c.running && c.ticking && !c.paused && c.since != null) c.left[c.running] = Math.max(0, c.left[c.running] - (now - c.since));
  c.ticking = on; c.since = c.running ? now : null;
}

// The clock as the screen shows it, taken at time `now`:
//   { left: { id: ms }, running, ticking, base, inc, flagged, at }
// viewLeft(view, id) counts down from there, so a screen can redraw it every frame.
export function clockView(c, now) {
  if (!c) return null;
  return { left: Object.fromEntries(Object.keys(c.left).map((id) => [id, timeLeft(c, id, now)])),
    running: c.paused ? null : c.running, ticking: c.ticking && !c.paused, base: c.base, inc: c.inc, flagged: c.flagged, at: now };
}
export const viewLeft = (v, id, now = Date.now()) =>
  !v || v.left[id] == null ? null : Math.max(0, v.left[id] - (v.running === id && v.ticking ? now - v.at : 0));

// "4:59", "1:02:30", and tenths in the last ten seconds: "7.3"
export function formatTime(ms) {
  if (ms == null) return "";
  if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
