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
import { openPause, openGameOver, continueQueue } from "./screens/overlays.js";
import { drawGo, drawTitleCard, drawStageClear, drawCampHints, drawCampEnd } from "./screens/scenes.js";
import { cleanOptions } from "./screens/menus.js";
import { heroById } from "./screens/roster.js";
import { startCamp } from "./sim/thief.js";
import { FIRE, FLAME } from "./art/camp.js";
import { playEvents } from "./sfx.js";
import { play as sound, unlock, applyVolumes } from "./sound.js";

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
    case "walk": case "leave": f = pick(A.walk, e.t, null, true); break;
    case "rush": f = has("dash0") ? "dash0" : pick(A.walk, e.t, null, true); break;
    case "attack": {
      const n = e.move?.name, anim = A[n] ?? MORE_ANIM[n] ?? A.swing1;
      f = pick(anim, t, null, false); break;
    }
    case "hurt": f = "hurt0"; break;
    case "knocked": case "down": case "dead": f = knockedFrame(e); break;
    case "thrown": f = e.y > 0 ? "thrown0" : "lie0"; break;
    case "getup": f = pick(A.getUp, e.t, null, false); break;
    case "held": f = "held0"; break;
    case "dazed": f = pick(MORE_ANIM.dazed, e.t, null, true); break;
    case "cheer": f = pick(MORE_ANIM.cheer, e.t, null, true); break;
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

