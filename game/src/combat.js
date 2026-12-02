// combat.js — bullets, collisions, scoring for risk, pickups, death.
// One job: resolve what hits what. Rendering and sound live elsewhere.

import {
  ARENA, ENEMIES, NEAR_MISS_DIST, NEAR_MISS_SCORE,
  PICKUP_DOUBLE_TIME, PICKUP_SPAWN_EXTRA, PLAYER, dist2,
} from './config.js';
import { addScore, bumpCombo, edgePoint, resetCombo } from './world.js';
import { addParticles, addShake, burst, floatText } from './effects.js';
import { spawnEnemy as spawnEnemyFn } from './enemies.js';

export function updateBullets(state, dt) {
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bullets = state.bullets.filter((b) =>
    b.life > 0 && b.x > ARENA.x - 20 && b.x < ARENA.x + ARENA.w + 20
    && b.y > ARENA.y - 20 && b.y < ARENA.y + ARENA.h + 20);
  for (const b of state.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.ebullets = state.ebullets.filter((b) =>
    b.life > 0 && b.x > ARENA.x - 30 && b.x < ARENA.x + ARENA.w + 30
    && b.y > ARENA.y - 30 && b.y < ARENA.y + ARENA.h + 30);
}

function killEnemy(state, e) {
  const def = ENEMIES[e.type] || ENEMIES.roh;
  state.kills += 1;
  bumpCombo(state);
  const gained = addScore(state, def.score, e.x, e.y - e.radius - 8, state.mult > 1 ? `x${state.mult}` : '');
  burst(state, e.x, e.y, e.color, e.boss ? 42 : e.elite ? 22 : 12);
  floatText(state, e.x, e.y - e.radius - 40, def.name, '#8d84a8', 13);
  state.hitstop = Math.max(state.hitstop, e.boss ? 0.14 : 0.045);
  addShake(state, e.boss ? 10 : 3);
  state.enemies = state.enemies.filter((o) => o !== e);
  // A kill sometimes drops a pickup: double-score gunungan (risky) or a life.
  const roll = state.rng();
  if (roll < 0.09) {
    state.pickups.push({
      kind: 'double', x: e.x, y: e.y, vx: 0, vy: 26, r: 18, life: 9, phase: 0,
    });
  } else if (roll < 0.12 && state.lives < state.maxLives) {
    state.pickups.push({
      kind: 'life', x: e.x, y: e.y, vx: 0, vy: 26, r: 18, life: 9, phase: 0,
    });
  }
  return gained;
}

export function resolveCollisions(state) {
  const p = state.player;
  // Player bullets vs enemies.
  for (const b of [...state.bullets]) {
    for (const e of [...state.enemies]) {
      const rr = b.r + e.radius;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        state.bullets = state.bullets.filter((o) => o !== b);
        e.hp -= b.dmg;
        e.hitFlash = 0.09;
        addParticles(state, b.x, b.y, '#ffd94d', 4, 130);
        if (e.hp <= 0) killEnemy(state, e);
        break;
      }
    }
  }
  // Enemy bullets vs player.
  for (const b of [...state.ebullets]) {
    const rr = b.r + p.radius - 4;
    if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
      state.ebullets = state.ebullets.filter((o) => o !== b);
      hurtPlayer(state, 'Tembakan Roh');
      break;
    }
  }
  // Enemies touching the player.
  for (const e of [...state.enemies]) {
    const rr = e.radius + p.radius - 4;
    const d2 = dist2(e.x, e.y, p.x, p.y);
    if (d2 < rr * rr) {
      hurtPlayer(state, `Ditabrak ${e.name}`);
      // Knock the enemy back so one touch is one hit, not a blender.
      const d = Math.sqrt(d2) || 1;
      e.x += ((e.x - p.x) / d) * 30;
      e.y += ((e.y - p.y) / d) * 30;
      break;
    }
    // Near miss: a spirit screams past close enough to feel, no touch.
    if (!e.nearMissed && d2 < NEAR_MISS_DIST * NEAR_MISS_DIST && d2 >= rr * rr) {
      const closing = (e.x - p.x) * e.vx + (e.y - p.y) * e.vy;
      if (closing < 0) {
        e.nearMissed = true;
        state.nearMisses += 1;
        addScore(state, NEAR_MISS_SCORE, p.x, p.y - 44, 'NEAR MISS');
        floatText(state, p.x, p.y - 62, 'NEAR MISS!', '#2fd4c4', 16);
      }
    }
    if (d2 > (NEAR_MISS_DIST + 90) * (NEAR_MISS_DIST + 90)) e.nearMissed = false;
  }
  // Pickups vs player.
  for (const pk of [...state.pickups]) {
    const rr = pk.r + p.radius;
    if (dist2(pk.x, pk.y, p.x, p.y) < rr * rr) {
      state.pickups = state.pickups.filter((o) => o !== pk);
      if (pk.kind === 'double') {
        state.doubleTimer = PICKUP_DOUBLE_TIME;
        floatText(state, p.x, p.y - 40, 'SKOR GANDA x2 — 10 dtk!', '#ffd94d', 20);
        addScore(state, 50, p.x, p.y - 60, '');
        // The price of greed: the gunungan's glow summons extra spirits.
        for (let i = 0; i < PICKUP_SPAWN_EXTRA; i++) {
          const pt = edgePoint(state, i % 2 === 0 ? 'left' : 'right');
          spawnEnemyFn(state, 'roh', pt.x, pt.y, {});
        }
        burst(state, p.x, p.y, '#ffd94d', 18);
      } else {
        state.lives = Math.min(state.maxLives, state.lives + 1);
        floatText(state, p.x, p.y - 40, '+1 NYAWA', '#ff7a9e', 20);
        burst(state, p.x, p.y, '#ff7a9e', 16);
      }
    }
  }
}

export function updatePickups(state, dt) {
  for (const pk of state.pickups) {
    pk.phase += dt;
    pk.y += pk.vy * dt;
    pk.life -= dt;
    if (pk.y > ARENA.y + ARENA.h - pk.r) { pk.y = ARENA.y + ARENA.h - pk.r; pk.vy = 0; }
  }
  state.pickups = state.pickups.filter((pk) => pk.life > 0);
}

// A hit on the player: lose a life, reset the combo, flash, shake.
// Death names its cause so the game-over screen can say why.
export function hurtPlayer(state, cause) {
  const p = state.player;
  if (p.iframes > 0 || state.screen !== 'play') return;
  state.lives -= 1;
  p.iframes = PLAYER.hurtIFrames;
  resetCombo(state);
  state.hitstop = Math.max(state.hitstop, 0.12);
  addShake(state, 12);
  state.flash = 0.28;
  state.flashColor = '#e63b2e';
  burst(state, p.x, p.y, '#e63b2e', 26);
  floatText(state, p.x, p.y - 40, cause, '#ff7a5c', 20);
  if (state.lives <= 0) {
    state.lives = 0;
    state.deathCause = cause;
    state.screen = 'over';
    state.over = true;
    state.hitstop = 0.3;
    addShake(state, 16);
    burst(state, p.x, p.y, '#f2b705', 40);
  }
}
