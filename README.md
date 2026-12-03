# Our Big Dumb Axe

Built on the shared kit (`Games\_engine`). Started from the kit's template game (three in a row) with `New game.cmd`; replace its rules, board and art with this game's. Read `CLAUDE.md` first.

| Path | What it is |
| --- | --- |
| `game/rules.js` | The rules, described with `defineGame`, and the computer players |
| `game/data/name.js` | The game's name, description, address and save id, in one place |
| `game/save.js` | Save versions: old saved games and online rooms are upgraded or get a plain message |
| `game/app.js`, `index.html`, `style.css` | Screens: title, pass the device, lobby, game |
| `game/og-image.jpg`, `favicon.ico`, `apple-touch-icon.png` | Share picture and icons |
| `game/robots.txt`, `sitemap.xml` | Written from `name.js`; don't edit |
| `game/engine/`, `server/engine/`, `tools/engine/` | Frozen copies of the kit. Don't edit: change `_engine`, then `Update engine.cmd` |
| `server/worker.js` | The Cloudflare Worker: the kit's room plus these rules |
| `tools/sim.js` | Computer-vs-computer games (`node tools/sim.js easy hard 50`) |
| `tools/save-fixture.js` | Saves a game in progress for the save tests |
| `tools/web/set-name.js` | Copies `name.js` into the page and site files |
| `tests/` | Rules, computer players, saves, online and site tests (`Run tests.cmd`) |
| `docs/HANDOVER.md` | Where things stand, for the next session |
| `wrangler.jsonc` | Cloudflare settings (`Upload to Cloudflare.cmd`) |
