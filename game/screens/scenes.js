// Moments drawn on the game's own canvas (320×224): the "go on" marker, the stage title card, and the
// stage-clear tally. Each is a function (g, world, t, opts) that draws one frame; `t` is frames since the
// moment began. They change nothing in the world.
//
//   drawGo(g, w, w.frame)                         // while w.go > 0 (the lock just cleared)
//   const done = drawTitleCard(g, w, t)           // first frames of a stage; true once it has faded
//   const done = drawStageClear(g, w, t, { names }) // after w.stageDone; true once the tally is shown
//   drawCampHints(g, w)                           // every frame of the camp (w.camp), over the actors
//   const done = drawCampEnd(g, w, t, { names })  // once w.camp.done; true when the morning card is over
//   const done = drawRoundStart(g, w, t, { round }) // duel: before each round (research: 180 frames)
//   const done = drawRoundWon(g, w, t, { round })   // duel: every enemy of the round beaten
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

// The camp between stages (fight's thief.js): who's asleep (with where to draw "press a button"), and
// whether to show the hint about the thieves (the first few seconds once a thief is in).
export function campHints(w, top = STAGES[w.camp?.after ?? w.stageId]?.street?.top ?? 147) {
  const c = w.camp;
  if (!c) return { sleeping: [], kick: false };
  const cx = w.camera?.x ?? 0;
  const sleeping = heroesOf(w).map((h, i) => ({ h, i })).filter(({ h }) => h.state === "sleep")
    .map(({ h, i }) => ({ i, x: Math.round(h.x - cx), y: Math.round(top + h.z) }));
  const thief = w.actors.some((a) => a.type === "thief" && !a.gone);
  return { sleeping, kick: !c.done && thief && c.t <= S().campHintFrames };
}

// The morning card after the camp: "Morning", the next stage, and each player's pots now.
export function campEndText(w) {
  const next = (w.camp?.after ?? w.stageId ?? 1) + 1;
  return { top: "Morning", sub: `On to stage ${next}` };
}
export const campEndDone = (t) => t >= S().campEndFrames;

// Duel round cards. The round's card holds for the original's 180-frame intro (start may skip it).
export const roundStartDone = (t) => t >= tuning.ui.scenes.duelIntro;
export const roundWonDone = (t) => t >= tuning.ui.scenes.roundWon;
export function roundStartText(round, total = tuning.mode.duelRounds) {
  return { top: round === total ? "Last round" : `Round ${round}`, sub: `${round} of ${total}`, go: "Fight" };
}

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

function pot(g, x, y, full = true) {
  g.fillStyle = SHADOW; g.fillRect(x - 1, y - 1, 9, 11);
  g.fillStyle = full ? "#b8642f" : "#3a2c22"; g.fillRect(x, y + 2, 7, 7); g.fillRect(x + 2, y, 3, 2);
  if (full) { g.fillStyle = "#f0c27a"; g.fillRect(x + 1, y + 3, 5, 1); }
}

// Over the camp: "Zzz" and "Press a button" over each sleeping hero, and the thieves hint at the top.
export function drawCampHints(g, w, { top } = {}) {
  const { sleeping, kick } = campHints(w, top);
  const t = w.camp?.t ?? 0;
  for (const s of sleeping) {
    const z = Math.floor(t / 20) % 3;
    text(g, "z".repeat(z + 1), s.x + 10, s.y - 34 - z * 2, { size: 10, colour: "#cfd8ff", align: "left" });
    if (Math.floor(t / 30) % 2 === 0) text(g, "Press a button", s.x, s.y - 50, { size: 9, colour: INK });
    g.fillStyle = PLAYER[s.i]; g.fillRect(s.x - 3, s.y - 61, 6, 4);
  }
  if (kick) {
    g.save(); g.globalAlpha = 0.6; g.fillStyle = SHADOW; g.fillRect(0, 10, W(), 22); g.restore();
    text(g, "Kick the thieves for their sacks", W() / 2, 21, { size: 12, colour: GOLD });
  }
}

// The morning card after the camp, fading in; each player's pots under it.
export function drawCampEnd(g, w, t, { names = [] } = {}) {
  const { top, sub } = campEndText(w);
  const k = Math.min(1, t / 30);
  g.save(); g.globalAlpha = k * 0.7; g.fillStyle = "#f4c06a"; g.fillRect(0, 0, W(), H); g.restore(); // dawn
  g.save(); g.globalAlpha = k * 0.5; g.fillStyle = SHADOW; g.fillRect(0, 0, W(), H); g.restore();
  text(g, top, W() / 2, 64, { size: 24, colour: GOLD, alpha: k });
  text(g, sub, W() / 2, 90, { size: 13, alpha: k });
  heroesOf(w).forEach((h, i) => {
    const y = 122 + i * 22;
    if (k < 1) return;
    g.fillStyle = PLAYER[i]; g.fillRect(W() / 2 - 104, y - 7, 16, 14);
    text(g, `P${i + 1}`, W() / 2 - 96, y, { size: 9 });
    text(g, names[i] ?? `Player ${i + 1}`, W() / 2 - 80, y, { size: 12, align: "left" });
    const cap = tuning.magic.potCap[h.role] ?? 0;
    for (let p = 0; p < cap; p++) pot(g, W() / 2 + 104 - (cap - p) * 10, y - 5, p < (h.pots ?? 0));
  });
  return campEndDone(t);
}

// Duel: the round's card, then "Fight" for the last second.
export function drawRoundStart(g, w, t, { round = 1 } = {}) {
  const { top, sub, go } = roundStartText(round);
  const end = tuning.ui.scenes.duelIntro, fight = t >= end - 50;
  g.save(); g.globalAlpha = 0.55; g.fillStyle = SHADOW; g.fillRect(0, 74, W(), 70); g.restore();
  if (!fight) {
    const at = titleCardAt(Math.min(t, tuning.ui.scenes.titleIn + 1));
    text(g, top, W() / 2 - at.slide, 100, { size: 24, colour: GOLD, alpha: at.alpha });
    text(g, sub, W() / 2 + at.slide, 126, { size: 12, alpha: at.alpha });
  } else {
    const k = Math.min(1, (t - (end - 50)) / 8);
    text(g, go, W() / 2, 109, { size: Math.round(20 + 12 * k), colour: "#ff7a4a" });
  }
  return roundStartDone(t);
}

// Duel: "Round won" and how much health carries on.
export function drawRoundWon(g, w, t, { round = 1 } = {}) {
  const h = heroesOf(w)[0];
  const drop = Math.round(Math.max(0, 1 - t / 14) * -24);
  g.save(); g.globalAlpha = Math.min(1, t / 15) * 0.5; g.fillStyle = SHADOW; g.fillRect(0, 0, W(), H); g.restore();
  text(g, round >= tuning.mode.duelRounds ? "All rounds won" : "Round won", W() / 2, 84 + drop, { size: 24, colour: GOLD });
  if (h && t > 20) {
    const bars = h.health?.bars ?? 0;
    text(g, `${bars} bar${bars === 1 ? "" : "s"} carry on`, W() / 2, 114, { size: 12 });
  }
  return roundWonDone(t);
}
