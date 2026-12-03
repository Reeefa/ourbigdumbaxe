// Art paths that work both from the website and from the single-file offline build.
//   img.src = artURL("art/tiles/gold_mine.webp")
// On the website this returns the path unchanged; in the bundled file (tools/engine/bundle.js)
// it returns the inlined copy.
export const artURL = (p) => globalThis.__ART?.[p] ?? p;
