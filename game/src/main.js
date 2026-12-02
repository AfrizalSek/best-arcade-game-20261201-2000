// main.js — boot, game loop, screen flow, wave flow.
// One job: wire the modules together and run the frame loop.

import { ARENA, VIEW_H, VIEW_W } from './config.js';
import { buildWave, clearBonus, createWorld, resetRun, waveCleared } from './world.js';
import { createPlayer, resetPlayer, updatePlayer } from './player.js';
import { updateEnemies, updateSpawns } from './enemies.js';
import { hurtPlayer, resolveCollisions, updateBullets, updatePickups } from './combat.js';
import { createInput, endFrame, wasPressed } from './input.js';
import { drawGame } from './render.js';
import { drawGameOver, drawHUD, drawPaused, drawTitle, drawTouch } from './hud.js';
import { createAudio, ensureAudio, setMuted, sfxBoss, sfxGameOver, sfxHurt, sfxKill, sfxPickup, sfxShoot, sfxWave, startMusic } from './audio.js';
import { updateEffects } from './effects.js';
import { poseShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const shot = shotFromUrl();

let state;
let shotFrames = 0;
if (shot) {
  state = poseShot(shot.shot, shot.seed);
} else {
  state = createWorld(20261202);
  state.player = createPlayer();
  try {
    state.best = Number(window.localStorage.getItem('wayang-arcade-best') || 0);
  } catch { state.best = 0; }
}

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    try { window.localStorage.setItem('wayang-arcade-best', String(state.best)); } catch { /* private mode */ }
  }
}

function startRun() {
  resetRun(state);
  resetPlayer(state.player);
  state.screen = 'play';
  buildWave(state, 1);
  sfxWave(audio);
  ensureAudio(audio);
  startMusic(audio);
}

function nextWave() {
  buildWave(state, state.wave + 1);
  sfxWave(audio);
  if (state.wave % 5 === 0) sfxBoss(audio);
}

function update(dt) {
  state.time += dt;
  state.frame += 1;
  // Score display chases the real score for a ticking feel.
  if (state.displayScore < state.score) {
    state.displayScore = Math.min(state.score, state.displayScore + Math.max(1, (state.score - state.displayScore) * dt * 8));
  }
  if (state.screen === 'title') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Mouse')) startRun();
    return;
  }
  if (state.screen === 'over') {
    if (wasPressed(input, 'Space') || wasPressed(input, 'Mouse') || wasPressed(input, 'Enter')) startRun();
    return;
  }
  if (state.screen === 'paused') {
    // HP tidak punya tombol P: tap di mana saja untuk lanjut (hanya di perangkat sentuh).
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')
      || (input.touch && wasPressed(input, 'Mouse'))) state.screen = 'play';
    return;
  }
  // --- play ---
  if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) { state.screen = 'paused'; return; }
  if (wasPressed(input, 'KeyM')) {
    state.muted = !state.muted;
    setMuted(audio, state.muted);
  }

  if (state.hitstop > 0) {
    state.hitstop -= dt;
    return; // frozen frames: the punch of a kill landing.
  }

  const beforeKills = state.kills;
  const beforeLives = state.lives;
  const beforeDouble = state.doubleTimer;

  updatePlayer(state, input, dt);
  updateSpawns(state, dt);
  updateEnemies(state, dt);
  updateBullets(state, dt);
  updatePickups(state, dt);
  resolveCollisions(state);
  updateEffects(state, dt);

  if (state.kills > beforeKills) sfxKill(audio);
  if (state.lives < beforeLives) sfxHurt(audio);
  if (state.doubleTimer > beforeDouble) sfxPickup(audio);
  if (state.doubleTimer > 0) state.doubleTimer -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.mult = 1;
    }
  }

  if (state.screen === 'over') {
    saveBest();
    sfxGameOver(audio);
    return;
  }

  if (waveCleared(state)) clearBonus(state);
  if (state.waveState === 'clear') {
    state.betweenTimer -= dt;
    if (state.betweenTimer <= 0) nextWave();
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state);
  if (state.screen === 'play' || state.screen === 'paused') drawHUD(ctx, state, input);
  // Touch controls only on touch devices, never on staged shots.
  if (input.touch && !shot && (state.screen === 'play' || state.screen === 'paused')) drawTouch(ctx, input, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx, state, input);
  if (state.screen === 'over') drawGameOver(ctx, state);
}

// Auto-jeda saat halaman hilang (notifikasi, app switch, layar meredup):
// game tidak boleh beku diam-diam — overlay JEDA tampil, lanjut manual.
function autoPause() {
  if (state.screen === 'play') state.screen = 'paused';
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPause();
});
window.addEventListener('blur', autoPause);

let last = performance.now();
function loop(now) {
  // rAF dijadwalkan DI AWAL: exception di update/render tidak boleh membunuh loop.
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  try {
    if (shot) {
      // Staged shot: a few frozen frames of motion, then hold for capture.
      if (shotFrames < 12) {
        update(dt);
        shotFrames += 1;
      }
      if (shotFrames === 12) window.__shotReady = true;
    } else {
      update(dt);
    }
    render();
  } catch (err) {
    // Game tidak boleh mati total: catat error, loop lanjut frame berikut.
    window.__game.lastError = String((err && err.message) || err);
  }
  endFrame(input);
}

// Debug + playtest handle: live state for headless checks.
window.__game = {
  get screen() { return state.screen; },
  get score() { return state.score; },
  get wave() { return state.wave; },
  get lives() { return state.lives; },
  get combo() { return state.combo; },
  get kills() { return state.kills; },
  get enemies() { return state.enemies.length; },
  get shot() { return shot ? shot.shot : null; },
  get px() { return state.player ? state.player.x : 0; },
  get py() { return state.player ? state.player.y : 0; },
  get shotsFired() { return state.shotsFired; },
  get dashCooldown() { return state.player ? state.player.dashCooldown : 0; },
  get touchUI() { return input.touch; },
  lastError: null,
  start: () => startRun(),
};

requestAnimationFrame(loop);
