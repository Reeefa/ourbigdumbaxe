# ui handover
Status: controls done (game/input.js, branch ui, 85d74b6); next is tools/screens.mjs.
- input.js: pure reader + device assignment + key/pad/touch mapping are tested; createInput() wires the browser. Touch buttons styled in style.css (.touch-pad).
- Not mounted in app.js yet; the menus item mounts it and adds the layout option.
- Headless Chrome is at /usr/bin/google-chrome with Python Playwright; use it for the screens tool.
