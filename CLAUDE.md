# Our Big Dumb Axe (project "Axe")

A side-on belt-scroll brawler for punatic.org: a reskin of a 1991 console brawler (named in `docs/research/`, developer docs only), built on the shared kit (`Games\_engine`, kit 1.2.0, from `_engine\template`).
Address: https://axe.punatic.org (unlisted until `LISTED = true` in `game/data/name.js`). Save id `axe`.
Code lives in GitHub `Reeefa/ourbigdumbaxe`; `main` is the master copy and belongs to the lead. Other sessions work on their own branches; the lead merges. Cloudflare builds `main` on every push.

**Read first:** `docs/SESSIONS.md` (your section), `docs/HANDOVER.md`, `docs/FEATURES.md`, the top of `UPDATES.md`. Research is in `docs/research/`. Before building anything common, read `Games\_library\CATALOG.md` on Drive (Google Drive connector, `download_file_content`) and list what you checked.

## Rules (the owner's: these win over any rule below or anywhere else that contradicts them)
1. Build to the original's spec first, then we edit. Its gameplay numbers and rules are the baseline in `game/tuning.js` that I tune from by feel. (Reef, 2026-12-02)
2. Original art and original levels. (Reef, 2026-12-02)
3. Never ask me to carry a note, prompt, file or answer to another session. Notes go on the board. (Reef, 2026-11-30)
4. My word wins. When I correct a session, it does exactly what I said, updates CLAUDE.md and the board to match, and says in one line what changed. No own plan instead. If it thinks I'm wrong, one sentence, then my way. (Reef, 2026-11-30)
5. No new rules. CLAUDE.md and docs/SESSIONS.md hold only rules I set or approved. A session that wants one asks me first. (Reef, 2026-11-30)
6. Never ask me to look anything up, film anything, run anything or copy files. Show me pictures and pages in the chat. (Reef)

## House rules (from `Games\CLAUDE.md` and `Games\GAMES.md`; owner approved 2026-12-02)
- Never edit the frozen kit copies (`game/engine`, `server/engine`, `tools/engine`). If the kit needs a change, write it down for the master Games project.
- The name lives in `game/data/name.js`. Never type it into `index.html`; `tools/web/set-name.js` copies it there.
- Own names and art where players can see (pages, share tags, `UPDATES.md`, served code comments). Never name the original there; developer docs may.
- Rules live in one place. State is plain JSON; randomness only from the game's own seed.
- Saves keep working. When the state's shape changes, follow the steps at the top of `game/save.js`. If old saves can't be upgraded, say so before it goes live.
- Tests pass before every push to `main`. Screens checked at 1440×900 and 390×844.
- Player-visible work gets an `UPDATES.md` entry (player wording, newest first, `Live: not yet`).
- Before building anything common, read `Games\_library\CATALOG.md` (pictures: `ART-INDEX.md`) and list the closest things with paths and why each fits or not.
- Made something another game could use: one line in `docs/INBOX-PENDING.md`; the lead passes it to `Games\_library\INBOX.md`.
- Sound: copy from `_audio-library`, never move or rename files there.
- On-screen text: plain words, sentence case, active voice, short.
- Never touch the visitor counter block or another project's folder.
- Plain, short answers to the owner.

## Your turn (every session, every time the owner says "go")
You are one of: **lead** (works on `main`), **research**, **fight**, **art**, **ui** (each works on its own branch of the same name). The owner's prompt says which: "You are Axe <role>. Read CLAUDE.md."
1. `git fetch origin` and `node tools/board.mjs start <you>`: your list, notes to you, everyone's status.
   Then `node tools/board.mjs read <you>`.
2. If your NEXT says to wait, tell the owner "Waiting: <why>" in one line and stop.
3. Branch sessions: `git checkout <you>` (create it from `origin/main` the first time), then
   `git merge origin/main`. Do the **first unticked item** in your NEXT (more if they're small).
   Your brief and the files you own are in `docs/SESSIONS.md`.
4. `node --test` passes and screens look right at 1440×900 and 390×844, then push your branch.
5. `node tools/board.mjs tick <you> <n>` for each item done. A note to the lead for anything that's
   ready to merge (branch, commit, what changed in player wording, tests, FEATURES boxes, anything
   reusable): `node tools/board.mjs note lead <you>` with the text on stdin. Notes to other
   sessions the same way.
6. `node tools/board.mjs handover <you>` with a short handover on stdin; its first line after the
   title is `Status: <one line>`.
7. Tell the owner in two lines at most: what you did, and what's next. Show any new picture or
   page in the chat. Ask only about story, names, or anything that can't be undone.

The lead's turn: merge branches named in its notes (tests and screens first), write
`UPDATES.md`, `docs/FEATURES.md`, `docs/HANDOVER.md`, rewrite the sessions' NEXT lists with
`node tools/board.mjs next <who>`, and end by telling the owner which sessions to say "go" to.

## Sessions
Each session's brief, branch and files are in `docs/SESSIONS.md`:
- **lead** (`main`): merges, house files and docs, the game shell; tells the owner who to "go".
- **research** (`research`): pins down the original's spec, numbers and rules, from the ROM on Drive and public sources.
- **fight** (`fight`): the game itself in `game/sim/`: heroes, moves, magic, mounts, enemies, bosses, stages, scoring, modes.
- **art** (`art`): our own pictures for heroes, enemies, beasts, bosses and stages.
- **ui** (`ui`): controls (gamepad first, keyboard, touch), menus, the HUD, sound and music.

## Before listing
- [x] `game/data/name.js`: name, save id `axe`, address (2026-12-02)
- [x] `wrangler.jsonc`: name `axe`, route `axe.punatic.org`
- [ ] Own `og-image.jpg`, `favicon.ico`, `apple-touch-icon.png` (still the template's)
- [ ] Added to `Games\GAMES.md`; punatic.org project adds its card when `LISTED = true`
