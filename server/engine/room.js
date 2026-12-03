// One online game room: a Cloudflare Durable Object (SQLite-backed, works on the free plan).
// Built from Moku's room (2026-10-17) with everything Moku-specific moved into the game's
// own description (see client/game.js). The room:
//   - runs the lobby: seats, host controls, computer players, teams, ready, rename
//   - runs every move through the game's own rules, so nobody can cheat
//   - plays the computer seats one move at a time (Durable Object alarms)
//   - sends each player only what they may see (game.viewFor)
//   - chat, turn timer, computer takeover for missing players, rejoin by token
//   - game clocks (a total time per player, like a chess clock; see clock.js), kept here so
//     nobody can cheat their own time
//   - couch mode: the host's screen is a shared board (a TV) and doesn't play
//   - deletes itself after 14 days without activity
//   - act at any time (kit 1.1.0, game.anyTime): everyone moves at once instead of taking
//     turns; the world can tick on its own; people can join a running game (game.joinLate);
//     co-op or competitive (game.modes). To stay inside the free plan it saves at most every
//     2 seconds during play, ticks only while someone is connected, and limits each player
//     to about 20 actions a second.
//
// A game uses it from its server/worker.js:
//   import { BaseRoom, makeWorker } from "./engine/worker.js";
//   import game from "../game/rules.js";
//   export class GameRoom extends BaseRoom { constructor(ctx, env) { super(ctx, env, game); } }
//   export default makeWorker();
//
// No Cloudflare-only imports, so tools/engine/devserver.js and tests can run it in plain Node.

import { newClock, moveMade, timeLeft, deadline as clockDeadline, flag, setTicking, clockView, cleanControl } from "./clock.js";

const NAME_MAX = 18;
const IDLE_MS = 14 * 24 * 3600 * 1000;
const CHAT_KEEP = 60;
const CHAT_MAX = 200;
const CHAT_GAP_MS = 600;
export const TURN_TIMES = [60, 120, 180, 300]; // seconds; null = no timer
const SAVE_EVERY_MS = 2000;   // any-time games: save the running game at most this often
const ACT_BURST = 20;         // any-time games: actions a player may send in a burst...
const ACT_PER_SEC = 20;       // ...refilled at this rate

