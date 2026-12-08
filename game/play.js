// The game in play: runs fight's world (game/sim) at 60 frames a second, draws it with art's pictures,
// and opens ui's HUD, pause, continue and game-over screens. The page (app.js) starts it from the menus.
//
//   const run = startPlay({ input, prefs, settings, onQuit });   // settings: what the menus' onStart gives
//   run.close();

import { createWorld, stepWorld, heroesOf } from "./sim/world.js";
import { continueHero, finished } from "./sim/run.js";
import { STAGES } from "./data/stages.js";
import { tuning } from "./tuning.js";
import { drawHero, drawEnemy, unpackRow, ENEMIES, ENEMY_ANIM, MORE_ANIM, PROPS } from "./art/sprites.js";
import { ANIM as HERO_ANIM } from "./art/heroes.js";
import { BEASTS, ANIM as BEAST_ANIM, SIZE as BEAST_SIZE, FOOT as BEAST_FOOT, RIDER_SEAT, FLAMES } from "./art/beasts.js";
import { ITEMS, THIEVES, THIEF_ANIM, THIEF_SIZE, THIEF_FOOT } from "./art/items.js";
import { drawSpellScene } from "./art/spells.js";
import { SIZE as PORTAL_SIZE, CENTRE as PORTAL_CENTRE, AT as PORTAL_AT, PALETTE as PORTAL_PAL, ANIM as PORTAL_ANIM, FRAMES as PORTAL_FRAMES } from "./art/portal.js";
import { openHud, hudView } from "./screens/hud.js";
import { openPause, openGameOver, openDuelLadder, openDuelResult, continueQueue } from "./screens/overlays.js";
import { drawGo, drawTitleCard, drawStageClear, drawCampHints, drawCampEnd, drawEnding, drawEasyEnd, drawMap, drawRoundStart, drawRoundWon, endingAt, endingSkip } from "./screens/scenes.js";
import { nextStage } from "./sim/stage.js";
import { groundAt } from "./sim/terrain.js";
import { createDuel, nextRound } from "./sim/duel.js";
import { cleanOptions } from "./screens/menus.js";
import { heroById } from "./screens/roster.js";
import { startCamp } from "./sim/thief.js";
import { FIRE, FLAME } from "./art/camp.js";
import { playEvents, sceneSounds } from "./sfx.js";
import { play as sound, unlock, applyVolumes, playMusic, stopMusic } from "./sound.js";

const W = tuning.stage.screenWidth, H = 224, STEP = 1000 / 60;

// ---------- which picture shows ----------

// Enemy kinds (fight) -> art's enemies. Locals pick one of art's 15 people, the same one all stage.
const ENEMY_ART = { soldierA: "ape", soldierB: "rat", thrower: "dog", giant: "giant", overlord: "boss", hulk: "gulper", tallSoldier: "stalker", knight: "spore" };
const LOCALS = Object.entries(ENEMIES).filter(([, e]) => e.group === "local");
const BEAST_ART = Object.fromEntries(Object.entries(BEASTS).map(([id, b]) => [b.kind, id]));
const HERO_MOVE = { slash: "slash", jab: "jab", comboHit: "combo", finisher: "finisher", heavySwing: "heavy", grab: "grab", dashAttack: "dash", downStab: "downStab", jumpAttack: "jumpAttack", dashJumpThrust: "thrust", backAttack: "back" };

