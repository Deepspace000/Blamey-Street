/**
 * Keyboard state for a fixed-step game.
 *
 * Keys are named by `KeyboardEvent.code`, the physical key ("KeyW", "ArrowUp",
 * "Space"), so WASD stays in the same place on every keyboard layout.
 */
export class Keys {
  private readonly down = new Set<string>()
  private readonly pressed = new Set<string>()
  private readonly released = new Set<string>()

  /** True while the key is held. */
  isDown(code: string): boolean {
    return this.down.has(code)
  }

  /** True during the first update after the key went down. */
  justPressed(code: string): boolean {
    return this.pressed.has(code)
  }

  /** True during the first update after the key came up. */
  justReleased(code: string): boolean {
    return this.released.has(code)
  }

  press(code: string): void {
    // A held key repeats its key-down event. Only the first one counts.
    if (this.down.has(code)) return
    this.down.add(code)
    this.pressed.add(code)
  }

  release(code: string): void {
    if (!this.down.delete(code)) return
    this.released.add(code)
  }

  /** Lets go of every key, e.g. when the window loses focus and key-up events would be missed. */
  releaseAll(): void {
    for (const code of [...this.down]) this.release(code)
  }

  /** Call after each update, so "just pressed" and "just released" last exactly one update. */
  endStep(): void {
    this.pressed.clear()
    this.released.clear()
  }
}

// Keys that would otherwise scroll the page.
const BLOCKED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])

/** Feeds the browser's keyboard events into `keys`. Returns a function that disconnects it. */
export function listenToKeyboard(keys: Keys, target: Window = window): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (BLOCKED.has(event.code)) event.preventDefault()
    keys.press(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => keys.release(event.code)
  const onBlur = () => keys.releaseAll()

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', onBlur)
  return () => {
    target.removeEventListener('keydown', onKeyDown)
    target.removeEventListener('keyup', onKeyUp)
    target.removeEventListener('blur', onBlur)
  }
}
