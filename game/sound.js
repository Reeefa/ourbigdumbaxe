// Sounds by name. For now every sound is a stand-in made in the browser (no files), so the game has
// something to hear while it's built. The real sounds come later from the owner's PC library and local
// generation (docs/SOUND-LIST.md has the ids and the first picks). Add a file as game/sound/<id>.ogg and
// its id to FILES, and it replaces the stand-in; if it fails to load, the stand-in plays.
//
//   import { play, unlock, setVolume, applyVolumes } from "./sound.js";
//   applyVolumes(options)  // the saved Sound volume and Music volume options (0-10)
//   unlock();            // on the first tap or key: browsers start sound only after one
//   play("hit");         // by id; unknown ids are silent
//
// Music isn't here yet: it waits for the owner's tracks (docs/MUSIC-REQUEST.md).

// Stand-in recipes: a tone that slides from `f` to `to` Hz, or a burst of noise through a filter at `f`.
// dur in seconds, gain 0-1. `then` adds a second part after the first.
export const STANDINS = {
  // menus
  move: { wave: "square", f: 660, dur: 0.03, gain: 0.08 },
  pick: { wave: "triangle", f: 220, to: 110, dur: 0.12, gain: 0.4, then: { noise: true, f: 900, dur: 0.05, gain: 0.2 } },
  back: { noise: true, f: 1800, to: 600, dur: 0.12, gain: 0.15 },
  ready: { wave: "sawtooth", f: 900, to: 1800, dur: 0.15, gain: 0.08 },
  start: { wave: "sawtooth", f: 147, dur: 0.6, gain: 0.18, then: { wave: "sawtooth", f: 220, dur: 0.6, gain: 0.18 } },
  pause: { wave: "square", f: 880, dur: 0.06, gain: 0.08, then: { wave: "square", f: 660, dur: 0.08, gain: 0.08 } },
  nope: { wave: "square", f: 140, dur: 0.18, gain: 0.12 },
  // fighting
  swing: { noise: true, f: 1400, to: 500, dur: 0.14, gain: 0.25 },
  swing2: { noise: true, f: 1100, to: 400, dur: 0.15, gain: 0.25 },
  heavy: { noise: true, f: 700, to: 200, dur: 0.22, gain: 0.35 },
  jumpatk: { noise: true, f: 2000, to: 700, dur: 0.18, gain: 0.2 },
  hit: { wave: "sine", f: 160, to: 60, dur: 0.12, gain: 0.6, then: { noise: true, f: 1200, dur: 0.04, gain: 0.25 } },
  finisher: { wave: "sine", f: 120, to: 40, dur: 0.22, gain: 0.8, then: { noise: true, f: 800, dur: 0.08, gain: 0.3 } },
  hitmetal: { wave: "square", f: 1300, to: 900, dur: 0.12, gain: 0.12, then: { noise: true, f: 4000, dur: 0.05, gain: 0.15 } },
  hitbig: { wave: "sine", f: 90, to: 35, dur: 0.3, gain: 0.8 },
  grab: { noise: true, f: 500, dur: 0.06, gain: 0.25 },
  throw: { noise: true, f: 600, to: 1600, dur: 0.2, gain: 0.2 },
  thud: { wave: "sine", f: 90, to: 40, dur: 0.18, gain: 0.6, then: { noise: true, f: 300, dur: 0.08, gain: 0.25 } },
  clatter: { noise: true, f: 3000, to: 1500, dur: 0.3, gain: 0.2 },
  // moving
  jump: { wave: "triangle", f: 300, to: 600, dur: 0.1, gain: 0.12 },
  land: { noise: true, f: 400, dur: 0.06, gain: 0.2 },
  dash: { noise: true, f: 800, to: 2400, dur: 0.15, gain: 0.15 },
  // voices
  ouch: { wave: "sawtooth", f: 300, to: 180, dur: 0.18, gain: 0.12 },
  herodown: { wave: "sawtooth", f: 260, to: 90, dur: 0.6, gain: 0.14 },
  local: { wave: "sawtooth", f: 380, to: 220, dur: 0.16, gain: 0.1 },
  dazed: { wave: "sine", f: 1200, to: 1500, dur: 0.12, gain: 0.08, then: { wave: "sine", f: 1500, to: 1200, dur: 0.12, gain: 0.08 } },
  friendly: { wave: "triangle", f: 523, dur: 0.1, gain: 0.15, then: { wave: "triangle", f: 784, dur: 0.18, gain: 0.15 } },
  alien: { wave: "sawtooth", f: 110, to: 70, dur: 0.35, gain: 0.18 },
  alienbite: { noise: true, f: 900, dur: 0.08, gain: 0.3, then: { wave: "sawtooth", f: 90, dur: 0.15, gain: 0.15 } },
  robot: { wave: "square", f: 400, to: 900, dur: 0.25, gain: 0.07, then: { wave: "square", f: 120, dur: 0.06, gain: 0.15 } },
  robotdown: { wave: "square", f: 700, to: 80, dur: 0.5, gain: 0.08, then: { noise: true, f: 5000, dur: 0.12, gain: 0.12 } },
  // magic
  charge: { wave: "sine", f: 440, to: 880, dur: 0.15, gain: 0.12 },
  cast: { wave: "triangle", f: 220, to: 1760, dur: 0.4, gain: 0.15 },
  spellsmall: { noise: true, f: 1500, to: 300, dur: 0.4, gain: 0.3 },
  spellmid: { noise: true, f: 900, to: 120, dur: 0.7, gain: 0.4 },
  spellbig: { noise: true, f: 600, to: 60, dur: 1.2, gain: 0.5, then: { wave: "sine", f: 55, dur: 0.8, gain: 0.5 } },
  enemyspell: { wave: "sawtooth", f: 800, to: 100, dur: 0.8, gain: 0.12 },
  // pickups and beasts
  thief: { wave: "square", f: 520, dur: 0.05, gain: 0.06, then: { wave: "square", f: 620, dur: 0.05, gain: 0.06 } },
  thiefhit: { noise: true, f: 2500, dur: 0.1, gain: 0.2 },
  pot: { wave: "sine", f: 988, dur: 0.07, gain: 0.15, then: { wave: "sine", f: 1319, dur: 0.15, gain: 0.15 } },
  food: { wave: "triangle", f: 660, to: 990, dur: 0.25, gain: 0.15 },
  mount: { noise: true, f: 300, dur: 0.12, gain: 0.3 },
  beastcry: { wave: "sawtooth", f: 220, to: 140, dur: 0.4, gain: 0.15 },
  whip: { noise: true, f: 3000, to: 900, dur: 0.12, gain: 0.25 },
  breath: { noise: true, f: 500, dur: 0.7, gain: 0.3 },
  stomp: { wave: "sine", f: 70, to: 40, dur: 0.15, gain: 0.4 },
  // the run
  go: { wave: "triangle", f: 784, dur: 0.12, gain: 0.15, then: { wave: "triangle", f: 1047, dur: 0.25, gain: 0.15 } },
  bossin: { wave: "sawtooth", f: 110, dur: 0.9, gain: 0.18 },
  clear: { wave: "square", f: 523, dur: 0.12, gain: 0.1, then: { wave: "square", f: 784, dur: 0.3, gain: 0.1 } },
  life: { wave: "sine", f: 523, to: 1047, dur: 0.4, gain: 0.15 },
  tick: { wave: "square", f: 1000, dur: 0.03, gain: 0.08 },
  tally: { wave: "square", f: 1568, dur: 0.03, gain: 0.05 },
};

