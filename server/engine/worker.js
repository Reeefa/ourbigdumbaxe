// The Cloudflare Worker for one game: serves the game's files and the online-play API.
// Only API paths reach this code (wrangler.jsonc: "run_worker_first"); everything else is
// a static file from the game folder.
//
//   POST {base}/rooms            { name }  -> { code, token }   create a room
//   GET  {base}/rooms/ABCDE                -> { code, started, seats } (404 if none)
//   GET  {base}/rooms/ABCDE/ws             WebSocket into the room
//
// `base` is "/api" when the game has its own address (moku.punatic.org), or e.g.
// "/order-of-battle/api" when it lives under a path of a shared site.
//
// More than one kind of room (kit 1.2.0), e.g. turn-based battles and an any-time shared world:
//   export class GameRoom  extends BaseRoom { constructor(c, e) { super(c, e, battles); } }
//   export class WorldRoom extends BaseRoom { constructor(c, e) { super(c, e, world); } }
//   export default makeWorker({ rooms: [
//     { base: "/api",       binding: "ROOMS",       roomClass: "GameRoom" },
//     { base: "/world/api", binding: "WORLD_ROOMS", roomClass: "WorldRoom" },
//   ] });
// Each kind needs its own Durable Object binding and migration in wrangler.jsonc, and its
// base in "run_worker_first". roomClass is the export's name (for the local test server).

export { BaseRoom, TURN_TIMES } from "./room.js";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O, to avoid mix-ups with 1 and 0
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function makeWorker({ base = "/api", binding = "ROOMS", rooms = null } = {}) {
  const kinds = (rooms ?? [{ base, binding, roomClass: "GameRoom" }])
    .map((k) => ({ roomClass: "GameRoom", ...k }))
    .sort((a, b) => b.base.length - a.base.length); // "/world/api" before "/api"
  if (new Set(kinds.map((k) => k.base)).size !== kinds.length || new Set(kinds.map((k) => k.binding)).size !== kinds.length)
    throw new Error("makeWorker: each kind of room needs its own base and binding");
  const handlers = kinds.map((k) => ({ ...k, handle: routeFor(k) }));
  return {
    base: kinds.at(-1).base, binding: kinds.at(-1).binding, rooms: kinds, // read by tools/engine/devserver.js
    async fetch(request, env) {
      const path = new URL(request.url).pathname;
      for (const h of handlers) if (path === `${h.base}/rooms` || path.startsWith(`${h.base}/`)) return h.handle(request, env);
      return env.ASSETS.fetch(request);
    },
  };
}

function routeFor({ base, binding }) {
  const roomPath = new RegExp(`^${escape(base)}/rooms/([A-Za-z]{5})(/ws)?$`);
  return async (request, env) => {
      const url = new URL(request.url);
      const room = (code) => env[binding].get(env[binding].idFromName(code));

      if (url.pathname === `${base}/rooms` && request.method === "POST") {
        const body = (await request.text()).slice(0, 1000);
        for (let i = 0; i < 6; i++) {
          const code = newCode();
          const res = await room(code).fetch(`https://room/create?code=${code}`, { method: "POST", body });
          if (res.status !== 409) return res;
        }
        return json({ error: "Couldn't make a room just now. Try again.", key: "net.createFailed" }, 503);
      }

      const m = url.pathname.match(roomPath);
      if (m) {
        if (m[2] && request.headers.get("Upgrade") !== "websocket") return json({ error: "Expected a WebSocket." }, 426);
        return room(m[1].toUpperCase()).fetch(request);
      }
      return json({ error: "Not found" }, 404);
  };
}
