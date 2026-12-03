// Online play: talking to a game room on the server (server/room.js).
// From Moku's net.js, with the API address made configurable.

import { t } from "./strings.js";

export const onlineAvailable = () => location.protocol === "http:" || location.protocol === "https:";

let API = "/api";
// Call once at start-up if the game's API isn't at /api (e.g. "/order-of-battle/api").
export function setApiBase(base) { API = base.replace(/\/$/, ""); }

// Each call below takes an optional `api` (e.g. "/world/api") for a game's second kind of room.
export async function createRoom(name, api = API) {
  let res;
  try { res = await fetch(`${api}/rooms`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) }); }
  catch { throw new Error(t("net.unreachable")); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.key ? t(data.key) : data.error ?? t("net.createFailed"));
  return data; // { code, token }
}

export async function roomExists(code, api = API) {
  let res;
  try { res = await fetch(`${api}/rooms/${encodeURIComponent(code)}`); }
  catch { throw new Error(t("net.unreachable")); }
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(t("net.unreachable"));
  return true;
}

// Room codes are 5 letters; this cleans what someone typed ("abc de" -> "ABCDE").
export const cleanCode = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);

// Opens (and keeps reopening) the room connection. Messages go to onMessage;
// connection changes ("open", "reconnecting") go to onStatus.
// Message types from the server: welcome, room, state, chat, chatLog, ack, error,
// unknownToken, removed, gone, pong.
export function connectRoom({ code, token = null, name = "", api = API, onMessage, onStatus = () => {} }) {
  let ws = null, closedByUs = false, retry = 0, nextId = 1, timer = null;
  const pending = new Map();
  const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${api}/rooms/${code}/ws`;

  function open() {
    ws = new WebSocket(url);
    ws.onopen = () => { retry = 0; onStatus("open"); ws.send(JSON.stringify({ t: "hello", token, name })); };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "welcome" && m.token) token = m.token;
      if (m.t === "ack") { const done = pending.get(m.id); if (done) { pending.delete(m.id); done(m); } }
      onMessage(m);
    };
    ws.onclose = () => {
      for (const done of pending.values()) done({ ok: false, error: t("net.lost") });
      pending.clear();
      if (closedByUs) return;
      onStatus("reconnecting");
      timer = setTimeout(open, Math.min(8000, 500 * 2 ** retry++));
    };
  }
  open();

  // Keeps the connection from being dropped as idle (Cloudflare answers these without waking the room).
  const keepAlive = setInterval(() => { if (ws?.readyState === 1) ws.send('{"t":"ping"}'); }, 30000);

  return {
    get token() { return token; },
    send(msg) { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); },
    // Sends a move; resolves to { ok: true } or { ok: false, error, key, vars }.
    act(action) {
      return new Promise((resolve) => {
        if (ws?.readyState !== 1) return resolve({ ok: false, error: t("net.notConnected") });
        const id = nextId++;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ t: "act", id, action }));
      });
    },
    close() { closedByUs = true; clearTimeout(timer); clearInterval(keepAlive); try { ws?.close(); } catch {} },
  };
}

// Remembers which seat this browser has in which room, so reopening the link puts you back.
export function seatStore(gameId) {
  const key = `${gameId}-online`;
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; } };
  return {
    get(code) { return read()[code] ?? null; },
    last() { const all = read(); const codes = Object.keys(all); return codes.length ? { code: codes.at(-1), ...all[codes.at(-1)] } : null; },
    set(code, seat) { const all = read(); delete all[code]; all[code] = seat; const keys = Object.keys(all); while (keys.length > 10) delete all[keys.shift()]; try { localStorage.setItem(key, JSON.stringify(all)); } catch {} },
    forget(code) { const all = read(); delete all[code]; try { localStorage.setItem(key, JSON.stringify(all)); } catch {} },
  };
}
