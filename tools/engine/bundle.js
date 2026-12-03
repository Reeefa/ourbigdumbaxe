// Builds the whole game into one self-contained HTML file (code, styles and art inlined),
// for double-click offline play and for publishing as a single page.
//
//   node tools/engine/bundle.js [out.html] [entry.js]
//   defaults: game/app.js, and <page title>.html next to the game folder (e.g. corpseasson.html)
//
// The game folder's index.html must load the entry with <script type="module" src="app.js">.
// Each JavaScript module is wrapped in its own function scope and imports are wired to the
// exports of the modules they name (relative paths only, subfolders and ../ allowed).
// Stylesheets linked from index.html are inlined. Anything under art/ that the page or CSS
// names is inlined; code that builds art paths at runtime can look them up with
// artURL("art/x.webp") from engine/assets.js, which returns the inlined copy when bundled.
// Plain Node 20+, no packages. From Moku's bundle.py.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const gameRoot = path.resolve(here, "..", "..");

const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;
const IMPORT_DEFAULT = /^import\s+([A-Za-z_$][\w$]*)\s+from\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;
const IMPORT_NS = /^import\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;
const IMPORT_MIXED = /^import\s+([A-Za-z_$][\w$]*)\s*,\s*\{([^}]*)\}\s*from\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;
const IMPORT_BARE = /^import\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;
const EXPORT_DECL = /^export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm;
const EXPORT_LIST = /^export\s*\{([^}]*)\};?[ \t]*$/gm;
const EXPORT_FROM = /^export\s*\{([^}]*)\}\s*from\s*["'](\.{1,2}\/[^"']+)["'];?[ \t]*$/gm;

const MIME = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml",
  ".gif": "image/gif", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".woff2": "font/woff2", ".json": "application/json" };

export function bundleJS(entryFile) {
  const order = [], seen = new Set(), sources = new Map();
  const key = (f) => path.relative(path.dirname(entryFile), f).split(path.sep).join("/");
  const deps = (file, src) => [...src.matchAll(IMPORT), ...src.matchAll(IMPORT_DEFAULT), ...src.matchAll(IMPORT_NS), ...src.matchAll(EXPORT_FROM)]
    .map((m) => path.resolve(path.dirname(file), m[2]))
    .concat([...src.matchAll(IMPORT_MIXED)].map((m) => path.resolve(path.dirname(file), m[3]))).concat([...src.matchAll(IMPORT_BARE)].map((m) => path.resolve(path.dirname(file), m[1])));
  (function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    if (!fs.existsSync(file)) throw new Error(`Missing module: ${file}`);
    const src = fs.readFileSync(file, "utf8");
    sources.set(file, src);
    for (const d of deps(file, src)) visit(d);
    order.push(file);
  })(path.resolve(entryFile));

  const out = order.map((file) => {
    let src = sources.get(file);
    const ref = (spec) => JSON.stringify(key(path.resolve(path.dirname(file), spec)));
    const lines = [], exported = [];
    for (const m of src.matchAll(IMPORT)) {
      const parts = m[1].split(",").map((p) => p.trim()).filter(Boolean).map((p) => p.replace(/\s+as\s+/, ": "));
      lines.push(`const { ${parts.join(", ")} } = __m[${ref(m[2])}];`);
    }
    for (const m of src.matchAll(IMPORT_MIXED)) {
      const parts = m[2].split(",").map((p) => p.trim()).filter(Boolean).map((p) => p.replace(/\s+as\s+/, ": "));
      lines.push(`const ${m[1]} = __m[${ref(m[3])}].default;`, `const { ${parts.join(", ")} } = __m[${ref(m[3])}];`);
    }
    for (const m of src.matchAll(IMPORT_DEFAULT)) lines.push(`const ${m[1]} = __m[${ref(m[2])}].default;`);
    for (const m of src.matchAll(IMPORT_NS)) lines.push(`const ${m[1]} = __m[${ref(m[2])}];`);
    for (const m of src.matchAll(EXPORT_FROM)) {
      const parts = m[1].split(",").map((p) => p.trim()).filter(Boolean);
      for (const p of parts) { const [from, as = from] = p.split(/\s+as\s+/); exported.push(`${as}: __m[${ref(m[2])}].${from}`); }
    }
    src = src.replace(IMPORT_MIXED, "").replace(IMPORT, "").replace(IMPORT_DEFAULT, "").replace(IMPORT_NS, "").replace(IMPORT_BARE, "").replace(EXPORT_FROM, "");
    if (/^export\s+default\s/m.test(src)) { src = src.replace(/^export\s+default\s/m, "const __default = "); exported.push("default: __default"); }
    for (const m of src.matchAll(EXPORT_DECL)) exported.push(m[1]);
    for (const m of src.matchAll(EXPORT_LIST)) exported.push(...m[1].split(",").map((p) => p.trim()).filter(Boolean).map((p) => { const [a, b] = p.split(/\s+as\s+/); return b ? `${b}: ${a}` : a; }));
    src = src.replace(EXPORT_LIST, "").replace(/^export\s+(?=(async\s+)?(const|let|var|function|class))/gm, "");
    if (/^\s*(import|export)\s/m.test(src)) throw new Error(`${key(file)} has an import or export this bundler can't read`);
    return `__m[${JSON.stringify(key(file))}] = (() => {\n${lines.join("\n")}\n${src}\nreturn { ${exported.join(", ")} };\n})();`;
  });
  return `(() => {\n"use strict";\nconst __m = {};\n${out.join("\n")}\n})();`;
}

