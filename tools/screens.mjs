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

// Each scene: { name, about, run(page) }. run() may throw to report it couldn't get there.
export const SCENES = [
  { name: "title", about: "the first screen", run: async (page) => { await page.waitForSelector("#title:not([hidden])"); } },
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
        page.on("console", (m) => { if (m.type() === "error") problems.push(`${where}: console: ${m.text()}`); });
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