// English text for refusals. Each carries a key so a game can show its own translation
// (client/strings.js has the same keys).
const EN = {
  "room.noRoom": "There's no room with that code.",
  "room.full": "The room is full ({n} players).",
  "room.readyLobby": "You can only get ready in the lobby.",
  "room.nameLobby": "You can only change your name in the lobby.",
  "room.hostAdd": "Only the host can add computer players.",
  "room.noComputers": "This game has no computer players.",
  "room.hostTeams": "Only the host can set teams.",
  "room.noTeams": "This game has no teams.",
  "room.noSeat": "That seat isn't here.",
  "room.hostLevel": "Only the host can change a computer's level.",
  "room.noComputer": "That isn't a computer player.",
  "room.hostRemove": "Only the host can remove players.",
  "room.cantRemove": "The host can't be removed.",
  "room.hostSettings": "Only the host can change the settings.",
  "room.hostStart": "Only the host can start the game.",
  "room.tooFew": "At least {n} players are needed.",
  "room.tooFewPhones": "At least {n} players on phones are needed (the board screen doesn't play).",
  "room.notStarted": "The game hasn't started.",
  "room.watching": "You're watching this game.",
  "room.notYourTurn": "It isn't your turn.",
  "room.timeUp": "Your time ran out. The computer is finishing this turn.",
  "room.hostOnly": "Only the host can do that.",
  "room.noPlayer": "That player isn't here.",
  "room.nothingBack": "There's no seat to take back.",
  "room.hostRestart": "Only the host can start a new game.",
  "room.chatPlayers": "Only players can chat.",
  "room.slowDown": "Slow down a little.",
  "room.serverError": "Something went wrong on the server.",
  "room.timedOut": "{name} ran out of time. The computer finishes the turn.",
  "room.flagged": "Your time ran out.",
  "room.cantAct": "You can't do that right now.",
  "room.tooFast": "Slow down a little.",
};
export const fill = (key, vars = {}) => (EN[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

class RoomError extends Error {
  constructor(key, vars) { super(fill(key, vars)); this.key = key; this.vars = vars; this.isRoomError = true; }
}
const need = (cond, key, vars) => { if (!cond) throw new RoomError(key, vars); };
const cleanName = (s, fallback) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX) || fallback;
const shortId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const seedNow = () => crypto.getRandomValues(new Uint32Array(1))[0];

export class BaseRoom {
  constructor(ctx, env, game) {
    if (!game?.createGame) throw new Error("BaseRoom needs the game's description (defineGame) as its third argument");
    this.ctx = ctx;
    this.env = env;
    this.game = game;
    this.room = undefined; // loaded from storage on first use
    // Any-time games only, kept in memory (a room that's asleep has nothing running):
    this.saveDue = null;   // when unsaved changes must be written
    this.nextTick = null;  // when the world next ticks
    this.nextAI = null;    // when the computer players next act
    this.alarmAt = null;   // the alarm this object last set
    this.buckets = new Map(); // seat id -> { tokens, at }: the action rate limit
    this.skew = 0;         // tests move time forward with tools/engine/testkit.js advance()
    // Cloudflare answers keep-alive pings itself, without waking the room.
    if (typeof WebSocketRequestResponsePair !== "undefined" && ctx.setWebSocketAutoResponse)
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  async load() {
    if (this.room === undefined) this.room = (await this.ctx.storage.get("room")) ?? null;
    return this.room;
  }

  now() { return Date.now() + this.skew; }

  async persist() {
    this.room.lastActive = Date.now();
    this.updateClock();
    this.saveDue = null;
    await this.ctx.storage.put("room", this.room);
    await this.schedule();
  }

  // Any-time games during play: remember the change now, write it within SAVE_EVERY_MS.
  async persistSoon({ active = true } = {}) {
    if (active) this.room.lastActive = Date.now();
    this.room.seq = (this.room.seq ?? 0) + 1;
    this.saveDue ??= this.now() + SAVE_EVERY_MS;
    await this.schedule();
  }
  async flush() {
    if (this.saveDue == null || !this.room) return;
    this.saveDue = null;
    await this.ctx.storage.put("room", this.room);
  }
  async setAlarmAt(t, { keepSooner = false } = {}) {
    if (keepSooner && this.alarmAt != null && this.alarmAt <= t && this.alarmAt > this.now()) return;
    this.alarmAt = t;
    await this.ctx.storage.setAlarm(t);
  }

  // ---------- helpers that depend on the game ----------
  maxSeats() { return this.game.maxPlayers(this.room.settings) + (this.room.settings.couch ? 1 : 0); }
  freeName() {
    const used = new Set(this.room.seats.map((x) => x.name));
    return this.game.defaultNames.find((n) => !used.has(n)) ?? `Player ${this.room.seats.length + 1}`;
  }
  openTeam() { // a new seat joins the team with fewer players (team 0 first)
    const n = (t) => this.room.seats.filter((x) => x.team === t).length;
    return n(1) < n(0) ? 1 : 0;
  }
  coop() { return this.room.settings.mode === "coop"; }
  playing() { return this.room.game && !this.game.isOver(this.room.game); }
  anyTimePlay() { return this.game.anyTime && this.playing(); }
  // Someone is here: a person (not a watcher, not the computer) with the room open.
  someoneHere() {
    const ids = new Set(this.liveSockets().map((w) => w.deserializeAttachment()?.seatId).filter(Boolean));
    return this.room.seats.some((s) => s.type === "human" && ids.has(s.id));
  }
  // Computer seats that have something they may do now (any-time games).
  aiReady() {
    const g = this.room.game;
    return this.room.seats.filter((s) => s.type === "ai" && this.game.canAct(g, s.id));
  }
  takeToken(seatId) {
    const now = this.now(), b = this.buckets.get(seatId) ?? { tokens: ACT_BURST, at: now };
    b.tokens = Math.min(ACT_BURST, b.tokens + ((now - b.at) / 1000) * ACT_PER_SEC); b.at = now;
    this.buckets.set(seatId, b);
    if (b.tokens < 1) return false;
    b.tokens -= 1; return true;
  }
  currentSeat() {
    const g = this.room?.game;
    if (!g || this.game.isOver(g)) return null;
    const id = this.game.currentPlayerId(g);
    return this.room.seats.find((s) => s.id === id) ?? null;
  }

  // ---------- HTTP (from the Worker) ----------
  async fetch(request) {
    const url = new URL(request.url);
    await this.load();
    if (request.method === "POST" && url.pathname.endsWith("/create")) {
      if (this.room) return json({ error: "taken" }, 409);
      const body = await request.json().catch(() => ({}));
      const code = url.searchParams.get("code");
      const host = { id: shortId(), name: cleanName(body.name, this.game.defaultNames[0]), type: "human", token: crypto.randomUUID(), host: true, team: 0 };
      this.room = {
        code, created: Date.now(), lastActive: Date.now(),
        settings: { ...structuredClone(this.game.defaultSettings), turnTime: null, clock: null, couch: false, mode: this.game.modes[0] ?? null },
        seats: [host], game: null, chat: [],
      };
      await this.persist();
      return json({ code, token: host.token });
    }
    if (!this.room) return json({ error: fill("room.noRoom"), key: "room.noRoom" }, 404);
    if (request.headers.get("Upgrade") === "websocket") {
      const [client, server] = Object.values(new WebSocketPair());
      this.acceptSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ code: this.room.code, started: !!this.room.game, seats: this.room.seats.length });
  }

  acceptSocket(ws) {
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ seatId: null });
  }

  // ---------- WebSocket messages ----------
  async webSocketMessage(ws, raw) {
    await this.load();
    if (!this.room) { safeSend(ws, { t: "gone" }); try { ws.close(4004, "Room closed"); } catch {} return; }
    let msg;
    try { msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw)); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    const att = ws.deserializeAttachment() ?? { seatId: null };
    try {
      await this.handle(ws, att, msg);
    } catch (e) {
      const known = e?.isRoomError || e?.isGameError;
      if (!known) console.error("room error", e);
      const out = known ? { error: e.message, key: e.key, vars: e.vars } : { error: fill("room.serverError"), key: "room.serverError" };
      if (msg.t === "act") safeSend(ws, { t: "ack", id: msg.id, ok: false, ...out });
      else safeSend(ws, { t: "error", msg: out.error, key: out.key, vars: out.vars });
    }
  }

  async webSocketClose(ws) {
    this.dropSocket(ws); await this.load();
    if (!this.room) return;
    if (this.game.anyTime && !this.someoneHere()) { await this.flush(); if (this.anyTimePlay()) await this.schedule(); }
    this.broadcastRoom();
  }
  async webSocketError(ws) { this.dropSocket(ws); }
  dropSocket(ws) { try { ws.serializeAttachment({ seatId: null, closed: true }); } catch {} }

  async handle(ws, att, msg) {
    const r = this.room, G = this.game;
    const seat = att.seatId ? r.seats.find((s) => s.id === att.seatId) : null;
    const isHost = !!seat?.host;
    const lobby = !r.game;

    switch (msg.t) {
      case "hello": {
        let s = null;
        if (msg.token) {
          s = r.seats.find((x) => x.token === msg.token);
          if (!s) return safeSend(ws, { t: "unknownToken" });
        } else {
          if (!lobby && G.joinLate && !G.isOver(r.game) && msg.watch !== true && r.seats.length < this.maxSeats()) {
            // game already running, and this game lets people join: a new player
            s = { id: shortId(), name: cleanName(msg.name, this.freeName()), type: "human", token: crypto.randomUUID(), host: false, team: this.coop() ? 0 : this.openTeam() };
            const player = { id: s.id, name: s.name, type: "human", level: undefined, team: s.team, seat: r.nextSeat ?? r.game.players?.length ?? r.seats.length };
            r.game = G.addPlayer(structuredClone(r.game), player) ?? r.game;
            r.nextSeat = player.seat + 1;
            r.seats.push(s);
            ws.serializeAttachment({ seatId: s.id });
            await this.persist();
            safeSend(ws, { t: "welcome", code: r.code, seatId: s.id, token: s.token });
            this.broadcastRoom(); this.broadcastState(); this.sendChatLog(ws);
            return;
          }
          if (!lobby) { // game already running: watch only
            ws.serializeAttachment({ seatId: null });
            safeSend(ws, { t: "welcome", code: r.code, seatId: null, token: null });
            this.sendRoom(ws); this.sendState(ws); this.sendChatLog(ws);
            return;
          }
          need(r.seats.length < this.maxSeats(), "room.full", { n: this.maxSeats() });
          s = { id: shortId(), name: cleanName(msg.name, this.freeName()), type: "human", token: crypto.randomUUID(), host: false, team: this.openTeam() };
          r.seats.push(s);
          await this.persist();
        }
        ws.serializeAttachment({ seatId: s.id });
        safeSend(ws, { t: "welcome", code: r.code, seatId: s.id, token: s.token });
        this.broadcastRoom();
        if (r.game) this.sendState(ws);
        this.sendChatLog(ws);
        if (this.anyTimePlay()) await this.schedule(); // someone's back: the world moves again
        return;
      }
      case "ready": {
        need(seat && lobby, "room.readyLobby");
        seat.ready = !!msg.on;
        await this.persist(); return this.broadcastRoom();
      }
      case "rename": {
        need(seat && lobby, "room.nameLobby");
        seat.name = cleanName(msg.name, seat.name);
        await this.persist(); return this.broadcastRoom();
      }
      case "addAI": {
        need(isHost && lobby, "room.hostAdd");
        need(G.aiLevels.length, "room.noComputers");
        need(r.seats.length < this.maxSeats(), "room.full", { n: this.maxSeats() });
        const level = G.aiLevels.includes(msg.level) ? msg.level : midLevel(G);
        r.seats.push({ id: shortId(), name: this.freeName(), type: "ai", level, team: this.openTeam() });
        await this.persist(); return this.broadcastRoom();
      }
      case "setTeam": {
        need(isHost && lobby, "room.hostTeams");
        need(G.teams, "room.noTeams");
        need(!this.coop(), "room.noTeams");
        const s = r.seats.find((x) => x.id === msg.seatId);
        need(s && (msg.team === 0 || msg.team === 1), "room.noSeat");
        s.team = msg.team;
        await this.persist(); return this.broadcastRoom();
      }
      case "setLevel": {
        need(isHost && lobby, "room.hostLevel");
        const s = r.seats.find((x) => x.id === msg.seatId && x.type === "ai");
        need(s && G.aiLevels.includes(msg.level), "room.noComputer");
        s.level = msg.level;
        await this.persist(); return this.broadcastRoom();
      }
      case "remove": {
        need(isHost && lobby, "room.hostRemove");
        const s = r.seats.find((x) => x.id === msg.seatId);
        need(s, "room.noSeat");
        need(!s.host, "room.cantRemove");
        r.seats = r.seats.filter((x) => x !== s);
        for (const w of this.ctx.getWebSockets()) if (w.deserializeAttachment()?.seatId === s.id) {
          w.serializeAttachment({ seatId: null });
          safeSend(w, { t: "removed" });
        }
        await this.persist(); return this.broadcastRoom();
      }
      case "settings": {
        need(isHost && lobby, "room.hostSettings");
        const { turnTime, clock, couch, mode, ...rest } = msg.settings ?? {};
        const kept = { turnTime: r.settings.turnTime, clock: r.settings.clock ?? null, couch: r.settings.couch, mode: r.settings.mode ?? G.modes[0] ?? null };
        const gameSettings = G.cleanSettings(structuredClone(r.settings), rest) ?? r.settings;
        r.settings = { ...gameSettings, ...kept };
        // The turn timer needs a computer to finish a timed-out turn.
        if (turnTime === null || (TURN_TIMES.includes(turnTime) && G.chooseAction && !G.anyTime)) r.settings.turnTime = turnTime;
        if (mode !== undefined && G.modes.includes(mode)) r.settings.mode = mode;
        // Game clocks and the turn timer don't mix: choosing one turns the other off.
        if (clock !== undefined && G.timeControls.length) r.settings.clock = cleanControl(clock, G.timeControls);
        if (clock && r.settings.clock) r.settings.turnTime = null;
        else if (turnTime) r.settings.clock = null;
        if (typeof couch === "boolean") r.settings.couch = couch;
        await this.persist(); return this.broadcastRoom();
      }
      case "start": {
        need(isHost && lobby, "room.hostStart");
        const playing = r.settings.couch ? r.seats.filter((s) => !s.host) : r.seats;
        need(playing.length >= G.minPlayers, r.settings.couch ? "room.tooFewPhones" : "room.tooFew", { n: G.minPlayers });
        const coop = this.coop();
        const players = playing.map((s, i) => ({ id: s.id, name: s.name, type: s.type, level: s.level, team: coop ? 0 : s.team ?? null, seat: i }));
        G.validateStart(players, r.settings);
        r.game = G.createGame({ players, seed: seedNow(), settings: structuredClone(r.settings) });
        r.gameClock = r.settings.clock ? newClock(players, r.settings.clock) : null;
        r.nextSeat = players.length; r.seq = 0;
        this.nextTick = this.nextAI = null;
        await this.persist();
        this.broadcastRoom(); return this.broadcastState();
      }
      case "act": {
        need(r.game, "room.notStarted");
        need(seat, "room.watching");
        if (G.anyTime) { // everyone may act, whenever the rules allow
          need(seat.type === "human" && !G.isOver(r.game), "room.cantAct");
          need(this.takeToken(seat.id), "room.tooFast");
          need(G.canAct(r.game, seat.id), "room.cantAct");
          r.game = G.applyAction(structuredClone(r.game), seat.id, msg.action);
          if (G.isOver(r.game)) { r.seq = (r.seq ?? 0) + 1; await this.persist(); } else await this.persistSoon();
          safeSend(ws, { t: "ack", id: msg.id, ok: true, seq: r.seq });
          return this.afterMove();
        }
        need(this.currentSeat()?.id === seat.id && seat.type === "human", "room.notYourTurn");
        need(!r.clock?.expired, "room.timeUp");
        if (r.gameClock && timeLeft(r.gameClock, seat.id, Date.now()) <= 0) { await this.timeout(seat.id); throw new RoomError("room.flagged"); }
        r.game = G.applyAction(structuredClone(r.game), seat.id, msg.action); // a copy, so a refused move can't half-change the game
        this.clockMoved(seat.id, Date.now());
        await this.persist();
        this.afterMove();
        return safeSend(ws, { t: "ack", id: msg.id, ok: true });
      }
      case "takeover": { // host hands a missing player's seat to the computer
        need(isHost && r.game && !G.isOver(r.game), "room.hostOnly");
        need(G.aiLevels.length, "room.noComputers");
        const s = r.seats.find((x) => x.id === msg.seatId && x.type === "human" && !x.host);
        need(s, "room.noPlayer");
        s.type = "ai"; s.level = G.aiLevels.includes(msg.level) ? msg.level : midLevel(G); s.tookOver = true;
        r.game = G.setPlayerType(r.game, s.id, "ai", s.level) ?? r.game;
        if (r.gameClock?.running === s.id) setTicking(r.gameClock, false, Date.now());
        await this.persist();
        this.broadcastRoom(); return this.broadcastState();
      }
      case "reclaim": { // a player takes their seat back from the computer
        need(seat && seat.tookOver && r.game, "room.nothingBack");
        seat.type = "human"; delete seat.level; delete seat.tookOver;
        r.game = G.setPlayerType(r.game, seat.id, "human") ?? r.game;
        if (r.gameClock?.running === seat.id) setTicking(r.gameClock, true, Date.now());
        await this.persist();
        this.broadcastRoom(); return this.broadcastState();
      }
      case "newGame": {
        need(isHost && r.game, "room.hostRestart");
        r.game = null; r.gameClock = null; r.seq = 0;
        this.nextTick = this.nextAI = null;
        for (const s of r.seats) { if (s.tookOver) { s.type = "human"; delete s.level; delete s.tookOver; } s.ready = false; }
        await this.persist();
        this.broadcastRoom(); return this.broadcastState();
      }
      case "chat": {
        need(seat, "room.chatPlayers");
        const text = String(msg.text ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX);
        if (!text) return;
        const now = Date.now();
        need(!seat.lastChat || now - seat.lastChat >= CHAT_GAP_MS, "room.slowDown");
        seat.lastChat = now;
        const line = { id: shortId(), from: seat.id, name: seat.name, text, at: now };
        (r.chat ??= []).push(line);
        if (r.chat.length > CHAT_KEEP) r.chat.splice(0, r.chat.length - CHAT_KEEP);
        await this.persist();
        for (const w of this.liveSockets()) safeSend(w, { t: "chat", line });
        return;
      }
      case "ping": return safeSend(ws, { t: "pong" });
    }
  }

  // ---------- computer turns and housekeeping (one alarm at a time) ----------
  aiTurnPending() {
    if (this.game.anyTime) return false; // any-time computers act on the room's own timer
    const s = this.currentSeat();
    return !!s && (s.type === "ai" || !!this.room.clock?.expired);
  }

  // The clock restarts whenever the turn passes. When a person runs out of time,
  // the computer finishes that turn for them (the seat stays theirs).
  updateClock() {
    const r = this.room, g = r?.game;
    if (!g || this.game.isOver(g) || !r.settings.turnTime) { if (r) r.clock = null; return; }
    const key = this.game.turnKey(g) + "|" + this.game.currentPlayerId(g);
    if (r.clock?.key !== key) r.clock = { key, started: Date.now(), expired: false };
  }
  clockFor() {
    const r = this.room;
    if (!r?.clock || this.currentSeat()?.type !== "human") return null;
    const total = r.settings.turnTime * 1000;
    return { total, left: r.clock.expired ? 0 : Math.max(0, r.clock.started + total - Date.now()) };
  }
  deadline() {
    const r = this.room;
    if (!r?.clock || r.clock.expired || this.currentSeat()?.type !== "human") return null;
    return r.clock.started + r.settings.turnTime * 1000;
  }

  // ---------- game clocks ----------
  // After a move: charge the mover, start the next player's clock (people only; a computer is
  // charged its real thinking time instead of the pause before it moves).
  clockMoved(byId, now, spent) {
    const c = this.room.gameClock;
    if (!c) return;
    const next = this.currentSeat();
    moveMade(c, byId, next?.id ?? null, now, { spent, ticking: next?.type === "human" });
  }
  async timeout(id) {
    const r = this.room;
    if (!r.gameClock || !r.game || this.game.isOver(r.game)) return;
    flag(r.gameClock, id);
    r.game = this.game.timeout(structuredClone(r.game), id) ?? r.game;
    await this.persist();
    this.afterMove();
  }
  flagDue() {
    const g = this.room?.gameClock;
    return g && this.room.game && !this.game.isOver(this.room.game) ? clockDeadline(g) : null;
  }

  async schedule() {
    if (!this.room) return;
    if (this.anyTimePlay()) return this.scheduleAnyTime();
    if (this.aiTurnPending()) {
      const g = this.room.game;
      await this.setAlarmAt(Date.now() + this.game.aiDelay(g, this.game.currentPlayerId(g)));
    } else {
      const due = [this.deadline(), this.flagDue()].filter((x) => x != null);
      await this.setAlarmAt(due.length ? Math.min(...due) : this.room.lastActive + IDLE_MS);
    }
  }

  // ---------- any-time games: saving, the world's tick and computer players share one alarm ----------
  async scheduleAnyTime() {
    const G = this.game, r = this.room, now = this.now(), due = [];
    if (this.saveDue != null) due.push(this.saveDue);
    if (this.someoneHere()) {
      if (G.tick) { this.nextTick ??= now + G.tickMs; due.push(this.nextTick); }
      const ai = this.aiReady();
      if (ai.length) { this.nextAI ??= now + Math.min(...ai.map((s) => G.aiDelay(r.game, s.id))); due.push(this.nextAI); }
      else this.nextAI = null;
    } else { this.nextTick = this.nextAI = null; } // nobody's here: the world waits
    if (!due.length) due.push(r.lastActive + IDLE_MS);
    await this.setAlarmAt(Math.min(...due), { keepSooner: true });
  }

  async anyTimeAlarm() {
    const G = this.game, r = this.room, now = this.now();
    let changed = false;
    if (this.nextTick != null && now >= this.nextTick - 5) {
      this.nextTick = now + G.tickMs;
      try { const next = G.tick(structuredClone(r.game), now); if (next) { r.game = next; changed = true; } }
      catch (e) { console.error("tick failed", e?.message); }
    }
    if (this.nextAI != null && now >= this.nextAI - 5 && !G.isOver(r.game)) {
      this.nextAI = null;
      for (const s of this.aiReady()) {
        try {
          const action = G.chooseAction(structuredClone(r.game), s.id, { level: s.level ?? midLevel(G), timeLeft: null });
          if (action) { r.game = G.applyAction(structuredClone(r.game), s.id, action); changed = true; }
        } catch (e) { console.error("computer move refused", e?.message); }
        if (G.isOver(r.game)) break;
      }
    }
    if (changed && G.isOver(r.game)) { r.seq = (r.seq ?? 0) + 1; await this.persist(); return this.afterMove(); }
    if (changed) await this.persistSoon({ active: false }); // the world moving alone doesn't keep a room alive
    if (this.saveDue != null && now >= this.saveDue - 5) await this.flush();
    if (!this.someoneHere() && Date.now() - r.lastActive >= IDLE_MS) return this.deleteRoom();
    if (changed) this.afterMove();
    await this.schedule();
  }

  async deleteRoom() {
    for (const w of this.ctx.getWebSockets()) { safeSend(w, { t: "gone" }); try { w.close(4004, "Room closed"); } catch {} }
    await this.ctx.storage.deleteAll();
    this.room = null; this.saveDue = this.nextTick = this.nextAI = this.alarmAt = null;
  }

  async alarm() {
    this.alarmAt = null;
    await this.load();
    if (!this.room) return;
    const G = this.game;
    if (this.anyTimePlay()) return this.anyTimeAlarm();
    await this.flush(); // an any-time game that just ended may still owe a save
    const flagAt = this.flagDue();
    if (flagAt != null && Date.now() >= flagAt - 20) { // a player's game clock ran out
      const s = this.currentSeat();
      if (s && timeLeft(this.room.gameClock, s.id, Date.now() + 20) <= 0) return this.timeout(s.id);
    }
    const due = this.deadline();
    if (due && Date.now() >= due - 50) { // a person ran out of time
      const s = this.currentSeat();
      this.room.clock.expired = true;
      this.room.game = G.note(this.room.game, fill("room.timedOut", { name: s?.name ?? "" })) ?? this.room.game;
      await this.ctx.storage.put("room", this.room); // not persist(): keep the clock and activity time
      await this.schedule();
      return this.broadcastState();
    }
    if (this.aiTurnPending()) {
      const g = this.room.game, s = this.currentSeat();
      const level = s.type === "ai" ? s.level : midLevel(G);
      const gc = this.room.gameClock, t0 = Date.now(), left = gc ? timeLeft(gc, s.id, t0) : null;
      let spent = 0;
      try {
        const action = G.chooseAction(structuredClone(g), s.id, { level, timeLeft: left });
        spent = Date.now() - t0;
        if (gc && spent >= left) return this.timeout(s.id); // the computer thought too long
        this.room.game = G.applyAction(structuredClone(g), s.id, action);
      } catch (e) {
        console.error("computer move refused", e?.message);
        try { if (G.fallbackAction) this.room.game = G.applyAction(structuredClone(g), s.id, G.fallbackAction(g, s.id)); }
        catch { /* leave it; the host can start a new game */ }
      }
      if (this.room.game !== g) this.clockMoved(s.id, Date.now(), spent || Date.now() - t0);
      await this.persist();
      return this.afterMove();
    }
    if (Date.now() - this.room.lastActive >= IDLE_MS) return this.deleteRoom();
    await this.schedule();
  }

  // ---------- sending ----------
  liveSockets() { return this.ctx.getWebSockets().filter((w) => !w.deserializeAttachment()?.closed); }

  publicRoom() {
    const r = this.room, G = this.game;
    const online = new Set(this.liveSockets().map((w) => w.deserializeAttachment()?.seatId).filter(Boolean));
    return {
      code: r.code, settings: r.settings, started: !!r.game, over: !!r.game && G.isOver(r.game),
      game: { id: G.id, name: G.name, minPlayers: G.minPlayers, maxSeats: this.maxSeats(), aiLevels: G.aiLevels, teams: !!G.teams && !this.coop(),
        turnTimes: G.chooseAction && !G.anyTime ? TURN_TIMES : [], timeControls: G.timeControls, anyTime: !!G.anyTime, joinLate: !!G.joinLate, modes: G.modes },
      seats: r.seats.map((s) => ({
        id: s.id, name: s.name, type: s.type, level: s.level ?? null, host: !!s.host, tookOver: !!s.tookOver,
        ready: s.type === "ai" || !!s.host || !!s.ready, team: s.team ?? null, online: s.type === "ai" || online.has(s.id),
      })),
    };
  }
  sendRoom(ws) { safeSend(ws, { t: "room", room: this.publicRoom() }); }
  broadcastRoom() { const room = this.publicRoom(); for (const w of this.liveSockets()) safeSend(w, { t: "room", room }); }
  sendState(ws) {
    const g = this.room.game;
    const view = g ? this.game.viewFor(g, ws.deserializeAttachment()?.seatId ?? null) : null;
    safeSend(ws, { t: "state", game: view, seq: this.room.seq ?? 0, clock: this.clockFor(), clocks: clockView(this.room.gameClock, Date.now()) });
  }
  sendChatLog(ws) { safeSend(ws, { t: "chatLog", lines: this.room.chat ?? [] }); }
  broadcastState() { for (const w of this.liveSockets()) this.sendState(w); }
  afterMove() { // the lobby info changes too when the game has just ended
    if (this.game.isOver(this.room.game)) this.broadcastRoom();
    this.broadcastState();
  }
}

const midLevel = (G) => G.aiLevels.includes("normal") ? "normal" : G.aiLevels[Math.floor((G.aiLevels.length - 1) / 2)];
function safeSend(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch { /* socket already gone */ } }
function json(obj, status = 200) { return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } }); }
