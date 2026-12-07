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
//   const done = drawEnding(g, w, t, { bossAt })     // after the overlord falls; then the score screen
//   const done = drawEasyEnd(g, w, t)                // easy: after stage 5 instead of stage 6
//   const done = drawMap(g, w, t, { from, to })      // between stages 1-5 (after the camp for 1-4)
//
// The top half is plain logic (tests use it); the draw functions only paint.

import tuning from "../tuning.js";
import { STAGES } from "../data/stages.js";
import { heroesOf } from "../sim/world.js";
import { ENDING_PAGES, EPILOGUE, CREDITS } from "../data/ending.js";
import { STOPS, NOTES } from "../data/journey.js";
import { ROUTE, MARKER } from "../art/map.js";
import { NAME } from "../data/name.js";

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

// The ending, in parts with the original's lengths where research found them (modes.md "Ending"):
// the scene over the world (steps 2-5: 180 + 120 + 180 + 60), a fade, the text pages (800 in all), a fade,
// the party (epilogue: 180 + 60 + 180 + fade + 60), then the credits a page at a time.
export function endingParts() {
  const E = S().ending;
  return [
    ["burst", E.burst], ["glow", E.glow], ["rise", E.rise], ["hush", E.hush], ["fade", E.fade],
    ...ENDING_PAGES.map((_, i) => [`text${i}`, Math.round(E.text / ENDING_PAGES.length)]),
    ["fade2", E.fade], ["party", E.party],
    ...CREDITS.map((_, i) => [`credits${i}`, E.creditPage]),
    ["name", E.creditPage],
  ];
}
// Which part `t` is in, and frames into it. Past the end: done.
export function endingAt(t) {
  let start = 0;
  for (const [part, len] of endingParts()) {
    if (t < start + len) return { part, t: t - start, len, start, done: false };
    start += len;
  }
  return { part: "end", t: t - start, len: 0, start, done: true };
}
export const endingLength = () => endingParts().reduce((n, [, len]) => n + len, 0);
// A button skips to the next part, once the world scene is over (the text and credits can be skipped).
export function endingSkip(t) {
  const at = endingAt(t);
  return ["burst", "glow", "rise", "hush"].includes(at.part) ? t : at.start + at.len;
}

// Easy's end (research, modes.md "Easy setting"): fade to dark (about 21 frames), the message types a
// letter every 4 frames, all over 800 frames, then a fade out (about 21); the score screen follows.
export const EASY_END = "Well fought! But the robots aren't finished. Play on normal or hard to end this for good.";
export const easyEndText = () => ({ top: "Well fought", lines: wrap(EASY_END, 34) });
export function easyEndAt(t) {
  const E = S().easyEnd, typed = Math.min(EASY_END.length, Math.floor(Math.max(0, t - E.fade) / E.letter));
  return { typed, fadeIn: Math.min(1, t / E.fade), fadeOut: Math.max(0, (t - E.fade - E.text) / E.fade), done: t >= E.fade * 2 + E.text };
}
export const easyEndDone = (t) => easyEndAt(t).done;

// The map between stages (research, modes.md "Between stages"): the note types one letter every 4 frames,
// then holds 180 frames; start skips the lot. Our marker walks the route while the note types.
export function mapAt(t, from) {
  const note = NOTES[from] ?? "", M = S().map;
  const typed = Math.min(note.length, Math.floor(Math.max(0, t - M.delay) / M.letter));
  const walk = Math.max(0, Math.min(1, t / M.walk));
  const length = M.delay + note.length * M.letter + M.hold;
  return { note, typed, shown: note.slice(0, typed), walk, length, done: t >= length };
}
// The dots of the leg out of stage `from` (art's ROUTE), both stops included.
export function legDots(from) {
  const leg = ROUTE.filter((p) => p.leg === from), start = ROUTE.find((p) => p.stop === from);
  return start && leg[0] !== start ? [start, ...leg] : leg; // a stop's dot belongs to the leg leading into it
}
// Where the marker is: eased along art's dotted route from one stop to the next. Also how many of the
// leg's dots it has passed (they turn red behind it).
export function mapMarker(from, to, walk) {
  const dots = legDots(from), k = walk * walk * (3 - 2 * walk);
  if (dots.length < 2) { const a = STOPS[from] ?? STOPS[1]; return { x: a.x, y: a.y, passed: 0 }; }
  const f = k * (dots.length - 1), i = Math.min(dots.length - 2, Math.floor(f)), r = f - i;
  const a = dots[i], b = dots[i + 1];
  return { x: Math.round(a.x + (b.x - a.x) * r), y: Math.round(a.y + (b.y - a.y) * r), passed: Math.floor(f) + 1 };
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

// Seeded little numbers for sparks and confetti (no Math.random: same every time).
const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

function sparks(g, x, y, t, n, colour, spread) {
  for (let i = 0; i < n; i++) {
    const a = hash(i * 7 + 1) * Math.PI * 2, sp = 0.6 + hash(i * 13 + 5) * 1.4, life = (t * sp + hash(i) * 40) % 60;
    const r = life * spread / 60;
    g.globalAlpha = 1 - life / 60;
    g.fillStyle = colour;
    g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 10 + Math.sin(a) * r * 0.6), 2, 2);
  }
  g.globalAlpha = 1;
}

