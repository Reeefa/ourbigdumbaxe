// Preview for the owner: docs/art/sigils.png, each spell's own sigil seen from above, and as it sits on the street.
// Run: node tools/art/sigils-preview.mjs   (needs Playwright)
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const port = 8792;
const server = spawn("node", ["tools/engine/devserver.js", String(port)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${port}/`);
  const url = await page.evaluate(async () => {
    const { drawCircle, SIGIL_OF } = await import("./art/spells.js");
    const C = { pillars: ["Joe: fire pillars", "255,150,40"], firebird: ["Joe: fire bird", "255,150,40"], sun: ["Joe: falling sun", "255,200,90"], sparks: ["Mike: sparks", "120,190,255"], lightning: ["Mike: lightning", "120,190,255"], storm: ["Mike: thunderstorm", "120,190,255"], quake: ["Cretched: quake", "255,170,80"] };
    const names = Object.keys(SIGIL_OF), Z = 3, cw = 150, ch = 190;
    const c = document.createElement("canvas"); c.width = cw * names.length; c.height = ch;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    g.fillStyle = "#14101c"; g.fillRect(0, 0, c.width, c.height);
    names.forEach((n, i) => {
      const x = i * cw + cw / 2;
      drawCircle(g, x, 70, 60, 90, 1, C[n][1], 0, SIGIL_OF[n], 1);
      drawCircle(g, x, 158, 52, 90, 1, C[n][1], 0, SIGIL_OF[n], 0.34);
      g.fillStyle = "#e8e0f0"; g.font = "10px monospace"; g.textAlign = "center"; g.fillText(C[n][0], x, 184);
    });
    const big = document.createElement("canvas"); big.width = c.width * 2; big.height = c.height * 2;
    const b = big.getContext("2d"); b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, big.width, big.height);
    return big.toDataURL("image/png");
  });
  writeFileSync("docs/art/sigils.png", Buffer.from(url.split(",")[1], "base64"));
  console.log("wrote docs/art/sigils.png");
} finally { await browser.close(); server.kill(); }
