// input.js — keyboard and mouse for SUNGAI API. Held keys are polled by
// the game loop; discrete presses (interact, pause, mute...) are queued
// as action names main.js drains once per frame.

export const held = new Set();
const pressQueue = [];
export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

const KEY_ACTIONS = {
  KeyE: 'interact',
  Enter: 'confirm',
  Space: 'confirm',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
  Escape: 'escape',
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      held.add(event.code);
      const action = KEY_ACTIONS[event.code];
      if (action) pressQueue.push(action);
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.clicked = true;
    pressQueue.push('click');
  });
}

// Movement axis from WASD / arrows, normalised; {x:0,y:0} when idle.
export function moveAxis() {
  let x = 0;
  let y = 0;
  if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
  if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
  if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
  if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function drainPresses() {
  const drained = pressQueue.splice(0, pressQueue.length);
  const clicked = mouse.clicked;
  mouse.clicked = false;
  return { actions: drained, clicked, clickX: mouse.clickX, clickY: mouse.clickY };
}
