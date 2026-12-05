// The HUD during play: for each player, their hero, magic pots, health bars, lives and score.
// Player 1 on the left, player 2 on the right, player 3 (if any) in the middle. Along the bottom on a wide screen (where the
// original keeps it), along the top on a phone so the touch buttons don't cover it.
//
//   const hud = openHud({ root, settings });   // settings from the menus (buildSettings)
//   hud.update(hudView(world, settings));       // every frame; only changed parts are redrawn
//   hud.close();
//
// The top half is plain logic (tests use it); openHud() at the bottom draws it.
//
// What it reads from each hero in fight's world (game/sim), with a stand-in until fight adds it:
//   health { bars, points, perBar }   (there now)
//   lives        (until then: tuning.score.startLives)
//   pots         (until then: 0)
//   score        (until then: 0)
//   magicLevel   the level being chosen while magic is held (hold to choose); null otherwise
//   invincible   frames left of the blink after a respawn (until then: none)

import tuning from "../tuning.js";
import { heroById } from "./roster.js";

// How full each health bar is, 0 to 1, left to right. Shows at least `maxBars` slots, so lost bars
// stay as empty boxes; food can take health above the option, and then the extra bars show too.
export function healthCells(health, maxBars = tuning.score.lifeOption.default) {
  const { bars = 0, points = 0, perBar = tuning.score.healthPointsPerBar.hero } = health ?? {};
  const slots = Math.max(maxBars, bars);
  return Array.from({ length: slots }, (_, i) =>
    i < bars - 1 ? 1 : i === bars - 1 ? Math.max(0, Math.min(1, points / perBar)) : 0);
}

// Each pot slot up to the hero's cap: "full", "empty", or "lit" (counted in the level being chosen).
export function potCells(pots = 0, cap = 0, choosing = null) {
  const lit = choosing ? Math.min(choosing, pots) : 0;
  return Array.from({ length: cap }, (_, i) => (i < lit ? "lit" : i < pots ? "full" : "empty"));
}

export const scoreText = (n = 0) => String(Math.max(0, Math.floor(n)));

// Health is low when the last bar is all that's left: the HUD warns.
export const isLow = (health) => (health?.bars ?? 0) <= 1;

// One player's HUD from their hero in the world and their pick in the settings.
export function hudPlayer(hero, { slot = 1, heroId, maxBars = tuning.score.lifeOption.default } = {}) {
  const pick = heroById(heroId ?? roleToId(hero?.role));
  const cap = tuning.magic.potCap[pick.role] ?? 0;
  const pots = Math.min(hero?.pots ?? 0, cap);
  const lives = hero?.lives ?? tuning.score.startLives;
  const health = hero?.health ?? { bars: 0, points: 0, perBar: tuning.score.healthPointsPerBar.hero };
  return {
    slot,
    name: pick.name,
    colour: pick.colour,
    health: healthCells(health, maxBars),
    low: lives > 0 && isLow(health),
    pots: potCells(pots, cap, hero?.magicLevel ?? null),
    lives: Math.max(0, lives),
    score: scoreText(hero?.score),
    blink: (hero?.invincible ?? 0) > 0,
    out: lives <= 0 && (health.bars ?? 0) <= 0,
  };
}

const roleToId = (role) => ({ fighter: "mike", amazon: "joe", dwarf: "cretched" })[role];

// Every player's HUD from the world. Heroes are p1, p2 in the world, in the settings' order.
export function hudView(world, settings = {}) {
  const heroes = world.actors.filter((a) => a.kind === "hero");
  const maxBars = settings.mode === "duel" && settings.versus ? tuning.mode.duelHeroBars : settings.bars ?? tuning.score.lifeOption.default;
  const duel = settings.mode === "duel";
  return heroes.map((h, i) => {
    const p = hudPlayer(h, { slot: i + 1, heroId: settings.heroes?.[i]?.id, maxBars });
    return duel ? { ...p, pots: [] } : p; // no magic in the duel, so no pots
  });
}

// ---------- in the browser ----------

// A stand-in pot drawn in code until art's pickup picture is on main.
const POT = `<svg viewBox="0 0 16 18" aria-hidden="true"><path class="pot-body" d="M5 1h6v2l-1 1c3 1 5 4 5 7 0 4-3 6-7 6s-7-2-7-6c0-3 2-6 5-7L5 3z"/><path class="pot-rim" d="M4.5 3h7"/></svg>`;

function playerHtml(p) {
  return `
    <div class="hud-who"><span class="hud-tag">P${p.slot}</span><b>${p.name}</b></div>
    ${p.pots.length ? `<div class="hud-pots" aria-label="Magic pots">${p.pots.map((c) => `<i class="pot ${c}">${POT}</i>`).join("")}</div>` : ""}
    <div class="hud-health" aria-label="Health">${p.health.map((f) => `<i class="bar"><i style="width:${Math.round(f * 100)}%"></i></i>`).join("")}</div>
    <div class="hud-lives" aria-label="Lives">×${p.lives}</div>
    <div class="hud-score" aria-label="Score">${p.score}</div>
    ${p.out ? `<div class="hud-out">Out</div>` : ""}`;
}

export function openHud({ root = document.body, settings = {} } = {}) {
  const el = document.createElement("div");
  el.className = "hud";
  el.setAttribute("role", "status");
  root.append(el);
  document.body.classList.add("in-hud"); // moves the touch Start button clear of the HUD on phones
  const players = settings.players ?? settings.heroes?.length ?? 1;
  el.classList.toggle("of3", players > 2);
  el.classList.toggle("duel", settings.mode === "duel"); // no pots row; narrower bars on phones
  document.body.classList.toggle("in-duel", settings.mode === "duel"); // hides the touch Magic button: no magic in the duel
  const slots = Array.from({ length: players }, (_, i) => {
    const s = document.createElement("div");
    s.className = `hud-player p${i + 1}`;
    el.append(s);
    return { el: s, key: "" };
  });

  return {
    el,
    update(view) {
      view.forEach((p, i) => {
        const slot = slots[i];
        if (!slot) return;
        const key = JSON.stringify(p);
        if (key === slot.key) return;
        slot.key = key;
        slot.el.style.setProperty("--hero", p.colour);
        slot.el.classList.toggle("low", p.low);
        slot.el.classList.toggle("blink", p.blink);
        slot.el.classList.toggle("out", p.out);
        slot.el.innerHTML = playerHtml(p);
      });
    },
    close() { el.remove(); document.body.classList.remove("in-hud", "in-duel"); },
  };
}
