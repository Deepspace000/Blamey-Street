/**
 * Fixed-timestep game loop.
 *
 * The game updates in fixed steps (60 per second by default), so movement and
 * physics behave the same on a 60 Hz or a 144 Hz screen. Drawing happens once
 * per screen refresh. `alpha` (0 to 1) says how far time has moved toward the
 * next update, so drawing can blend between the last two states and stay smooth.
 */

/** Turns real elapsed time into a whole number of fixed update steps. */
export class FixedStep {
  readonly step: number
  private readonly maxElapsed: number
  private carry = 0

  /**
   * @param step Length of one update, in seconds.
   * @param maxElapsed Most time (in seconds) counted from a single frame. After
   *   a long pause, like a hidden tab, the game skips ahead instead of running
   *   hundreds of catch-up updates.
   */
  constructor(step: number, maxElapsed = 0.25) {
    this.step = step
    this.maxElapsed = maxElapsed
  }

  /**
   * Adds real time, in seconds. Returns how many updates to run now, and the
   * time left over as a fraction of one step.
   */
  advance(elapsed: number): { steps: number; alpha: number } {
    this.carry += Math.min(Math.max(elapsed, 0), this.maxElapsed)
    let steps = 0
    while (this.carry >= this.step) {
      this.carry -= this.step
      steps++
    }
    return { steps, alpha: this.carry / this.step }
  }
}

export interface LoopHandlers {
  /** Moves the game forward by `dt` seconds. `dt` is always the same value. */
  update(dt: number): void
  /** Draws the game. `alpha` is how far (0 to 1) time is between the last update and the next. */
  render(alpha: number): void
}

/** Runs the loop on the browser's animation frames. Returns a function that stops it. */
export function runLoop(handlers: LoopHandlers, step = 1 / 60): () => void {
  const clock = new FixedStep(step)
  let last = performance.now()
  let frameId = requestAnimationFrame(function frame(now) {
    const { steps, alpha } = clock.advance((now - last) / 1000)
    last = now
    for (let i = 0; i < steps; i++) handlers.update(step)
    handlers.render(alpha)
    frameId = requestAnimationFrame(frame)
  })
  return () => cancelAnimationFrame(frameId)
}
