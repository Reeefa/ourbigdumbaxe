// Sound in play: reads the world each frame and plays what happened. The world keeps no event list, so
// this compares a small snapshot from the last frame with this one. It only reads the world.
//
//   let prev = null;
//   each frame after stepWorld:  prev = playEvents(w, prev);
//
// soundEvents(prev, now) is the plain part (tests use it): it returns [{ id, pitch }] to play.
// Ids are game/sound.js's (docs/SOUND-LIST.md); stand-ins until the real sounds come from the PC.

import { play } from "./sound.js";
import { tallyAt, mapAt } from "./screens/scenes.js";

// Which enemy types are robots (they clank) and which are big (deep hits). By the art each type uses
// (play.js ENEMY_ART): ape, rat, dog are animatronics; gulper, stalker, skitter, spore are aliens.
export const ROBOTS = new Set(["soldierA", "soldierB", "thrower", "giant", "overlord"]);
export const BIG = new Set(["giant", "overlord", "hulk"]);

const hpOf = (h) => (h ? (h.bars > 0 ? (h.bars - 1) * h.perBar + h.points : 0) : 0);

// What we keep of the world each frame.
export function snapshot(w) {
  const actors = {};
  for (const a of w.actors) {
    actors[a.id] = {
      kind: a.kind, type: a.type, group: a.group ?? null, state: a.state, boss: !!a.boss,
      hp: hpOf(a.health), lives: a.lives, pots: a.pots, magicLevel: a.magicLevel ?? null,
      x: Math.round(a.x ?? 0), y: a.y ?? 0, move: a.move?.name ?? null, riding: a.riding ?? null, calm: !!a.calm, gone: !!a.gone,
      fell: a.fell ?? null,
    };
  }
  const sp = w.spell;
  return {
    frame: w.frame, actors,
    spell: sp ? { id: sp.casterId + ":" + sp.level, level: sp.level, t: sp.t, damageAt: sp.damageAt } : null,
    portal: w.portal ? { kind: w.portal.kind, state: w.portal.state, spit: w.portal.spit } : null,
    stageId: w.stageId ?? null, go: w.go ?? 0, stageDone: !!w.stageDone, robotsHere: !!w.robotsHere,
    bossOut: w.actors.some((a) => a.boss && !a.gone),
  };
}

const robot = (a) => a.kind === "enemy" && a.group !== "local" && ROBOTS.has(a.type);
const alien = (a) => a.kind === "enemy" && a.group !== "local" && a.type !== "thief" && !ROBOTS.has(a.type);
const HUM_EVERY = 30;
const LOCAL_GONE = new Set(["flash", "dazed"]);
const voicePitch = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 0.85 + (h % 7) * 0.05; };
const KNOCKED = new Set(["knocked", "fly", "thrown"]);
export const SWINGS = { slash: "swing", jab: "swing2", comboHit: "swing", finisher: "finisher", heavySwing: "heavy", jumpAttack: "jumpatk", dashJumpThrust: "jumpatk", dashAttack: "jumpatk", backAttack: "swing2", downStab: "swing" };

