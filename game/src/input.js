// EMBER CLASH — input: one keyboard, two players, plus mouse for menus.
// Every pressed attack is held in a short buffer so a move comes out the
// moment its fighter is free, instead of being eaten by recovery frames.
'use strict';

import { BUFFER_FRAMES, DASH_TAP_FRAMES } from './config.js';

// Key maps. P1: A/D move, W jump, S block, F jab, G heavy, H special.
// P2: arrows move/jump/block, comma jab, period heavy, slash special.
export const KEYMAP = {
  p1: {
    left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
    jab: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'],
  },
  p2: {
    left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
    jab: ['Comma'], heavy: ['Period'], special: ['Slash'],
  },
};

// One player's live input: held keys, just-pressed edges, and the buffer.
export class PlayerInput {
  constructor(map) {
    this.map = map;
    this.held = new Set();
    this.pressed = new Set(); // edges, consumed by the fighter each frame
    this.buffer = []; // { action, framesLeft }
    this.lastTap = { left: -999, right: -999 };
    this.frame = 0;
    this.dashDir = 0; // set for one frame when a double-tap lands
  }

  keyDown(code) {
    if (this.held.has(code)) return;
    this.held.add(code);
    this.pressed.add(code);
    for (const action of ['jab', 'heavy', 'special', 'jump']) {
      if (this.map[action].includes(code)) {
        this.buffer.push({ action, framesLeft: BUFFER_FRAMES });
      }
    }
    if (this.map.left.includes(code)) this.tap('left');
    if (this.map.right.includes(code)) this.tap('right');
  }

  keyUp(code) {
    this.held.delete(code);
  }

  tap(dir) {
    if (this.frame - this.lastTap[dir] <= DASH_TAP_FRAMES) {
      this.dashDir = dir === 'left' ? -1 : 1;
      this.lastTap[dir] = -999;
    } else {
      this.lastTap[dir] = this.frame;
    }
  }

  isHeld(action) {
    return this.map[action].some((c) => this.held.has(c));
  }

  // Movement direction: -1 left, 0 none, +1 right.
  moveDir() {
    const l = this.isHeld('left');
    const r = this.isHeld('right');
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  // Take the oldest buffered attack that is still fresh, if any.
  takeBuffered() {
    for (let i = 0; i < this.buffer.length; i++) {
      if (this.buffer[i].framesLeft > 0) return this.buffer.splice(i, 1)[0].action;
    }
    return null;
  }

  endFrame() {
    this.frame++;
    this.pressed.clear();
    this.dashDir = 0;
    for (const b of this.buffer) b.framesLeft--;
    this.buffer = this.buffer.filter((b) => b.framesLeft > 0);
  }

  clear() {
    this.held.clear();
    this.pressed.clear();
    this.buffer = [];
    this.dashDir = 0;
  }
}

// Wires keyboard + mouse to the game. Returns { p1, p2, mouse }.
// `onKey` fires for global keys (mute, CPU toggle, pause, rematch).
export function createInputs(onKey) {
  const p1 = new PlayerInput(KEYMAP.p1);
  const p2 = new PlayerInput(KEYMAP.p2);
  const mouse = { x: 0, y: 0, clicked: false, clickedAt: null };

  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    p1.keyDown(e.code);
    p2.keyDown(e.code);
    if (onKey) onKey(e.code, true);
  };
  const up = (e) => {
    p1.keyUp(e.code);
    p2.keyUp(e.code);
    if (onKey) onKey(e.code, false);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { p1.clear(); p2.clear(); });

  return { p1, p2, mouse, detach() {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  } };
}
