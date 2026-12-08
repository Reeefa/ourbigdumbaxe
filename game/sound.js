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
// Music: stand-in loops built in the browser, one per mood (MUSIC below), until the owner's tracks come
// (docs/MUSIC-REQUEST.md). playMusic("stage"), stopMusic(). Its own volume (setMusicVolume).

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
  // a beaten local flashes away with a dying cry (owner, 2026-12-06)
  localgone: { wave: "sawtooth", f: 560, to: 420, dur: 0.12, gain: 0.13, then: { wave: "sawtooth", f: 420, to: 150, dur: 0.5, gain: 0.13 } },
  alien: { wave: "sawtooth", f: 110, to: 70, dur: 0.35, gain: 0.18 },
  alienbite: { noise: true, f: 900, dur: 0.08, gain: 0.3, then: { wave: "sawtooth", f: 90, dur: 0.15, gain: 0.15 } },
  robot: { wave: "square", f: 400, to: 900, dur: 0.25, gain: 0.07, then: { wave: "square", f: 120, dur: 0.06, gain: 0.15 } },
  robotdown: { wave: "square", f: 700, to: 80, dur: 0.5, gain: 0.08, then: { noise: true, f: 5000, dur: 0.12, gain: 0.12 } },
  // falling: into a pit or off a kill drop (a cry falling away, a far thump), into water
  fallpit: { wave: "sawtooth", f: 700, to: 140, dur: 0.85, gain: 0.1, then: { wave: "sine", f: 70, to: 40, dur: 0.12, gain: 0.25 } },
  fallrobot: { wave: "square", f: 900, to: 90, dur: 0.85, gain: 0.07, then: { noise: true, f: 2500, dur: 0.1, gain: 0.1 } },
  splash: { noise: true, f: 2600, to: 500, dur: 0.45, gain: 0.35, then: { noise: true, f: 900, to: 300, dur: 0.25, gain: 0.15 } },
  // the portal: opening (a rising whoosh), then a pop as the heroes step through
  portalopen: { wave: "sine", f: 70, to: 420, dur: 0.7, gain: 0.18, then: { noise: true, f: 1800, to: 600, dur: 0.35, gain: 0.12 } },
  portalhum: { wave: "sine", f: 62, to: 58, dur: 0.48, gain: 0.07 },
  portalclose: { noise: true, f: 500, to: 2400, dur: 0.3, gain: 0.12, then: { wave: "sine", f: 380, to: 60, dur: 0.35, gain: 0.15 } },
  portalstep: { wave: "square", f: 260, to: 880, dur: 0.12, gain: 0.08, then: { noise: true, f: 3000, dur: 0.08, gain: 0.12 } },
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
let musicVolume = 0.6, musicGain = null;
export function setMusicVolume(v) { musicVolume = Math.max(0, Math.min(1, v)); if (musicGain) musicGain.gain.value = musicVolume * 0.5; }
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
    musicGain = ctx.createGain(); musicGain.gain.value = musicVolume * 0.5; musicGain.connect(ctx.destination);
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

