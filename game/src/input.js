// Taman Embun — keyboard and pointer input. Number keys pick a tool at once;
// one-shot presses (confirm, pause, sell, mute) and clicks are queued as
// flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice.
import { TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SELL = 4;
export const ACTION_MUTE = 8;

const TOOL_KEYS = new Map(TOOLS.map((tool) => [tool.key, tool.id]));
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SELL = new Set(['KeyJ']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let actions = 0;
  let tool = 'cangkul';
  let mouse = { x: 640, y: 280 };
  let click = null;
  let hover = false;

  function trackPointer(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
    hover = true;
  }

  window.addEventListener('keydown', (event) => {
    if (TOOL_KEYS.has(event.code.replace('Digit', ''))) {
      tool = TOOL_KEYS.get(event.code.replace('Digit', ''));
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (SELL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SELL;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    }
  });
  // A key released while the tab is hidden never sends keyup: nothing held
  // here needs a keyup, so there is nothing to drop on blur.
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event);
    click = { x: mouse.x, y: mouse.y };
  });
  canvas.addEventListener('pointerleave', () => {
    hover = false;
  });

  return {
    /** The selected tool id. */
    selectedTool() {
      return tool;
    },
    selectTool(id) {
      tool = id;
    },
    mousePosition() {
      return mouse;
    },
    mouseVisible() {
      return hover;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click since the last call, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
