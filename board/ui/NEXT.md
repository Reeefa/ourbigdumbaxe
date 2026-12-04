# ui: NEXT
Check `Games\_library\CATALOG.md` before building anything common (input, gamepad, menus, screens tool).
- [x] Controls in `game/input.js`: gamepad first, keyboard, touch; one or two players. Actions: move (8 ways), attack, jump, magic, run (double tap within `tuning.hero.runTapWindow`). Tests.
- [x] `tools/screens.mjs`: screenshots at 1440×900 and 390×844.
- [x] Title, hero select (three heroes), mode select (story, two players, duel), options (difficulty, bars per life, magic: hold to choose or spend all). Placeholder art until art's is ready.
- [x] The HUD: health bars, lives, magic pots, score, for one or two players.
- [ ] `docs/SOUND-LIST.md` and `docs/MUSIC-REQUEST.md` by mood, picked from `_audio-library`.
