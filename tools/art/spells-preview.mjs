// Previews of the spell scenes for the owner: docs/art/spell-<scene>.gif (1x, every 3rd frame) and
// docs/art/spells.png (one moment of each scene, just before and at the hit).
// Draws stage 1's street, the caster and three enemies, then game/art/spells.js frame by frame in a real browser.
// Run: node tools/art/spells-preview.mjs   (needs Playwright and python3 with Pillow)
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const port = 8791, tmp = path.join(os.tmpdir(), "axe-spells");
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const server = spawn("node", ["tools/engine/devserver.js", String(port)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const CASES = [["joe", 3, "pillars"], ["joe", 6, "pillars6"], ["joe", 7, "firebird"], ["joe", 8, "sun"], ["mike", 2, "sparks"], ["mike", 4, "lightning"], ["mike", 5, "storm"], ["cretched", 4, "quake"], ["overlord", 1, "overlord"]];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${port}/`);
  for (const [hero, level, name] of CASES) {
    const frames = await page.evaluate(async ({ hero, level }) => {
      const { drawHero, drawEnemy } = await import("./art/sprites.js");
      const { drawSpellScene } = await import("./art/spells.js");
      const { spellTimes } = await import("./sim/magic.js");
      const role = { joe: "amazon", mike: "fighter", cretched: "dwarf" }[hero];
      const boss = hero === "overlord";
      const c = document.createElement("canvas"); c.width = 320; c.height = 224;
      const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
      const img = new Image(); img.src = "art/stages/stage1-2.png";
      await new Promise((r) => { img.onload = img.onerror = r; });
      let T;
      if (boss) { const { tuning } = await import("./tuning.js"); const C = tuning.magic.castTimeline, S = tuning.overlord?.spell ?? tuning.boss?.overlord?.spell ?? { damageAt: 120, after: 30 };
        const sceneStart = C.start + C.dim + C.pause, damageAt = sceneStart + S.damageAt; T = { sceneStart, damageAt, end: damageAt + S.after + C.restore + C.brighten + C.end }; }
      else T = spellTimes(role, level);
      const out = [];
      const caster = boss ? { x: 250, y: 147 + 34 } : { x: 70, y: 147 + 40 };
      const foes = boss ? [{ id: "mike", x: 90, y: 147 + 22 }, { id: "joe", x: 140, y: 147 + 50 }, { id: "cretched", x: 60, y: 147 + 64 }]
        : [{ id: "ape", x: 190, y: 147 + 22 }, { id: "rat", x: 250, y: 147 + 50 }, { id: "dog", x: 150, y: 147 + 64 }];
      for (let t = 0; t < T.end; t++) {
        g.drawImage(img, 0, 0);
        const all = [{ hero: true, ...caster }, ...foes].sort((a, b) => a.y - b.y);
        const hit = t >= T.damageAt;
        for (const a of all) {
          if (a.hero && boss) drawEnemy(g, "boss", t < T.sceneStart - 10 ? "cast0" : "cast1", a.x, a.y, -1);
          else if (a.hero) drawHero(g, hero, t < T.sceneStart - 10 ? "cast0" : "cast1", a.x, a.y, 1);
          else if (boss) drawHero(g, a.id, hit ? "hurt0" : "stand0", a.x, a.y, 1);
          else if (!(t > T.damageAt && t < T.end - 19 && (t >> 2) % 2)) drawEnemy(g, a.id, hit ? "hurt0" : "stand0", a.x, a.y, -1);
        }
        drawSpellScene(g, { t, ...T, heroId: hero, level, caster, targets: foes, W: 320, H: 224, floorTop: 147, floorBottom: 220 });
        if (t % 3 === 0 || t === T.damageAt - 6 || t === T.damageAt + 1) out.push({ t, url: c.toDataURL("image/png") });
      }
      return { frames: out, damageAt: T.damageAt };
    }, { hero, level });
    const dir = path.join(tmp, name); mkdirSync(dir);
    const keep = [];
    for (const f of frames.frames) { const file = path.join(dir, `${String(f.t).padStart(4, "0")}.png`); writeFileSync(file, Buffer.from(f.url.split(",")[1], "base64")); keep.push(f.t); }
    writeFileSync(path.join(dir, "info.json"), JSON.stringify({ damageAt: frames.damageAt }));
    console.log(name, frames.frames.length, "frames");
  }
} finally { await browser.close(); server.kill(); }
execFileSync("python3", ["-c", `
import os, json
from PIL import Image
tmp = ${JSON.stringify(tmp)}
names = ${JSON.stringify(CASES.map((c) => c[2]))}
sheet = Image.new("RGB", (320 * 2 * 2, 224 * 2 * len(names)))
for r, n in enumerate(names):
    d = os.path.join(tmp, n); info = json.load(open(os.path.join(d, "info.json"))); D = info["damageAt"]
    fs = sorted(f for f in os.listdir(d) if f.endswith(".png"))
    ims = [Image.open(os.path.join(d, f)).convert("RGB") for f in fs if int(f[:4]) % 3 == 0]
    ims[0].save("docs/art/spell-%s.gif" % n, save_all=True, append_images=ims[1:], duration=50, loop=0)
    for i, t in enumerate([D - 6, D + 1]):
        sheet.paste(Image.open(os.path.join(d, "%04d.png" % t)).convert("RGB").resize((640, 448), Image.NEAREST), (i * 640, r * 448))
sheet.save("docs/art/spells.png")
`]);
console.log("wrote docs/art/spell-<scene>.gif and docs/art/spells.png");
