// Procedural sound: every effect is a small WebAudio phrase, no audio files, no network.
// The context is created on the first user gesture; muted state survives in memory only.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, at, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + at + dur);
  gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

/** Unlock audio from a user gesture (keyboard, tap, click). Safe to call any time. */
export function unlockAudio() {
  ensure();
}

export function playJump() {
  tone(280, 0, 0.16, 'sine', 0.16, 620);
}

export function playSlide() {
  tone(180, 0, 0.12, 'triangle', 0.1, 120);
}

export function playCorn(golden) {
  if (golden) {
    tone(880, 0, 0.1, 'square', 0.08);
    tone(1318, 0.08, 0.14, 'square', 0.08);
  } else {
    tone(1046, 0, 0.09, 'square', 0.07);
  }
}

export function playFeather() {
  tone(660, 0, 0.1, 'sine', 0.12, 990);
  tone(990, 0.09, 0.16, 'sine', 0.12, 1320);
}

export function playHit() {
  tone(160, 0, 0.22, 'sawtooth', 0.18, 60);
  tone(90, 0.05, 0.25, 'square', 0.12, 45);
}

export function playZone() {
  tone(523, 0, 0.12, 'triangle', 0.1);
  tone(784, 0.11, 0.18, 'triangle', 0.1);
}

export function playWin() {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((n, i) => tone(n, i * 0.13, 0.22, 'triangle', 0.13));
}

export function playCaught() {
  const notes = [392, 330, 262, 196];
  notes.forEach((n, i) => tone(n, i * 0.16, 0.24, 'sawtooth', 0.1));
}
