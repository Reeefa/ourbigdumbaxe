# Axe parallel sessions

Every session reads this, then its own section. The lead owns `main` and merges.

## How every session works
The turn routine is in `CLAUDE.md` ("Your turn"); the owner's rules are there too. Work is handed out
on the board (`tools/board.mjs`, branch `board`). Each session works on its own branch, named after
it, and never pushes to `main`.

**Files you own** are listed in your section. Anything else:
- `game/tuning.js`: change only the groups your section names. A new group goes at the end under a
  comment with your session's name. Every number gets a line in `docs/TUNING.md` (where it came from).
- `game/app.js`, `game/rules.js`, `game/save.js`, `game/index.html` and the house docs belong to the
  lead. Ask in a note ("put X in app.js") instead of editing them, unless the note back says go ahead.
- Don't edit `UPDATES.md`, `docs/FEATURES.md` or `docs/HANDOVER.md`: put what they need in your note
  to the lead (player wording for UPDATES, which FEATURES boxes to tick).
- Saves: if you change the shape of the saved state, follow the steps at the top of `game/save.js`
  and add the new save file to `tests/saves/` (`node tools/save-fixture.js`).

## 1. Lead (`main`)
Merges, the game shell, the house docs. Owns `game/app.js`, `game/rules.js`, `game/save.js`,
`game/index.html`, `game/data/name.js`, `CLAUDE.md`, `docs/SESSIONS.md`, `docs/FEATURES.md`,
`docs/HANDOVER.md`, `UPDATES.md`, `tools/board.mjs`.
- Keeps `docs/FEATURES.md` to the owner's spec: one box each, nothing cut without asking the owner.
- Writes each session's NEXT list; starts later sessions when their inputs are ready.

## 2. Research (`research`)
The original's spec, in our own words. Owns `docs/research/` (notes, `numbers.json`, `data/*.csv`).
- Source: the owner's ROM on Drive, `Golden Axe II (World).zip` (file id
  `1Zw58A2hKMeCasPwfLzxzlYI03LyQU89q`, read with `download_file_content`), plus public guides and
  move lists. Only numbers and tables come into the repo; nothing of its art, text or levels (rule 2).
- Topics, in order: heroes (walk and run speed, depth speed, reach, combo strings, timings, damage,
  grab and throw, dash attack, jump and dash-jump attacks, back attack, down-stab); magic (pots,
  levels per hero, cost, damage, who it hits); mounts (three beasts, their attacks, knocking riders
  off); enemies (each type's health, damage, patterns); bosses; stages (order, screen locks, waves,
  pickups, thieves); lives, health bars, continues, scoring, difficulty; two players and the duel mode.
- Every number with its source and confidence (confirmed, likely, guess). Original names only inside
  `docs/research/`. If it can't be found, a best guess marked "guess".
- Hands each topic over as plain tables plus test cases (inputs and expected results), with a note to
  fight and to the lead.

## 3. Fight (`fight`)
The game itself, from research's tables. Owns `game/sim/`, `game/data/` (except `name.js`),
`tests/sim*.test.js`. Tuning groups: `hero`, `move`, `magic`, `mount`, `enemy`, `boss`, `stage`,
`score`, `mode`.
- Belt-scroll movement in depth lanes, screen locks; the three heroes; every move; magic pots;
  mounts; enemies and bosses with their own patterns; our own stage layouts; lives, health,
  continues, scoring, difficulty; two players together, up to three later (owner, 2026-12-03); the duel mode.
- Plain data and functions under `game/sim/`, so `node --test` can run whole stages.

## 4. Art (`art`)
Our own pictures, drawn in code first. Owns `game/art/`, `tools/art/`, `docs/ART.md`, `tests/art.test.js`.
- Heroes (fighter, amazon, dwarf roles), enemies, the three beasts, bosses, stage backgrounds and
  scenery, magic effects, pots, share picture and icons.
- Poses for every move fight needs (it sends the list). ComfyUI and Midjourney requests go in
  `docs/ART.md`.
- Show every new picture to the owner in the chat.
- Stage backgrounds: Midjourney pictures in sections, joins blended (`tools/art/blend-joins.py`); the one long
  picture trial (2026-12-04) lost too much detail.
- Stage backgrounds are redesigned with the new levels (owner, 2026-12-06: Detroit, Eatonville, Harlem; `docs/LEVELS.md`), drawn after fight's layouts.
- Design the joins between sections (owner, 2026-12-05): keep the scenery either side of a join very similar, or
  plain (open sky, water, the same wall or fence), never half a shop or a building cut by the join, so the next
  Midjourney pictures blend well.

## 5. UI (`ui`)
What the player touches and hears. Owns `game/style.css`, `game/screens/`, `game/input.js`,
`game/sound.js`, `docs/SOUND-LIST.md`, `docs/MUSIC-REQUEST.md`, `tools/screens.mjs`. Tuning group: `ui`.
- Controls: gamepad first, keyboard and touch too, for one to three players (three later; owner, 2026-12-03).
- Title, hero select, mode select, options (difficulty), the HUD (health bars, lives, magic pots,
  score), continue and game-over screens.
- Sound and music by mood; a screens tool for 1440×900 and 390×844.
