# ui: NEXT
- [x] The map screen between stages (research is pinning it down; start from modes.md/stages.md): a canvas scene `drawMap(g, w, t, { from, to })` that returns true when done, with the story note per stage as DRAFT words in game/data/ (owner rewrites). Art draws the map picture; use a stand-in until then.
- [x] Ending words: tell the owner in the chat that game/data/ending.js is a draft for them, show the end screens.
- [x] Music: make sure menus -> play -> menus never leaves two songs playing (play.js calls playMusic per mood; stopMusic on close).
