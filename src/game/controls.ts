import type { Keys } from '../engine/input.ts'

/** What the player is asking for during one update. */
export interface Controls {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  /** UP was just pressed, for one-off actions like using a terminal. */
  upPressed: boolean
  /** Jump was just pressed. */
  jump: boolean
  /** Start or confirm was just pressed. */
  start: boolean
  pause: boolean
}

export const NO_CONTROLS: Controls = {
  left: false,
  right: false,
  up: false,
  down: false,
  upPressed: false,
  jump: false,
  start: false,
  pause: false,
}

// Keyboard codes, plus the gamepad codes from pollGamepad.
const KEYS = {
  left: ['ArrowLeft', 'KeyA', 'PadLeft'],
  right: ['ArrowRight', 'KeyD', 'PadRight'],
  up: ['ArrowUp', 'KeyW', 'PadUp'],
  down: ['ArrowDown', 'KeyS', 'PadDown'],
  jump: ['Space', 'PadA'],
  start: ['Space', 'Enter', 'PadA', 'PadStart'],
  pause: ['KeyP', 'Escape', 'PadStart'],
}

export function readControls(keys: Keys): Controls {
  const pressed = (codes: string[]) => codes.some((code) => keys.justPressed(code))
  // A key tapped and let go between two updates still counts as held for one update.
  const held = (codes: string[]) => codes.some((code) => keys.isDown(code)) || pressed(codes)
  return {
    left: held(KEYS.left),
    right: held(KEYS.right),
    up: held(KEYS.up),
    down: held(KEYS.down),
    upPressed: pressed(KEYS.up),
    jump: pressed(KEYS.jump),
    start: pressed(KEYS.start),
    pause: pressed(KEYS.pause),
  }
}
