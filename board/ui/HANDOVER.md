# ui handover
Status: controls, screens tool and menus done (branch ui, 8e4cee6); next is the HUD.
- Menus: game/screens/menus.js (openMenus), roster in game/screens/roster.js. Not wired into app.js; that's the lead's (note sent with the snippet).
- Asked research whether two players may pick the same hero; allowed for now.
- tools/screens.mjs: scenes menu-* added; art/title/ pictures may be missing on purpose (stand-ins).
- Next, the HUD: health bars (16 points a bar), lives, magic pots, score, for one or two players. Read fight's world state on branch fight for what the HUD shows.
