// Copies the game's name and web details (game/data/name.js) into the page and the site files:
// the head of game/index.html (title, description, link-preview tags, icons), the <h1 data-name>
// on the title screen, game/robots.txt and game/sitemap.xml. From Charles Mansion's set-name.js.
// Build offline file.cmd and Upload to Cloudflare.cmd run it first; tests/site.test.js checks it.
//
//   node tools/web/set-name.js           write the files
//   node tools/web/set-name.js --check   only say whether they're up to date (exit 1 if not)
//
// The visitor counter block in index.html is separate and is never touched by this.
import fs from "node:fs";
import { NAME, DESCRIPTION, IMAGE_ALT, SITE, LISTED, THEME } from "../../game/data/name.js";

const gameDir = new URL("../../game/", import.meta.url);
const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const site = SITE.replace(/\/+$/, "");

export function head() {
  return [
    "  <!-- from game/data/name.js by tools/web/set-name.js: change the name there, not here -->",
    `  <title>${esc(NAME)}</title>`,
    `  <meta name="description" content="${esc(DESCRIPTION)}">`,
    ...(LISTED ? [] : [`  <meta name="robots" content="noindex">`]),
    `  <link rel="canonical" href="${esc(site)}/">`,
    `  <link rel="icon" href="/favicon.ico" sizes="any">`,
    `  <link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `  <meta name="theme-color" content="${esc(THEME)}">`,
    `  <meta property="og:type" content="website">`,
    `  <meta property="og:site_name" content="punatic.org">`,
    `  <meta property="og:url" content="${esc(site)}/">`,
    `  <meta property="og:title" content="${esc(NAME)}">`,
    `  <meta property="og:description" content="${esc(DESCRIPTION)}">`,
    `  <meta property="og:image" content="${esc(site)}/og-image.jpg">`,
    `  <meta property="og:image:width" content="1200">`,
    `  <meta property="og:image:height" content="630">`,
    `  <meta property="og:image:alt" content="${esc(IMAGE_ALT)}">`,
    `  <meta name="twitter:card" content="summary_large_image">`,
    "  <!-- /name -->",
  ].join("\n");
}

export const robots = () => (LISTED
  ? `User-agent: *\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`
  : `# Unlisted for now (LISTED = false in game/data/name.js)\nUser-agent: *\nDisallow: /\n`);

export const sitemap = () =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${esc(site)}/</loc></url>\n</urlset>\n`;

// index.html with the name block and title-screen heading brought up to date.
export function render(html) {
  // Keep the file's own line endings: Git on Windows may check it out with CRLF.
  const nl = html.includes("\r\n") ? "\r\n" : "\n";
  const block = /  <!-- from game\/data\/name\.js[\s\S]*?<!-- \/name -->/;
  const h = head().replace(/\n/g, nl);
  html = block.test(html) ? html.replace(block, () => h) : html.replace(/  <title>[^<]*<\/title>/, () => h);
  return html.replace(/<h1 data-name>[^<]*<\/h1>|<h1>[^<]*<\/h1>/, `<h1 data-name>${esc(NAME)}</h1>`);
}

// [file, what it should hold] for every file this keeps up to date.
export function expected(dir = gameDir) {
  const html = fs.readFileSync(new URL("index.html", dir), "utf8");
  return [["index.html", render(html)], ["robots.txt", robots()], ["sitemap.xml", sitemap()]];
}

export const stale = (dir = gameDir) =>
  expected(dir).filter(([f, want]) => { try { return fs.readFileSync(new URL(f, dir), "utf8") !== want; } catch { return true; } }).map(([f]) => f);

export function write(dir = gameDir) {
  const changed = stale(dir);
  for (const [f, want] of expected(dir)) if (changed.includes(f)) fs.writeFileSync(new URL(f, dir), want);
  return changed;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("tools/web/set-name.js")) {
  if (process.argv.includes("--check")) {
    const s = stale();
    if (s.length) { console.error(`${s.join(", ")} don't match game/data/name.js: run node tools/web/set-name.js`); process.exit(1); }
    console.log("The page matches game/data/name.js");
  } else {
    const c = write();
    console.log(c.length ? `Updated ${c.join(", ")} for ${NAME}` : `Already up to date for ${NAME}`);
  }
}
