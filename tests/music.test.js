// Music never doubles up: menus -> play -> menus, jingles, stops. Uses a pretend AudioContext.
import test from "node:test";
import assert from "node:assert/strict";

// A pretend Web Audio: every node takes any call; counts oscillators started.
const node = () => new Proxy(function () {}, {
  get: (t, k) => (k === "connect" ? () => node() : k in t ? t[k] : ["gain", "frequency", "Q", "playbackRate"].includes(k) ? param() : () => node()),
  set: () => true,
});
const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
class FakeContext {
  constructor() { this.currentTime = 0; this.state = "running"; this.sampleRate = 8000; this.destination = node(); }
  createGain() { return { gain: param(), connect: () => node() }; }
  createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  createOscillator() { return node(); } createBufferSource() { return node(); } createBiquadFilter() { return node(); }
  resume() {}
}

test("one song at a time, and nothing left running after stopMusic", async () => {
  globalThis.AudioContext = FakeContext;
  const live = new Set();
  const realSet = globalThis.setInterval, realClear = globalThis.clearInterval;
  globalThis.setInterval = (f, ms) => { const id = realSet(() => {}, 1e6); live.add(id); return id; };
  globalThis.clearInterval = (id) => { live.delete(id); realClear(id); };
  try {
    const { unlock, playMusic, stopMusic, musicPlaying } = await import("../game/sound.js?music-test");
    unlock();
    playMusic("title"); assert.equal(musicPlaying(), "title"); assert.equal(live.size, 1);
    playMusic("title"); assert.equal(live.size, 1);                         // the same song again: no second copy
    playMusic("stage"); assert.equal(musicPlaying(), "stage"); assert.equal(live.size, 1); // play starts
    playMusic("clear"); playMusic("camp"); playMusic("boss"); assert.equal(live.size, 1);
    stopMusic(); assert.equal(musicPlaying(), null); assert.equal(live.size, 0);         // play closes
    playMusic("title"); assert.equal(live.size, 1);                         // back to the menus
    playMusic("nothing"); assert.equal(musicPlaying(), null); assert.equal(live.size, 0); // unknown: silence
  } finally {
    for (const id of live) realClear(id);
    globalThis.setInterval = realSet; globalThis.clearInterval = realClear; delete globalThis.AudioContext;
  }
});
