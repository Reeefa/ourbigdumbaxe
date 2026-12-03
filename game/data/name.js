// The game's name and how it introduces itself on the website, in one place.
// Build offline file.cmd and Upload to Cloudflare.cmd copy these into index.html, robots.txt and
// sitemap.xml (tools/web/set-name.js), and a test checks they match. Change them here, never there.
//
// ID names the browser saves ("<ID>-local") and the online rooms. Never change it once players
// have saved games: their saves would vanish. NAME can change any time.

export const ID = "axe";
export const NAME = "Our Big Dumb Axe";
export const DESCRIPTION = "A side-on fantasy brawler: three heroes, magic, beasts to ride. Alone, with a friend, or head to head. Free in your browser.";
export const IMAGE_ALT = "A three-by-three grid of crosses and noughts"; // describes og-image.jpg for screen readers and link previews
export const SITE = "https://axe.punatic.org"; // the game's own address, no slash at the end
export const LISTED = false; // false: search engines are asked to stay away (noindex). Set true when punatic.org lists the game
export const THEME = "#16130f"; // the browser bar colour on phones (match --bg in style.css)