function hashOf(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function enemyArt(e) {
  if (e.group === "local") {
    const same = LOCALS.filter(([, l]) => l.kind === e.type);
    const pool = same.length ? same : LOCALS;
    return pool[hashOf(e.id) % pool.length][0];
  }
  return ENEMY_ART[e.type] ?? "ape";
}

// A frame from an animation `t` frames in: loops for stand/walk, holds the last frame for one-off moves.
function pick(anim, t, role, loop) {
  if (!anim) return null;
  const fr = Array.isArray(anim.frames) ? anim.frames : anim.frames[role];
  // `times`: frames per picture (enemy moves from research); otherwise every picture lasts `each`
  if (anim.times && !loop) { let i = 0, left = t; while (i < fr.length - 1 && left >= anim.times[i]) left -= anim.times[i++]; return fr[i]; }
  const each = typeof anim.each === "object" ? anim.each[role] : anim.each || 8;
  const i = Math.floor(t / each);
  return fr[loop ? i % fr.length : Math.min(i, fr.length - 1)];
}

function knockedFrame(a) { return a.y > 0 ? "fly0" : "lie0"; }

function heroFrame(h) {
  const t = h.move?.t ?? h.t ?? 0, A = HERO_ANIM;
  switch (h.state) {
    case "walk": return pick(A.walk, h.t, h.role, true);
    case "run": return pick(A.run, h.t, h.role, true);
    case "jump": case "bounce": {
      const m = h.move && HERO_MOVE[h.move.name];
      if (m && A[m]) return pick(A[m], t, h.role, false);
      return h.vy > 1 ? "jump0" : h.vy > -1 ? "jump1" : "jump2";
    }
    case "dash": return "dash0";
    case "attack": case "back": {
      const m = HERO_MOVE[h.move?.name] ?? (h.state === "back" ? "back" : "slash");
      if (m === "grab" && h.move?.victim) return "hold0";
      return pick(A[m] ?? A.slash, t, h.role, false);
    }
    case "cast": return pick(A.cast, h.t, h.role, true);
    case "hurt": return "hurt0";
    case "knocked": case "down": case "dead": return knockedFrame(h);
    case "thrown": return h.y > 0 ? "thrown0" : "lie0";
    case "getup": return pick(A.getUp, h.t, h.role, false);
    case "held": return "held0";
    case "sleep": return pick(A.sleep, h.t, h.role, true);
    case "mount": return "mount0";
    case "rideAttack": return "ride1";
    default: return h.riding ? "ride0" : pick(A.stand, h.t, h.role, true);
  }
}

function enemyFrame(e) {
  const t = e.move?.t ?? e.t ?? 0, A = ENEMY_ANIM, art = ENEMIES[enemyArt(e)];
  const has = (f) => !!art.frames[f];
  let f;
  switch (e.state) {
    case "walk": case "leave": case "flee": f = pick(A.walk, e.t, null, true); break;
    case "rush": f = has("dash0") ? "dash0" : pick(A.walk, e.t, null, true); break;
    case "attack": {
      const n = e.move?.name, anim = A[n] ?? MORE_ANIM[n] ?? A.swing1;
      f = pick(anim, t, null, false); break;
    }
    case "dash": { // the charge (run in, then the hop), the spore knight's leap and hop attack
      const mv = e.move ?? {}, up = e.vy > 0;
      if (mv.name === "leap") f = mv.phase === "run" ? pick(MORE_ANIM.leapRun, e.t, null, true) : up ? "jump0" : "dive0";
      else if (mv.name === "hopAttack") f = mv.phase === "crouch" ? "hopCrouch0" : up ? "jump0" : "fallCut0";
      else f = mv.leaping ? "dash0" : pick(A.walk, e.t * 2, null, true);
      break;
    }
    case "hurt": f = "hurt0"; break;
    case "knocked": case "down": case "dead": f = knockedFrame(e); break;
    case "thrown": f = e.y > 0 ? "thrown0" : "lie0"; break;
    case "getup": f = pick(A.getUp, e.t, null, false); break;
    case "held": f = "held0"; break;
    case "jump": f = e.vy > 0 ? "jump0" : "dive0"; break; // jumping up at a hero on high ground
    case "flash": f = "lie0"; break;                         // a beaten local lying still, then fading
    case "pit": f = "hurt0"; break;                          // sinking into a pit or the water
    case "mount": f = "mount0"; break;
    case "rideAttack": f = "ride1"; break;
    default: f = e.riding ? "ride0" : pick(A.stand, e.t, null, true);
  }
  return has(f) ? f : "stand0";
}

// ---------- pictures that aren't heroes or enemies ----------

const LETTERS_CACHE = new Map();
// palette + rows (run-length or plain) -> a canvas. `box` is the frame size, `at` where the rows start.
function paint(key, palette, rows, box, at = { x: 0, y: 0 }, flip = false) {
  const k = key + (flip ? "/f" : "");
  if (LETTERS_CACHE.has(k)) return LETTERS_CACHE.get(k);
  const c = document.createElement("canvas");
  c.width = box.w; c.height = box.h;
  const g = c.getContext("2d"), img = g.createImageData(box.w, box.h);
  const rgb = palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  rows.forEach((row, j) => unpackRow(row).forEach((n, i) => {
    if (!n || !rgb[n - 1]) return;
    const x = at.x + i, y = at.y + j;
    if (x >= box.w || y >= box.h) return;
    const o = (y * box.w + (flip ? box.w - 1 - x : x)) * 4;
    [img.data[o], img.data[o + 1], img.data[o + 2]] = rgb[n - 1];
    img.data[o + 3] = 255;
  }));
  g.putImageData(img, 0, 0);
  LETTERS_CACHE.set(k, c);
  return c;
}

function beastFrame(b) {
  const t = b.move?.t ?? b.t ?? 0;
  switch (b.state) {
    case "mounting": return "mount0";
    case "attack": return ["atk0", "atk1", "atk2"][Math.min(2, Math.floor(t / 8))];
    case "leave": return pick(BEAST_ANIM.run, b.t, null, true);
    case "ridden": return Math.abs(b.vx ?? 0) + Math.abs(b.vz ?? 0) > 0.1 ? pick(BEAST_ANIM.walk, b.t, null, true) : pick(BEAST_ANIM.stand, b.t, null, true);
    case "idle": return pick(BEAST_ANIM.stand, b.t, null, true);
    default: return pick(BEAST_ANIM.stand, b.t ?? 0, null, true);
  }
}

// ---------- the play screen ----------

export function startPlay({ root = document.body, input, prefs, settings, onQuit, onAgain }) {
  const el = document.createElement("div");
  el.className = "play-screen";
  el.innerHTML = `<canvas width="${W}" height="${H}" aria-label="The game"></canvas>`;
  root.append(el);
  document.body.classList.add("in-play");
  const canvas = el.querySelector("canvas"), g = canvas.getContext("2d");
  g.imageSmoothingEnabled = false;

  // The stage on show: its pictures load when the world moves on to it (fight's nextStage).
  let S = null, bg = [], shownStage = 0;
  // The duel's arena (art): one screen that never scrolls, the floor from y 147 like the stages.
  const ARENA = { street: { top: 147, depth: tuning.mode.duelArena.depth }, art: ["arena.png"] };
  const duel = settings.mode === "duel";
  function showStage(id) {
    shownStage = id; S = duel ? ARENA : STAGES[id];
    bg = (S.art ?? []).map((f) => { const i = new Image(); i.src = `art/stages/${f}`; return i; });
  }
  showStage(1);
  const LAST = Math.max(...Object.keys(STAGES).map(Number));
  const campBg = new Image(); campBg.src = "art/stages/camp.png";
  const mapImg = new Image(); mapImg.src = "art/stages/map.png"; // art's map between stages
  const heroIds = settings.heroes.map((h) => h.id);
  const seed = (Date.now() & 0x7fffffff) || 1;
  const w = duel
    ? createDuel({ heroes: settings.heroes.map((h) => ({ role: h.role })), versus: !!settings.versus, difficulty: settings.difficulty, seed })
    : createWorld({
      heroes: settings.heroes.map((h, i) => ({ role: h.role, x: 50 + i * 28, z: 24 + i * 16 })),
      stageId: 1, portal: true, difficulty: settings.difficulty, life: settings.bars, seed,
    });
  // Play testing: "Start at stage" in the options skips straight to that stage (walk-in and title card as usual).
  if (!duel && settings.start !== 1 && STAGES[settings.start]) { w.stageId = settings.start - 1; w.walkIn = null; nextStage(w); showStage(w.stageId); }
  w.magicSpendAll = settings.magic === "spendAll";
  input.setPlayers(settings.players);
  input.setLayout(settings.layout ?? 0);
  input.showTouch(settings.touch === "auto" || settings.touch == null ? null : settings.touch === "on");

  const hud = openHud({ settings });
  let raf = 0, last = 0, acc = 0, paused = false, overlay = null, over = false;
  let titleT = 0, clearT = null, campT = null, endT = null, easyT = null, mapT = null, mapFrom = 1, mapSkip = false, roundT = duel && !w.versus ? 0 : null, wonT = null, prevSnap = null, music = null;
  const tune = (id) => { if (music !== id) { music = id; playMusic(id); } };
  applyVolumes(cleanOptions({ ...(prefs?.get?.("options") ?? {}), ...settings }));
  const names = settings.heroes.map((h) => heroById(h.id).name);
  // A player out of lives gets a countdown; the others play on (ui's queue). One poll a frame, shared.
  const continues = continueQueue({ players: settings.players, onYes: (h) => continueHero(w, h), onNo: (h) => { h.continues = 0; } });

  const toInputs = (polled) => polled.map((p) => ({
    left: p.x < 0, right: p.x > 0, up: p.y < 0, down: p.y > 0,
    attack: !!p.held.attack, jump: !!p.held.jump, magic: !!p.held.magic, back: !!p.back,
  }));

  function pause() {
    paused = true; sound("pause");
    overlay = openPause({ input, prefs, onResume: () => { overlay = null; paused = false; }, onQuit: quit });
  }
  function gameOver(title) {
    over = true; paused = true; continues.close();
    if (!title) { music = null; playMusic("gameover"); }
    overlay = openGameOver({ input, heroes: heroesOf(w), settings, ...(title ? { title } : {}), onDone: quit });
  }

  function step() {
    const polled = input.poll();
    if (duel) return stepDuelPage(polled);
    if (mapT !== null) { if (polled.some((p) => p.pressed?.start || p.pressed?.attack || p.pressed?.jump)) mapSkip = true; return; } // the map: any button skips
    if (polled.some((p, i) => p.pressed?.start && !continues.seat(i))) return pause();
    continues.step(polled);
    const heroes = heroesOf(w);
    if (endT !== null) { if (polled.some((p) => p.pressed?.attack || p.pressed?.jump || p.pressed?.start)) endT = endingSkip(endT); return; }
    if (clearT !== null || campT !== null || easyT !== null) return; // a card is showing; draw() moves on
    if (!continues.holds(heroes)) stepWorld(w, toInputs(continues.mask(polled)));
    prevSnap = playEvents(w, prevSnap);
    if (heroes.every(finished)) return gameOver();
    if (w.camp?.done) { campT = 0; continues.close(); return; } // morning card, then on
    if (w.stageDone) {
      continues.close();
      if (w.stageId === LAST && LAST >= 7) { endT = 0; return; } // the overlord has fallen: the ending
      clearT = 0; music = null; playMusic("clear"); return;
    }
    if (!w.camp && !w.walkIn) {
      const finalFight = w.lock != null && !!w.locks?.[w.lock]?.final; // the original starts boss music when the final lock engages
      tune(w.actors.some((a) => a.type === "overlord" || a.type === "giant") || finalFight ? "boss" : "stage");
    }
    heroes.forEach((h, i) => { if (h.state === "out" && h.continues > 0) continues.ask(h, i); });
  }
  // The duel (fight's game/sim/duel.js, ui's cards and screens): the round's card, the fight, "Round won",
  // the ladder, the next round; at the end, ui's results. Versus: one fight, then the results.
  function stepDuelPage(polled) {
    if (polled.some((p) => p.pressed?.start) && roundT === null && wonT === null) return pause();
    if (roundT !== null) { if (polled.some((p) => p.pressed?.start)) roundT = Math.max(roundT, tuning.ui.scenes.duelIntro - 50); return; }
    if (wonT !== null) return;
    stepWorld(w, toInputs(polled));
    prevSnap = playEvents(w, prevSnap);
    const d = w.duel;
    tune("duel");
    if (d.state === "won") { wonT = 0; music = null; playMusic("clear"); }
    else if (d.state === "lost" || d.state === "over") duelOver();
  }
  // After "Round won": the ladder, then the next round's card; after the last round, the results.
  function afterRoundWon() {
    wonT = null;
    if (w.duel.round >= w.duel.rounds) { nextRound(w); return duelOver(); }
    paused = true;
    overlay = openDuelLadder({ input, round: w.duel.round + 1, hero: heroesOf(w)[0], heroId: heroIds[0],
      onGo: () => { overlay = null; paused = false; nextRound(w); prevSnap = null; roundT = 0; },
      onQuit: quit });
  }
  function duelOver() {
    over = true; paused = true; music = null; playMusic(w.duel.state === "lost" ? "gameover" : "clear");
    const heroes = heroesOf(w), d = w.duel;
    overlay = openDuelResult({ input, versus: d.versus, heroes, settings, round: d.round, won: d.state === "done",
      winnerSlot: d.versus ? heroes.findIndex((h) => h.id === d.winner) + 1 || null : null,
      onAgain: onAgain ? () => { close(); onAgain(); } : quit, onDone: quit });
  }

  // After the tally: easy ends after stage 5; else the camp (stages 1-4), else straight on.
  function afterClear() {
    clearT = null;
    if (w.difficulty === "easy" && w.stageId === 5) { easyT = 0; return; }
    if (startCamp(w)) { titleT = null; prevSnap = null; music = null; tune("camp"); return; }
    onward();
  }
  // On to the next stage: the map first after stages 1-5 (research), when the next stage is laid out.
  function onward() {
    if (w.stageId <= 5 && STAGES[w.stageId + 1]) { mapT = 0; mapFrom = w.stageId; mapSkip = false; continues.close(); return; }
    go();
  }
  // Past the last stage that's laid out (stages still to come): the score screen, as the end of the play test.
  function go() {
    if (!nextStage(w)) return gameOver("More stages coming");
    showStage(w.stageId); titleT = 0; prevSnap = null; music = null;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    acc = Math.min(acc + now - last, STEP * 5); last = now;
    while (acc >= STEP) { acc -= STEP; if (!paused && !over) step(); }
    draw();
    hud.update(hudView(w, settings));
  }

  function draw() {
    const cx = Math.round(w.camera?.x ?? 0), top = S.street.top;
    g.fillStyle = "#16130f"; g.fillRect(0, 0, W, H);
    if (!paused) for (const id of sceneSounds({ clear: clearT, map: mapT, mapFrom, camp: campT })) sound(id);
    if (mapT !== null) { // the map covers the screen, drawn on its own
      const pic = mapImg.complete && mapImg.naturalWidth ? mapImg : null;
      if ((drawMap(g, w, mapT++, { from: mapFrom, to: mapFrom + 1, picture: pic }) || mapSkip) && !paused) { mapT = null; go(); }
      return;
    }
    if (w.camp) drawCamp();
    else {
      let x0 = 0;
      for (const img of bg) { if (img.complete && img.naturalWidth) { g.drawImage(img, x0 - cx, 0); x0 += img.naturalWidth; } else x0 += 640; }
      if (!duel && w.portal && !w.camp) drawPortal(cx, top);
      else if (!duel && shownStage === 1 && !w.camp && cx < PORTAL_SIZE.w + PORTAL_AT.x) drawPortal(cx, top);
      if (!duel && !bg.length) drawTerrain(cx, top); // plain blocks until a stage has pictures
    }

    if (shownStage !== (w.camp ? shownStage : w.stageId)) showStage(w.stageId);
    const list = w.actors.filter((a) => !a.gone && a.state !== "out" && !a.inPortal && !a.fellOut && !(a.kind !== "beast" && a.riding));
    list.sort((a, b) => a.z - b.z || (a.gy ?? 0) - (b.gy ?? 0));
    for (const a of list) {
      // Bodies stand on the floor under them (gy, terrain) and jump above it (y).
      const gy = a.gy ?? 0, sx = Math.round(a.x - cx), ground = top + a.z - gy, sy = Math.round(ground - (a.y || 0));
      if (sx < -80 || sx > W + 80) continue;
      const sinking = a.state === "pit", fading = a.state === "flash" && a.fade > 0;
      if (a.kind !== "pickup" && !sinking) { g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(sx, ground, a.kind === "beast" ? 22 : 12, 3, 0, 0, 7); g.fill(); }
      const blink = (a.state === "dead" || (a.guard > 0 && a.kind === "hero")) && (w.frame >> 2) % 2;
      if (blink) continue;
      if (sinking || fading) {
        g.save();
        if (sinking) { g.beginPath(); g.rect(0, 0, W, ground); g.clip(); g.globalAlpha = Math.max(0, 1 + (a.y || 0) / 48); }
        else g.globalAlpha = Math.max(0, 1 - a.fade);
      }
      if (a.type === "thief") drawThief(a, sx, sy);
      else if (a.kind === "hero") drawHero(g, heroIds[heroesOf(w).indexOf(a)] ?? "mike", heroFrame(a), sx, sy, a.facing);
      else if (a.kind === "enemy") drawEnemy(g, enemyArt(a), enemyFrame(a), sx, sy, a.facing);
      else if (a.kind === "beast") drawBeast(a, sx, sy);
      else if (a.kind === "shot") drawPan(a, sx, sy);
      else if (a.kind === "pickup") drawItem(a, sx, sy);
      else if (a.kind === "orb") drawOrb(sx, sy);
      if (a.type === "overlord" && a.move?.orbUp) drawOrb(sx, sy - 70);
      if (a.kind === "hero" && a.state === "sleep") drawZs(sx - a.facing * 20, sy - 26, a.t ?? w.frame);
      if (sinking || fading) g.restore();
    }
    if (w.spell) drawSpell();
    if (w.go > 0) drawGo(g, w, w.frame);
    if (roundT !== null && drawRoundStart(g, w, roundT++, { round: w.duel.round })) roundT = null;
    if (wonT !== null && drawRoundWon(g, w, wonT++, { round: w.duel.round }) && !paused) afterRoundWon();
    if (titleT !== null && !duel && drawTitleCard(g, w, titleT++)) titleT = null;
    if (w.camp && campT === null) drawCampHints(g, w, { top: S.street.top });
    if (campT !== null && drawCampEnd(g, w, campT++, { names }) && !over && !paused) { campT = null; onward(); }
    if (easyT !== null && drawEasyEnd(g, w, easyT++) && !over && !paused) { easyT = null; gameOver("Well fought"); }
    if (endT !== null && !over) drawEnd();
    if (clearT !== null && drawStageClear(g, w, clearT++, { names }) && !over && !paused) afterClear();
  }

  // The ending (ui's scenes): over the world at first, then the party and the credits.
  let endPart = null;
  function drawEnd() {
    const boss = w.actors.find((a) => a.type === "overlord"), cx = w.camera?.x ?? 0;
    const bossAt = boss ? { x: Math.round(boss.x - cx), y: Math.round(S.street.top + boss.z) } : { x: W / 2, y: 170 };
    const part = endingAt(endT).part;
    if (part !== endPart) { endPart = part; if (part === "hush") { stopMusic(); music = null; } if (part === "fade") tune("ending"); }
    if (drawEnding(g, w, endT++, { bossAt, top: S.street.top }) && !paused) { endT = null; gameOver("The end"); }
  }
  // Terrain as plain blocks, for stages with no art yet (the terrain test): holes dark or blue, platform
  // tops lifted by their height with a front face, walls as tall blocks. Pieces are skewed with depth.
  function drawTerrain(cx, top) {
    const T = w.terrain ?? {}, quad = (p, lift, z0 = p.z[0], z1 = p.z[1]) => {
      const k = p.skew ?? 0, a = (z) => p.x[0] + k * (z - p.z[0]) - cx, b = (z) => p.x[1] + k * (z - p.z[0]) - cx;
      g.beginPath(); g.moveTo(a(z0), top + z0 - lift); g.lineTo(b(z0), top + z0 - lift);
      g.lineTo(b(z1), top + z1 - lift); g.lineTo(a(z1), top + z1 - lift); g.closePath(); g.fill();
    };
    g.fillStyle = "#6e6a62"; g.fillRect(0, top, W, H - top); // the plain floor
    const plats = [...(T.platforms ?? [])].sort((a, b) => a.h - b.h);
    for (const p of plats) {
      const k = p.skew ?? 0, z1 = p.z[1], x0 = p.x[0] + k * (z1 - p.z[0]) - cx, x1 = p.x[1] + k * (z1 - p.z[0]) - cx;
      g.fillStyle = "#4e4a44"; g.fillRect(x0, top + z1 - p.h, x1 - x0, p.h || 3); // front face (a dip shows its wall)
      g.fillStyle = p.h ? "#9a948a" : "#8a6a3e"; quad(p, p.h);                   // top (a bridge is planks)
    }
    // Holes after the floors, lifted to the floor they cut into (a creek in a lowered bank, a gap in a ledge).
    for (const h of T.holes ?? []) {
      const mx = (h.x[0] + h.x[1]) / 2, mz = (h.z[0] + h.z[1]) / 2;
      const under = plats.filter((p) => mx >= p.x[0] && mx <= p.x[1] && mz >= p.z[0] && mz <= p.z[1]).pop();
      g.fillStyle = h.kind === "water" ? "#2a5c8a" : "#0c0b0a"; quad(h, under?.h ?? 0);
    }
    for (const wl of T.walls ?? []) {
      g.fillStyle = "#3a3632"; quad(wl, 0);
      const k = wl.skew ?? 0, z1 = wl.z[1], x0 = wl.x[0] + k * (z1 - wl.z[0]) - cx, x1 = wl.x[1] + k * (z1 - wl.z[0]) - cx;
      g.fillRect(x0, top + z1 - 60, x1 - x0, 60);
    }
  }
  function drawOrb(sx, sy) {
    const P = PROPS.orb; if (!P) return;
    const n = (w.frame >> 3) % P.frames.length, size = P.size ?? 16;
    g.drawImage(paint(`orb/${n}`, P.palette, P.frames[n], { w: size, h: size }), sx - (size >> 1), sy - size);
  }

  // The camp between stages (art): the night picture, then the flames on the fire.
  function drawCamp() {
    if (campBg.complete && campBg.naturalWidth) g.drawImage(campBg, 0, 0);
    const n = Math.floor((w.frame ?? 0) / FLAME.each) % FLAME.frames.length, fr = FLAME.frames[n];
    g.drawImage(paint(`flame/camp/${n}`, FLAME.palette, fr.rows, FLAME.size, fr), FIRE.x - FLAME.foot.x, S.street.top + FIRE.z + 1 - FLAME.foot.y);
  }

  // Little z's rising off a sleeping hero.
  function drawZs(x, y, t) {
    g.fillStyle = "#e8e8f8";
    for (let i = 0; i < 2; i++) {
      const k = ((t + i * 45) % 90) / 90, zx = Math.round(x + k * 6 + i * 3), zy = Math.round(y - k * 14), s = 2 + i;
      g.globalAlpha = 1 - k;
      g.fillRect(zx, zy, s + 1, 1); g.fillRect(zx + s - 1, zy + 1, 1, 1); g.fillRect(zx + 1, zy + s - 1, 1, 1); g.fillRect(zx, zy + s, s + 1, 1);
    }
    g.globalAlpha = 1;
  }

  function drawThief(a, sx, sy) {
    const id = a.carry?.items?.length && a.carry.items.every((i) => i === "pot") ? "potThief" : "foodThief", art = THIEVES[id];
    const st = a.state, A = THIEF_ANIM;
    const f = st === "knocked" || st === "down" ? (a.y > 0 ? "fly0" : "lie0") : st === "getup" ? "lie0"
      : st === "stand" || st === "wait" ? "run0" : pick(A.run, a.t ?? w.frame, null, true);
    const fr = art.frames[f] ?? art.frames.run0, flip = a.facing < 0;
    const c = paint(`thief/${id}/${f}`, art.palette, fr.rows, THIEF_SIZE, fr, flip);
    const fx = flip ? THIEF_SIZE.w - 1 - THIEF_FOOT.x : THIEF_FOOT.x;
    g.drawImage(c, sx - fx, sy - THIEF_FOOT.y);
  }

  // The portals (fight's w.portal, art's swirl): out of one at every stage start, into the next after the
  // final fight. Stage 1's portal (painted on its picture) keeps turning after the heroes are out.
  function drawPortal(cx, top) {
    const p = w.portal, A = PORTAL_ANIM, at = (an, t) => an.frames[Math.min(Math.floor(t / an.each), an.frames.length - 1)];
    const loop = (an, t) => an.frames[Math.floor(t / an.each) % an.frames.length];
    let f, x, y;
    if (!p) { f = loop(A.swirl, w.frame ?? 0); x = PORTAL_AT.x; y = PORTAL_AT.y; }
    else {
      const spit = p.spit >= 0 && w.frame - p.spit < A.spit.frames.length * A.spit.each;
      const keep = p.kind === "arrive" && shownStage === 1; // stage 1's stays open behind them
      f = p.state === "open" ? at(A.open, p.t) : p.state === "close" && !keep ? at(A.close, p.t)
        : spit ? loop(A.spit, w.frame - p.spit) : loop(A.swirl, p.t);
      if (p.kind === "arrive" && shownStage === 1) { x = PORTAL_AT.x; y = PORTAL_AT.y; } // over the painted one
      else { x = p.x; y = top + p.z - groundAt(w.terrain, p.x, p.z).h - (PORTAL_SIZE.h - PORTAL_CENTRE.y) + 6; }
    }
    const fr = PORTAL_FRAMES[f];
    g.drawImage(paint(`portal/${f}`, PORTAL_PAL, fr.rows, PORTAL_SIZE, fr), Math.round(x - PORTAL_CENTRE.x - cx), Math.round(y - PORTAL_CENTRE.y));
  }

  function drawBeast(b, sx, sy) {
    const id = BEAST_ART[b.type] ?? "ostrich", art = BEASTS[id], f = beastFrame(b), fr = art.frames[f] ?? art.frames.stand0;
    const flip = b.facing < 0;
    const c = paint(`beast/${id}/${f}`, art.palette, fr.rows, BEAST_SIZE, fr, flip);
    const fx = flip ? BEAST_SIZE.w - 1 - BEAST_FOOT.x : BEAST_FOOT.x;
    // The rider sits in the saddle, drawn over the beast.
    const rider = b.riderId && w.actors.find((a) => a.id === b.riderId);
    g.drawImage(c, sx - fx, sy - BEAST_FOOT.y);
    if (b.type === "breathBeast" && b.state === "attack" && FLAMES) {
      const n = Math.min(FLAMES.frames.length - 1, Math.floor((b.move?.t ?? 0) / 4));
      const ff = FLAMES.frames[n], fc = paint(`flame/${n}`, FLAMES.palette, ff.rows, { w: ff.w, h: ff.h }, { x: 0, y: 0 }, flip);
      g.drawImage(fc, flip ? sx - 30 - ff.w : sx + 30, sy - 50);
    }
    if (rider) {
      const heroId = rider.kind === "hero" ? heroIds[heroesOf(w).indexOf(rider)] : null;
      const seat = RIDER_SEAT[heroId ?? "mike"];
      const rx = sx + seat.x * b.facing, ry = sy + seat.y;
      if (rider.kind === "hero") drawHero(g, heroId, heroFrame(rider), rx, ry, b.facing);
      else drawEnemy(g, enemyArt(rider), enemyFrame(rider), rx, ry, b.facing);
    }
  }
  function drawPan(a, sx, sy) {
    const P = PROPS.pan, n = (w.frame >> 2) % P.frames.length;
    g.drawImage(paint(`pan/${n}`, P.palette, P.frames[n], { w: P.size, h: P.size }), sx - 8, sy - 8);
  }
  function drawItem(a, sx, sy) {
    const fr = ITEMS[a.item]?.[0]; if (!fr) return;
    g.drawImage(paint(`item/${a.item}`, ITEMS.palette, fr.rows, { w: fr.w, h: fr.h }), sx - (fr.w >> 1), sy - fr.h);
  }
  // The spell playing (art's scenes in art/spells.js): dim, the hero's scene, flash and shake on the hit.
  function drawSpell() {
    const sp = w.spell, caster = w.actors.find((a) => a.id === sp.casterId), cx = w.camera?.x ?? 0, top = S.street.top;
    // The overlord's spell (sp.byEnemy) plays its own scene on the heroes.
    const heroId = sp.byEnemy ? "overlord" : caster ? heroIds[heroesOf(w).indexOf(caster)] ?? "mike" : "mike";
    const at = (a) => ({ x: Math.round(a.x - cx), y: Math.round(top + a.z - (a.y || 0)) });
    drawSpellScene(g, {
      t: sp.t, sceneStart: sp.sceneStart, damageAt: sp.damageAt, end: sp.end, heroId,
      caster: caster ? at(caster) : { x: W / 2, y: top + 40 },
      level: sp.byEnemy ? 1 : sp.level,
      targets: w.actors.filter((e) => (sp.byEnemy ? e.kind === "hero" && e.state !== "out" : e.kind === "enemy" && e.type !== "thief") && !e.gone).map(at),
      W, H, floorTop: top, floorBottom: H - 4,
    });
  }

  let closed = false;
  function close() {
    if (closed) return; closed = true;
    cancelAnimationFrame(raf);
    stopMusic();
    overlay?.close?.();
    continues.close();
    hud.close();
    el.remove();
    document.body.classList.remove("in-play", "in-hud");
  }
  function quit() { close(); onQuit?.(); }

  unlock();
  raf = requestAnimationFrame(frame);
  return { world: w, close, get paused() { return paused; } };
}
