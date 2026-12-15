// audio.js — every sound in Twinlight Atelier is synthesised with WebAudio:
// no audio files, no network. A soft pentatonic chime climbs with your
// streak, a low thud marks a wrong guess, and a little arpeggio celebrates
// a finished picture. Created lazily on the first user gesture.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Pentatonic ladder: the longer the streak, the higher the chime sings.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5, 1568.0];

export const sfx = {
  unlock() { ensure(); },
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  found(streak) {
    const f = LADDER[Math.min(streak, LADDER.length - 1)];
    tone(f, 0, 0.5, 'sine', 0.18);
    tone(f * 2, 0.02, 0.34, 'triangle', 0.07);
    tone(f * 1.5, 0.07, 0.4, 'sine', 0.09);
  },
  wrong() {
    tone(146.8, 0, 0.28, 'triangle', 0.16);
    tone(110, 0.03, 0.34, 'sine', 0.14);
  },
  hint() {
    tone(987.77, 0, 0.3, 'sine', 0.1);
    tone(1318.5, 0.12, 0.42, 'sine', 0.1);
  },
  tick() { tone(1568, 0, 0.09, 'square', 0.035); },
  click() { tone(740, 0, 0.08, 'triangle', 0.07); },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(f, i * 0.11, 0.65, 'sine', 0.16);
      tone(f / 2, i * 0.11, 0.65, 'triangle', 0.06);
    });
  },
  lose() {
    [392, 329.63, 261.63].forEach((f, i) => tone(f, i * 0.17, 0.5, 'triangle', 0.13));
  },
};
