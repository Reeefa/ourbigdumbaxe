// Borrowed from Bramble (tools/playtest.js), 2026-12-02: the local server, Playwright and
// shoot-at-both-sizes parts. The board-game play-through is left out.
//
// Screenshots of every screen at 1440x900 ("wide") and 390x844 ("phone", as a touch phone),
// and a report of anything wrong: page errors, console errors, a page wider than the screen,
// or a scene that couldn't get where it was going. Exits with code 1 if anything went wrong.
//
//   node tools/screens.mjs                     every scene, saved to <temp>/axe-screens
//   node tools/screens.mjs --only title,touch  just those scenes
//   node tools/screens.mjs --out shots         save somewhere else
//   node tools/screens.mjs --list              list the scenes
//
// Needs Playwright (pre-installed in cloud sessions). New screens: add a scene to SCENES below.
// A scene gets the page (already loaded at the game's address) and makes it show its screen.

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
export const SIZES = {
  wide: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};

// Opens the menus (game/screens/menus.js) over the page at one screen, with real controls.
// `then` runs in the page with the menus and input, to set up a moment (a player ready, say).
const menus = (screen, then = "") => async (page) => {
  await page.evaluate(async ({ screen, then }) => {
    globalThis.__axe?.menus?.close();
    const { createInput } = await import("./input.js");
    const { openMenus } = await import("./screens/menus.js");
    const input = createInput({ players: 1 });
    const m = openMenus({ input, prefs: null, start: screen });
    globalThis.__screens = { input, menus: m };
    if (then) await new Function("m", "input", then)(m, input);
  }, { screen, then });
  await page.waitForSelector(".menus .menu-screen");
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
};

