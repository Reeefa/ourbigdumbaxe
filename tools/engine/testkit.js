// Stand-ins for Cloudflare's Durable Object runtime, so online rooms run in plain Node:
// used by devserver.js and by each game's online tests.
//
//   import { newTestRoom, connect, say } from "../tools/engine/testkit.js";
//   import { GameRoom } from "../server/worker.js";
//   const { room, token } = await newTestRoom(GameRoom, { host: "Ana" });
//   const host = await connect(room, { token });
//   const bo = await connect(room, { name: "Bo" });
//   await say(room, host, { t: "start" });
//   host.last("state").game      // the latest view the host was sent
//   await runAlarms(room)        // play pending computer moves (alarms don't fire on their own in tests)
//   await advance(room, 3000)    // any-time games: move the room's time on 3 s, firing every
//                                // alarm on the way (world ticks, computer players, saving)

export class FakeStorage {
  constructor(onAlarm) { this.data = new Map(); this.alarmAt = null; this.timer = null; this.onAlarm = onAlarm; this.autoAlarms = true; }
  async get(k) { return this.data.has(k) ? structuredClone(this.data.get(k)) : undefined; }
  async put(k, v) { this.data.set(k, structuredClone(v)); }
  async deleteAll() { this.data.clear(); this.alarmAt = null; clearTimeout(this.timer); }
  async setAlarm(t) {
    this.alarmAt = t; clearTimeout(this.timer);
    if (this.autoAlarms && t - Date.now() < 3600e3) this.timer = setTimeout(() => { this.alarmAt = null; this.onAlarm(); }, Math.max(0, t - Date.now()));
  }
  async getAlarm() { return this.alarmAt; }
}

export class FakeCtx {
  constructor(onAlarm) { this.sockets = new Set(); this.storage = new FakeStorage(onAlarm); }
  acceptWebSocket(ws) { this.sockets.add(ws); }
  getWebSockets() { return [...this.sockets]; }
}

// One room object with fake storage. autoAlarms: alarms fire on real timers (devserver) or
// only when you call runAlarms (tests).
export function makeRoom(RoomClass, { autoAlarms = true } = {}) {
  let room;
  const ctx = new FakeCtx(() => room.alarm());
  ctx.storage.autoAlarms = autoAlarms;
  room = new RoomClass(ctx, {});
  return { room, ctx };
}

// A player's connection that records everything the room sends it.
export class FakeSocket {
  constructor() { this.att = null; this.inbox = []; this.closed = false; }
  serializeAttachment(v) { this.att = structuredClone(v); }
  deserializeAttachment() { return this.att && structuredClone(this.att); }
  send(text) { if (this.closed) throw new Error("closed"); this.inbox.push(JSON.parse(text)); }
  close() { this.closed = true; }
  last(t) { return this.inbox.filter((m) => m.t === t).at(-1); }
  all(t) { return this.inbox.filter((m) => m.t === t); }
}

export async function newTestRoom(RoomClass, { host = "Ana", code = "ABCDE" } = {}) {
  const { room, ctx } = makeRoom(RoomClass, { autoAlarms: false });
  const res = await room.fetch(new Request(`https://room/create?code=${code}`, { method: "POST", body: JSON.stringify({ name: host }) }));
  const { token } = await res.json();
  return { room, ctx, code, token };
}

export async function connect(room, hello = {}) {
  const ws = new FakeSocket();
  room.acceptSocket(ws);
  await room.webSocketMessage(ws, JSON.stringify({ t: "hello", ...hello }));
  return ws;
}

export const say = (room, ws, msg) => room.webSocketMessage(ws, JSON.stringify(msg));

export async function disconnect(room, ws) { ws.close(); room.ctx.sockets.delete(ws); await room.webSocketClose(ws); }

// Fires the room's alarm until no computer move is waiting (or `max` moves).
export async function runAlarms(room, max = 5000) {
  for (let i = 0; i < max && room.aiTurnPending(); i++) await room.alarm();
}

// Any-time games: moves the room's clock forward by `ms`, firing each alarm that falls due.
export async function advance(room, ms, max = 10000) {
  const target = room.now() + ms;
  for (let i = 0; i < max; i++) {
    const at = room.ctx.storage.alarmAt;
    if (at == null || at > target) break;
    room.skew += Math.max(0, at - room.now());
    room.ctx.storage.alarmAt = null;
    await room.alarm();
  }
  room.skew += Math.max(0, target - room.now());
}