const dataURI = (file) => `data:${MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream"};base64,${fs.readFileSync(file).toString("base64")}`;

export function bundleGame({ root = gameRoot, entry = "app.js", out } = {}) {
  const gameDir = path.join(root, "game");
  let html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
  // Named after the page title ("CorpseAsson" -> corpseasson.html), next to the game folder.
  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1].trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  out ??= path.join(root, `${title || path.basename(root)}.html`);

  // Stylesheets (local ones only), with their own art references inlined.
  html = html.replace(/<link\s+rel=["']stylesheet["']\s+href=["'](?!https?:)([^"']+)["']\s*\/?>/g, (_, href) => {
    const file = path.join(gameDir, href);
    let css = fs.readFileSync(file, "utf8");
    css = css.replace(/url\(\s*["']?(?!data:|https?:)([^"')]+)["']?\s*\)/g, (m, u) => {
      const f = path.resolve(path.dirname(file), u);
      return fs.existsSync(f) ? `url("${dataURI(f)}")` : m;
    });
    return `<style>\n${css}\n</style>`;
  });

  // Art named in the page, and a table of all art for paths built at runtime.
  html = html.replace(/(["'(])(art\/[\w./-]+\.(?:png|webp|jpe?g|svg|gif|mp3|ogg|wav))(["')])/g, (m, a, p, b) => {
    const f = path.join(gameDir, p);
    return fs.existsSync(f) ? a + dataURI(f) + b : m;
  });
  const artDir = path.join(gameDir, "art"), table = {};
  if (fs.existsSync(artDir)) (function walk(dir) {
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (MIME[path.extname(f).toLowerCase()]) table[path.relative(gameDir, full).split(path.sep).join("/")] = dataURI(full);
    }
  })(artDir);

  const tag = html.match(/<script\s+type=["']module["']\s+src=["']([^"']+)["']\s*>\s*<\/script>/);
  if (!tag) throw new Error('index.html needs <script type="module" src="app.js"></script>');
  const js = bundleJS(path.join(gameDir, tag[1] || entry));
  const inline = `<script>window.__ART=${JSON.stringify(table)};</script>\n<script>\n${js.replace(/<\/script/gi, "<\\/script")}\n</script>`;
  html = html.replace(tag[0], () => inline);
  fs.writeFileSync(out, html);
  return { out, bytes: Buffer.byteLength(html) };
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const entry = args.find((a) => a.endsWith(".js")), out = args.find((a) => a.endsWith(".html"));
  const r = bundleGame({ entry, out: out && path.resolve(out) });
  console.log(`Wrote ${r.out} (${(r.bytes / 1e6).toFixed(2)} MB)`);
}
