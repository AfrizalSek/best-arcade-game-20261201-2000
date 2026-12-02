// audio.js — synthesized WebAudio SFX + a small looping gamelan-ish tune.
// One job: sound. No audio files, no network. Mute with M.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    musicGain: null,
    muted: false,
    musicTimer: null,
    step: 0,
    started: false,
  };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio.ctx = new AC();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.ctx.destination);
  audio.musicGain = audio.ctx.createGain();
  audio.musicGain.gain.value = 0.16;
  audio.musicGain.connect(audio.master);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

function tone(audio, freq, dur, type, vol, when, slideTo) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + (when || 0);
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(audio, dur, vol, freq) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime;
  const len = Math.floor(audio.ctx.sampleRate * dur);
  const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.ctx.createBufferSource();
  src.buffer = buf;
  const filt = audio.ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = freq || 1200;
  const g = audio.ctx.createGain();
  g.gain.value = vol || 0.25;
  src.connect(filt);
  filt.connect(g);
  g.connect(audio.master);
  src.start(t0);
}

export function sfxShoot(audio) { tone(audio, 880, 0.07, 'square', 0.08, 0, 320); }
export function sfxHit(audio) { noise(audio, 0.06, 0.18, 2400); }
export function sfxKill(audio) {
  tone(audio, 520, 0.12, 'triangle', 0.22, 0, 180);
  noise(audio, 0.14, 0.22, 900);
}
export function sfxDash(audio) { noise(audio, 0.16, 0.16, 3200); tone(audio, 300, 0.14, 'sine', 0.12, 0, 720); }
export function sfxPickup(audio) {
  tone(audio, 660, 0.1, 'sine', 0.2);
  tone(audio, 990, 0.14, 'sine', 0.2, 0.08);
}
export function sfxHurt(audio) {
  tone(audio, 220, 0.3, 'sawtooth', 0.28, 0, 55);
  noise(audio, 0.25, 0.3, 500);
}
export function sfxWave(audio) {
  tone(audio, 392, 0.12, 'triangle', 0.2);
  tone(audio, 523, 0.12, 'triangle', 0.2, 0.1);
  tone(audio, 659, 0.2, 'triangle', 0.22, 0.2);
}
export function sfxGameOver(audio) {
  tone(audio, 392, 0.25, 'triangle', 0.22);
  tone(audio, 311, 0.25, 'triangle', 0.22, 0.22);
  tone(audio, 233, 0.5, 'triangle', 0.24, 0.44);
}
export function sfxBoss(audio) {
  tone(audio, 110, 0.5, 'sawtooth', 0.25, 0, 55);
  tone(audio, 165, 0.5, 'sawtooth', 0.18, 0.15, 82);
}

// A slow pentatonic loop: low gong pulse + plucked melody notes.
// Scheduled ahead in small steps so it keeps time without drift.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 523, 0, 659, 784, 0, 587, 523, 0];
const BASS = [131, 0, 98, 0, 110, 0, 98, 0];

export function startMusic(audio) {
  if (!audio.ctx || audio.started) return;
  audio.started = true;
  audio.step = 0;
  const stepDur = 0.24;
  const tick = () => {
    if (!audio.ctx) return;
    const i = audio.step % MELODY.length;
    const m = MELODY[i];
    if (m && !audio.muted) {
      const t0 = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = m;
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
      osc.connect(g);
      g.connect(audio.musicGain);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    }
    const b = BASS[audio.step % BASS.length];
    if (b && !audio.muted) {
      const t0 = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = b;
      g.gain.setValueAtTime(0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.7);
      osc.connect(g);
      g.connect(audio.musicGain);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    }
    audio.step += 1;
  };
  audio.musicTimer = window.setInterval(tick, stepDur * 1000);
}

export function stopMusic(audio) {
  if (audio.musicTimer) {
    window.clearInterval(audio.musicTimer);
    audio.musicTimer = null;
  }
  audio.started = false;
}
