// enemies.js — spirit kinds, spawn telegraphs, movement brains.
// One job: enemy state and its update. Combat resolves hits elsewhere.

import { ARENA, ENEMIES, clamp } from './config.js';
import { edgePoint, enemyDef } from './world.js';

let nextId = 1;

export function spawnEnemy(state, type, x, y, opts) {
  const def = enemyDef(type);
  const o = opts || {};
  const e = {
    id: nextId++,
    type,
    x, y,
    vx: 0, vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * (0.9 + state.rng() * 0.2),
    radius: def.radius,
    color: def.color,
    name: def.name,
    behavior: def.behavior,
    elite: !!o.elite || !!def.elite,
    boss: !!o.boss,
    telegraph: 0,
    phase: state.rng() * Math.PI * 2,
    shootTimer: 1.6 + state.rng(),
    spawnTimer: 0,
    hitFlash: 0,
    nearMissed: false,
    wobble: state.rng() * 10,
  };
  if (e.elite && !e.boss) { e.hp = def.hp + 2; e.maxHp = e.hp; e.radius = def.radius + 4; }
  state.enemies.push(e);
  return e;
}

// A spawn first appears as a glowing portal telegraph, then the enemy
// walks in — the player always sees a threat before it arrives.
export function updateSpawns(state, dt) {
  if (state.waveState !== 'spawning') return;
  state.spawnTimer += dt;
  let progressed = false;
  for (const q of state.spawnQueue) {
    if (q.delay <= state.spawnTimer && q.telegraph > 0) {
      q.telegraph -= dt;
      if (q.telegraph <= 0) {
        spawnEnemy(state, q.type, q.x, q.y, q);
        progressed = true;
      }
    }
  }
  state.spawnQueue = state.spawnQueue.filter((q) => q.telegraph > 0 || q.delay > state.spawnTimer);
  if (state.spawnQueue.length === 0) state.waveState = 'fighting';
  return progressed;
}

function steerToward(e, tx, ty, dt, speed) {
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.vx += ((dx / d) * speed - e.vx) * Math.min(1, dt * 3);
  e.vy += ((dy / d) * speed - e.vy) * Math.min(1, dt * 3);
}

export function updateEnemies(state, dt) {
  const p = state.player;
  for (const e of state.enemies) {
    e.phase += dt;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.spawnTimer > 0) e.spawnTimer -= dt;

    if (e.behavior === 'chase') {
      steerToward(e, p.x, p.y, dt, e.speed);
    } else if (e.behavior === 'zigzag') {
      steerToward(e, p.x, p.y, dt, e.speed);
      const px = -e.vy, py = e.vx;
      const pl = Math.hypot(px, py) || 1;
      e.vx += (px / pl) * Math.sin(e.phase * 5) * 160 * dt;
      e.vy += (py / pl) * Math.sin(e.phase * 5) * 160 * dt;
    } else if (e.behavior === 'orbit') {
      const dx = e.x - p.x, dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = 190;
      const radial = (d - want) / want;
      e.vx += (-(dy / d) * 0.9 + (dx / d) * radial * 0.8) * e.speed * dt * 2.4;
      e.vy += ((dx / d) * 0.9 + (dy / d) * radial * 0.8) * e.speed * dt * 2.4;
      const sp = Math.hypot(e.vx, e.vy) || 1;
      const cap = e.speed * 1.5;
      if (sp > cap) { e.vx = (e.vx / sp) * cap; e.vy = (e.vy / sp) * cap; }
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && d < 520) {
        e.shootTimer = 2.4;
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        state.ebullets.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
          r: 7, life: 4, color: '#9b5cff',
        });
      }
    } else if (e.behavior === 'boss') {
      // The mini-boss drifts toward the top, strafes, and fires radial bursts.
      const tx = ARENA.x + ARENA.w / 2 + Math.sin(e.phase * 0.7) * 260;
      const ty = ARENA.y + 150 + Math.sin(e.phase * 1.3) * 60;
      steerToward(e, tx, ty, dt, e.speed);
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        e.shootTimer = 2.2;
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + e.phase;
          state.ebullets.push({
            x: e.x, y: e.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170,
            r: 8, life: 5, color: '#ff2e63',
          });
        }
        state.shake = Math.max(state.shake, 6);
      }
      e.spawnTimer -= dt;
      if (e.spawnTimer <= 0) {
        e.spawnTimer = 5;
        const side = state.rng() < 0.5 ? 'left' : 'right';
        const pt = edgePoint(state, side);
        spawnEnemy(state, 'roh', pt.x, pt.y, {});
      }
    }

    e.x += e.vx * dt;
    e.y += e.vy * dt;
    // Spirits bounce softly off the arena walls instead of leaving.
    if (e.x < ARENA.x + e.radius) { e.x = ARENA.x + e.radius; e.vx = Math.abs(e.vx) * 0.6; }
    if (e.x > ARENA.x + ARENA.w - e.radius) { e.x = ARENA.x + ARENA.w - e.radius; e.vx = -Math.abs(e.vx) * 0.6; }
    if (e.y < ARENA.y + e.radius) { e.y = ARENA.y + e.radius; e.vy = Math.abs(e.vy) * 0.6; }
    if (e.y > ARENA.y + ARENA.h - e.radius) { e.y = ARENA.y + ARENA.h - e.radius; e.vy = -Math.abs(e.vy) * 0.6; }
  }
}

export function enemyCount(state) {
  return state.enemies.length + state.spawnQueue.length;
}

export function bossAlive(state) {
  return state.enemies.some((e) => e.boss);
}
