# Axe features

The owner's spec (2026-12-02), one box each. Research confirms the details; nothing is cut without asking the owner.
A box is ticked when it's on `main` and tested.

## Play
- [x] Side-on belt-scroll: walk in depth lanes
- [x] Screen locks for fights

## Heroes
- [x] Fighter role (Mike): own reach, speed and magic
- [x] Amazon role (Joe): own reach, speed and magic
- [x] Dwarf role (Cretched): own reach, speed and magic

## Moves
- [x] Combo string
- [x] Grab and throw
- [x] Dash attack
- [x] Jump attack
- [x] Dash-jump attack
- [x] Back attack
- [x] Down-stab on fallen enemies (owner, 2026-12-03: add it; not in the original, so it's our own edit)

## Magic
- [x] Pots from thieves
- [x] Choose how many pots to spend: weaker or stronger spells

## Mounts
- [x] Beast 1, ridden
- [x] Beast 2, ridden
- [x] Beast 3, ridden
- [x] Knock riders off and take their beast

## Story (owner, 2026-12-03)
- [ ] The heroes and the robots come through a portal to Paradise Valley, Detroit (today); each stage ends at the robots' pizza restaurant, where the final fight restores order and the next portal opens: Eatonville, Florida, then Harlem, New York (owner, 2026-12-06; was Africa)
- [x] Locals fight the heroes by mistake and are never killed
- [x] Beaten locals, and locals knocked into a pit or water, lie still 10 seconds then fade out (owner, 2026-12-06; replaces sitting up dazed; locals no longer turn friendly)
- [x] Biological aliens in the roster, a good variety of enemies; no children as enemies (gulper, stalker, spore in stages 1-3; skitter drawn, not placed yet)

## Enemies and stages
- [x] Enemies with their own patterns
- [x] Bosses with their own patterns
- [x] The stage list, each with our own layout (all 7 laid out with terrain in the new places, 2026-12-07; painted backgrounds 2026-12-09)
- [x] A map between stages with a short story note (in the original; research 2026-12-04; notes are a draft for the owner)
- [x] An ending, and easy mode stopping after stage 5 (in the original; stage 7's overlord fall starts the ending, easy ends after stage 5, both in the playthrough tests 2026-12-08)

## Terrain and the level redesign (owner, 2026-12-06: redesign every level start to finish, with height, in a new setting)
Notes: `docs/research/terrain.md`.
- [x] Terrain as data, separate from the art: platforms (high ground, steps), drop edges, holes (pits, water), walls
- [x] Bodies have height: walk up low steps, jump up onto high ground, drop off edges unhurt
- [x] Falling into a hole: enemies die, players lose a life and come back on safe ground, beasts are gone
- [x] Knockback, throws and dashes carry bodies over edges and into holes
- [x] Some enemy types avoid holes (edge-aware); enemies jump up at a player on high ground
- [x] Running jumps clear gaps (our guesses until research measures)
- [ ] Every stage redesigned start to finish in the new setting (all 7 laid out 2026-12-07; the owner's Midjourney backgrounds fitted to all 7, 2026-12-09; briefs in `docs/LEVELS.md`); duel arena (pizza restaurant) stays and stays flat; the funfair is dropped
- [x] Original's terrain numbers measured (heights, step, gap widths, jump reach) (research, merged 2026-12-07)
- [x] A terrain test stage for play testing (plain blocks: step, high ground, bridge over water, two-pit arena)
- [x] Stages 4-7 in the new places: Prince George's County MD, Randallstown (Baltimore) MD, Olympia Fields (Chicago) IL, Barrett (Houston) TX, the overlord's place (owner, 2026-12-06)

## A later version (owner, 2026-12-06)
- [ ] Different paths to take to the end

## Play testing (owner, 2026-12-05: finish stages 1-3 and the basics first)
- [x] Start at any laid-out stage (Options)
- [x] After the last stage so far: "More stages coming", not game over
- [x] Stages 1-3 polished for a play test (2026-12-05: camera, edge guard, slots, villagers, beast hits, sounds, every frame drawn; 332 tests incl. stages 1-3 at every setting with 1-3 players)
- [ ] Owner's play test of stages 1-3 (backgrounds and statues redesigned after it, owner 2026-12-05)

## Rules of the run
- [x] Lives
- [x] Health bars
- [x] Continues
- [x] Scoring
- [x] Difficulty

## Modes
- [x] Two players together
- [x] Up to three players together, later (owner, 2026-12-03)
- [x] One-on-one duel mode (15-round ladder and two-player fight, 2026-12-04)

## Controls
- [x] Gamepad (first)
- [x] Keyboard
- [x] Touch
