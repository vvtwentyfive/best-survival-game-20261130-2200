// Keyboard and mouse, gathered into plain questions the game can ask:
// which way to walk, what was pressed this frame, where the pointer is.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let actions = 0;
  const pointer = { x: 0, y: 0, down: false, clicked: false };

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    if (key === 'escape' || key === 'p') actions |= ACTION_PAUSE;
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function onPointerMove(event) {
    const pos = toCanvas(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
  }
  function onPointerDown(event) {
    const pos = toCanvas(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.clicked = true;
    actions |= ACTION_CONFIRM;
  }
  function onPointerUp() {
    pointer.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    pointer,
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      return { x, y };
    },
    wasPressed(key) {
      return pressed.has(key);
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const clicked = pointer.clicked;
      pointer.clicked = false;
      return clicked;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
