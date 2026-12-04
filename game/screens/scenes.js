// Moments drawn on the game's own canvas (320×224): the "go on" marker, the stage title card, and the
// stage-clear tally. Each is a function (g, world, t, opts) that draws one frame; `t` is frames since the
// moment began. They change nothing in the world.
//
//   drawGo(g, w, w.frame)                         // while w.go > 0 (the lock just cleared)
//   const done = drawTitleCard(g, w, t)           // first frames of a stage; true once it has faded
//   const done = drawStageClear(g, w, t, { names }) // after w.stageDone; true once the tally is shown
//
// The top half is plain logic (tests use it); the draw functions only paint.

import tuning from "../tuning.js";
import { STAGES } from "../data/stages.js";
import { heroesOf } from "../sim/world.js";

const S = () => tuning.ui.scenes;
const W = () => tuning.stage.screenWidth;
const H = 224;

// The go marker blinks: shown on the first half of each blink.
export const goShown = (t) => Math.floor(t / S().goBlink) % 2 === 0;

// Title card: slides in, holds, fades. Returns { x offset, alpha, done }.
export function titleCardAt(t) {
  const { titleIn, titleHold, titleOut } = S();
  if (t < titleIn) { const k = t / titleIn; return { slide: Math.round((1 - k) * (1 - k) * 60), alpha: k, done: false }; }
  if (t < titleIn + titleHold) return { slide: 0, alpha: 1, done: false };
  const k = (t - titleIn - titleHold) / titleOut;
  return { slide: 0, alpha: Math.max(0, 1 - k), done: k >= 1 };
}

// The words on the title card: "Stage 1" and the stage's own title if it has one (the owner names them).
export function titleCardText(stageId) {
  return { top: `Stage ${stageId}`, sub: STAGES[stageId]?.title ?? "" };
}

// Stage-clear tally: each player's points count up from 0 together, then hold. Returns the shown points
// and whether the count has finished (the sound ticks while it runs).
export function tallyAt(points, t) {
  const { tallyDelay, tallyFrames } = S();
  const k = Math.max(0, Math.min(1, (t - tallyDelay) / tallyFrames));
  return { shown: points.map((p) => Math.round(p * k)), counting: k > 0 && k < 1, done: k >= 1 };
}
export const tallyDone = (points, t) => tallyAt(points, t).done && t >= S().tallyDelay + S().tallyFrames + S().tallyHold;

// ---------- drawing ----------

const GOLD = "#f4c632", INK = "#f1e9dc", SHADOW = "#16130f";
const PLAYER = ["#c8553d", "#3d7cc8", "#5c9e3e"];

function text(g, s, x, y, { size = 12, colour = INK, align = "center", alpha = 1 } = {}) {
  g.save();
  g.globalAlpha = alpha;
  g.font = `bold ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = Math.max(2, size / 5); g.strokeStyle = SHADOW;
  g.strokeText(s, x, y);
  g.fillStyle = colour; g.fillText(s, x, y);
  g.restore();
}

// "Go" with a pointing arrow at the right edge, blinking, while the world's go timer runs.
export function drawGo(g, w, t = w.frame ?? 0) {
  if (!(w.go > 0) || !goShown(t)) return;
  const x = W() - 14, y = 52, bob = Math.round(Math.sin(t / 5) * 2);
  g.save();
  g.translate(bob, 0);
  g.beginPath(); // arrow: a stubby shaft and a big head
  g.moveTo(x - 30, y - 5); g.lineTo(x - 14, y - 5); g.lineTo(x - 14, y - 13); g.lineTo(x, y);
  g.lineTo(x - 14, y + 13); g.lineTo(x - 14, y + 5); g.lineTo(x - 30, y + 5); g.closePath();
  g.lineWidth = 3; g.strokeStyle = SHADOW; g.stroke();
  g.fillStyle = GOLD; g.fill();
  g.restore();
  text(g, "Go", x - 44 + bob, y, { size: 16, colour: GOLD, align: "right" });
}

// The stage's title card over the start of the stage.
export function drawTitleCard(g, w, t) {
  const at = titleCardAt(t);
  if (at.done) return true;
  const { top, sub } = titleCardText(w.stageId ?? 1);
  g.save();
  g.globalAlpha = at.alpha * 0.55;
  g.fillStyle = SHADOW; g.fillRect(0, 78, W(), sub ? 62 : 46);
  g.restore();
  text(g, top, W() / 2 - at.slide, 101, { size: 22, colour: GOLD, alpha: at.alpha });
  if (sub) text(g, sub, W() / 2 + at.slide, 126, { size: 12, alpha: at.alpha });
  return false;
}

// "Stage clear" and each player's points counting up. `names` are the heroes' names in player order.
export function drawStageClear(g, w, t, { names = [] } = {}) {
  const heroes = heroesOf(w);
  const tally = tallyAt(heroes.map((h) => h.score ?? 0), t);
  g.save();
  g.globalAlpha = Math.min(1, t / 20) * 0.6;
  g.fillStyle = SHADOW; g.fillRect(0, 0, W(), H);
  g.restore();
  const drop = Math.round(Math.max(0, 1 - t / 16) * -30);
  text(g, "Stage clear", W() / 2, 60 + drop, { size: 24, colour: GOLD });
  const rowH = 22, y0 = 104 - ((heroes.length - 1) * rowH) / 2;
  heroes.forEach((h, i) => {
    if (t < S().tallyDelay - 10 + i * 6) return; // rows arrive one after another
    const y = y0 + i * rowH;
    g.fillStyle = PLAYER[i]; g.fillRect(W() / 2 - 104, y - 7, 16, 14);
    text(g, `P${i + 1}`, W() / 2 - 96, y, { size: 9 });
    text(g, names[i] ?? `Player ${i + 1}`, W() / 2 - 80, y, { size: 12, align: "left" });
    text(g, String(tally.shown[i]), W() / 2 + 104, y, { size: 14, colour: GOLD, align: "right" });
  });
  return tallyDone(heroes.map((h) => h.score ?? 0), t);
}
