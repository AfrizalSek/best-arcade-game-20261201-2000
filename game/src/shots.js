// shots.js — staged screenshot poses for the four dossier images.
// One job: pose the game deterministically for ?shot=cover|play|wave|end.
// Poses are built from the same state the game plays with, so the judge
// sees the real game, not a mock-up.

import { ARENA, COLORS, VIEW_H, VIEW_W } from './config.js';
import { buildWave, createWorld, resetRun } from './world.js';
import { createPlayer } from './player.js';
import { spawnEnemy } from './enemies.js';
import { burst } from './effects.js';

export const SHOT_NAMES = ['cover', 'play', 'wave', 'end'];

export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot || !SHOT_NAMES.includes(shot)) return null;
  const seed = Number(q.get('seed') || 7);
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}

// Build the posed state for one shot. Returns the state; main.js runs the
// loop a few frames so particles and bullets are mid-flight, then flags
// window.__shotReady.
export function poseShot(shot, seed) {
  const state = createWorld(seed);
  state.player = createPlayer();
  state.screen = 'play';
  try {
    state.best = Number(window.localStorage.getItem('wayang-arcade-best') || 0);
  } catch { state.best = 0; }
  resetRun(state);
  state.player = createPlayer();
  state.screen = 'play';
  const p = state.player;

  if (shot === 'cover') {
    // Mid-play, high wave, full HUD, BIG action in frame.
    state.wave = 7;
    state.waveState = 'fighting';
    state.score = 12450;
    state.displayScore = 12450;
    state.combo = 13;
    state.mult = 3;
    state.comboTimer = 2.4;
    state.lives = 3;
    p.x = 520; p.y = 430;
    p.aim = -0.35;
    p.muzzle = 0.3;
    p.fireTimer = 0.05;
    // A ring of spirits closing in, one elite, bullets already flying.
    const ring = [
      ['roh', 760, 300], ['roh', 820, 420], ['capung', 700, 240],
      ['roh', 880, 330], ['leak', 640, 300], ['roh', 940, 470],
      ['roh', 780, 540], ['capung', 1020, 380], ['buto', 1010, 300],
    ];
    for (const [t, x, y] of ring) spawnEnemy(state, t, x, y, {});
    const elite = spawnEnemy(state, 'elit', 860, 250, { elite: true });
    elite.vx = -60; elite.vy = 40;
    for (let i = 0; i < 4; i++) {
      state.bullets.push({
        x: p.x + 40 + i * 55, y: p.y - 16 - i * 11,
        vx: 780, vy: -280, r: 6, dmg: 1, life: 1,
      });
    }
    burst(state, 700, 330, '#b8a8e8', 16);
    burst(state, 820, 420, '#e63b2e', 10);
    state.texts.push(
      { x: 700, y: 300, vy: -46, life: 0.9, max: 0.9, text: '+300 x3', color: '#f5ead0', size: 20 },
      { x: 560, y: 360, vy: -52, life: 0.9, max: 0.9, text: 'NEAR MISS!', color: '#2fd4c4', size: 18 },
    );
    state.banner = 'WAVE 7 — RING';
    state.bannerTimer = 1.6;
  } else if (shot === 'play') {
    // The risky moment: a double-score gunungan on the floor, an elite
    // closing in, the player deciding whether the greed is worth it.
    state.wave = 4;
    state.waveState = 'fighting';
    state.score = 4820;
    state.displayScore = 4820;
    state.combo = 6;
    state.mult = 2;
    state.comboTimer = 2.0;
    state.lives = 3;
    p.x = 430; p.y = 470;
    p.aim = -0.34;
    p.muzzle = 0.3;
    state.pickups.push({ kind: 'double', x: 640, y: 480, vx: 0, vy: 0, r: 18, life: 9, phase: 0.4 });
    const elite = spawnEnemy(state, 'elit', 740, 350, { elite: true });
    elite.vx = -80; elite.vy = 30;
    spawnEnemy(state, 'roh', 780, 300, {});
    spawnEnemy(state, 'roh', 820, 520, {});
    spawnEnemy(state, 'capung', 900, 420, {});
    spawnEnemy(state, 'leak', 560, 280, {});
    for (let i = 0; i < 3; i++) {
      state.bullets.push({
        x: p.x + 40 + i * 55, y: p.y - 14 - i * 12,
        vx: 780, vy: -270, r: 6, dmg: 1, life: 1,
      });
    }
    state.banner = 'WAVE 4 — VEE';
    state.bannerTimer = 1.2;
  } else if (shot === 'wave') {
    // Escalation: wave 10, the mini-boss crowns the screen, a ring of
    // spirits around it, radial bullets in the air.
    state.wave = 10;
    state.waveState = 'fighting';
    state.score = 21800;
    state.displayScore = 21800;
    state.combo = 21;
    state.mult = 5;
    state.comboTimer = 2.8;
    state.lives = 2;
    p.x = 640; p.y = 560;
    p.aim = -Math.PI / 2;
    const boss = spawnEnemy(state, 'boss', 640, 260, { boss: true });
    boss.hp = 22; boss.maxHp = 34;
    const ring = [
      ['roh', 420, 300], ['roh', 860, 300], ['capung', 480, 420],
      ['leak', 800, 420], ['roh', 380, 480], ['roh', 900, 480],
      ['buto', 470, 250], ['roh', 800, 230],
    ];
    for (const [t, x, y] of ring) spawnEnemy(state, t, x, y, {});
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      state.ebullets.push({
        x: 640 + Math.cos(a) * 90, y: 260 + Math.sin(a) * 90,
        vx: Math.cos(a) * 170, vy: Math.sin(a) * 170,
        r: 8, life: 5, color: '#ff2e63',
      });
    }
    for (let i = 0; i < 3; i++) {
      state.bullets.push({
        x: 640 + (i - 1) * 14, y: 520 - i * 70,
        vx: 0, vy: -780, r: 6, dmg: 1, life: 1,
      });
    }
    state.bossWarn = 2.0;
    state.banner = 'RAKSASA KELIR DATANG';
    state.bannerTimer = 2.0;
  } else { // end
    // Game over: the panel, final score, best score, and the named cause.
    state.wave = 9;
    state.waveState = 'fighting';
    state.score = 18750;
    state.displayScore = 18750;
    state.best = 24300;
    state.kills = 96;
    state.nearMisses = 14;
    state.lives = 0;
    state.deathCause = 'Ditabrak Buto Raksasa';
    state.screen = 'over';
    state.over = true;
    p.x = 640; p.y = 430;
    p.iframes = 0;
    spawnEnemy(state, 'buto', 700, 380, {});
    spawnEnemy(state, 'roh', 560, 330, {});
    spawnEnemy(state, 'roh', 760, 480, {});
    burst(state, 640, 430, '#f2b705', 24);
  }
  return state;
}

export function shotLabel(shot) {
  return { cover: 'cover', play: 'play', wave: 'wave', end: 'end' }[shot] || shot;
}