export function startPlay({ root = document.body, input, prefs, settings, onQuit }) {
  const el = document.createElement("div");
  el.className = "play-screen";
  el.innerHTML = `<canvas width="${W}" height="${H}" aria-label="The game"></canvas>`;
  root.append(el);
  document.body.classList.add("in-play");
  const canvas = el.querySelector("canvas"), g = canvas.getContext("2d");
  g.imageSmoothingEnabled = false;

  const stageId = 1, S = STAGES[stageId];
  const bg = S.art.map((f) => { const i = new Image(); i.src = `art/stages/${f}`; return i; });
  const campBg = new Image(); campBg.src = "art/stages/camp.png";
  const heroIds = settings.heroes.map((h) => h.id);
  const w = createWorld({
    heroes: settings.heroes.map((h, i) => ({ role: h.role, x: 50 + i * 28, z: 24 + i * 16 })),
    stageId, difficulty: settings.difficulty, life: settings.bars, seed: (Date.now() & 0x7fffffff) || 1,
  });
  w.magicSpendAll = settings.magic === "spendAll";
  input.setPlayers(settings.players);
  input.setLayout(settings.layout ?? 0);
  input.showTouch(settings.touch === "auto" || settings.touch == null ? null : settings.touch === "on");

  const hud = openHud({ settings });
  let raf = 0, last = 0, acc = 0, paused = false, overlay = null, over = false;
  let titleT = 0, clearT = null, campT = null, prevSnap = null;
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
  function gameOver() {
    over = true; paused = true; continues.close();
    overlay = openGameOver({ input, heroes: heroesOf(w), settings, onDone: quit });
  }

  function step() {
    const polled = input.poll();
    if (polled.some((p, i) => p.pressed?.start && !continues.seat(i))) return pause();
    continues.step(polled);
    const heroes = heroesOf(w);
    if (clearT !== null || campT !== null) return; // a tally or the camp's end card is showing; draw() moves on
    if (!continues.holds(heroes)) stepWorld(w, toInputs(continues.mask(polled)));
    prevSnap = playEvents(w, prevSnap);
    if (heroes.every(finished)) return gameOver();
    if (w.camp?.done) { campT = 0; continues.close(); return; } // morning card, then on
    if (w.stageDone) { clearT = 0; continues.close(); return; }
    heroes.forEach((h, i) => { if (h.state === "out" && h.continues > 0) continues.ask(h, i); });
  }
  // After the tally: the camp (stages 1-4), else the score screen.
  function afterClear() {
    clearT = null;
    if (startCamp(w)) { titleT = null; prevSnap = null; return; }
    gameOver();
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
    if (w.camp) drawCamp();
    else {
      let x0 = 0;
      for (const img of bg) { if (img.complete && img.naturalWidth) { g.drawImage(img, x0 - cx, 0); x0 += img.naturalWidth; } else x0 += 640; }
      if (stageId === 1 && cx < PORTAL_SIZE.w + PORTAL_AT.x) drawPortal(cx);
    }

    const list = w.actors.filter((a) => !a.gone && a.state !== "out" && !(a.kind !== "beast" && a.riding));
    list.sort((a, b) => a.z - b.z);
    for (const a of list) {
      const sx = Math.round(a.x - cx), ground = top + a.z, sy = Math.round(ground - (a.y || 0));
      if (sx < -80 || sx > W + 80) continue;
      if (a.kind !== "pickup") { g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(sx, ground, a.kind === "beast" ? 22 : 12, 3, 0, 0, 7); g.fill(); }
      const blink = (a.state === "dead" || (a.guard > 0 && a.kind === "hero")) && (w.frame >> 2) % 2;
      if (blink) continue;
      if (a.type === "thief") drawThief(a, sx, sy);
      else if (a.kind === "hero") drawHero(g, heroIds[heroesOf(w).indexOf(a)] ?? "mike", heroFrame(a), sx, sy, a.facing);
      else if (a.kind === "enemy") drawEnemy(g, enemyArt(a), enemyFrame(a), sx, sy, a.facing);
      else if (a.kind === "beast") drawBeast(a, sx, sy);
      else if (a.kind === "shot") drawPan(a, sx, sy);
      else if (a.kind === "pickup") drawItem(a, sx, sy);
      if (a.kind === "hero" && a.state === "sleep") drawZs(sx - a.facing * 20, sy - 26, a.t ?? w.frame);
    }
    if (w.spell) drawSpell();
    if (w.go > 0) drawGo(g, w, w.frame);
    if (titleT !== null && drawTitleCard(g, w, titleT++)) titleT = null;
    if (w.camp && campT === null) drawCampHints(g, w, { top: S.street.top });
    // Until fight's next stage is in, the run ends after the camp's morning card.
    if (campT !== null && drawCampEnd(g, w, campT++, { names }) && !over && !paused) { campT = null; gameOver(); }
    if (clearT !== null && drawStageClear(g, w, clearT++, { names }) && !over && !paused) afterClear();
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

  // The portal the heroes and robots came through (art): opens at the start, then keeps turning.
  function drawPortal(cx) {
    const t = w.frame ?? 0, o = PORTAL_ANIM.open, open = o.frames.length * o.each;
    const a = t < open ? o : PORTAL_ANIM.swirl, f = a.frames[Math.floor((t < open ? t : t - open) / a.each) % a.frames.length];
    const fr = PORTAL_FRAMES[f];
    g.drawImage(paint(`portal/${f}`, PORTAL_PAL, fr.rows, PORTAL_SIZE, fr), PORTAL_AT.x - PORTAL_CENTRE.x - cx, PORTAL_AT.y - PORTAL_CENTRE.y);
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
    const heroId = caster ? heroIds[heroesOf(w).indexOf(caster)] ?? "mike" : "mike";
    const at = (a) => ({ x: Math.round(a.x - cx), y: Math.round(top + a.z - (a.y || 0)) });
    drawSpellScene(g, {
      t: sp.t, sceneStart: sp.sceneStart, damageAt: sp.damageAt, end: sp.end, heroId, level: sp.level,
      caster: caster ? at(caster) : { x: W / 2, y: top + 40 },
      targets: w.actors.filter((e) => e.kind === "enemy" && !e.gone && e.type !== "thief").map(at),
      W, H, floorTop: top, floorBottom: H - 4,
    });
  }

  let closed = false;
  function close() {
    if (closed) return; closed = true;
    cancelAnimationFrame(raf);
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
