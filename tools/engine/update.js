// Updates this game's frozen engine copy from the master kit (Games/_engine).
// Run by the game's "Update engine.cmd"; finds the master by looking in the folders above.
//   node tools/engine/update.js [--check] [--force]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const gameDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let dir = gameDir, masterFreeze = null;
for (let i = 0; i < 6 && !masterFreeze; i++) {
  const f = path.join(dir, "_engine", "freeze.js");
  if (fs.existsSync(f)) masterFreeze = f;
  dir = path.dirname(dir);
}
if (!masterFreeze) { console.error("Couldn't find the master kit (a folder named _engine above this game)."); process.exit(1); }

const { freeze, status } = await import(pathToFileURL(masterFreeze).href);
const args = process.argv.slice(2);
try {
  const st = status(gameDir);
  const now = st.parts[0].version;
  if (args.includes("--check")) {
    console.log(`This game: ${now ?? "no engine yet"}   Master: ${st.master}`);
    for (const p of st.parts) if (p.edited.length) console.log(`  changed by hand in ${p.part}: ${p.edited.join(", ")}`);
  } else {
    console.log(`Updating the engine in ${path.basename(gameDir)} (${now ?? "none"} -> ${st.master})`);
    for (const d of freeze(gameDir, { force: args.includes("--force") })) console.log(`  ${d.part}: ${d.count} files`);
    console.log("Done. Run the game's tests (Run tests.cmd) before uploading.");
  }
} catch (e) { console.error(e.message); process.exit(1); }
