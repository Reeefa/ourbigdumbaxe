# Magic: pots, levels, spending, damage, targets

From the original's ROM. Research notes only. The original's pickups are books; ours are pots (the owner's FEATURES).
Hero roles as in `heroes.md` (0 amazon, 1 fighter, 2 dwarf: confirmed).

## Pots
| | Amazon | Fighter | Dwarf | Source |
| --- | --- | --- | --- | --- |
| Most pots held | 8 | 5 | 4 | `001A68` (confirmed) |
| Levels of magic | 8 | 5 | 4 | one level per pot (confirmed, tables below) |

- A pickup adds **1 pot** unless already at the cap (`001A80`). confirmed.
- At the start of stage 1 both players get 1 pot (`00A46A`, only when the stage number is 0). confirmed.
- Where pots come from (thieves) is in `stages.md`.

## Casting (confirmed, `00ED00–00EDCC`, `000AF6–000B46`)
- A = magic. Nothing happens with 0 pots.
- **Spend-all setting** (`FF078C` = 0): pressing A spends **all** pots held.
- **Choose setting** (`FF078C` = 1, the **power-on default**): hold A. The level starts at 1, goes up by 1
  after 20 frames, then every 10 frames, and stops at the pots held. Letting go casts at that level and spends that many pots.
  (Public cheat notes confirm the option name and that the marker can't pass the pots held.)
- Only one spell runs at a time (block at `FF2E4E`). While it runs, both players' controls are ignored
  and the screen plays the spell. confirmed.
- The caster's pots go down by the level cast; the level is remembered as the caster's last spell. confirmed.

## Damage per level (confirmed, table `007CC6`, index hero × 8 + pots − 1)
Power is points off the target (enemy bars hold 8 points, see `heroes.md`).

| Pots spent | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Amazon | 4 | 6 | 8 | 12 | 20 | 28 | 36 | 48 |
| Fighter | 4 | 6 | 8 | 16 | 24 | | | |
| Dwarf | 4 | 8 | 12 | 20 | | | | |

In enemy bars: 4 = half a bar, 8 = one bar, 48 = six bars.

The spell picture/scene per level comes from a second table at `007CA6` (amazon: one scene for 1–6, another for 7,
a third for 8; fighter: three scenes over 5 levels; dwarf: one scene for all 4). Ours will be our own art.

## Who it hits (confirmed, `008FF2`)
- **Every enemy in play**, wherever it is on screen, in the five enemy slots, except actors of type `50` and up
  (beasts, thieves and pickups are in that range: to be confirmed in `enemies.md` / `mounts.md`).
- Never the other player in two-player play.
- Hit enemies get hit reaction 3 (normal hits use 1; **likely** a knockdown) and turn to face the caster's side.

## Enemy magic (confirmed, `0059B6`, `00904A`)
One enemy type casts a spell through the same block: it hits **both heroes for 8 points each** (half a hero bar)
instead of the enemies. Which enemy: see `enemies.md` / `bosses.md`.

## Cast timeline (confirmed 2026-12-03, spell driver `007C02`, states 1–8 in `FF2E4E`; fade `00E9E8`)
Frames from the moment the spell starts (after the level is chosen and A let go). The driver runs once a frame.

| Phase | Frames | What happens | Source |
| --- | --- | --- | --- |
| Start | 0–1 | Caster takes its casting pose. **Everyone freezes**: every enemy in the 5 slots (not types `50`+) and, in two-player play, the other hero. | `000B1C`, `007E24–007EA8` |
| Dim | 17 | The screen darkens in 4 steps of 4 frames (stops half way). | `007ECC`, fade counter `FF252B` to `41` |
| Pause | 10 | Then the caster's second casting pose. | `007C64`, `007D00` |
| Scene | see below | The spell plays; **damage lands once, at the frame in the table**; enemies blink while it plays. | scene table `00800E`, damage `008FF2` |
| Restore | 1 | Stage graphics come back; enemies shown again. | `007D5C` |
| Brighten | 15 | The screen fades back up. | `007EEE` |
| End | 3 | Then everyone moves again. | `007F08` |

So the hit lands about **28 + scene damage frame** after the cast, and play resumes about **19 frames after the scene ends**.

### Scene: when the damage lands (frames from the scene start)
"Then" = what still runs after the damage before the scene ends. "Effects" = it waits until all the spell's
effect actors are gone (their flight time is not a fixed number: **likely** under a second or two).

| Hero, level | Damage at | Then | Confidence |
| --- | --- | --- | --- |
| Amazon 1–3 | 15 + 80 + 96 + 60 = **251** (plus up to one turn of the circling effects) | effects | confirmed timers; the circling wait likely |
| Amazon 4 | **240** | effects | confirmed |
| Amazon 5 | effects arrive, then 200 + 30 = **230** more | effects | confirmed timers |
| Amazon 6 | 240 + 60 = **300** | effects | confirmed |
| Amazon 7 | 120 + 10 + 240 + 60 = **430** | 1 frame | confirmed |
| Amazon 8 | about 97 (screen opens) + 20 + a palette wait + 60 + 60 + 97 (screen closes) = **about 334+** | 0 | likely |
| Fighter 1–2 | **240** | effects | confirmed |
| Fighter 3 | 96 + 240 = **336** | 20 | confirmed |
| Fighter 4 | **300** | 20 | confirmed |
| Fighter 5 | effects reach their 5th step, then 1 + 30 = **31** more | 0 | confirmed timers |
| Dwarf 1–3 | 240 + 30 = **270** | effects | confirmed |
| Dwarf 4 | **240** | 30 + effects | confirmed |

Scene routines: amazon `0082CE` (1–3), `00844A`, `00850C`, `0085C6`, `0087D6`, `00804A`; fighter `008DBA` (1–2),
`008B90`, `008E4A`, `008CD8`; dwarf `008A02` (1–3), `008AEE`.

### "Effects" waits (2026-12-03)
- Amazon 5: its 10 effect actors (`3A`) drop at 6 px/frame from 56–128 px up the screen until level with the
  caster, then vanish: about **30–50 frames** (likely, depends on where the caster stands).
- Still open after a second look (2026-12-03): each scene's effect actors are separate actor types with their own
  movement; only amazon 5's is decoded.
- The other "effects" waits (amazon 1–4, 6; fighter 1–2; dwarf; fighter 5's 5th step): the scene waits until no
  effect actor is left (`009290`); their lifetimes are not decoded. Keep a guess (60 frames) for those: **open**.

### Freezing (confirmed)
- Enemies are put in a "held by magic" state (`+82` = 6) for the whole spell; after the damage they take the hit
  (knocked down, see "Who it hits") when play resumes.
- The other hero is held (`+85` = `13`); the caster keeps its casting poses. Nobody can be hit while a spell runs:
  the hit tests return at once while `FF2E4E` is set (`001582`, `0015B2`, `001762`), pickups are ignored (`001964`).
- Total time from cast to moving again, e.g. fighter level 4: 28 + 300 + 20 + 19 = **about 367 frames (6 seconds)**.

### More test cases
8. Fighter casts level 4 at frame 0: every enemy loses 16 points at about frame 328; play resumes at about frame 367.
9. Dwarf level 2 at frame 0: damage at about frame 298.
10. During any spell, an enemy swing that overlaps a hero does nothing.

## Test cases
1. Amazon with 8 pots, spend-all setting, presses A: casts level 8, every enemy loses 48 points, pots 0.
2. Fighter with 3 pots, choose setting, holds A 25 frames then lets go: level 1 at frames 0–19, level 2 at 20–29: casts 2, power 6, pots 1.
3. Dwarf with 4 pots holds A 60 frames (choose setting): level caps at 4, power 20.
4. Enemy with 1 bar 8 points takes level 2 dwarf (8): bars 0, dead.
5. Fighter at 5 pots picks up a pot: stays 5.
6. Player 2 standing next to the enemies when player 1 casts: player 2 takes nothing.
7. A spell is running; the other player presses A: nothing happens until it ends.
