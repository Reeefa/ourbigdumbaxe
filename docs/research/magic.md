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

## Test cases
1. Amazon with 8 pots, spend-all setting, presses A: casts level 8, every enemy loses 48 points, pots 0.
2. Fighter with 3 pots, choose setting, holds A 25 frames then lets go: level 1 at frames 0–19, level 2 at 20–29: casts 2, power 6, pots 1.
3. Dwarf with 4 pots holds A 60 frames (choose setting): level caps at 4, power 20.
4. Enemy with 1 bar 8 points takes level 2 dwarf (8): bars 0, dead.
5. Fighter at 5 pots picks up a pot: stays 5.
6. Player 2 standing next to the enemies when player 1 casts: player 2 takes nothing.
7. A spell is running; the other player presses A: nothing happens until it ends.
