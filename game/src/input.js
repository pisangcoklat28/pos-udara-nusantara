// Input keyboard + mouse POS UDARA NUSANTARA.
// ←→/AD miring, ↑↓/WS naik-turun, Shift/Ctrl atau R/F gas,
// tahan mouse untuk kemudi (posisi mouse = roll/pitch), M bisu,
// Enter/Space/klik tombol untuk mulai dan mengulang.
import { BUTTON } from './render.js';
import { clamp } from './random.js';

export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { down: false, x: 640, y: 360 };
  const state = { muted: false };

  function canvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) ev.preventDefault();
    if (k === 'm' && !ev.repeat) {
      state.muted = !state.muted;
      hooks.onMute(state.muted);
    }
    if ((k === 'enter' || k === ' ') && !ev.repeat) hooks.onStart();
    keys.add(k);
    if (ev.key === 'Shift') keys.add('shift');
    if (ev.key === 'Control') keys.add('control');
  });
  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.key.toLowerCase());
    if (ev.key === 'Shift') keys.delete('shift');
    if (ev.key === 'Control') keys.delete('control');
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = canvasPos(ev);
    mouse.down = true;
    mouse.x = p.x;
    mouse.y = p.y;
    if (p.x >= BUTTON.x && p.x <= BUTTON.x + BUTTON.w && p.y >= BUTTON.y && p.y <= BUTTON.y + BUTTON.h) {
      hooks.onStart();
    }
    hooks.onGesture();
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = canvasPos(ev);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  function read() {
    let roll = 0;
    let pitch = 0;
    let throttle = 0;
    if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
    if (keys.has('arrowright') || keys.has('d')) roll += 1;
    if (keys.has('arrowup') || keys.has('w')) pitch += 1;
    if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
    if (keys.has('shift') || keys.has('r')) throttle += 1;
    if (keys.has('control') || keys.has('f')) throttle -= 1;
    if (mouse.down) {
      roll = clamp((mouse.x / canvas.width - 0.5) * 2.4, -1, 1);
      pitch = clamp((0.5 - mouse.y / canvas.height) * 2.4, -1, 1);
    }
    return { roll, pitch, throttle };
  }

  return { read, state };
}