// The ending. Draw it over the world for the first parts (play.js keeps drawing the world, stops
// stepping it); then it covers the screen. `bossAt` is where the overlord fell ({ x, y } on screen).
// Returns true when it's over: show openGameOver({ title: "The end" }).
export function drawEnding(g, w, t, { bossAt = { x: W() / 2, y: 160 }, top = 147 } = {}) {
  const at = endingAt(t), cx = w.camera?.x ?? 0;
  const heroes = heroesOf(w).filter((h) => h.state !== "out").map((h) => ({ x: Math.round(h.x - cx), y: Math.round(top + h.z - (h.gy || 0) - (h.y || 0)) })); // on the floor under them (terrain), as play.js
  const k = at.len ? at.t / at.len : 1;
  if (at.part === "burst") sparks(g, bossAt.x, bossAt.y, at.t, 40, "#ff7a4a", 40);
  if (at.part === "glow" || at.part === "rise" || at.part === "hush") {
    for (const h of heroes) {
      const lift = at.part === "glow" ? 0 : at.part === "rise" ? at.t * 0.5 : 90; // rises 90 px, then holds
      g.save(); g.globalAlpha = 0.75 + 0.2 * Math.sin(t / 6);
      const grad = g.createRadialGradient(h.x, h.y - 24 - lift, 2, h.x, h.y - 24 - lift, 40);
      grad.addColorStop(0, "#fffbe0"); grad.addColorStop(0.4, "rgba(255,226,120,.7)"); grad.addColorStop(1, "rgba(244,198,50,0)");
      g.fillStyle = grad; g.fillRect(h.x - 40, h.y - 64 - lift, 80, 80);
      if (at.part !== "glow") { g.globalAlpha = 0.35; g.fillStyle = "#fff6c8"; g.fillRect(h.x - 6, 0, 12, h.y - lift); } // a column of light
      g.restore();
      sparks(g, h.x, h.y - lift, t, 12, GOLD, 24);
    }
    if (at.part !== "glow") { g.save(); g.globalAlpha = Math.min(0.5, (at.part === "hush" ? 1 : k) * 0.5); g.fillStyle = "#fff6c8"; g.fillRect(0, 0, W(), H); g.restore(); }
  }
  if (at.part === "fade" || at.part === "fade2") {
    g.save(); g.globalAlpha = at.part === "fade" ? k : 1; g.fillStyle = "#000"; g.fillRect(0, 0, W(), H); g.restore();
    return false;
  }
  if (at.part.startsWith("text")) {
    const lines = ENDING_PAGES[+at.part.slice(4)];
    g.fillStyle = "#000"; g.fillRect(0, 0, W(), H);
    const a = Math.min(1, at.t / 20, (at.len - at.t) / 20);
    lines.forEach((l, i) => text(g, l, W() / 2, 90 + i * 20 - (lines.length - 1) * 10, { size: 12, alpha: a }));
  }
  if (at.part === "party") {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1b1640"); sky.addColorStop(0.6, "#5a2c3c"); sky.addColorStop(0.61, "#6e3a1e"); sky.addColorStop(1, "#3a2010");
    g.fillStyle = sky; g.fillRect(0, 0, W(), H);
    for (let i = 0; i < 16; i++) { // bunting
      const x = i * 21, y = 40 + Math.sin(i / 2.5) * 6;
      g.fillStyle = ["#c8553d", "#f4c632", "#3d7cc8", "#5c9e3e"][i % 4];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y); g.lineTo(x + 8, y + 12); g.fill();
    }
    for (let i = 0; i < 70; i++) { // confetti falling
      const x = hash(i * 3) * W(), y = (hash(i * 5) * H + at.t * (0.6 + hash(i) * 0.8)) % H;
      g.fillStyle = ["#c8553d", "#f4c632", "#3d7cc8", "#5c9e3e", "#f1e9dc"][i % 5];
      g.fillRect(Math.round(x), Math.round(y), 2, 3);
    }
    g.fillStyle = "#1a0f0a";
    for (let i = 0; i < 20; i++) { // the crowd, bobbing: heads, shoulders, some arms up
      const x = Math.round(4 + i * 16.5 + hash(i * 11) * 6), bob = Math.round(Math.abs(Math.sin(at.t / 8 + i)) * 3);
      const top = H - 46 - Math.round(hash(i) * 12) - bob, wide = 12 + Math.round(hash(i * 3) * 4);
      g.beginPath(); g.arc(x, top, 5, 0, 7); g.fill();                                          // head
      g.beginPath(); g.moveTo(x - wide / 2, H); g.lineTo(x - wide / 2, top + 12); g.quadraticCurveTo(x - wide / 2, top + 6, x - 3, top + 6);
      g.lineTo(x + 3, top + 6); g.quadraticCurveTo(x + wide / 2, top + 6, x + wide / 2, top + 12); g.lineTo(x + wide / 2, H); g.fill(); // shoulders
      if (i % 2 === 0) { g.fillRect(x - wide / 2 - 1, top - 8 + (bob ? 0 : 2), 3, 18); g.fillRect(x + wide / 2 - 2, top - 8 + (bob ? 2 : 0), 3, 18); } // arms up
    }
    text(g, EPILOGUE, W() / 2, 80, { size: 13, colour: GOLD, alpha: Math.min(1, at.t / 30) });
    if (at.t > at.len - 21) { g.save(); g.globalAlpha = (at.t - (at.len - 21)) / 21; g.fillStyle = "#000"; g.fillRect(0, 0, W(), H); g.restore(); }
  }
  if (at.part.startsWith("credits") || at.part === "name") {
    g.fillStyle = "#000"; g.fillRect(0, 0, W(), H);
    const [head, ...lines] = at.part === "name" ? [NAME, "The end"] : CREDITS[+at.part.slice(7)];
    const a = Math.min(1, at.t / 30, (at.len - at.t) / 30), slide = Math.max(0, 24 - at.t * 0.25); // slides in at 0.25 px a frame (research)
    text(g, head, W() / 2, 80 + slide, { size: at.part === "name" ? 20 : 14, colour: GOLD, alpha: a });
    lines.filter(Boolean).forEach((l, i) => text(g, l, W() / 2, 108 + slide + i * 18, { size: 12, alpha: a }));
  }
  return at.done;
}

