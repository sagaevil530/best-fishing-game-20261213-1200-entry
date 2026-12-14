// Lantern Tide — every sound is synthesised live with WebAudio: water, a cast whoosh,
// the plip of a bobber, a bite splash, reel clicks and a soft dusk chord for a landed fish.
// No audio files, nothing loaded over the network.

let ctx = null;
let master = null;
let waterGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterBed();
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// A slow-breathing filtered-noise bed: the lake lapping the dock piles.
function startWaterBed() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waterGain = ctx.createGain();
  waterGain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(waterGain.gain);
  src.connect(filter).connect(waterGain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashBurst(dur, freq, gain) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export const sfx = {
  castWhoosh() { splashBurst(0.35, 1400, 0.10); },
  bobberPlip() { tone(620, 0.16, { slideTo: 240, gain: 0.14 }); splashBurst(0.12, 900, 0.06); },
  nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.05 }); },
  bite() { splashBurst(0.4, 700, 0.22); tone(196, 0.3, { type: 'triangle', gain: 0.18, slideTo: 147 }); },
  hookSet() { tone(330, 0.14, { type: 'triangle', gain: 0.16, slideTo: 494 }); },
  reelClick() { tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 }); },
  lineStrain(level) { tone(90 + level * 160, 0.09, { type: 'sawtooth', gain: 0.02 + level * 0.03 }); },
  snap() { splashBurst(0.18, 2600, 0.2); tone(1200, 0.25, { slideTo: 180, gain: 0.12 }); },
  escape() { splashBurst(0.5, 500, 0.14); tone(392, 0.4, { type: 'triangle', gain: 0.08, slideTo: 262 }); },
  landed(rare) {
    splashBurst(0.55, 650, 0.2);
    const notes = rare ? [523, 659, 784, 1047] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.55, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
  },
  coin() { tone(1568, 0.12, { type: 'square', gain: 0.05 }); tone(2093, 0.2, { type: 'square', gain: 0.05, delay: 0.07 }); },
  uiMove() { tone(740, 0.05, { type: 'triangle', gain: 0.05 }); },
  dayEnd() { [392, 330, 262].forEach((n, i) => tone(n, 0.8, { type: 'triangle', gain: 0.1, delay: i * 0.22 })); },
};