export function soundEvents(prev, now) {
  if (!prev || !now) return [];
  const out = [];
  const add = (id, pitch = 1) => { if (!out.some((e) => e.id === id)) out.push({ id, pitch }); }; // once per frame each

  // The portals (fight's w.portal: out of one at every stage start, into the next after the final fight):
  // a whoosh as one opens, a low hum every half second while it's open, a pop each time a hero comes through
  // (`spit`), a closing suck.
  const P = now.portal, Q = prev.portal;
  if (P) {
    if (!Q || Q.kind !== P.kind) add("portalopen");
    else if (P.state === "close" && Q.state !== "close") add("portalclose");
    if (P.state === "swirl" && now.frame % HUM_EVERY === 0) add("portalhum");
    if (P.spit >= 0 && P.spit !== Q?.spit) add("portalstep");
  }

  for (const [id, a] of Object.entries(now.actors)) {
    const b = prev.actors[id];
    if (!b) {
      if (a.kind === "pickup") continue;
      if (a.kind === "enemy" && a.type === "thief") add("thief");
      continue;
    }
    // Hits: health went down.
    if (a.hp < b.hp) {
      if (a.kind === "hero") add("ouch");
      else if (a.type === "thief") add("thiefhit"); // kicked: drops a pot or food
      else if (BIG.has(a.type) || a.boss) add("hitbig");
      else if (robot(a)) add("hitmetal");
      else add("hit");
      if (alien(a)) add("alien");
    }
    // Knocked down: landing on the ground.
    if (a.state === "down" && b.state !== "down") add(robot(a) ? "clatter" : "thud");
    if (KNOCKED.has(a.state) && !KNOCKED.has(b.state) && a.group === "local") add("local");
    // Beaten.
    if (a.state === "dead" && b.state !== "dead") add(robot(a) ? "robotdown" : "thud");
    // Falling into a hole (fight sets `fell`: "pit" or "water"): this replaces any dying cry.
    if (a.fell && !b.fell) add(a.fell === "water" ? "splash" : robot(a) ? "fallrobot" : "fallpit");
    // A beaten local flashes away with a dying cry ("flash"; "dazed" until fight's change lands),
    // each local's voice a little higher or lower.
    else if (a.group === "local" && LOCAL_GONE.has(a.state) && !LOCAL_GONE.has(b.state) && !a.fell) add("localgone", voicePitch(id));
    if (a.state === "thrown" && b.state !== "thrown") add("throw");
    // Enemies starting an attack: animatronics whir, aliens snarl.
    if (a.kind === "enemy" && a.move && a.move !== b.move) {
      if (robot(a)) add("robot");
      else if (alien(a)) add(a.type === "hulk" ? "alienbite" : "alien") // the gulper bites;
    }

    if (a.kind === "hero") {
      if (a.move && a.move !== b.move && SWINGS[a.move]) add(SWINGS[a.move]);
      if (a.state === "jump" && b.state !== "jump") add("jump");
      if (a.y === 0 && b.y > 0 && !KNOCKED.has(a.state)) add("land");
      if (a.state === "dash" && b.state !== "dash" || a.state === "run" && b.state !== "run" && b.state !== "dash") add("dash");
      if (a.pots > b.pots) add("pot");
      if (a.hp > b.hp && a.lives === b.lives && a.state !== "out") add("food");
      if (a.lives < b.lives) add("herodown");
      if (a.state !== "out" && b.state === "out") add("life");
      if (a.magicLevel && a.magicLevel !== b.magicLevel) add("charge", 1 + (a.magicLevel - 1) * 0.12);
      if (a.riding && !b.riding) add("mount");
      if (a.move === "grab" && b.move !== "grab") add("grab");
    }
    if (a.kind === "beast") {
      if (a.state === "attack" && b.state !== "attack") add(a.type === "breathBeast" ? "breath" : "whip");
      if (a.hp < b.hp) add("beastcry");
      if (a.state === "ridden" && a.x !== b.x && now.frame % 20 === 0) add("stomp"); // heavy steps while ridden
    }
  }
  // Spells: the cast, then the hit when damage lands.
  if (now.spell && (!prev.spell || prev.spell.id !== now.spell.id)) add("cast");
  if (now.spell && prev.spell && prev.spell.t < now.spell.damageAt && now.spell.t >= now.spell.damageAt) {
    const L = now.spell.level;
    add(L >= 6 ? "spellbig" : L >= 3 ? "spellmid" : "spellsmall");
  }
  if (now.go > 0 && prev.go === 0) add("go");
  if (now.bossOut && !prev.bossOut) add("bossin");
  if (now.stageDone && !prev.stageDone) add("clear");
  return out;
}

// Sounds on the cards and the map (play.js passes its frame counters, null when not showing):
// the stage-clear tally ticks while it counts, the map's note types, the marker arrives, morning breaks.
export function sceneSounds({ clear = null, map = null, mapFrom = 1, camp = null } = {}) {
  const out = [];
  if (clear !== null && tallyAt([1], clear).counting && clear % 4 === 0) out.push("tally");
  if (map !== null && map > 0) {
    const a = mapAt(map, mapFrom), b = mapAt(map - 1, mapFrom);
    if (a.typed > b.typed && a.shown.at(-1) !== " ") out.push("tally");
    if (a.walk >= 1 && b.walk < 1) out.push("go");
  }
  if (camp === 0) out.push("life");
  return out;
}

// Play this frame's sounds; returns the snapshot to pass next frame.
export function playEvents(w, prev) {
  const now = snapshot(w);
  for (const e of soundEvents(prev, now)) play(e.id, { pitch: e.pitch });
  return now;
}