// Easy's early end, after stage 5: the screen goes dark and the message types out, then the score screen.
export function drawEasyEnd(g, w, t) {
  const at = easyEndAt(t);
  g.save(); g.globalAlpha = at.fadeIn; g.fillStyle = "#000"; g.fillRect(0, 0, W(), H); g.restore();
  let left = at.typed; // wrapped first, so words don't jump lines as they type
  const lines = wrap(EASY_END, 34);
  lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; if (part) text(g, part, 34, 92 + i * 18 - (lines.length - 1) * 9, { size: 12, align: "left" }); });
  if (at.fadeOut > 0) { g.save(); g.globalAlpha = Math.min(1, at.fadeOut); g.fillStyle = "#000"; g.fillRect(0, 0, W(), H); g.restore(); }
  return at.done;
}

// The stand-in map until art's picture: parchment, a river, hills, the route and the stops.
function standInMap(g) {
  g.fillStyle = "#d9c28e"; g.fillRect(0, 0, W(), H);
  for (let i = 0; i < 400; i++) { g.fillStyle = hash(i) > 0.5 ? "#cdb37c" : "#e3cf9e"; g.fillRect(Math.floor(hash(i * 3) * W()), Math.floor(hash(i * 7) * H), 2, 2); }
  g.strokeStyle = "#5a87a8"; g.lineWidth = 4; g.beginPath(); // the river
  g.moveTo(0, 120); g.bezierCurveTo(60, 110, 90, 170, 130, 150); g.bezierCurveTo(170, 130, 180, 200, 230, 224); g.stroke();
  g.fillStyle = "#9a7c4a"; // hills
  for (const [x, y] of [[180, 130], [200, 136], [214, 128], [176, 104], [226, 112]]) { g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x, y - 14); g.lineTo(x + 10, y); g.fill(); }
  g.fillStyle = "#6b4e2e"; g.fillRect(280, 22, 20, 18); g.fillRect(277, 18, 5, 6); g.fillRect(287, 18, 5, 6); g.fillRect(297, 18, 5, 6); // fortress
  g.strokeStyle = "#7a2e1e"; g.lineWidth = 3; g.strokeRect(3, 3, W() - 6, H - 6);
}

