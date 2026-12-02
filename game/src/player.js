// player.js — the hero puppet: move, aim, shoot, dash.
// One job: player state and its update. Combat resolves hits elsewhere.

import { ARENA, PLAYER, clamp } from './config.js';
import { clampToArena } from './world.js';

export function createPlayer() {
  return {
    x: ARENA.x + ARENA.w / 2,
    y: ARENA.y + ARENA.h / 2 + 120,
    vx: 0,
    vy: 0,
    aim: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    iframes: 0,
    moving: false,
    walkPhase: 0,
    muzzle: 0,
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
}

// Move with WASD/arrows, aim at the mouse, fire while held, dash on Space.
// Returns nothing; bullets and dash effects are written onto state.
export function updatePlayer(state, input, dt) {
  const p = state.player;
  if (!p) return;
  const k = input.keys;

  let mx = 0, my = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
  // Touch joystick adds to the same movement vector (direction only —
  // speed, accel, friction and dash are unchanged).
  mx += input.joy.x || 0;
  my += input.joy.y || 0;
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  p.moving = mx !== 0 || my !== 0;

  // Aim follows the mouse in arena coordinates.
  const aimDx = input.mouse.x - p.x;
  const aimDy = input.mouse.y - p.y;
  if (Math.hypot(aimDx, aimDy) > 4) p.aim = Math.atan2(aimDy, aimDx);

  // Dash: burst of speed with i-frames, then a cooldown.
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.iframes > 0) p.iframes -= dt;
  if (input.consumeDash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.iframes = Math.max(p.iframes, PLAYER.dashIFrames);
    if (p.moving) { p.dashDirX = mx; p.dashDirY = my; }
    else { p.dashDirX = Math.cos(p.aim); p.dashDirY = Math.sin(p.aim); }
    state.texts.push({ x: p.x, y: p.y - 34, vy: -30, life: 0.5, max: 0.5, text: 'DASH!', color: '#2fd4c4', size: 15 });
  }

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDirX * PLAYER.dashSpeed;
    p.vy = p.dashDirY * PLAYER.dashSpeed;
    if (state.rng() < 0.7) {
      state.particles.push({
        x: p.x, y: p.y, vx: -p.dashDirX * 60, vy: -p.dashDirY * 60,
        life: 0.3, max: 0.3, size: 7, color: '#2fd4c4', shape: 'dot',
      });
    }
  } else {
    const tx = mx * PLAYER.speed, ty = my * PLAYER.speed;
    const rate = p.moving ? PLAYER.accel : PLAYER.friction;
    p.vx += clamp(tx - p.vx, -rate * dt, rate * dt);
    p.vy += clamp(ty - p.vy, -rate * dt, rate * dt);
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const c = clampToArena(p.x, p.y, p.radius);
  p.x = c.x; p.y = c.y;
  if (p.moving) p.walkPhase += dt * 11;
  if (p.muzzle > 0) p.muzzle -= dt;

  // Fire while the mouse button is held.
  p.fireTimer -= dt;
  if (input.mouse.down && p.fireTimer <= 0 && p.dashTimer <= 0) {
    p.fireTimer = PLAYER.fireInterval;
    p.muzzle = 0.06;
    const spread = (state.rng() - 0.5) * 0.06;
    const a = p.aim + spread;
    state.bullets.push({
      x: p.x + Math.cos(a) * (p.radius + 8),
      y: p.y + Math.sin(a) * (p.radius + 8),
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      r: PLAYER.bulletRadius,
      dmg: PLAYER.bulletDamage,
      life: 1.1,
    });
    state.shotsFired += 1;
    state.particles.push({
      x: p.x + Math.cos(a) * (p.radius + 10), y: p.y + Math.sin(a) * (p.radius + 10),
      vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
      life: 0.12, max: 0.12, size: 5, color: '#ffd94d', shape: 'dot',
    });
  }
}
