// Screens and controls for the template game. Shows the usual wiring of the kit:
// title -> local game (computer or pass-and-play) or online room -> lobby -> game.
// A real game keeps this shape and replaces the board drawing and move input.

import game, { MARKS } from "./rules.js";
import { createLocalMatch, resumeLocalMatch, hasSavedMatch } from "./engine/local.js";
import { hostOnline, joinOnline, lastRoom, roomFromAddress, clockLeft, formatClock } from "./engine/online.js";
import { onlineAvailable } from "./engine/net.js";
import { mountLobby, mountChat } from "./engine/lobby.js";
import { store } from "./engine/store.js";
import { t } from "./engine/strings.js";
import { savedGame, OLD_SAVE } from "./save.js";

const $ = (s) => document.querySelector(s);
const prefs = store(game.id);
let local = null, online = null, lobby = null, chat = null, clockTimer = null;

function show(id) { for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id; }

// ---------- title ----------
function title() {
  local?.stop(); local = null;
  online?.close(); online = null;
  chat?.remove(); chat = null;
  clearInterval(clockTimer);
  $("#myName").value = prefs.get("name", "");
  const saved = savedGame(game); // an old save that can't be picked up is removed, with a message
  $('[data-go="resume"]').hidden = saved !== "ok" || !hasSavedMatch(game);
  $(".online").hidden = !onlineAvailable();
  $('[data-go="rejoin"]').hidden = !lastRoom(game);
  $("#titleError").textContent = saved === "old" ? OLD_SAVE : "";
  show("title");
}
const myName = () => { const n = $("#myName").value.trim(); prefs.set("name", n); return n; };

$("#title").addEventListener("click", async (e) => {
  const go = e.target.closest("[data-go]")?.dataset.go;
  if (!go) return;
  try {
    if (go === "vsComputer") startLocal([{ name: myName() || "You", type: "human" }, { type: "ai", level: $("#level").value }]);
    if (go === "passAndPlay") startLocal([{ type: "human" }, { type: "human" }]);
    if (go === "resume") { local = resumeLocalMatch({ game, onChange: drawLocal }); show("play"); }
    if (go === "host") goOnline(await hostOnline({ game, name: myName(), on: handlers }));
    if (go === "rejoin") goOnline(await joinOnline({ game, code: lastRoom(game).code, name: myName(), on: handlers }));
  } catch (err) { $("#titleError").textContent = err.message; }
});
$("#joinForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try { goOnline(await joinOnline({ game, code: $("#joinCode").value, name: myName(), on: handlers })); }
  catch (err) { $("#titleError").textContent = err.message; }
});
$("#toTitle").onclick = () => { history.replaceState(null, "", location.pathname); title(); };

// ---------- local game ----------
function startLocal(players) {
  local = createLocalMatch({ game, players, settings: { firstPlayer: "random" }, onChange: drawLocal });
  show("play");
}
function drawLocal(m, info) {
  if (m.handoff) {
    $("#handoffText").textContent = t("handoff.pass", { name: m.handoff.to.name });
    $("#handoffGo").textContent = t("handoff.ready", { name: m.handoff.to.name });
    $("#handoffGo").onclick = () => m.confirmHandoff();
    return show("handoff");
  }
  show("play");
  const mine = m.current?.type === "human";
  drawGame(m.view(), { canMove: mine, error: info?.error, again: () => startLocal(m.players) });
}

// ---------- online ----------
const handlers = {
  room: (s) => { lobby?.update(); if (s.room?.started) show("play"); else show("lobby"); if (s.state) drawOnline(s); },
  state: (s) => { if (s.room?.started) { show("play"); drawOnline(s); } },
  chat: (s, line) => chat?.update(line),
  error: (s, text) => { $("#playError").textContent = text; },
  status: (s, st) => { $("#playError").textContent = st === "reconnecting" ? t("net.reconnecting") : ""; },
  gone: () => title(),
};
function goOnline(s) {
  online = s;
  history.replaceState(null, "", `?room=${s.code}`);
  lobby = mountLobby($("#lobby"), s, {
    options: [{ key: "firstPlayer", label: "Who goes first", choices: [{ value: "host", label: "The host" }, { value: "random", label: "Random" }] }],
    onLeave: title,
  });
  chat = mountChat(document.body, s);
  show("lobby");
  clearInterval(clockTimer);
  clockTimer = setInterval(() => { if (online?.state) drawClock(online); }, 500);
}
function drawOnline(s) {
  const g = s.state; if (!g) return;
  const mine = !game.isOver(g) && game.currentPlayerId(g) === s.me;
  drawGame(g, { canMove: mine, me: s.me, act: (a) => s.act(a), again: s.isHost ? () => s.host.newGame() : null });
  drawClock(s);
}
function drawClock(s) {
  const el = $("#status .clock"); if (!el) return;
  const ms = clockLeft(s);
  el.textContent = ms == null ? "" : t("clock.left", { time: formatClock(ms) });
  el.classList.toggle("low", ms != null && ms < 15000);
}

// ---------- the board (shared by both) ----------
function drawGame(g, { canMove, me = null, act = null, again = null, error = "" }) {
  if (g.tooOld) { $("#status").textContent = OLD_SAVE; $("#board").innerHTML = ""; return; } // an online room from before an update that can't be upgraded
  const cur = g.players[g.current];
  const status = g.winner === "draw" ? "A draw." : g.winner !== null ? `${g.players[g.winner].name} wins!`
    : canMove ? (me || local?.players.filter((p) => p.type === "human").length > 1 ? `${cur.name}: your move` : "Your move")
    : `${cur.name} is thinking…`;
  $("#status").innerHTML = `<span>${status}</span><span class="clock"></span>`;
  const board = $("#board");
  board.classList.toggle("locked", !canMove);
  board.innerHTML = g.board.map((c, i) =>
    `<button data-cell="${i}" class="${c === null ? "" : "p" + c} ${g.line?.includes(i) ? "win" : ""}" aria-label="Square ${i + 1}">${c === null ? "" : MARKS[c]}</button>`).join("");
  board.onclick = async (e) => {
    const cell = Number(e.target.closest("[data-cell]")?.dataset.cell);
    if (!canMove || Number.isNaN(cell)) return;
    const res = act ? await act({ type: "mark", cell }) : local.act({ type: "mark", cell });
    $("#playError").textContent = res.ok ? "" : res.error;
  };
  $("#playError").textContent = error ?? "";
  $("#again").hidden = !(game.isOver(g) && again);
  $("#again").onclick = again;
  $("#log").innerHTML = g.log.slice(-6).reverse().map((l) => `<li>${l.msg.replace(/</g, "&lt;")}</li>`).join("");
}

// ---------- start ----------
const invited = roomFromAddress();
title();
if (invited && onlineAvailable()) joinOnline({ game, code: invited, name: prefs.get("name", ""), on: handlers }).then(goOnline)
  .catch((err) => { $("#titleError").textContent = err.message; });
window.__kit = { game, get local() { return local; }, get online() { return online; } }; // for browser tests
