// Seeded random numbers. Game state keeps the number `rng`, so the same seed always gives
// the same game: saves, replays and the online server all agree.
//
//   const r = nextRandom(state.rng);  state.rng = r.state;  r.value  -> 0 <= value < 1
//   const { state: s, items } = shuffle(state.rng, deck)
//
// Or, inside a function that changes a state object directly:
//   const rand = rngOf(state);  rand()  rand.int(6)  rand.pick(list)  rand.shuffle(list)

export function nextRandom(seed) { // mulberry32
  let s = (seed + 0x6d2b79f5) >>> 0;
  let x = s;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return { state: s, value: ((x ^ (x >>> 14)) >>> 0) / 4294967296 };
}

export function shuffle(seed, items) {
  const out = items.slice();
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    const r = nextRandom(s); s = r.state;
    const j = Math.floor(r.value * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return { state: s, items: out };
}

// A random function that reads and advances `obj[key]` (default state.rng).
export function rngOf(obj, key = "rng") {
  const rand = () => { const r = nextRandom(obj[key] >>> 0); obj[key] = r.state; return r.value; };
  rand.int = (n) => Math.floor(rand() * n);
  rand.pick = (list) => list[rand.int(list.length)];
  rand.shuffle = (list) => { const r = shuffle(obj[key] >>> 0, list); obj[key] = r.state; return r.items; };
  return rand;
}

export const newSeed = () => (globalThis.crypto?.getRandomValues
  ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0]
  : Math.floor(Math.random() * 2 ** 32));