// Shows the HUD (game/screens/hud.js) over a stand-in stage. `setup` runs in the page with
// createWorld and returns { w, settings, touch }.
const hud = (setup) => async (page) => {
  await page.evaluate(async (setup) => {
    globalThis.__axe?.menus?.close();
    const { createWorld } = await import("./sim/world.js");
    const { openHud, hudView } = await import("./screens/hud.js");
    const { w, settings, touch } = new Function("createWorld", setup)(createWorld);
    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;inset:0;z-index:1;background:linear-gradient(#6b8fb0 0 45%,#c9a46a 45% 60%,#8a6a3e 60%)";
    document.body.append(stage);
    if (touch) { const { createInput } = await import("./input.js"); createInput({ players: 1 }).showTouch(true); }
    openHud({ settings }).update(hudView(w, settings));
  }, setup);
  await page.waitForSelector(".hud .hud-player");
};

// An overlay (game/screens/overlays.js) over the HUD and a stand-in stage. `code` runs in the page
// with openPause, openContinue, openGameOver, createWorld and a real `input`.
const overlay = (code, players = 1) => async (page) => {
  await page.evaluate(async ({ code, players }) => {
    globalThis.__axe?.menus?.close();
    const { createWorld } = await import("./sim/world.js");
    const { openHud, hudView } = await import("./screens/hud.js");
    const o = await import("./screens/overlays.js");
    const { createInput } = await import("./input.js");
    const stage = document.createElement("div");
    stage.style.cssText = "position:fixed;inset:0;z-index:1;background:linear-gradient(#6b8fb0 0 45%,#c9a46a 45% 60%,#8a6a3e 60%)";
    document.body.append(stage);
    const roles = ["fighter", "dwarf", "amazon"].slice(0, players), ids = ["mike", "cretched", "joe"];
    const settings = { players, heroes: roles.map((role, i) => ({ id: ids[i], role })), bars: 3 };
    openHud({ settings }).update(hudView(createWorld({ heroes: roles.map((role) => ({ role })) }), settings));
    const input = createInput({ players });
    const run = new (Object.getPrototypeOf(async () => {}).constructor)("openPause", "openContinue", "openGameOver", "createWorld", "input", code);
    await run(o.openPause, o.openContinue, o.openGameOver, createWorld, input);
  }, { code, players });
  await page.waitForSelector(".menus.overlay");
};

// Files that may be missing on purpose: the screen draws a stand-in until art's picture is on main.
const OPTIONAL = [/^\/art\/title\//];

// Each scene: { name, about, run(page) }. run() may throw to report it couldn't get there.
// Starts stage 1 the way the menus do, then walks the heroes right for `frames` frames.
const playing = (players, frames) => async (page) => {
  await page.evaluate(async ({ players, frames }) => {
    const { startPlay } = await import("./play.js");
    const { stepWorld } = await import("./sim/world.js");
    const ax = globalThis.__axe;
    ax.menus.close();
    const all = [{ id: "mike", role: "fighter" }, { id: "joe", role: "amazon" }, { id: "cretched", role: "dwarf" }];
    const heroes = players === 2 ? all.slice(1) : all.slice(0, players);
    const run = startPlay({ input: ax.input, prefs: null, root: document.querySelector("#app"),
      settings: { mode: "story", players, heroes, difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto" } });
    globalThis.__screensRun = run;
    for (let i = 0; i < frames; i++) stepWorld(run.world, heroes.map(() => ({ right: true, attack: i % 40 === 0 })));
  }, { players, frames });
  await page.waitForSelector(".play-screen canvas");
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  await sleep(400);
  const x = await page.evaluate(() => globalThis.__screensRun.world.camera.x);
  if (!(x > 0)) throw new Error(`the screen didn't scroll (camera at ${x})`);
};

// Starts a story game, moves it on to stage `id` (fight's nextStage) and puts the screen at `at`: locks
// before it count as cleared, spawns before it are skipped, then `frames` frames of play bring in what's there.
// Options: `players` (1-3), `place` [{ dx, z }] puts each hero dx px into the screen at depth z, standing on
// whatever floor is there (terrain); `still` no walking; `after` code run in the page (with w, heroesOf,
// groundAt) once the title card has gone, then `afterWait` ms before the shot (for a moment like a fall).
const onStage = (id, at, frames = 120, opts = {}) => async (page) => {
  await page.evaluate(async ({ id, at, frames, opts }) => {
    const { startPlay } = await import("./play.js");
    const { stepWorld, heroesOf } = await import("./sim/world.js");
    const { nextStage } = await import("./sim/stage.js");
    const { groundAt } = await import("./sim/terrain.js");
    const ax = globalThis.__axe;
    ax.menus.close();
    const all = [{ id: "mike", role: "fighter" }, { id: "cretched", role: "dwarf" }, { id: "joe", role: "amazon" }];
    const heroes = all.slice(0, opts.players ?? 2);
    const run = startPlay({ input: ax.input, prefs: null, root: document.querySelector("#app"),
      settings: { mode: "story", players: heroes.length, heroes, difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto" } });
    globalThis.__screensRun = run;
    const w = run.world;
    w.stageId = id - 1; w.walkIn = null;
    nextStage(w); w.walkIn = null;
    w.camera.x = at;
    for (const l of w.locks) if (l.at < at + w.camera.width) l.state = "cleared";
    w.spawnQueue = w.spawnQueue.filter((r) => r.at > at + w.camera.width - 120);
    heroesOf(w).forEach((h, i) => { h.x = at + 90 + i * 30; });
    for (let i = 0; i < frames; i++) stepWorld(w, heroes.map(() => ({ right: !opts.still && i < 30, attack: i % 40 === 0 })));
  }, { id, at, frames, opts });
  await page.waitForSelector(".play-screen canvas");
  await sleep(300);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  await sleep(2800); // past the stage's title card
  const got = await page.evaluate(() => globalThis.__screensRun.world.stageId);
  if (got !== id) throw new Error(`not on stage ${id} (on ${got})`);
  // The screen scrolls on by itself while the card shows, so heroes are placed now, against where it is.
  if (opts.place || opts.after) {
    await page.evaluate(async ({ place, code }) => {
      const { heroesOf } = await import("./sim/world.js");
      const { groundAt } = await import("./sim/terrain.js");
      const w = globalThis.__screensRun.world;
      heroesOf(w).forEach((h, i) => {
        const p = place?.[i];
        if (p) Object.assign(h, { x: w.camera.x + p.dx, z: p.z, gy: groundAt(w.terrain, w.camera.x + p.dx, p.z).h, y: 0, vx: 0, vy: 0, vz: 0, state: "stand", move: null });
      });
      if (code) await new Function("w", "heroesOf", "groundAt", code)(w, heroesOf, groundAt);
    }, { place: opts.place ?? null, code: opts.after ?? null });
    await sleep(opts.afterWait ?? 120);
  }
  if (process.env.SCREENS_DEBUG) console.log(await page.evaluate(() => { const w = globalThis.__screensRun.world; return JSON.stringify({ cam: w.camera.x, heroes: w.actors.filter((a) => a.kind === 'hero').map((h) => [Math.round(h.x), h.z, h.gy, h.state]) }); }));
};

// The duel as the menus start it: the arena, then `frames` frames of play after the round card.
const dueling = (versus, frames) => async (page) => {
  await page.evaluate(async ({ versus, frames }) => {
    const { startPlay } = await import("./play.js");
    const { stepWorld } = await import("./sim/world.js");
    const ax = globalThis.__axe;
    ax.menus.close();
    const heroes = versus ? [{ id: "mike", role: "fighter" }, { id: "cretched", role: "dwarf" }] : [{ id: "joe", role: "amazon" }];
    const run = startPlay({ input: ax.input, prefs: null, root: document.querySelector("#app"),
      settings: { mode: "duel", versus, players: heroes.length, heroes, difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto" } });
    globalThis.__screensRun = run;
    for (let i = 0; i < frames; i++) stepWorld(run.world, heroes.map((h, n) => ({ right: n === 0, left: n === 1, attack: i % 30 === 0 })));
  }, { versus, frames });
  await page.waitForSelector(".play-screen canvas");
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  await sleep(400);
  const x = await page.evaluate(() => globalThis.__screensRun.world.camera.x);
  if (x !== 0) throw new Error(`the arena scrolled (camera at ${x})`);
};

// A canvas moment (game/screens/scenes.js) drawn over stage 1's first picture on a play-size canvas.
// `code` runs (async) in the page with g, w (a stage-1 world), heroesOf and everything scenes.js exports.
const canvasScene = (code, players = 1, second = "amazon") => async (page) => {
  await page.evaluate(async ({ code, players, second }) => {
    const sc = await import("./screens/scenes.js");
    const { createWorld, heroesOf } = await import("./sim/world.js");
    globalThis.__axe?.menus?.close?.();
    const el = document.createElement("div"); el.className = "play-screen";
    el.innerHTML = '<canvas width="320" height="224"></canvas>';
    document.body.append(el);
    const g = el.querySelector("canvas").getContext("2d"); g.imageSmoothingEnabled = false;
    const img = new Image(); img.src = "art/stages/stage1-1.png";
    await new Promise((r) => { img.onload = img.onerror = r; });
    if (img.naturalWidth) g.drawImage(img, -200, 0);
    const roles = ["fighter", second, second === "amazon" ? "dwarf" : "amazon"].slice(0, players);
    const w = createWorld({ heroes: roles.map((role) => ({ role })), stageId: 1 });
    const run = new (Object.getPrototypeOf(async () => {}).constructor)("g", "w", "heroesOf", ...Object.keys(sc), code);
    await run(g, w, heroesOf, ...Object.values(sc));
  }, { code, players, second });
  await page.waitForSelector(".play-screen canvas");
};

export const SCENES = [
  { name: "menu-title", about: "the menus' title screen", run: menus("title") },
  { name: "menu-mode", about: "choose a mode", run: menus("mode") },
  { name: "menu-heroes", about: "hero select, one player", run: menus("heroes") },
  {
    name: "menu-heroes-2p",
    about: "hero select, two players: player 1 ready on Joe (taken), player 2 stepped off it to Cretched",
    run: async (page) => {
      await menus("title", `
        document.querySelector('[data-do=play]').click();
        document.querySelector('[data-mode=together]').click();
        document.querySelectorAll('.hero-card')[1].click();
      `)(page);
      const tags = () => page.$$eval(".hero-card", (cards) => cards.map((c) => c.querySelector(".tags").textContent.trim()));
      const tap = async (key) => { await page.keyboard.down(key); await sleep(80); await page.keyboard.up(key); await sleep(80); };
      // Player 1 took Joe, so player 2's ring stepped off him onto Cretched.
      let t = await tags();
      if (t[1] !== "P1 ready" || t[2] !== "P2") throw new Error(`player 2 didn't step off the taken hero: ${JSON.stringify(t)}`);
      // Player 2 is on the arrow keys: right twice goes Mike, then Cretched, skipping Joe.
      await tap("ArrowRight"); t = await tags();
      if (t[0] !== "P2") throw new Error(`player 2 didn't skip the taken hero: ${JSON.stringify(t)}`);
      await tap("ArrowRight"); t = await tags();
      if (t[2] !== "P2") throw new Error(`hero select is off: ${JSON.stringify(t)}`);
    },
  },
  { name: "menu-options", about: "options", run: menus("options") },
  {
    name: "menu-mode-3p",
    about: "choose a mode with a gamepad plugged in: three players on offer",
    run: async (page) => {
      await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, index: 0, buttons: [], axes: [0, 0] }]; });
      await menus("mode")(page);
      if (!(await page.$("[data-mode=three]"))) throw new Error("no three-player mode with a pad plugged in");
    },
  },
  {
    name: "menu-heroes-3p",
    about: "hero select, three players: 1 on Mike and 2 on Joe ready, 3 left on Cretched",
    run: async (page) => {
      await page.evaluate(() => { navigator.getGamepads = () => [{ connected: true, index: 0, buttons: [], axes: [0, 0] }]; });
      await menus("mode", `
        document.querySelector('[data-mode=three]').click();
        document.querySelectorAll('.hero-card')[0].click();
        document.querySelectorAll('.hero-card')[1].click();
      `)(page);
      const t = await page.$$eval(".hero-card", (cards) => cards.map((c) => c.querySelector(".tags").textContent.trim()));
      if (t[0] !== "P1 ready" || t[1] !== "P2 ready" || t[2] !== "P3") throw new Error(`three-player select is off: ${JSON.stringify(t)}`);
    },
  },

  {
    name: "hud-1p",
    about: "the HUD, one player: Joe with 2 bars and a bit, 3 of 8 pots, choosing level 2, touch buttons on",
    run: hud(`
      const w = createWorld({ heroes: [{ role: "amazon" }] });
      Object.assign(w.actors[0], { pots: 3, magicLevel: 2, score: 128, lives: 3, health: { bars: 2, points: 6, perBar: 16 } });
      return { w, settings: { mode: "story", players: 1, heroes: [{ id: "joe", role: "amazon" }], bars: 3 }, touch: true };`),
  },
  {
    name: "hud-2p",
    about: "the HUD, two players: Mike on his last bar, Cretched out of lives",
    run: hud(`
      const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] });
      Object.assign(w.actors[0], { pots: 5, score: 2040, lives: 1, health: { bars: 1, points: 9, perBar: 16 } });
      Object.assign(w.actors[1], { pots: 1, score: 870, lives: 0, health: { bars: 0, points: 0, perBar: 16 } });
      return { w, settings: { mode: "story", players: 2, heroes: [{ id: "mike", role: "fighter" }, { id: "cretched", role: "dwarf" }], bars: 4 } };`),
  },
  {
    name: "hud-3p",
    about: "the HUD, three players: Mike left, Joe (player 3) in the middle, Cretched right",
    run: hud(`
      const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }, { role: "amazon" }] });
      Object.assign(w.actors[0], { pots: 2, score: 310, lives: 2 });
      Object.assign(w.actors[1], { pots: 4, score: 95, lives: 3, health: { bars: 1, points: 12, perBar: 16 } });
      Object.assign(w.actors[2], { pots: 6, magicLevel: 3, score: 1204, lives: 1, health: { bars: 4, points: 8, perBar: 16 } });
      return { w, settings: { mode: "story", players: 3, heroes: [{ id: "mike", role: "fighter" }, { id: "cretched", role: "dwarf" }, { id: "joe", role: "amazon" }], bars: 5 } };`),
  },
  {
    name: "continue-3p",
    about: "continue over player 3's middle third",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }, { role: "amazon" }] }); Object.assign(w.actors[2], { continues: 3 });
      openContinue({ slot: 3, players: 3, hero: w.actors[2] });`, 3),
  },
  {
    name: "pause",
    about: "pause over a two-player game",
    run: overlay(`openPause({ input })`, 2),
  },
  {
    name: "pause-options",
    about: "pause, options: buttons and touch only",
    run: overlay(`const p = openPause({ input }); p.el.querySelector('[data-do=options]').click();`, 1),
  },
  {
    name: "continue-1p",
    about: "continue countdown, one player (Mike, 2 continues left)",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }] }); Object.assign(w.actors[0], { continues: 2 });
      openContinue({ slot: 1, players: 1, hero: w.actors[0] });`, 1),
  },
  {
    name: "continue-2p",
    about: "continue over player 2's side while player 1 plays on",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] }); Object.assign(w.actors[1], { continues: 1 });
      openContinue({ slot: 2, players: 2, hero: w.actors[1] });`, 2),
  },
  {
    name: "gameover",
    about: "game over and the score, two players",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] });
      Object.assign(w.actors[0], { score: 96, deaths: 1, life: 3 }); Object.assign(w.actors[1], { score: 60, deaths: 4, life: 3 });
      openGameOver({ heroes: w.actors, settings: { heroes: [{ id: "mike" }, { id: "cretched" }] } });`, 2),
  },
  {
    name: "more-stages",
    about: "the end of stage 3 for now: 'More stages coming' and the score, three players",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }, { role: "amazon" }, { role: "dwarf" }] });
      Object.assign(w.actors[0], { score: 412, deaths: 1, life: 3 }); Object.assign(w.actors[1], { score: 1204, deaths: 0, life: 3 }); Object.assign(w.actors[2], { score: 310, deaths: 2, life: 3 });
      openGameOver({ heroes: w.actors, title: "More stages coming", settings: { heroes: [{ id: "mike" }, { id: "joe" }, { id: "cretched" }] } });`, 3),
  },
  { name: "title", about: "the first screen the page opens on", run: async (page) => { await page.waitForSelector(".menus .title-screen"); } },
  { name: "play-1p", about: "stage 1, one player (Mike), walked into the market street", run: playing(1, 300) },
  { name: "play-2p", about: "stage 1, two players (Joe and Cretched), at the first locals", run: playing(2, 330) },
  // The new places (docs/LEVELS.md, fight's layouts in game/data/stages.js): one shot per section with height.
  { name: "stage1-peoplemover", about: "Detroit, under the people-mover: two locals run for it as the robots come", run: onStage(1, 480, 40) },
  { name: "stage1-railcut", about: "Detroit, down in the old rail cut, the stairs back up at the far end", run: onStage(1, 1000, 160, { place: [{ dx: 60, z: 40 }, { dx: 120, z: 60 }] }) },
  { name: "stage1-overpass", about: "Detroit, the overpass: the open front edge is a kill drop", run: onStage(1, 1300, 160, { place: [{ dx: 80, z: 50 }, { dx: 130, z: 30 }] }) },
  { name: "stage2-lakeshore", about: "Eatonville, the lakeshore boardwalk, the water along the front", run: onStage(2, 780, 160, { place: [{ dx: 80, z: 54 }, { dx: 130, z: 30 }] }) },
  { name: "stage2-embankment", about: "Eatonville, up the interstate embankment on the service road", run: onStage(2, 1200, 120, { place: [{ dx: 80, z: 10 }, { dx: 130, z: 50 }] }) },
  { name: "stage3-stoops", about: "Harlem, brownstone row: one hero up on a stoop", run: onStage(3, 440, 120, { still: true, place: [{ dx: 175, z: 4 }, { dx: 120, z: 50 }] }) },
  { name: "stage3-trenches", about: "Harlem, the roadworks: two trenches at the front corners, the giants", run: onStage(3, 840, 160, { place: [{ dx: 120, z: 40 }, { dx: 160, z: 30 }] }) },
  { name: "stage3-viaduct", about: "Harlem, up on the elevated platform under the viaduct", run: onStage(3, 1260, 120, { still: true, place: [{ dx: 100, z: 4 }, { dx: 150, z: 24 }] }) },
  { name: "stage4-harbour", about: "Prince George's County, the harbour: the broken railing's gap into the water", run: onStage(4, 220, 120, { place: [{ dx: 60, z: 40 }, { dx: 200, z: 30 }] }) },
  { name: "stage4-platform", about: "Prince George's County, up on the train platform, the tracks below its edge", run: onStage(4, 1480, 120, { still: true, place: [{ dx: 100, z: 20 }, { dx: 170, z: 40 }] }) },
  { name: "stage5-dam", about: "Randallstown, the dam road: narrow, a sheer drop off the near side", run: onStage(5, 1190, 120, { place: [{ dx: 80, z: 20 }, { dx: 140, z: 36 }] }) },
  { name: "stage6-creek", about: "Olympia Fields, down the bank into the preserve, the creek at the bottom right", run: onStage(6, 1100, 120, { place: [{ dx: 80, z: 40 }, { dx: 130, z: 60 }] }) },
  { name: "stage6-terrace", about: "Olympia Fields, the golf clubhouse terrace steps: a cramped fight", run: onStage(6, 1600, 120, { still: true, place: [{ dx: 160, z: 20 }, { dx: 60, z: 50 }] }) },
  { name: "stage7", about: "Barrett, the overlord's pizza restaurant car park: one screen", run: onStage(7, 0, 120) },
  // HUD and touch buttons over height: the highest point (the platform's back edge) and the lowest (the front
  // edge, sinking into a trench), three players so the whole HUD is there.
  { name: "hud-high", about: "HUD check: three players, two up at the back of the elevated platform", run: onStage(3, 1260, 60, { players: 3, still: true, place: [{ dx: 100, z: 0 }, { dx: 160, z: 1 }, { dx: 220, z: 70 }] }) },
  { name: "hud-sinking", about: "HUD check: three players, one at the front sinking into a trench", run: onStage(3, 840, 60, { players: 3, still: true, place: [{ dx: 200, z: 40 }, { dx: 240, z: 30 }, { dx: 280, z: 30 }],
    after: "const h = heroesOf(w)[0]; Object.assign(h, { x: 1110, z: 70, gy: 0, y: 0 });", afterWait: 350 }) },
  {
    name: "play-start3",
    about: "play testing: 'Start at stage' 3 in the options, one player, past the title card",
    run: async (page) => {
      await page.evaluate(async () => {
        const { startPlay } = await import("./play.js");
        const ax = globalThis.__axe;
        ax.menus.close();
        const run = startPlay({ input: ax.input, prefs: null, root: document.querySelector("#app"),
          settings: { mode: "story", players: 1, heroes: [{ id: "joe", role: "amazon" }], difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto", start: 3 } });
        globalThis.__screensRun = run;
      });
      await page.waitForSelector(".play-screen canvas");
      await sleep(3500);
      const id = await page.evaluate(() => globalThis.__screensRun.world.stageId);
      if (id !== 3) throw new Error(`started on stage ${id}, not 3`);
    },
  },
  {
    name: "play-terrain",
    about: "play testing: 'Start at stage' Terrain test in the options, two players, walked onto the step",
    run: async (page) => {
      await page.evaluate(async () => {
        const { startPlay } = await import("./play.js");
        const { stepWorld } = await import("./sim/world.js");
        const ax = globalThis.__axe;
        ax.menus.close();
        const heroes = [{ id: "mike", role: "fighter" }, { id: "cretched", role: "dwarf" }];
        const run = startPlay({ input: ax.input, prefs: null, root: document.querySelector("#app"),
          settings: { mode: "story", players: 2, heroes, difficulty: "normal", bars: 3, magic: "choose", layout: 0, touch: "auto", start: 0 } });
        globalThis.__screensRun = run;
        for (let i = 0; i < 260; i++) stepWorld(run.world, heroes.map(() => ({ right: true, attack: i % 40 === 0 })));
      });
      await page.waitForSelector(".play-screen canvas");
      await sleep(3500);
      const id = await page.evaluate(() => globalThis.__screensRun.world.stageId);
      if (id !== 0) throw new Error(`started on stage ${id}, not the terrain test (0)`);
    },
  },
  { name: "play-3p", about: "stage 1, three players, further up the street", run: playing(3, 520) },
  {
    name: "play-camp",
    about: "stage 1 cleared: the tally, then the camp with thieves coming for the sacks (two players)",
    run: async (page) => {
      await playing(2, 300)(page);
      await page.evaluate(() => { globalThis.__screensRun.world.stageDone = true; });
      await page.waitForFunction(() => !!globalThis.__screensRun.world.camp, null, { timeout: 15000 });
      await page.evaluate(async () => {
        const { stepWorld } = await import("./sim/world.js");
        const w = globalThis.__screensRun.world;
        for (let i = 0; i < 260; i++) stepWorld(w, [{ attack: i === 2 }, { attack: i === 2 }]);
      });
      await sleep(300);
      const n = await page.evaluate(() => globalThis.__screensRun.world.actors.filter((a) => a.type === "thief").length);
      if (!n) throw new Error("no thieves came to the camp");
    },
  },
  { name: "scene-go", about: "the go marker over stage 1 (canvas)", run: canvasScene(`w.go = 60; drawGo(g, w, 0);`) },
  { name: "scene-title", about: "stage 1's title card, held (canvas)", run: canvasScene(`drawTitleCard(g, w, 40);`) },
  {
    name: "scene-clear",
    about: "stage clear, three players, tally finished (canvas)",
    run: canvasScene(`heroesOf(w).forEach((h, i) => { h.score = [96, 1204, 310][i]; });
      drawStageClear(g, w, 400, { names: ["Mike", "Joe", "Cretched"] });`, 3),
  },
  {
    name: "scene-camp",
    about: "camp: Mike awake, Cretched asleep with 'press a button', thieves hint (canvas)",
    run: canvasScene(`const { startCamp } = await import("./sim/thief.js");
      w.stageDone = true; startCamp(w); w.camp.t = 10; heroesOf(w)[0].state = "stand";
      w.actors.push({ id: "t1", type: "thief", kind: "enemy", gone: false });
      g.fillStyle = "#1a1830"; g.fillRect(0, 0, 320, 224);
      drawCampHints(g, w);`, 2, "dwarf"),
  },
  { name: "scene-morning", about: "the morning card after the camp, two players (canvas)", run: canvasScene(`heroesOf(w)[0].pots = 3; heroesOf(w)[1].pots = 2; w.camp = { after: 1, done: true }; drawCampEnd(g, w, 200, { names: ["Mike", "Cretched"] });`, 2, "dwarf") },
  { name: "duel-arena", about: "duel against the computer: the arena with round 1's card", run: dueling(false, 0) },
  { name: "duel-fight", about: "two-player duel: Mike and Cretched in the arena", run: dueling(true, 90) },
  { name: "scene-round", about: "duel: round 3's card (canvas)", run: canvasScene(`drawRoundStart(g, w, 60, { round: 3 });`) },
  { name: "scene-fight", about: "duel: 'Fight' at the end of the round card (canvas)", run: canvasScene(`drawRoundStart(g, w, 160, { round: 3 });`) },
  { name: "scene-roundwon", about: "duel: round won, 6 bars carry on (canvas)", run: canvasScene(`heroesOf(w)[0].health.bars = 6; drawRoundWon(g, w, 60, { round: 3 });`) },
  {
    name: "duel-ladder",
    about: "duel ladder before round 4, Joe with 6 bars",
    run: overlay(`const w = createWorld({ heroes: [{ role: "amazon" }] }); w.actors[0].health.bars = 6;
      const { openDuelLadder } = await import("./screens/overlays.js");
      openDuelLadder({ input, round: 4, hero: w.actors[0], heroId: "joe" });`, 1),
  },
  {
    name: "duel-versus",
    about: "two-player duel result: player 2 wins",
    run: overlay(`const w = createWorld({ heroes: [{ role: "fighter" }, { role: "dwarf" }] });
      const { openDuelResult } = await import("./screens/overlays.js");
      openDuelResult({ input, versus: true, heroes: w.actors, settings: { heroes: [{ id: "mike" }, { id: "cretched" }] }, winnerSlot: 2 });`, 2),
  },
  {
    name: "duel-over",
    about: "one-player duel over at round 9",
    run: overlay(`const w = createWorld({ heroes: [{ role: "amazon" }] }); w.actors[0].score = 140;
      const { openDuelResult } = await import("./screens/overlays.js");
      openDuelResult({ input, heroes: w.actors, settings: { heroes: [{ id: "joe" }] }, round: 9 });`, 1),
  },
  { name: "end-glow", about: "ending: the heroes glow and rise over the stage (canvas)", run: canvasScene(`const a = endingAt(0); drawEnding(g, w, 180 + 120 + 60, { bossAt: { x: 200, y: 180 } });`, 2) },
  { name: "end-text", about: "ending: the first text page (canvas)", run: canvasScene(`drawEnding(g, w, 561 + 120);`) },
  { name: "end-party", about: "ending: the town's party (canvas)", run: canvasScene(`const p = endingParts(); let t = 0; for (const [n, l] of p) { if (n === "party") break; t += l; } drawEnding(g, w, t + 200);`) },
  { name: "end-credits", about: "ending: the first credits page (canvas)", run: canvasScene(`const p = endingParts(); let t = 0; for (const [n, l] of p) { if (n === "credits0") break; t += l; } drawEnding(g, w, t + 200);`) },
  { name: "easy-end", about: "easy's early end after stage 5, the message half typed (canvas)", run: canvasScene(`drawEasyEnd(g, w, 21 + 4 * 45);`) },
  { name: "map-1", about: "map after stage 1: walking to the market, the note typing (canvas)", run: canvasScene(`const pic = new Image(); pic.src = "art/stages/map.png"; await new Promise((r) => { pic.onload = pic.onerror = r; }); drawMap(g, w, 120, { from: 1, to: 2, picture: pic.naturalWidth ? pic : null });`) },
  { name: "map-2", about: "map after stage 2: halfway along the ferry leg (canvas)", run: canvasScene(`const pic = new Image(); pic.src = "art/stages/map.png"; await new Promise((r) => { pic.onload = pic.onerror = r; }); drawMap(g, w, 45, { from: 2, to: 3, picture: pic.naturalWidth ? pic : null });`) },
  { name: "map-5", about: "map after stage 5: at stage 6, the note typed (canvas)", run: canvasScene(`const pic = new Image(); pic.src = "art/stages/map.png"; await new Promise((r) => { pic.onload = pic.onerror = r; }); drawMap(g, w, 400, { from: 5, to: 6, picture: pic.naturalWidth ? pic : null });`) },
  {
    name: "touch",
    about: "the touch buttons over the game, holding right and attack",
    run: async (page) => {
      await page.evaluate(async () => {
        const { createInput } = await import("./input.js");
        const input = createInput({ players: 1 });
        input.showTouch(true);
        globalThis.__screensInput = input;
        const fire = (el, type, x, y, id) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: "touch", clientX: x, clientY: y }));
        globalThis.__axe?.menus?.close(); globalThis.__axe?.input.destroy(); // the page's own controls
        const dir = document.querySelector(".touch-dir"), d = dir.getBoundingClientRect();
        fire(dir, "pointerdown", d.right - 4, d.top + d.height / 2, 11);
        const atk = document.querySelector('.touch-pad [data-act="attack"]'), a = atk.getBoundingClientRect();
        fire(atk, "pointerdown", a.left + a.width / 2, a.top + a.height / 2, 12);
      });
      const f = await page.evaluate(() => globalThis.__screensInput.poll()[0]);
      if (f.x !== 1 || !f.held.attack) throw new Error(`touch buttons didn't register (x ${f.x}, attack ${f.held.attack})`);
    },
  },
];

