// Keyboard and mouse, nothing else: WASD and arrows to walk, Space or
// click to swing, number keys to pick a recipe, Q/E/R to eat and mend,
// P to pause, M to mute. The game reads this fresh every frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  // Codes tapped since the last read: a fast tap can fall between two
  // frames, so keydown queues the code and the loop drains the queue.
  const queued = [];
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    swing: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    actions: 0,
  };

  function sync() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.swing = keys.has('Space');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    queued.push(event.code);
    if (event.code === 'Space' || event.code === 'Enter') state.actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') state.actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') state.actions |= ACTION_MUTE;
    sync();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });

  function track(event) {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    state.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (event) => {
    track(event);
    state.mouseDown = true;
    state.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });

  return {
    state,
    /** Actions fired since the last read; reading clears them. */
    takeActions() {
      const a = state.actions;
      state.actions = 0;
      return a;
    },
    takeNumberKey() {
      const k = takeQueued().find((c) => /^Digit[1-7]$/.test(c));
      return k ? k.slice(5) : '';
    },
    /** Every code tapped since the last read, in order; reading drains it. */
    takeQueued() {
      return queued.splice(0, queued.length);
    },
    takeClick() {
      const c = state.clicked;
      state.clicked = false;
      return c;
    },
    /** Single keys the main loop polls: Q eat berry, E eat meal, R bandage. */
    pressed(code) {
      if (!keys.has(code)) return false;
      keys.delete(code);
      sync();
      return true;
    },
  };
}