// Ids that have a real file in game/sound/. None yet.
export const FILES = new Set([]);

let ctx = null, master = null, volume = 0.7, noiseBuf = null;
const files = new Map(); // id -> AudioBuffer, or null when there's no file (use the stand-in)

export function setVolume(v) { volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = volume; }
// Music has its own level for when there is music (docs/MUSIC-REQUEST.md); kept here until then.
let musicVolume = 0.6;
export function setMusicVolume(v) { musicVolume = Math.max(0, Math.min(1, v)); }
export const volumes = () => ({ sound: volume, music: musicVolume });
// From the options (0-10 each). Missing values leave the level as it is.
export function applyVolumes(options = {}) {
  if (Number.isFinite(options.sound)) setVolume(options.sound / 10);
  if (Number.isFinite(options.music)) setMusicVolume(options.music / 10);
}

// Start sound on the first tap or key (browsers block it before one). Safe to call often.
export function unlock() {
  if (typeof AudioContext === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let r = 12345; // fixed noise, so it sounds the same each time (no Math.random)
    for (let i = 0; i < d.length; i++) { r = (r * 1103515245 + 12345) >>> 0; d[i] = (r / 2 ** 31) - 1; }
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

async function loadFile(id) {
  files.set(id, null);
  try {
    const res = await fetch(`sound/${id}.ogg`);
    if (!res.ok) return;
    files.set(id, await ctx.decodeAudioData(await res.arrayBuffer()));
  } catch { /* no file: keep the stand-in */ }
}

function part(r, at) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(r.gain, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + r.dur);
  g.connect(master);
  if (r.noise) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = "bandpass"; flt.Q.value = 1.2;
    flt.frequency.setValueAtTime(r.f, at);
    if (r.to) flt.frequency.exponentialRampToValueAtTime(r.to, at + r.dur);
    src.connect(flt).connect(g);
    src.start(at, 0, r.dur + 0.02);
  } else {
    const osc = ctx.createOscillator(); osc.type = r.wave ?? "sine";
    osc.frequency.setValueAtTime(r.f, at);
    if (r.to) osc.frequency.exponentialRampToValueAtTime(r.to, at + r.dur);
    osc.connect(g);
    osc.start(at); osc.stop(at + r.dur + 0.02);
  }
  return at + r.dur;
}

// Play a sound by id. `pitch` shifts it (1 = as is), handy for "one step up per magic level".
export function play(id, { pitch = 1 } = {}) {
  if (!ctx || ctx.state !== "running") return;
  if (FILES.has(id) && !files.has(id)) loadFile(id);
  const buf = files.get(id);
  if (buf) {
    const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = pitch;
    src.connect(master); src.start();
    return;
  }
  let r = STANDINS[id], at = ctx.currentTime;
  while (r) {
    at = part({ ...r, f: r.f * pitch, to: r.to && r.to * pitch }, at);
    r = r.then;
  }
}
