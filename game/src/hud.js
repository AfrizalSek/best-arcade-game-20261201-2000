// hud.js — score, wave, lives, banners, and the title / pause / game-over
// screens. One job: everything drawn on top of the game, in screen space.

import { ARENA, COLORS, PLAYER, VIEW_H, VIEW_W, fmtScore } from './config.js';
import { TOUCH_UI } from './input.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,6,18,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(242,183,5,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
}

function title(ctx, text, x, y, size, color) {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(10,6,18,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || COLORS.bone;
  ctx.fillText(text, x, y);
}

export function drawHUD(ctx, state, input) {
  const touch = !!(input && input.touch);
  const p = state.player;
  // Top bar: score left, wave centre, lives right — all in one glance.
  ctx.fillStyle = 'rgba(10,6,18,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.strokeStyle = 'rgba(242,183,5,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(VIEW_W, 64); ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SKOR', 24, 18);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = COLORS.bone;
  ctx.fillText(fmtScore(state.displayScore), 24, 44);

  // Combo multiplier under the score.
  if (state.mult > 1 || state.combo > 0) {
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = state.mult > 1 ? COLORS.goldSoft : COLORS.dim;
    ctx.fillText(`COMBO x${state.mult}  (${state.combo})`, 24, 78);
    const frac = state.comboTimer / 3.0;
    ctx.fillStyle = 'rgba(10,6,18,0.8)';
    ctx.fillRect(24, 88, 120, 6);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(24, 88, 120 * Math.max(0, frac), 6);
  }
  // Double-score timer.
  if (state.doubleTimer > 0) {
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = COLORS.goldSoft;
    ctx.textAlign = 'left';
    ctx.fillText(`SKOR GANDA x2 — ${Math.ceil(state.doubleTimer)} dtk`, 24, 108);
  }

  // Wave, dead centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE', VIEW_W / 2, 18);
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillStyle = COLORS.bone;
  ctx.fillText(String(Math.max(1, state.wave)), VIEW_W / 2, 44);
  const remaining = state.enemies.length + state.spawnQueue.length;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(remaining > 0 ? `${remaining} roh tersisa` : '—', VIEW_W / 2, 78);

  // Lives, top right, as gold pips.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('NYAWA', VIEW_W - 24, 18);
  for (let i = 0; i < state.maxLives; i++) {
    const x = VIEW_W - 36 - i * 34;
    const y = 44;
    ctx.fillStyle = i < state.lives ? COLORS.gold : 'rgba(141,132,168,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y - 11);
    ctx.lineTo(x + 10, y + 8);
    ctx.lineTo(x - 10, y + 8);
    ctx.closePath();
    ctx.fill();
  }

  // Dash readiness, bottom left.
  if (p) {
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = p.dashCooldown <= 0 ? '#2fd4c4' : COLORS.dim;
    ctx.fillText(p.dashCooldown <= 0 ? (touch ? 'DASH SIAP' : 'DASH SIAP [Space]') : 'DASH …', 24, VIEW_H - 18);
  }
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(touch
    ? 'Joystick kiri gerak · Sentuh kanan aim+tembak · DASH · Jeda'
    : 'WASD gerak · Mouse aim · Klik tembak · P jeda · M suara', VIEW_W - 24, VIEW_H - 18);

  // Wave banner across the middle.
  if (state.bannerTimer > 0 && state.banner) {
    const a = Math.min(1, state.bannerTimer * 2);
    ctx.globalAlpha = a;
    title(ctx, state.banner, VIEW_W / 2, 150, 34, COLORS.goldSoft);
    ctx.globalAlpha = 1;
  }
}

// Touch controls, drawn only on touch devices (main.js gates the call
// on input.touch, so desktop and staged screenshots never see them).
export function drawTouch(ctx, input, state) {
  if (!input.touch) return;
  const p = state.player;

  // Virtual joystick: active base + knob where the thumb is, or a faint
  // hint circle bottom-left so a new player knows where to put a thumb.
  const hint = TOUCH_UI.joyHint;
  if (input.joyBase) {
    const kx = input.joyBase.x + input.joy.x * 44;
    const ky = input.joyBase.y + input.joy.y * 44;
    ctx.fillStyle = 'rgba(242,183,5,0.14)';
    ctx.beginPath(); ctx.arc(input.joyBase.x, input.joyBase.y, TOUCH_UI.joyRadius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(242,183,5,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(input.joyBase.x, input.joyBase.y, TOUCH_UI.joyRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(242,183,5,0.55)';
    ctx.beginPath(); ctx.arc(kx, ky, 26, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(242,183,5,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hint.x, hint.y, hint.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(242,183,5,0.4)';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GERAK', hint.x, hint.y);
  }

  // DASH button (bottom right), bright when ready, dim while cooling down.
  const d = TOUCH_UI.dash;
  const ready = !p || p.dashCooldown <= 0;
  ctx.fillStyle = ready ? 'rgba(47,212,196,0.32)' : 'rgba(141,132,168,0.22)';
  ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ready ? '#2fd4c4' : 'rgba(141,132,168,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ready ? '#2fd4c4' : '#8d84a8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DASH', d.x, d.y);

  // Pause button (small, left of DASH).
  const pb = TOUCH_UI.pause;
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.beginPath(); ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(245,234,208,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pb.x, pb.y, pb.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f5ead0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('II', pb.x, pb.y + 1);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  title(ctx, 'WAYANG ARCADE', VIEW_W / 2, 168, 64, COLORS.goldSoft);
  title(ctx, '— Bayang Pemburu —', VIEW_W / 2, 222, 26, COLORS.bone);
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.bone;
  ctx.fillText('Arena tetap. Satu layar. Gelombang roh datang berpola —', VIEW_W / 2, 292);
  ctx.fillText('tembak mereka, jangan sampai tersentuh.', VIEW_W / 2, 320);
  ctx.fillStyle = COLORS.goldSoft;
  ctx.fillText('Bonus NEAR MISS kalau roh meleset tipis di sampingmu.', VIEW_W / 2, 356);
  ctx.fillText('Gunungan emas = SKOR GANDA x2 — tapi memanggil roh ekstra.', VIEW_W / 2, 384);
  ctx.fillStyle = COLORS.bone;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('WASD / Panah gerak  ·  Mouse aim  ·  Klik tembak  ·  Space dash', VIEW_W / 2, 436);
  ctx.fillText('Combo naik tiap bunuh, reset kalau kena hit. 3 nyawa.', VIEW_W / 2, 466);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) title(ctx, 'KLIK / TEKAN ENTER UNTUK MAIN', VIEW_W / 2, 540, 26, COLORS.goldSoft);
  if (state.best > 0) {
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`SKOR TERBAIK: ${fmtScore(state.best)}`, VIEW_W / 2, 592);
  }
}

export function drawPaused(ctx, state, input) {
  ctx.fillStyle = 'rgba(10,6,18,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  title(ctx, 'JEDA', VIEW_W / 2, VIEW_H / 2 - 30, 56, COLORS.goldSoft);
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.bone;
  ctx.fillText(input && input.touch ? 'Ketuk di mana saja untuk lanjut' : 'Tekan P untuk lanjut · M untuk suara', VIEW_W / 2, VIEW_H / 2 + 30);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,18,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640, h = 400;
  const x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  title(ctx, 'GAME OVER', VIEW_W / 2, y + 62, 52, COLORS.crimson);
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a5c';
  ctx.fillText(state.deathCause || 'Roh menelan bayangmu', VIEW_W / 2, y + 112);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SKOR AKHIR', VIEW_W / 2, y + 158);
  ctx.fillStyle = COLORS.bone;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(fmtScore(state.score), VIEW_W / 2, y + 200);
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = state.score >= state.best && state.score > 0 ? COLORS.goldSoft : COLORS.dim;
  ctx.fillText(`SKOR TERBAIK: ${fmtScore(Math.max(state.best, state.score))}`, VIEW_W / 2, y + 244);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`Wave ${Math.max(1, state.wave)}  ·  ${state.kills} roh dibasmi  ·  ${state.nearMisses} near miss`, VIEW_W / 2, y + 282);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = COLORS.goldSoft;
    ctx.fillText('SPACE / KLIK UNTUK MAIN LAGI', VIEW_W / 2, y + 336);
  }
}
