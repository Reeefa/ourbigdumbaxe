// Saving in the browser. Every read and write is wrapped, because storage can be missing
// or blocked (private windows, previews), and the game must still work without it.
//
//   const save = store("corpseasson");   save.set("game", state);  save.get("game");  save.remove("game")
// Keys end up as "corpseasson-game", so games on the same site never clash.

export function store(gameId) {
  const k = (name) => `${gameId}-${name}`;
  return {
    get(name, fallback = null) {
      try { const v = localStorage.getItem(k(name)); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
    },
    set(name, value) {
      try { localStorage.setItem(k(name), JSON.stringify(value)); return true; } catch { return false; }
    },
    remove(name) { try { localStorage.removeItem(k(name)); } catch {} },
  };
}
