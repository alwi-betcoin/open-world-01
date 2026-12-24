// audio.js — generative WebAudio ambience for the night river: lapping
// water, a soft wind bed and occasional lantern bells. No audio files;
// everything is synthesised after the first user interaction.

let ctx = null;
let master = null;
let muted = false;
let bellTimer = 6;

export function startAmbience() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaterBed();
  startWindBed();
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish, river-like
    data[i] = last * 3.2;
  }
  return buffer;
}

function startWaterBed() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
}

function startWindBed() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(6);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 760;
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.value = 0.028;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
}

// A small struck bell, like the ones hung under market lanterns.
export function ringLanternBell(pitch = 1) {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  for (const [mult, amp] of [[1, 0.12], [2.76, 0.05], [5.4, 0.02]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880 * pitch * mult;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + 1.9);
  }
}

export function chimeQuest() {
  ringLanternBell(1);
  setTimeout(() => ringLanternBell(1.335), 160);
  setTimeout(() => ringLanternBell(1.5), 330);
}

// Called once a frame; bells drift in now and then while sailing.
export function tickAmbience(dt, sailing) {
  if (!ctx || muted) return;
  bellTimer -= dt;
  if (bellTimer <= 0) {
    bellTimer = sailing ? 5 + Math.random() * 6 : 9 + Math.random() * 10;
    ringLanternBell(0.8 + Math.random() * 0.5);
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}
