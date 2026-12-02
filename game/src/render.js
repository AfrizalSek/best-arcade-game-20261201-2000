// render.js — draws the kelir screen: arena, puppets, bullets, pickups.
// One job: paint the current state. No rules, no input here.

import { ARENA, COLORS, VIEW_H, VIEW_W } from './config.js';
import { drawParticles, drawTexts } from './effects.js';

// A shadow-puppet silhouette: dark body, gold rim on the lit side, one
// glowing eye. Each kind gets its own horns/wings/tail so the threat
// reads at a glance on a small contact sheet.
function puppet(ctx, x, y, r, color, kind, aim, phase, flash) {
  ctx.save();
  ctx.translate(x, y);
  const body = flash > 0 ? '#ffffff' : '#0a0612';
  ctx.fillStyle = body;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (kind === 'roh') {
    // Wisp: round head, trailing tail, two small horns.
    ctx.arc(0, -r * 0.25, r * 0.62, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.4, r * 0.1);
    ctx.quadraticCurveTo(-r * 0.9, r * 0.9, -r * 0.25, r * 1.05);
    ctx.quadraticCurveTo(0, r * 0.7, r * 0.25, r * 1.05);
    ctx.quadraticCurveTo(r * 0.9, r * 0.9, r * 0.4, r * 0.1);
    ctx.moveTo(-r * 0.45, -r * 0.6);
    ctx.lineTo(-r * 0.75, -r * 1.05);
    ctx.moveTo(r * 0.45, -r * 0.6);
    ctx.lineTo(r * 0.75, -r * 1.05);
  } else if (kind === 'capung') {
    // Firefly: slim body, big beating wings.
    const flap = Math.sin(phase * 14) * 0.5;
    ctx.ellipse(0, -r * 0.5, r * 0.85, r * 0.5, -0.5 - flap * 0.4, 0, Math.PI * 2);
    ctx.ellipse(0, -r * 0.5, r * 0.85, r * 0.5, 0.5 + flap * 0.4, 0, Math.PI * 2);
    ctx.ellipse(0, 0, r * 0.42, r * 0.95, 0, 0, Math.PI * 2);
  } else if (kind === 'buto') {
    // Ogre: wide jaw, tusks, heavy shoulders.
    ctx.arc(0, -r * 0.3, r * 0.72, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.55, r * 0.5);
    ctx.quadraticCurveTo(-r * 1.05, r * 0.4, -r * 0.8, r * 0.95);
    ctx.quadraticCurveTo(0, r * 1.15, r * 0.8, r * 0.95);
    ctx.quadraticCurveTo(r * 1.05, r * 0.4, r * 0.55, r * 0.5);
    ctx.moveTo(-r * 0.35, -r * 0.05);
    ctx.lineTo(-r * 0.55, r * 0.25);
    ctx.moveTo(r * 0.35, -r * 0.05);
    ctx.lineTo(r * 0.55, r * 0.25);
  } else if (kind === 'leak') {
    // Flying head: round skull, long hair, fangs.
    ctx.arc(0, -r * 0.15, r * 0.66, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.5, r * 0.2);
    ctx.quadraticCurveTo(-r * 0.7, r * 1.1, -r * 0.2, r * 1.0);
    ctx.quadraticCurveTo(0, r * 0.7, r * 0.2, r * 1.0);
    ctx.quadraticCurveTo(r * 0.7, r * 1.1, r * 0.5, r * 0.2);
    ctx.moveTo(-r * 0.3, -r * 0.55);
    ctx.lineTo(-r * 0.6, -r * 1.0);
    ctx.moveTo(r * 0.3, -r * 0.55);
    ctx.lineTo(r * 0.6, -r * 1.0);
  } else if (kind === 'boss') {
    // Mini-boss: crowned giant with a wide jaw and shoulder horns.
    ctx.arc(0, -r * 0.35, r * 0.62, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.5, -r * 0.8);
    ctx.lineTo(-r * 0.85, -r * 1.15);
    ctx.lineTo(-r * 0.3, -r * 0.95);
    ctx.moveTo(r * 0.5, -r * 0.8);
    ctx.lineTo(r * 0.85, -r * 1.15);
    ctx.lineTo(r * 0.3, -r * 0.95);
    ctx.moveTo(-r * 0.55, r * 0.45);
    ctx.quadraticCurveTo(-r * 1.05, r * 0.5, -r * 0.75, r * 0.95);
    ctx.quadraticCurveTo(0, r * 1.15, r * 0.75, r * 0.95);
    ctx.quadraticCurveTo(r * 1.05, r * 0.5, r * 0.55, r * 0.45);
    ctx.moveTo(-r * 0.35, r * 0.05);
    ctx.lineTo(-r * 0.5, r * 0.35);
    ctx.moveTo(r * 0.35, r * 0.05);
    ctx.lineTo(r * 0.5, r * 0.35);
  } else { // elit
    ctx.arc(0, -r * 0.25, r * 0.62, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.45, -r * 0.6);
    ctx.lineTo(-r * 0.8, -r * 1.1);
    ctx.moveTo(r * 0.45, -r * 0.6);
    ctx.lineTo(r * 0.8, -r * 1.1);
    ctx.moveTo(-r * 0.5, r * 0.1);
    ctx.quadraticCurveTo(-r * 1.0, r * 0.8, -r * 0.3, r * 1.05);
    ctx.quadraticCurveTo(0, r * 0.7, r * 0.3, r * 1.05);
    ctx.quadraticCurveTo(r * 1.0, r * 0.8, r * 0.5, r * 0.1);
  }
  ctx.fill();
  ctx.stroke();
  // Gold rim arc on the side facing the player (lit edge of the puppet).
  ctx.strokeStyle = COLORS.goldSoft;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -r * 0.2, r * 0.72, aim - 0.9, aim + 0.9);
  ctx.stroke();
  // One glowing eye.
  const ex = Math.cos(aim) * r * 0.22;
  const ey = -r * 0.25 + Math.sin(aim) * r * 0.22;
  ctx.fillStyle = flash > 0 ? '#ffffff' : color;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.max(2.5, r * 0.11), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bg);
  g.addColorStop(0.55, COLORS.bg2);
  g.addColorStop(1, '#0a0714');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Golden moon over the kelir screen.
  const mx = VIEW_W - 190, my = 62;
  const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  mg.addColorStop(0, 'rgba(242,183,5,0.5)');
  mg.addColorStop(1, 'rgba(242,183,5,0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(13,10,22,0.35)';
  ctx.beginPath(); ctx.arc(mx - 12, my - 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 10, my + 10, 5, 0, Math.PI * 2); ctx.fill();

  // Gunungan (mountain-tree) silhouette framing the arena's left edge.
  ctx.fillStyle = '#120c22';
  ctx.beginPath();
  ctx.moveTo(ARENA.x - 36, ARENA.y + ARENA.h);
  ctx.quadraticCurveTo(ARENA.x + 30, ARENA.y + ARENA.h * 0.5, ARENA.x + 8, ARENA.y - 6);
  ctx.quadraticCurveTo(ARENA.x + 90, ARENA.y + ARENA.h * 0.45, ARENA.x + 44, ARENA.y + ARENA.h);
  ctx.closePath();
  ctx.fill();

  // Arena floor: woven-mat bands + gold frame.
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.strokeStyle = 'rgba(242,183,5,0.12)';
  ctx.lineWidth = 1;
  for (let y = ARENA.y + 42; y < ARENA.y + ARENA.h; y += 42) {
    ctx.beginPath(); ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); ctx.stroke();
  }
  for (let x = ARENA.x + 60; x < ARENA.x + ARENA.w; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); ctx.stroke();
  }
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.strokeStyle = 'rgba(242,183,5,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ARENA.x + 6, ARENA.y + 6, ARENA.w - 12, ARENA.h - 12);

  // Faint drifting embers for depth.
  ctx.fillStyle = 'rgba(242,183,5,0.16)';
  for (let i = 0; i < 14; i++) {
    const ex = ARENA.x + ((i * 173 + state.time * 12) % ARENA.w);
    const ey = ARENA.y + ((i * 97 + state.time * 7) % ARENA.h);
    ctx.beginPath(); ctx.arc(ex, ey, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (!p) return;
  if (p.iframes > 0 && Math.floor(state.time * 14) % 2 === 0 && p.dashTimer <= 0) {
    // Hurt i-frames blink the puppet so the player sees the safe window.
    return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  // Dash trail.
  if (p.dashTimer > 0) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#2fd4c4';
    ctx.beginPath(); ctx.arc(-p.dashDirX * 26, -p.dashDirY * 26, p.radius * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(state.time * 2) * 1.5;
  ctx.translate(0, bob * 0.4);
  // Body: tall puppet with a pointed crown, bow arm toward the aim.
  ctx.fillStyle = '#0a0612';
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -p.radius * 1.35);
  ctx.lineTo(p.radius * 0.55, -p.radius * 0.5);
  ctx.lineTo(p.radius * 0.8, p.radius * 0.7);
  ctx.lineTo(-p.radius * 0.8, p.radius * 0.7);
  ctx.lineTo(-p.radius * 0.55, -p.radius * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crown spike.
  ctx.beginPath();
  ctx.moveTo(-5, -p.radius * 1.1);
  ctx.lineTo(0, -p.radius * 1.75);
  ctx.lineTo(5, -p.radius * 1.1);
  ctx.closePath();
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  // Bow: an arc in the aim direction, string toward the puppet.
  ctx.save();
  ctx.rotate(p.aim);
  ctx.strokeStyle = COLORS.goldSoft;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.radius * 0.7, 0, 16, -1.1, 1.1);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245,234,208,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.radius * 0.7 + Math.cos(-1.1) * 16, Math.sin(-1.1) * 16);
  ctx.lineTo(p.radius * 0.7 + Math.cos(1.1) * 16, Math.sin(1.1) * 16);
  ctx.stroke();
  // Muzzle flash.
  if (p.muzzle > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(p.radius + 16, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Eye.
  ctx.fillStyle = COLORS.goldSoft;
  ctx.beginPath();
  ctx.arc(Math.cos(p.aim) * 4, -4 + Math.sin(p.aim) * 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dash cooldown ring under the player.
  if (p.dashCooldown > 0) {
    const frac = 1 - p.dashCooldown / 1.1;
    ctx.strokeStyle = 'rgba(47,212,196,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + p.radius + 10, 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, state, e) {
  const p = state.player;
  const aim = Math.atan2(p.y - e.y, p.x - e.x);
  // Spawn telegraph: a pulsing portal ring at the entry point.
  // (Enemies proper are drawn after their telegraph expires in updateSpawns.)
  puppet(ctx, e.x, e.y, e.radius, e.color, e.boss ? 'boss' : e.type, aim, e.phase, e.hitFlash);
  if (e.elite && !e.boss) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ELITE', e.x, e.y - e.radius - 12);
  }
  if (e.maxHp > 1) {
    const w = e.radius * 2;
    const frac = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(10,6,18,0.8)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w, 5);
    ctx.fillStyle = e.boss ? '#ff2e63' : COLORS.gold;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w * frac, 5);
  }
  if (e.boss) {
    ctx.fillStyle = '#ff2e63';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.name.toUpperCase(), e.x, e.y - e.radius - 20);
  }
}

function drawSpawnTelegraphs(ctx, state) {
  for (const q of state.spawnQueue) {
    if (q.delay > state.spawnTimer || q.telegraph <= 0) continue;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 16);
    ctx.strokeStyle = `rgba(230,59,46,${0.5 + pulse * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(q.x, q.y, 16 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(230,59,46,${0.25 + pulse * 0.2})`;
    ctx.beginPath();
    ctx.arc(q.x, q.y, 8 + pulse * 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPickups(ctx, state) {
  for (const pk of state.pickups) {
    const blink = pk.life < 2 ? (Math.floor(state.time * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(pk.x, pk.y + Math.sin(pk.phase * 3) * 3);
    if (pk.kind === 'double') {
      // Golden gunungan: a small mountain-tree medallion, double score.
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      g.addColorStop(0, 'rgba(255,217,77,0.55)');
      g.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(12, 2, 8, 12);
      ctx.quadraticCurveTo(0, 16, -8, 12);
      ctx.quadraticCurveTo(-12, 2, 0, -16);
      ctx.fill();
      ctx.fillStyle = '#0a0612';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('x2', 0, 5);
      ctx.fillStyle = COLORS.goldSoft;
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillText('SKOR GANDA', 0, -26);
    } else {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      g.addColorStop(0, 'rgba(255,122,158,0.55)');
      g.addColorStop(1, 'rgba(255,122,158,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a9e';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-14, -2, -8, -14, 0, -6);
      ctx.bezierCurveTo(8, -14, 14, -2, 0, 12);
      ctx.fill();
      ctx.fillStyle = '#ff7a9e';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('+1 NYAWA', 0, -24);
    }
    ctx.restore();
  }
}

export function drawGame(ctx, state) {
  ctx.save();
  if (state.shakeX || state.shakeY) ctx.translate(state.shakeX, state.shakeY);
  drawBackground(ctx, state);
  drawSpawnTelegraphs(ctx, state);
  drawPickups(ctx, state);
  for (const e of state.enemies) drawEnemy(ctx, state, e);
  drawPlayer(ctx, state);
  // Player bullets: gold sun darts.
  for (const b of state.bullets) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,183,5,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Enemy bullets: violet orbs.
  for (const b of state.ebullets) {
    ctx.fillStyle = b.color || '#9b5cff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawParticles(ctx, state);
  drawTexts(ctx, state);
  ctx.restore();

  // Hit flash washes the screen on player damage.
  if (state.flash > 0) {
    ctx.globalAlpha = Math.min(0.45, state.flash * 1.4);
    ctx.fillStyle = state.flashColor;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
  // Boss warning vignette.
  if (state.bossWarn > 0) {
    const a = 0.25 + 0.15 * Math.sin(state.time * 10);
    ctx.strokeStyle = `rgba(255,46,99,${a})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, VIEW_W - 10, VIEW_H - 10);
  }
}
