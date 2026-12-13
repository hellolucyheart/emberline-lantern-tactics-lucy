// audio.js — every sound synthesised with WebAudio: no files, no network.
// A soft lantern-drone under the battle, steel and tide on top.

let ctx = null;
let muted = false;
let droneNodes = null;

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function startDrone() {
  if (muted || droneNodes) return;
  const ac = ensureContext();
  if (!ac) return;
  const amp = ac.createGain();
  amp.gain.value = 0.018;
  const low = ac.createOscillator();
  low.type = 'triangle';
  low.frequency.value = 98;
  const fifth = ac.createOscillator();
  fifth.type = 'sine';
  fifth.frequency.value = 147;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.008;
  lfo.connect(lfoGain).connect(amp.gain);
  low.connect(amp);
  fifth.connect(amp);
  amp.connect(ac.destination);
  low.start(); fifth.start(); lfo.start();
  droneNodes = { amp, low, fifth, lfo };
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noiseBurst(0.09, 0.035, 500); tone(220, 0.08, 'sine', 0.03, 180); },
  sword() { noiseBurst(0.14, 0.11, 2400); tone(880, 0.12, 'square', 0.035, 320); },
  lance() { noiseBurst(0.16, 0.1, 1700); tone(520, 0.16, 'sawtooth', 0.04, 190); },
  bow() { tone(980, 0.1, 'triangle', 0.07, 420); noiseBurst(0.08, 0.05, 3000, 0.03); },
  tide() { tone(392, 0.34, 'sine', 0.11, 784); tone(587, 0.3, 'sine', 0.07, 1175, 0.06); noiseBurst(0.3, 0.05, 700); },
  hex() { tone(466, 0.3, 'sawtooth', 0.05, 233); tone(698, 0.26, 'triangle', 0.06, 349, 0.05); },
  claws() { noiseBurst(0.12, 0.1, 1300); noiseBurst(0.12, 0.09, 1000, 0.07); },
  spit() { tone(740, 0.16, 'sine', 0.08, 260); },
  maul() { tone(120, 0.28, 'sine', 0.18, 55); noiseBurst(0.18, 0.1, 300); },
  heal() { tone(784, 0.22, 'sine', 0.08); tone(988, 0.26, 'sine', 0.08, null, 0.09); tone(1319, 0.34, 'sine', 0.07, null, 0.18); },
  miss() { noiseBurst(0.16, 0.06, 2600); tone(520, 0.14, 'sine', 0.04, 700); },
  hurt() { tone(196, 0.16, 'square', 0.07, 130); },
  death() { tone(330, 0.5, 'triangle', 0.1, 82); noiseBurst(0.4, 0.06, 420); },
  turn() { tone(523, 0.12, 'triangle', 0.06); tone(784, 0.16, 'triangle', 0.06, null, 0.08); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.09, null, i * 0.16)); },
  boon() { tone(880, 0.2, 'sine', 0.08); tone(1175, 0.3, 'sine', 0.08, null, 0.1); },
};

export function weaponSound(weapon) {
  const map = {
    sword: sfx.sword, greatsword: sfx.sword, lance: sfx.lance, bow: sfx.bow,
    tide: sfx.tide, hex: sfx.hex, claws: sfx.claws, knife: sfx.claws,
    spit: sfx.spit, maul: sfx.maul, lantern: sfx.heal,
  };
  (map[weapon] || sfx.sword)();
}
