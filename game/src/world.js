// world.js — the whole game state in one object, plus wave construction.
// One job: hold state and build waves. No drawing, no input here.

import {
  ARENA, BOSS_EVERY, ENEMIES, FORMATIONS, PLAYER,
  WAVE_BONUS_PER_WAVE, WAVE_CLEAR_BONUS, clamp, mulberry32, pick,
} from './config.js';

export function createWorld(seed) {
  const rng = mulberry32(seed || 20261202);
  return {
    rng,
    seed: seed || 20261202,
    screen: 'title', // title | play | paused | over
    time: 0,
    frame: 0,
    score: 0,
    best: 0,
    displayScore: 0,
    combo: 0,
    comboTimer: 0,
    mult: 1,
    doubleTimer: 0,
    wave: 0,
    waveState: 'idle', // idle | spawning | fighting | clear
    spawnQueue: [],
    spawnTimer: 0,
    betweenTimer: 0,
    lives: PLAYER.maxLives,
    maxLives: PLAYER.maxLives,
    kills: 0,
    nearMisses: 0,
    shotsFired: 0,
    player: null,
    enemies: [],
    bullets: [],
    ebullets: [],
    pickups: [],
    particles: [],
    texts: [],
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    hitstop: 0,
    flash: 0,
    flashColor: '#ffffff',
    deathCause: '',
    bossWarn: 0,
    banner: '',
    bannerTimer: 0,
    muted: false,
    over: false,
  };
}

export function resetRun(state) {
  state.score = 0;
  state.displayScore = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.mult = 1;
  state.doubleTimer = 0;
  state.wave = 0;
  state.waveState = 'idle';
  state.spawnQueue = [];
  state.spawnTimer = 0;
  state.betweenTimer = 0;
  state.lives = state.maxLives;
  state.kills = 0;
  state.nearMisses = 0;
  state.shotsFired = 0;
  state.enemies = [];
  state.bullets = [];
  state.ebullets = [];
  state.pickups = [];
  state.particles = [];
  state.texts = [];
  state.hitstop = 0;
  state.flash = 0;
  state.deathCause = '';
  state.bossWarn = 0;
  state.banner = '';
  state.bannerTimer = 0;
  state.over = false;
  state.time = 0;
}

// Score with the current multiplier and double-score pickup applied.
export function addScore(state, base, x, y, label) {
  const gained = base * state.mult * (state.doubleTimer > 0 ? 2 : 1);
  state.score += gained;
  if (x !== undefined) {
    state.texts.push({
      x, y, vy: -46, life: 0.9, max: 0.9,
      text: `+${gained}${label ? ' ' + label : ''}`,
      color: state.doubleTimer > 0 ? '#ffd94d' : '#f5ead0', size: 18,
    });
  }
  return gained;
}

export function bumpCombo(state) {
  state.combo += 1;
  state.comboTimer = 3.0;
  state.mult = Math.min(5, 1 + Math.floor(state.combo / 5));
}

export function resetCombo(state) {
  state.combo = 0;
  state.comboTimer = 0;
  state.mult = 1;
}

// Where a wave's enemies enter: just outside one arena edge.
export function edgePoint(state, edge) {
  const r = state.rng;
  const m = 30;
  if (edge === 'top') return { x: ARENA.x + m + r() * (ARENA.w - 2 * m), y: ARENA.y - 24 };
  if (edge === 'bottom') return { x: ARENA.x + m + r() * (ARENA.w - 2 * m), y: ARENA.y + ARENA.h + 24 };
  if (edge === 'left') return { x: ARENA.x - 24, y: ARENA.y + m + r() * (ARENA.h - 2 * m) };
  return { x: ARENA.x + ARENA.w + 24, y: ARENA.y + m + r() * (ARENA.h - 2 * m) };
}

function queueSpawn(state, type, x, y, delay, opts) {
  state.spawnQueue.push({ type, x, y, delay, telegraph: 0.55, ...(opts || {}) });
}

