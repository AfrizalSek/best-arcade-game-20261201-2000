// effects.js — particles, floating text, screen shake, hitstop helpers.
// One job: juice. Nothing here decides game rules.

export function addParticles(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = (speed || 160) * (0.4 + state.rng() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.35 + state.rng() * 0.4, max: 0.75,
      size: 2 + state.rng() * 5, color, shape: 'dot',
    });
  }
}

export function burst(state, x, y, color, n) {
  addParticles(state, x, y, color, n, 240);
  for (let i = 0; i < Math.floor(n / 3); i++) {
    const a = state.rng() * Math.PI * 2;
    state.particles.push({
      x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90,
      life: 0.6, max: 0.6, size: 9 + state.rng() * 6,
      color: '#ffd94d', shape: 'shard', rot: state.rng() * Math.PI, vr: (state.rng() - 0.5) * 12,
    });
  }
}

export function floatText(state, x, y, text, color, size) {
  state.texts.push({ x, y, vy: -52, life: 1.0, max: 1.0, text, color, size: size || 16 });
}

export function addShake(state, amount) {
  state.shake = Math.min(18, state.shake + amount);
}

export function updateEffects(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
    pt.life -= dt;
    if (pt.rot !== undefined) pt.rot += pt.vr * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const t of state.texts) {
    t.y += t.vy * dt;
    t.life -= dt;
  }
  state.texts = state.texts.filter((t) => t.life > 0);
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 42);
    state.shakeX = (state.rng() - 0.5) * state.shake;
    state.shakeY = (state.rng() - 0.5) * state.shake;
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
  }
  if (state.flash > 0) state.flash -= dt;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.bossWarn > 0) state.bossWarn -= dt;
}

export function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    if (pt.shape === 'shard') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot || 0);
      ctx.fillRect(-pt.size / 2, -pt.size / 6, pt.size, pt.size / 3);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawTexts(ctx, state) {
  for (const t of state.texts) {
    const a = Math.max(0, Math.min(1, (t.life / t.max) * 1.6));
    ctx.globalAlpha = a;
    ctx.font = `bold ${t.size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,6,18,0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
