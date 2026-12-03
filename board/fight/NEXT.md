# fight: NEXT
Numbers: `game/tuning.js` (your groups: hero, move, magic, mount, enemy, boss, stage, score, mode). Spec and test cases: `docs/research/*.md`. Check `Games\_library\CATALOG.md` before building anything common.
- [x] Send art the pose list as a note: every pose each hero needs (stand, walk, run, jump, each move in `tuning.move.moves`, grab, throw, hurt, knocked down, get up, ride), with frame counts. Same for enemies you'll build first.
- [x] Core sim in `game/sim/`: a belt-scroll world (x, depth, height), heroes walk, run (double tap), jump and dash with `tuning.hero`. Tests from research's test cases.
- [x] Attacks: choice by range, combo string and finisher, grab and throw, hit boxes, damage, flinch and knockdown (`tuning.move`, `tuning.score`).
- [ ] Jump attack, dash attack, dash-jump attack, back attack; the running-jump downward thrust on fallen enemies (fills the FEATURES down-stab box).
- [ ] Health bars, lives, respawn with invincibility, continues.
- [ ] First enemy kinds with their patterns, and one test stage of our own layout (rule 2) with screen locks and waves. `node --test` plays it through.