function args() {
  const a = process.argv.slice(2), o = { out: path.join(os.tmpdir(), "axe-screens"), only: "", port: 8791, list: false };
  for (let i = 0; i < a.length; i++) {
    const k = a[i].replace(/^--/, "");
    if (k === "list") o.list = true;
    else if (k in o) o[k] = typeof o[k] === "number" ? +a[++i] : a[++i];
  }
  return o;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch(chromium) {
  try { return await chromium.launch(); }
  catch (err) { // Playwright's own browser missing: try an installed Chrome.
    try { return await chromium.launch({ channel: "chrome" }); }
    catch { throw err; }
  }
}

async function main() {
  const o = args();
  if (o.list) { for (const s of SCENES) console.log(`${s.name.padEnd(10)} ${s.about}`); return 0; }
  const wanted = o.only ? o.only.split(",") : SCENES.map((s) => s.name);
  const unknown = wanted.filter((n) => !SCENES.some((s) => s.name === n));
  if (unknown.length) { console.error(`No scene called ${unknown.join(", ")}. Try --list.`); return 1; }
  mkdirSync(o.out, { recursive: true });

  const server = spawn("node", ["tools/engine/devserver.js", String(o.port)], { cwd: root, stdio: "ignore" });
  const url = `http://localhost:${o.port}/`;
  const problems = [], shots = [];
  let browser;
  try {
    await sleep(700);
    const { chromium } = require("playwright");
    browser = await launch(chromium);
    for (const scene of SCENES.filter((s) => wanted.includes(s.name))) {
      for (const [size, opts] of Object.entries(SIZES)) {
        const where = `${scene.name} (${size})`;
        const context = await browser.newContext(opts);
        const page = await context.newPage();
        page.on("pageerror", (e) => problems.push(`${where}: page error: ${e.message}`));
        page.on("console", (m) => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) problems.push(`${where}: console: ${m.text()}`); });
        page.on("response", (r) => {
          const file = new URL(r.url()).pathname;
          if (r.status() >= 400 && !OPTIONAL.some((re) => re.test(file))) problems.push(`${where}: missing ${file} (${r.status()})`);
        });
        try {
          await page.goto(url, { waitUntil: "load" });
          await scene.run(page);
          await sleep(200);
          const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (wide > 1) problems.push(`${where}: page is ${wide}px wider than the screen`);
          const file = path.join(o.out, `${scene.name}-${size}.png`);
          await page.screenshot({ path: file });
          shots.push(file);
        } catch (err) {
          problems.push(`${where}: ${err.message.split("\n")[0]}`);
        }
        await context.close();
      }
    }
  } finally {
    await browser?.close();
    server.kill();
  }
  for (const f of shots) console.log(f);
  if (problems.length) { console.error(`\n${problems.length} problem(s):`); for (const p of problems) console.error(`- ${p}`); return 1; }
  console.log(`\n${shots.length} screenshots, no problems.`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code), (err) => { console.error(err.message); process.exit(1); });
}
