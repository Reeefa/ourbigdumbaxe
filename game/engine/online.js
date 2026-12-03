// One online game from the player's side: joins a room, remembers your seat, keeps the
// latest lobby info, game view, clock and chat, and passes moves to the server.
//
//   const s = await hostOnline({ game, name, on })          create a room and sit in it
//   const s = await joinOnline({ game, code, name, on })    join by code (or rejoin your seat)
//   s.room  s.state  s.seq  s.clock  s.clocks  s.chat  s.me  s.isHost  s.mySeat
//   (s.seq counts changes to the game; in any-time games each ack carries the seq that
//   includes your action, so a screen that moves you at once can tell when the server caught up)
//   (s.clock is the turn timer; s.clocks the game clocks, a clockView: use viewLeft(s.clocks, id))
//   await s.act(action)  -> { ok, error }
//   s.host.addAI("hard"), s.host.start(), s.host.settings({...}) ...   host controls
//   s.chatSay(text)  s.setReady(on)  s.rename(name)  s.reclaim()  s.leave()
//
// on = { room(s), state(s), chat(s, line), status(s, "open"|"reconnecting"), error(s, text),
//        gone(s, why) }  — all optional; each is called after the session updates.
//
// A second kind of room (kit 1.2.0): pass its own game description, its `api` and a `link`
// word for its invite links, e.g. hostOnline({ game: world, api: "/world/api", link: "world", name })
// and roomFromAddress("world"). Give it its own game id so remembered seats don't mix.

import { connectRoom, createRoom, roomExists, seatStore, cleanCode } from "./net.js";
import { t, errorText } from "./strings.js";

export async function hostOnline({ game, name, on = {}, api, link = "room" }) {
  const { code, token } = await createRoom(name, api);
  seatStore(game.id).set(code, { token, name });
  return openSession({ game, code, token, name, on, api, link });
}

export async function joinOnline({ game, code, name, on = {}, api, link = "room" }) {
  code = cleanCode(code);
  const saved = seatStore(game.id).get(code);
  if (!(await roomExists(code, api))) { seatStore(game.id).forget(code); throw new Error(t("net.noRoom")); }
  return openSession({ game, code, token: saved?.token ?? null, name: name ?? saved?.name ?? "", on, api, link });
}

// The room this browser was last seated in, if any (for a "Rejoin" button).
export const lastRoom = (game) => seatStore(game.id).last();

// The link friends open to join: this page with ?room=CODE (or ?<link>=CODE).
export function inviteLink(code, link = "room") {
  const u = new URL(location.href);
  u.search = ""; u.hash = "";
  u.searchParams.set(link, code);
  return u.toString();
}
// The code in this page's address, if it was opened from an invite link.
export const roomFromAddress = (link = "room") => cleanCode(new URLSearchParams(location.search).get(link)) || null;

function openSession({ game, code, token, name, on, api, link = "room" }) {
  const seats = seatStore(game.id);
  const fire = (k, ...a) => { try { on[k]?.(s, ...a); } catch (e) { console.error(e); } };

  const s = {
    game, code,
    link, get invite() { return inviteLink(code, link); },
    room: null, state: null, seq: 0, clock: null, clocks: null, chat: [], me: null, status: "connecting",
    get mySeat() { return s.room?.seats.find((x) => x.id === s.me) ?? null; },
    get isHost() { return !!s.mySeat?.host; },
    get watching() { return !s.me; },
    async act(action) { const r = await conn.act(action); if (!r.ok) r.error = errorText(r); return r; },
    chatSay(text) { conn.send({ t: "chat", text }); },
    setReady(on) { conn.send({ t: "ready", on }); },
    rename(newName) { conn.send({ t: "rename", name: newName }); seats.set(code, { token: conn.token, name: newName }); },
    reclaim() { conn.send({ t: "reclaim" }); },
    host: {
      addAI: (level) => conn.send({ t: "addAI", level }),
      setLevel: (seatId, level) => conn.send({ t: "setLevel", seatId, level }),
      setTeam: (seatId, team) => conn.send({ t: "setTeam", seatId, team }),
      remove: (seatId) => conn.send({ t: "remove", seatId }),
      settings: (settings) => conn.send({ t: "settings", settings }),
      start: () => conn.send({ t: "start" }),
      takeover: (seatId, level) => conn.send({ t: "takeover", seatId, level }),
      newGame: () => conn.send({ t: "newGame" }),
    },
    leave() { conn.close(); seats.forget(code); },
    close() { conn.close(); },
  };

  const conn = connectRoom({
    code, token, name, api,
    onStatus: (st) => { s.status = st; fire("status", st); },
    onMessage: (m) => {
      switch (m.t) {
        case "welcome": s.me = m.seatId; if (m.token) seats.set(code, { token: m.token, name }); break;
        case "room": s.room = m.room; fire("room"); break;
        case "state": s.state = m.game; s.seq = m.seq ?? 0; s.clock = m.clock ? { ...m.clock, at: Date.now() } : null;
          s.clocks = m.clocks ? { ...m.clocks, at: Date.now() } : null; fire("state"); break;
        case "chatLog": s.chat = m.lines; fire("chat", null); break;
        case "chat": s.chat = [...s.chat, m.line].slice(-60); fire("chat", m.line); break;
        case "error": fire("error", errorText(m)); break;
        case "unknownToken": // our seat is gone (removed, or the room was remade): join fresh
          seats.forget(code); conn.close(); fire("gone", "unknownToken"); break;
        case "removed": s.me = null; seats.forget(code); fire("gone", "removed"); break;
        case "gone": seats.forget(code); conn.close(); fire("gone", "gone"); break;
      }
    },
  });
  return s;
}

// Milliseconds left on the turn clock right now (the server sends it with each state).
export function clockLeft(s) {
  if (!s.clock) return null;
  return Math.max(0, s.clock.left - (Date.now() - s.clock.at));
}
export const formatClock = (ms) => { const sec = Math.ceil(ms / 1000); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