// ---------- stand-in music ----------
// Each mood: tempo, 8 steps a bar, a bass line, a lead line (note names, "." to rest, "|" between bars
// for reading), a drum bar repeated (k kick, s snare, h hat, t hand drum, "." rest), and the lead's sound.
// The hero tune is D F# A B A F# E D; the robots' tune is a wobbly organ line (the fusion the owner liked).
export const MUSIC = {
  title: { bpm: 124, lead: "square", drums: "k.h.s.hh",
    bass: "D2 . D3 . D2 . D3 . | B1 . B2 . B1 . B2 . | G1 . G2 . G1 . G2 . | A1 . A2 . A1 . A2 .",
    melody: "D4 . F#4 A4 B4 . A4 . | F#4 . E4 . D4 . . . | G4 . B4 . A4 . F#4 . | E4 . F#4 . A4 . . ." },
  stage: { bpm: 132, lead: "pluck", drums: "k.tt.st.",
    bass: "D2 D2 . D2 F#2 . A2 . | C2 C2 . C2 E2 . G2 . | B1 B1 . B1 D2 . F#2 . | A1 A1 . A1 C#2 . E2 .",
    melody: "D5 . F#5 . A5 B5 A5 . | G5 . E5 . C5 . . . | F#5 . D5 . B4 . D5 . | E5 . . . A4 . . ." },
  robots: { bpm: 120, lead: "organ", drums: "k.s.k.s.",
    bass: "C3 . G2 . C3 . G2 . | F2 . C3 . F2 . C3 . | C3 . G2 . C3 . G2 . | G2 . D3 . G2 . B2 .",
    melody: "C5 . E5 . G5 . E5 . | F5 . A5 . G5 . . . | E5 . C5 . D5 . B4 . | C5 . . . G4 . . ." },
  boss: { bpm: 150, lead: "organ", drums: "kks.kks.",
    bass: "D2 D2 D2 D2 D2 D2 F2 E2 | A#1 A#1 A#1 A#1 A#1 A#1 D2 C2 | G1 G1 G1 G1 G1 G1 A#1 A1 | A1 A1 A1 A1 C#2 C#2 E2 E2",
    melody: "D5 . F5 . A5 . F5 . | G5 . A#5 . A5 . . . | F5 . D5 . E5 . C#5 . | D5 . . . A4 . . ." },
  camp: { bpm: 84, lead: "pluck", drums: "t...h...",
    bass: "D2 . . . A2 . . . | G2 . . . D2 . . . | B1 . . . F#2 . . . | A1 . . . E2 . . .",
    melody: "A4 . D5 . F#5 . . . | B4 . D5 . G5 . . . | F#5 . D5 . B4 . . . | A4 . . . . . . ." },
  duel: { bpm: 140, lead: "square", drums: "k.t.ks.t",
    bass: "E2 . E2 . E2 . G2 . | E2 . E2 . E2 . D2 . | C2 . C2 . C2 . D2 . | B1 . B1 . D#2 . F#2 .",
    melody: ". . . . E5 . . . | . . . . D5 . . . | . . . . C5 . . . | B4 . . . . . . ." },
  ending: { bpm: 100, lead: "pluck", drums: "k...s...",
    bass: "D2 . A2 . D3 . A2 . | G1 . D2 . G2 . D2 . | B1 . F#2 . B2 . F#2 . | A1 . E2 . A2 . E2 .",
    melody: "D5 . F#5 . A5 . B5 . | A5 . F#5 . E5 . D5 . | F#5 . E5 . D5 . B4 . | A4 . . . D5 . . ." },
  continue: { bpm: 100, lead: "square", drums: "h.h.h.h.",
    bass: "A1 . . . A1 . . . | A1 . . . A1 . . .", melody: "E5 . . . . . . . | E5 . . . A5 . . ." },
  clear: { bpm: 140, lead: "square", drums: "k.s.k...", once: true,
    bass: "D2 . A2 . D3 . . .", melody: "D5 F#5 A5 . D6 . . ." },
  gameover: { bpm: 90, lead: "organ", drums: "........", once: true,
    bass: "C2 . . . F1 . . . | C2 . . . . . . .", melody: "C5 . B4 . A#4 . A4 . | . . . . . . . ." },
};

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// "F#4" -> frequency in Hz; "." -> null.
export function noteHz(name) {
  if (!name || name === ".") return null;
  const m = /^([A-G])(#?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note: ${name}`);
  const midi = 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}
export const steps = (line) => line.split(/\s+/).filter((t) => t && t !== "|");

let song = null; // { id, step, next, timer }

function voice(type, hz, at, dur, gain) {
  const g = ctx.createGain(), o = ctx.createOscillator();
  o.type = type === "organ" ? "square" : type === "pluck" ? "triangle" : type;
  o.frequency.setValueAtTime(hz, at);
  if (type === "organ") { // the robots' wobble: a slow, slightly sour vibrato
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 5.5; depth.gain.value = hz * 0.012;
    lfo.connect(depth).connect(o.frequency); lfo.start(at); lfo.stop(at + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur * (type === "pluck" ? 0.9 : 0.98));
  o.connect(g).connect(musicGain);
  o.start(at); o.stop(at + dur + 0.02);
}
function drum(kind, at) {
  if (kind === "k") { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.12); g.gain.setValueAtTime(0.6, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.15); o.connect(g).connect(musicGain); o.start(at); o.stop(at + 0.16); return; }
  const len = { s: 0.12, h: 0.03, t: 0.15 }[kind];
  if (!len) return;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf;
  f.type = kind === "h" ? "highpass" : "bandpass"; f.frequency.value = { s: 1800, h: 7000, t: 300 }[kind];
  g.gain.setValueAtTime({ s: 0.35, h: 0.12, t: 0.5 }[kind], at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  src.connect(f).connect(g).connect(musicGain); src.start(at, 0, len + 0.01);
}

// Start a mood's loop (stops the one playing). Unknown ids stop the music. Jingles play once.
export function playMusic(id) {
  if (song?.id === id) return;
  stopMusic();
  const m = MUSIC[id];
  if (!m || !ctx) return;
  const bass = steps(m.bass), mel = steps(m.melody), drums = m.drums.split(""), stepLen = 60 / m.bpm / 2;
  song = { id, step: 0, next: ctx.currentTime + 0.05, timer: 0 };
  const total = Math.max(bass.length, mel.length);
  const tick = () => {
    if (!song || song.id !== id) return;
    while (song.next < ctx.currentTime + 0.15) {
      const i = song.step;
      if (m.once && i >= total) { stopMusic(); return; }
      const at = song.next, b = noteHz(bass[i % bass.length]), n = noteHz(mel[i % mel.length]);
      if (b) voice("triangle", b, at, stepLen * 1.8, 0.35);
      if (n) voice(m.lead, n, at, stepLen * (m.lead === "pluck" ? 1.6 : 0.95), m.lead === "square" ? 0.12 : 0.18);
      drum(drums[i % drums.length], at);
      song.step++; song.next += stepLen;
    }
  };
  tick();
  song.timer = setInterval(tick, 25);
}
export function stopMusic() { if (song) clearInterval(song.timer); song = null; }
export const musicPlaying = () => song?.id ?? null;
