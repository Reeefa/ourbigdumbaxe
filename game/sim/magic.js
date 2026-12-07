// Magic: choosing a level by holding magic (or spending every pot), the spell's timeline (everyone
// freezes, the screen dims, the scene plays, damage lands once, play resumes), and pickups (pots, food).
// Numbers from tuning.magic (research: magic.md "Cast timeline"); rules in this one place.

import { tuning } from "../tuning.js";
import { damage, beaten, knockDown, bodyBox, overlaps } from "./combat.js";
import { award, lifeBars } from "./run.js";
import { knockOff } from "./mount.js";
import { stepEnemySpell } from "./boss.js";

const MG = () => tuning.magic;
const FREE = new Set(["stand", "walk", "run"]);

// The spell's frames from the cast: when the damage lands and when everyone moves again.
export function spellTimes(role, level) {
  const T = MG().castTimeline, i = level - 1;
  const sceneStart = T.start + T.dim + T.pause;
  const damageAt = sceneStart + MG().sceneDamageAt[role][i];
  const sceneEnd = damageAt + MG().sceneAfterDamage[role][i];
  return { sceneStart, damageAt, end: sceneEnd + T.restore + T.brighten + T.end };
}

export const potCap = (h) => MG().potCap[h.role];

// One frame of the magic button for a hero who is free to act. `held` / `pressed` are this frame's
// magic button. Hold to choose (the default): the level starts at 1, goes up after chooseFirstStep frames,
// then every chooseNextStep, never past the pots held; letting go casts. Spend-all: a press casts every pot.
export function stepMagicButton(world, h, held, pressed) {
  if (world.spell) { if (!held) h.magicLevel = null; return; }
  const spendAll = world.magicSpendAll ?? MG().spendAllByDefault;
  if (spendAll) {
    if (pressed && h.pots > 0 && FREE.has(h.state)) cast(world, h, h.pots);
    return;
  }
  if (h.magicLevel === null) {
    if (pressed && h.pots > 0) { h.magicLevel = 1; h.magicHeld = 0; }
    return;
  }
  if (held) {
    h.magicHeld++;
    const steps = h.magicHeld < MG().chooseFirstStep ? 0 : 1 + Math.floor((h.magicHeld - MG().chooseFirstStep) / MG().chooseNextStep);
    h.magicLevel = Math.min(1 + steps, h.pots);
    return;
  }
  const level = h.magicLevel;
  h.magicLevel = null; h.magicHeld = 0;
  if (FREE.has(h.state) && level > 0) cast(world, h, level);
}

export function cast(world, h, level) {
  level = Math.min(level, h.pots, MG().power[h.role].length);
  if (level <= 0 || world.spell) return false;
  h.pots -= level;
  h.lastSpell = level;
  h.state = "cast"; h.t = 0; h.move = null; h.vx = h.vz = 0;
  world.spell = { casterId: h.id, role: h.role, level, t: 1, ...spellTimes(h.role, level), hit: [] }; // the cast frame is frame 0
  return true;
}

// One frame of a running spell. Everyone else is frozen (stepWorld skips them). Damage lands once at
// damageAt on every enemy still fighting; they're knocked down when play resumes.
export function stepSpell(world) {
  const sp = world.spell;
  if (!sp) return false;
  if (sp.byEnemy) return stepEnemySpell(world); // the overlord's: hits the heroes (boss.js)
  const caster = world.actors.find((a) => a.id === sp.casterId);
  if (sp.t === sp.damageAt) {
    const power = MG().power[sp.role][sp.level - 1];
    for (const e of world.actors) {
      if (e.kind !== "enemy" || e.gone || beaten(e) || e.calm || e.type === "thief") continue;
      const was = beaten(e);
      damage(e.health, power);
      e.facing = caster && caster.x < e.x ? -1 : 1;
      if (!was && beaten(e) && e.group !== "local") award(world, caster, e, { magic: true });
      sp.hit.push(e.id);
    }
  }
  sp.t++;
  if (caster) caster.t++;
  if (sp.t >= sp.end) {
    for (const id of sp.hit) {
      const e = world.actors.find((a) => a.id === id);
      if (!e || e.gone) continue;
      e.heldBy = null;
      const dir = caster && caster.x < e.x ? 1 : -1;
      if (e.riding) knockOff(world, e, dir); else knockDown(world, e, dir);
    }
    if (caster && caster.state === "cast") { caster.state = "stand"; caster.t = 0; }
    world.spell = null;
  }
  return true;
}

// ---- Pickups: pots and food. Drop with a pop up, drift down, collected by touch.

export function dropPickup(world, from, item) {
  const p = { id: `k${world.nextId++}`, kind: "pickup", item, x: from.x, z: from.z, y: Math.max(from.y, 8), gy: from.gy ?? 0,
    vy: tuning.stage.pickupPopUp, vx: (from.facing || 1) * -MG().pickupDrift, facing: 1, gone: false };
  world.actors.push(p);
  return p;
}

export function stepPickup(world, p) {
  if (p.y > 0 || p.vy > 0) {
    p.x += p.vx; p.y += p.vy;
    p.vy = Math.max(p.vy - tuning.hero.gravity, -tuning.hero.maxFall);
    if (p.y <= 0) { p.y = 0; p.vy = 0; p.vx = 0; }
  }
  const body = bodyBox({ ...p, body: MG().pickupBody });
  for (const h of world.actors) {
    if (h.kind !== "hero" || h.gone || beaten(h) || ["dead", "out", "knocked", "thrown", "held"].includes(h.state)) continue;
    if (!overlaps(body, bodyBox(h))) continue;
    collect(h, p.item);
    p.gone = true;
    return;
  }
}

export function collect(h, item) {
  if (item === "pot") h.pots = Math.min(h.pots + MG().pickupPots, potCap(h));
  else { // meat or bread: +1 bar up to the Life setting, and the current bar refills
    const F = tuning.stage.foodHeal;
    h.health.bars = Math.min(h.health.bars + F.bars, lifeBars(h.life));
    if (F.refillBar) h.health.points = h.health.perBar;
  }
}

// Carriers (the thrower's pots, a camp thief's sack) drop one item each time they're knocked down
// (called from combat on a knockdown). A thief knocked down with nothing left runs off once it's up.
export function dropCarried(world, e) {
  if (!e.carry) return;
  if (e.carry.items.length) dropPickup(world, e, e.carry.items.shift());
  else if (e.type === "thief") e.fleeing = true;
}
