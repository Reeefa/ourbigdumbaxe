// The overlord, the final boss: every so often it raises its orb and lobs it, and a knight appears where the
// orb lands; when it has a hero lined up far off on the screen for long enough (or no room for a knight) it
// casts a spell that hits every hero. Close in, it sweeps (its script is in tuning.enemy like the others').
// Numbers from tuning.overlord (research: bosses.md "The Overlord, corrected", magic.md "Enemy magic").

import { tuning } from "../tuning.js";
import { damage, beaten, knockDown } from "./combat.js";
import { liveHeroes } from "./ai.js";
import { knockOff } from "./mount.js";

const OV = () => tuning.overlord;
export const BOSS_MOVES = new Set(["summon", "cast"]);

// Room for one more knight: fewer than the regular enemy slots in use.
export const slotFree = (world) => world.actors.filter((a) => a.kind === "enemy" && !a.gone && !a.boss && !a.calm
  && a.type !== "thief" && a.type !== "overlord" && !beaten(a)).length < tuning.stage.maxRegularEnemies;

// Every frame the overlord is free to act: count up, watch its hero. Returns "summon", "cast" or null.
export function overlordChoice(world, e) {
  const O = OV();
  e.bossT = (e.bossT ?? 0) + 1;
  if (e.bossT >= O.summonEvery) {
    e.bossT = 0;
    return slotFree(world) ? "summon" : "cast";
  }
  const h = world.actors.find((a) => a.id === e.targetId);
  const C = world.camera, sx = C ? e.x - C.x : e.x;
  const far = h && !(h.invincible > 0) && Math.abs(h.z - e.z) < tuning.enemy.spacing.overlord.lineUp && Math.abs(h.x - e.x) >= O.castMinDistance
    && sx >= O.castOnScreen[0] && sx <= O.castOnScreen[1];
  e.farLinedFor = far ? (e.farLinedFor ?? 0) + 1 : 0;
  if (e.farLinedFor >= O.castAfterLinedUpFar) { e.farLinedFor = 0; return "cast"; }
  return null;
}

export function startBossMove(world, e, name) {
  e.state = "attack"; e.t = 0; e.vx = e.vz = 0;
  e.move = { name, t: 0, hits: [], orbUp: true };
  const h = world.actors.find((a) => a.id === e.targetId);
  if (h) e.facing = Math.sign(h.x - e.x) || e.facing;
}

// The orb held up (move.orbUp) for orbHold frames; then the summon lobs it and holds the throw pose,
// or the cast starts the spell (everyone frozen).
export function stepBossMove(world, e) {
  const O = OV(), mv = e.move;
  mv.t++; e.t++;
  if (mv.t === O.orbHold) {
    mv.orbUp = false;
    if (mv.name === "summon") world.actors.push(makeOrb(world, e));
    else { startEnemySpell(world, e); }
  }
  const end = mv.name === "summon" ? O.orbHold + O.throwPose : O.orbHold;
  if (mv.t >= end && !(world.spell?.casterId === e.id)) { e.move = null; e.state = "stand"; e.t = 0; }
}

function makeOrb(world, e) {
  const O = OV().orb;
  return { id: `o${world.nextId++}`, kind: "orb", from: e.id, x: e.x + e.facing * O.inFront, z: e.z, y: O.startHeight,
    vx: e.facing * O.x, vy: O.up, facing: e.facing, gone: false };
}

// The orb flies under gravity; where it lands, a knight appears.
export function stepOrb(world, o, addEnemy) {
  const O = OV().orb;
  o.x += o.vx; o.y += o.vy; o.vy -= O.gravity;
  if (o.y > 0) return;
  o.gone = true;
  const k = addEnemy(world, { kind: "knight", variant: OV().knightVariant, x: o.x, z: o.z, facing: -o.facing });
  k.entered = true;
}

// ---- The overlord's spell: the same timeline as the heroes' (magic.js), hitting every hero instead.

export function startEnemySpell(world, e) {
  const T = tuning.magic.castTimeline, S = OV().spell;
  const sceneStart = T.start + T.dim + T.pause;
  const damageAt = sceneStart + S.damageAt;
  world.spell = { casterId: e.id, byEnemy: true, role: "overlord", level: 1, t: 1, sceneStart, damageAt,
    end: damageAt + S.after + T.restore + T.brighten + T.end, hit: [] };
}

export function stepEnemySpell(world) {
  const sp = world.spell, caster = world.actors.find((a) => a.id === sp.casterId);
  if (sp.t === sp.damageAt) {
    for (const h of liveHeroes(world)) {
      if (h.invincible > 0) continue;
      damage(h.health, tuning.magic.enemySpellPower);
      sp.hit.push(h.id);
    }
  }
  sp.t++;
  if (caster) caster.t++;
  if (sp.t >= sp.end) {
    for (const id of sp.hit) {
      const h = world.actors.find((a) => a.id === id);
      if (!h || h.gone) continue;
      h.heldBy = null;
      const dir = caster && caster.x < h.x ? 1 : -1;
      if (h.riding) knockOff(world, h, dir); else knockDown(world, h, dir);
    }
    if (caster && caster.state === "attack") { caster.state = "stand"; caster.t = 0; caster.move = null; }
    world.spell = null;
  }
  return true;
}
