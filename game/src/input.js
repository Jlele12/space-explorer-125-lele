// Keyboard and mouse: the keys a survey uses, mapped to intents. The loop polls direction()
// and takeActions() every frame; the canvas also swallows default scroll keys during play.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_LOG = 8;
export const ACTION_MAP = 16;

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'confirm',
  Enter: 'confirm',
  Escape: 'pause',
  KeyP: 'pause',
  KeyE: 'scan',
  KeyJ: 'log',
  KeyM: 'map',
};

export function createInput(canvas) {
  const down = new Set();
  const pressed = [];

  function keydown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!down.has(action)) pressed.push(action);
    down.add(action);
  }
  function keyup(event) {
    const action = KEYMAP[event.code];
    if (action) down.delete(action);
  }
  function blur() {
    down.clear();
  }
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', blur);
  canvas.addEventListener('mousedown', () => pressed.push('confirm'));

  return {
    /** Thrust intent as an {x, y} unit-ish vector in screen space. */
    direction() {
      return {
        x: (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0),
        y: (down.has('down') ? 1 : 0) - (down.has('up') ? 1 : 0),
      };
    },
    /** True while the scan key (E) is held: the scanner runs on holds, not presses. */
    takeScanHeld() {
      return down.has('scan');
    },
    /** One-shot actions since the last poll, as a bitmask of ACTION_* flags. */
    takeActions() {
      let mask = 0;
      while (pressed.length > 0) {
        const action = pressed.shift();
        if (action === 'confirm') mask |= ACTION_CONFIRM;
        else if (action === 'pause') mask |= ACTION_PAUSE;
        else if (action === 'scan') mask |= ACTION_SCAN;
        else if (action === 'log') mask |= ACTION_LOG;
        else if (action === 'map') mask |= ACTION_MAP;
      }
      return mask;
    },
  };
}
