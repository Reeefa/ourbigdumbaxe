# ui handover
Status: controls and screens tool done (branch ui, d4abbbd); next is title, hero select, mode select, options.
- tools/screens.mjs: add a scene per new screen; run it before every push.
- Art's title heroes are on branch art (b819e99): game/art/title/*.png, 144x192, draw pixelated at whole-number scales. Use them in hero select once merged to main.
- input.js still not mounted in app.js; the menus item mounts it, with the button layout option.
