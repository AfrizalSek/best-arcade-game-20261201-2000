// config.js — Wayang Arcade: Bayang Pemburu.
// One job: numbers, names, colours. No logic lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ARENA = { x: 36, y: 96, w: 1208, h: 588 };
export const BEST_KEY = 'wayang-arcade-best';

// Kelir screen: dark indigo cloth, gold rim light, crimson danger.
export const COLORS = {
  bg: '#0d0a16',
  bg2: '#171029',
  kelir: '#1c1433',
  floor: '#241a3e',
  gold: '#f2b705',
  goldSoft: '#ffd94d',
  crimson: '#e63b2e',
  ember: '#ff7a5c',
  violet: '#9b5cff',
  teal: '#2fd4c4',
  bone: '#f5ead0',
  ink: '#0a0612',
  dim: '#8d84a8',
};

// The hero: Aruna, dalang archer puppet. A silhouette with a gold rim.
export const PLAYER = {
  radius: 20,
  speed: 330,
  accel: 2600,
  friction: 2200,
  fireInterval: 0.13,
  bulletSpeed: 780,
  bulletRadius: 6,
  bulletDamage: 1,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.1,
  dashIFrames: 0.32,
  hurtIFrames: 1.1,
  maxLives: 3,
};

// Enemy kinds. hp = hits to kill. score = base points.
export const ENEMIES = {
  roh:      { hp: 1, speed: 95,  radius: 17, score: 100, color: '#b8a8e8', name: 'Roh Kelana',    behavior: 'chase' },
  capung:   { hp: 1, speed: 235, radius: 13, score: 150, color: '#2fd4c4', name: 'Capung Api',   behavior: 'zigzag' },
  buto:     { hp: 4, speed: 52,  radius: 30, score: 300, color: '#e63b2e', name: 'Buto Raksasa', behavior: 'chase' },
  leak:     { hp: 2, speed: 150, radius: 18, score: 200, color: '#9b5cff', name: 'Leak Terbang', behavior: 'orbit' },
  elit:     { hp: 6, speed: 120, radius: 26, score: 500, color: '#f2b705', name: 'Roh Elit',     behavior: 'chase', elite: true },
  boss:     { hp: 34, speed: 46, radius: 52, score: 2500, color: '#ff2e63', name: 'Raksasa Kelir', behavior: 'boss' },
};

export const BOSS_EVERY = 5; // a mini-boss crowns every 5th wave
export const COMBO_WINDOW = 3.0; // seconds to keep a kill chain alive
export const COMBO_STEP = 5; // kills per +1 multiplier, cap x5
export const NEAR_MISS_DIST = 64; // px: enemy passes this close, no hit = bonus
export const NEAR_MISS_SCORE = 25;
export const PICKUP_DOUBLE_TIME = 10; // seconds of double score
export const PICKUP_SPAWN_EXTRA = 3; // extra enemies a double-score pickup summons
export const WAVE_CLEAR_BONUS = 250;
export const WAVE_BONUS_PER_WAVE = 50;

// Wave formations, readable patterns that grow with the wave number.
export const FORMATIONS = ['ring', 'line', 'vee', 'arc', 'cross'];

// Deterministic RNG (mulberry32) so staged shots pose identically.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

export function fmtScore(n) {
  return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
