// input.js — keyboard + mouse + touch, in arena coordinates.
// One job: read devices, expose state. No game logic here.

import { ARENA, VIEW_H, VIEW_W } from './config.js';

// Touch controls (arena coordinates, 1280x720). Drawn by hud.js drawTouch.
// Joystick is floating: it starts wherever the left-half thumb lands.
// Aim + fire is the right half; DASH and pause are fixed buttons.
export const TOUCH_UI = {
  dash: { x: 1176, y: 600, r: 54 },
  pause: { x: 1030, y: 620, r: 26 },
  joyRadius: 64,
  joyDead: 0.22,
  joyHint: { x: 150, y: 580, r: 64 },
};

const IS_TOUCH = ('ontouchstart' in window)
  || navigator.maxTouchPoints > 0
  || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: VIEW_W / 2, y: VIEW_H / 2, down: false },
    consumeDash: false,
    paused: false,
    muted: false,
    pressed: new Set(),
    touch: IS_TOUCH,
    // Virtual joystick: unit-ish direction vector, {x:0,y:0} at rest.
    // player.js adds it to the same movement vector the keys build.
    joy: { x: 0, y: 0 },
    joyBase: null, // {x, y} arena origin of the active joystick, else null
    joyId: null,
    aimId: null,
  };

  // Map client pixels to arena coordinates. The canvas is letterboxed
  // (object-fit: contain) on non-16:9 screens, so the content rect is
  // smaller than the element rect — account for it. On a 16:9 viewport
  // this is exactly the old mapping.
  function toArena(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
    const cw = VIEW_W * scale, ch = VIEW_H * scale;
    const ox = rect.left + (rect.width - cw) / 2;
    const oy = rect.top + (rect.height - ch) / 2;
    return {
      x: ((clientX - ox) / cw) * VIEW_W,
      y: ((clientY - oy) / ch) * VIEW_H,
    };
  }

  function inCircle(p, c) {
    const dx = p.x - c.x, dy = p.y - c.y;
    return dx * dx + dy * dy <= c.r * c.r;
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    input.keys.add(ev.code);
    input.pressed.add(ev.code);
    if (ev.code === 'Space') {
      input.consumeDash = true;
      ev.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code)) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => {
    input.keys.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
    input.joyId = null;
    input.aimId = null;
    input.joyBase = null;
    input.joy = { x: 0, y: 0 };
  });

  canvas.addEventListener('mousemove', (ev) => {
    const p = toArena(ev.clientX, ev.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (ev) => {
    const p = toArena(ev.clientX, ev.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.pressed.add('Mouse');
    ev.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  if (IS_TOUCH) {
    // preventDefault (passive: false) suppresses the compatibility mouse
    // events a touch would otherwise synthesize — otherwise a left-half
    // joystick touch would also hold mouse.down and fire the bow.
    canvas.addEventListener('touchstart', (ev) => {
      ev.preventDefault();
      for (const t of ev.changedTouches) {
        const p = toArena(t.clientX, t.clientY);
        if (inCircle(p, TOUCH_UI.pause)) {
          input.pressed.add('KeyP');
        } else if (inCircle(p, TOUCH_UI.dash)) {
          input.consumeDash = true;
        } else if (p.x < VIEW_W / 2 && input.joyId === null) {
          input.joyId = t.identifier;
          input.joyBase = p;
          input.joy = { x: 0, y: 0 };
        } else if (input.aimId === null) {
          // Right half: aim at the touch point, fire while held — the
          // same mouse.x/y + mouse.down path player.js already reads.
          input.aimId = t.identifier;
          input.mouse.x = p.x;
          input.mouse.y = p.y;
          input.mouse.down = true;
        }
        // Any tap also counts as a click: title / game-over screens
        // start on it (main.js listens for wasPressed 'Mouse').
        input.pressed.add('Mouse');
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', (ev) => {
      ev.preventDefault();
      for (const t of ev.changedTouches) {
        if (t.identifier === input.joyId && input.joyBase) {
          const p = toArena(t.clientX, t.clientY);
          let dx = p.x - input.joyBase.x, dy = p.y - input.joyBase.y;
          const d = Math.hypot(dx, dy);
          const max = TOUCH_UI.joyRadius;
          if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
          const mag = Math.hypot(dx, dy) / max;
          input.joy = mag < TOUCH_UI.joyDead
            ? { x: 0, y: 0 }
            : { x: dx / max, y: dy / max };
        } else if (t.identifier === input.aimId) {
          const p = toArena(t.clientX, t.clientY);
          input.mouse.x = p.x;
          input.mouse.y = p.y;
        }
      }
    }, { passive: false });
    const endTouch = (ev) => {
      ev.preventDefault();
      for (const t of ev.changedTouches) {
        if (t.identifier === input.joyId) {
          input.joyId = null;
          input.joyBase = null;
          input.joy = { x: 0, y: 0 };
        } else if (t.identifier === input.aimId) {
          input.aimId = null;
          input.mouse.down = false;
        }
      }
    };
    canvas.addEventListener('touchend', endTouch, { passive: false });
    canvas.addEventListener('touchcancel', endTouch, { passive: false });
  }

  return input;
}

// Edge-triggered keys: true once per press, cleared every frame by main.
export function wasPressed(input, code) {
  return input.pressed.has(code);
}

export function endFrame(input) {
  input.pressed.clear();
  input.consumeDash = false;
}