// Build one wave as a readable pattern: a formation plus extras that
// grow with the wave number. Boss waves crown the pattern with a mini-boss.
export function buildWave(state, n) {
  state.wave = n;
  state.spawnQueue = [];
  state.waveState = 'spawning';
  state.spawnTimer = 0;
  const r = state.rng;
  const cx = ARENA.x + ARENA.w / 2;
  const cy = ARENA.y + ARENA.h / 2;
  const formation = FORMATIONS[(n - 1) % FORMATIONS.length];
  const count = 5 + n * 2;
  const edge = pick(r, ['top', 'left', 'right']);
  const isBoss = n % BOSS_EVERY === 0;

  if (formation === 'ring') {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      queueSpawn(state, 'roh', cx + Math.cos(a) * 300, cy + Math.sin(a) * 190, 0.4 + i * 0.16);
    }
  } else if (formation === 'line') {
    for (let i = 0; i < count; i++) {
      const p = edgePoint(state, edge);
      queueSpawn(state, i % 3 === 2 ? 'capung' : 'roh', p.x, p.y, 0.3 + i * 0.22);
    }
  } else if (formation === 'vee') {
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const k = Math.floor(i / 2);
      queueSpawn(state, 'roh', cx + side * (70 + k * 62), ARENA.y - 20 - k * 46, 0.4 + k * 0.28);
    }
  } else if (formation === 'arc') {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      queueSpawn(state, i % 4 === 3 ? 'leak' : 'roh',
        ARENA.x + 60 + t * (ARENA.w - 120), ARENA.y - 24, 0.3 + i * 0.18);
    }
  } else { // cross
    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const k = Math.floor(i / 4);
      const d = 120 + k * 70;
      const p = arm === 0 ? { x: cx - d, y: cy } : arm === 1 ? { x: cx + d, y: cy }
        : arm === 2 ? { x: cx, y: cy - d * 0.6 } : { x: cx, y: cy + d * 0.6 };
      queueSpawn(state, 'roh', p.x, p.y, 0.4 + k * 0.3);
    }
  }

  // Heavier kinds join from wave 2 on; an elite leads from wave 3 on.
  if (n >= 2) {
    const butoCount = Math.min(1 + Math.floor(n / 3), 4);
    for (let i = 0; i < butoCount; i++) {
      const p = edgePoint(state, pick(r, ['left', 'right', 'bottom']));
      queueSpawn(state, 'buto', p.x, p.y, 1.2 + i * 0.9);
    }
  }
  if (n >= 3) {
    for (let i = 0; i < Math.min(1 + Math.floor(n / 4), 3); i++) {
      const p = edgePoint(state, pick(r, ['top', 'bottom']));
      queueSpawn(state, 'elit', p.x, p.y, 2.0 + i * 1.1, { elite: true });
    }
  }
  if (isBoss) {
    queueSpawn(state, 'boss', cx, ARENA.y - 60, 2.6, { boss: true });
    state.bossWarn = 2.2;
    state.banner = 'RAKSASA KELIR DATANG';
    state.bannerTimer = 2.2;
  } else {
    state.banner = `WAVE ${n} — ${formation.toUpperCase()}`;
    state.bannerTimer = 1.6;
  }
  return state.spawnQueue.length;
}

export function waveCleared(state) {
  return state.waveState === 'fighting' && state.enemies.length === 0 && state.spawnQueue.length === 0;
}

export function clearBonus(state) {
  const bonus = WAVE_CLEAR_BONUS + WAVE_BONUS_PER_WAVE * state.wave;
  addScore(state, bonus, ARENA.x + ARENA.w / 2, ARENA.y + ARENA.h / 2 - 40, 'WAVE CLEAR');
  state.banner = `WAVE ${state.wave} CLEAR  +${bonus}`;
  state.bannerTimer = 1.8;
  state.waveState = 'clear';
  state.betweenTimer = 1.8;
}

export function enemyDef(type) {
  return ENEMIES[type] || ENEMIES.roh;
}

export function clampToArena(x, y, r) {
  return {
    x: clamp(x, ARENA.x + r, ARENA.x + ARENA.w - r),
    y: clamp(y, ARENA.y + r, ARENA.y + ARENA.h - r),
  };
}
