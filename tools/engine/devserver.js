// Local stand-in for Cloudflare, to test online play without uploading anything.
//
//   node tools/engine/devserver.js [port]       then open http://localhost:8787 in two browsers
//
// Serves the game's `game` folder and runs its server/worker.js with in-memory rooms and a
// minimal WebSocket implementation (plain Node 20+, no packages). From Moku's devserver.

import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeRoom } from "./testkit.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const gameRoot = path.resolve(here, "..", "..");              // <game>/tools/engine -> <game>

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".wasm": "application/wasm", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".gif": "image/gif", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
  ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};

// ---------- the browser side of a WebSocket, over a raw socket ----------
class NodeSocket {
  constructor(sock, onMessage, onClose) {
    this.sock = sock; this.att = null; this.buf = Buffer.alloc(0); this.open = true;
    sock.on("data", (d) => { this.buf = Buffer.concat([this.buf, d]); this.parse(onMessage, onClose); });
    sock.on("close", () => { if (this.open) { this.open = false; onClose(); } });
    sock.on("error", () => {});
  }
  serializeAttachment(v) { this.att = structuredClone(v); }
  deserializeAttachment() { return this.att && structuredClone(this.att); }
  send(text) {
    if (!this.open) throw new Error("closed");
    const payload = Buffer.from(text), n = payload.length;
    const head = n < 126 ? Buffer.from([0x81, n])
      : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255])
      : (() => { const b = Buffer.alloc(10); b[0] = 0x81; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })();
    this.sock.write(Buffer.concat([head, payload]));
  }
  close() { if (this.open) { this.open = false; try { this.sock.end(Buffer.from([0x88, 0])); } catch {} } }
  parse(onMessage, onClose) {
    while (this.buf.length >= 2) {
      const op = this.buf[0] & 15, masked = this.buf[1] & 128;
      let len = this.buf[1] & 127, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      const mask = masked ? this.buf.subarray(off, off + 4) : null; if (masked) off += 4;
      if (this.buf.length < off + len) return;
      const data = Buffer.from(this.buf.subarray(off, off + len));
      if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(off + len);
      if (op === 1) onMessage(data.toString());
      else if (op === 8) { const was = this.open; this.close(); if (was) onClose(); return; }
      else if (op === 9) this.sock.write(Buffer.concat([Buffer.from([0x8a, data.length]), data]));
    }
  }
}

export async function startServer({ port = 8787, root = gameRoot, quiet = false } = {}) {
  const mod = await import(pathToFileURL(path.join(root, "server", "worker.js")).href);
  const worker = mod.default;
  const kinds = (worker?.rooms ?? [{ base: worker?.base ?? "/api", binding: worker?.binding ?? "ROOMS", roomClass: "GameRoom" }])
    .map((k) => ({ ...k, RoomClass: mod[k.roomClass], rooms: new Map() }));
  for (const k of kinds) if (!k.RoomClass) throw new Error(`server/worker.js must export class ${k.roomClass}`);
  if (!worker?.fetch) throw new Error("server/worker.js must export default makeWorker(...)");
  const gameDir = path.join(root, "game");

  const env = { ASSETS: { fetch: async (request) => serveFile(new URL(request.url).pathname) } };
  for (const k of kinds) {
    const roomFor = (code) => { if (!k.rooms.has(code)) k.rooms.set(code, makeRoom(k.RoomClass)); return k.rooms.get(code); };
    env[k.binding] = {
      idFromName: (name) => name,
      get: (id) => ({ fetch: (input, init) => roomFor(id).room.fetch(input instanceof Request ? input : new Request(input, init)) }),
    };
  }

  function serveFile(pathname) {
    let rel = decodeURIComponent(pathname);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.join(gameDir, rel);
    if (!file.startsWith(gameDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return new Response("Not found", { status: 404 });
    return new Response(fs.readFileSync(file), { headers: { "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store" } });
  }

  const server = http.createServer(async (req, res) => {
    try {
      let body;
      if (!["GET", "HEAD"].includes(req.method)) { const chunks = []; for await (const c of req) chunks.push(c); body = Buffer.concat(chunks); }
      const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body });
      const out = await worker.fetch(request, env);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
    } catch (e) { console.error(e); res.writeHead(500); res.end("error"); }
  });

  for (const k of kinds) k.wsPath = new RegExp(`^${k.base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/rooms/([A-Za-z]{5})/ws$`);
  server.on("upgrade", async (req, sock) => {
    const pathname = new URL(req.url, "http://x").pathname;
    const k = kinds.find((x) => x.wsPath.test(pathname)), code = k && pathname.match(k.wsPath)[1].toUpperCase();
    if (!code || !k.rooms.has(code) || !(await k.rooms.get(code).room.load())) { sock.end("HTTP/1.1 404 Not Found\r\n\r\n"); return; }
    const { room, ctx } = k.rooms.get(code);
    const accept = crypto.createHash("sha1").update(req.headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const ws = new NodeSocket(sock, (text) => room.webSocketMessage(ws, text), () => { ctx.sockets.delete(ws); room.webSocketClose(ws); });
    room.acceptSocket(ws);
  });

  await new Promise((resolve) => server.listen(port, resolve));
  if (!quiet) console.log(`Test server for ${path.basename(root)}: http://localhost:${port}  (Ctrl+C to stop)`);
  return server;
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  await startServer({ port: Number(process.argv[2] ?? 8787) });
}