// The map between stages: route so far, the marker walking from one stop to the next, the typed note.
// `picture` is art's map (an image, 320x224) when there is one.
export function drawMap(g, w, t, { from = 1, to = from + 1, picture = null } = {}) {
  const at = mapAt(t, from);
  if (picture) g.drawImage(picture, 0, 0, W(), H); else standInMap(g);
  const ids = Object.keys(STOPS).map(Number).sort((a, b) => a - b);
  const m = mapMarker(from, to, at.walk);
  // Art's dotted route: legs already walked in red, the one being walked turns red behind the marker.
  const legI = {};
  for (const p of ROUTE) {
    const n = (legI[p.leg] = (legI[p.leg] ?? -1) + 1);
    if (p.stop) continue;
    const walked = p.leg < from || (p.leg === from && n + (from > 1 ? 1 : 0) < m.passed);
    g.fillStyle = SHADOW; g.fillRect(p.x - 2, p.y - 2, 4, 4);
    g.fillStyle = walked ? "#d43a2a" : "#efe2c0"; g.fillRect(p.x - 1, p.y - 1, 2, 2);
  }
  for (const id of ids) {
    const s = STOPS[id], done = id <= from;
    g.fillStyle = SHADOW; g.beginPath(); g.arc(s.x, s.y, 5, 0, 7); g.fill();
    g.fillStyle = done ? "#d43a2a" : id === to ? GOLD : "#efe2c0"; g.beginPath(); g.arc(s.x, s.y, 3.5, 0, 7); g.fill();
    text(g, String(id), s.x + 9, s.y, { size: 9, colour: id === to ? GOLD : INK, align: "left" });
  }
  // Art's flag marker, waving (2 frames), its foot on the route.
  const frame = MARKER.frames[Math.floor(t / MARKER.each) % MARKER.frames.length];
  const ox = m.x - MARKER.foot.x, oy = m.y - MARKER.foot.y;
  frame.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === ".") return;
    g.fillStyle = MARKER.palette[c.charCodeAt(0) - 65]; g.fillRect(ox + x, oy + y, 1, 1);
  }));
  // The note, typed into a box along the bottom (wrapped to the canvas).
  // The box goes along the top when either stop is low on the map, so it never covers them.
  const by = mapBoxTop(from, to);
  g.save(); g.globalAlpha = 0.82; g.fillStyle = SHADOW; g.fillRect(8, by, W() - 16, 42); g.restore();
  text(g, `Stage ${to}${STOPS[to]?.label ? ": " + STOPS[to].label : ""}`, 16, by + 9, { size: 10, colour: GOLD, align: "left" });
  let left = at.typed; // wrap the whole note first, so words don't jump lines as they type
  wrap(at.note, 52).forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; if (part) text(g, part, 16, by + 24 + i * 13, { size: 10, align: "left" }); });
  return at.done;
}

// Top of the note box: along the bottom, unless a stop of this leg sits where it would be.
export const mapBoxTop = (from, to) => ([STOPS[from], STOPS[to]].some((p) => p && p.y > H - 64) ? 8 : H - 50);

// Splits words into lines of at most `n` letters.
export function wrap(s, n) {
  const out = [];
  for (const word of s.split(" ")) {
    const last = out[out.length - 1];
    if (last !== undefined && (last + " " + word).length <= n) out[out.length - 1] = last + " " + word;
    else out.push(word);
  }
  return out.filter((l) => l !== "");
}
