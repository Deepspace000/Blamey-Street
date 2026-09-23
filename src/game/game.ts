import type { Keys } from '../engine/input.ts'

/** Player square size, in pixels. */
export const PLAYER_SIZE = 40
/** Player speed, in pixels per second. */
export const PLAYER_SPEED = 320

/**
 * The game: its state, the rules that change it (`update`) and how it looks
 * (`render`). It never touches the page directly, so its rules can be tested
 * without a browser.
 */
export class Game {
  /** Player's top-left corner, in pixels. */
  x: number
  y: number
  private prevX: number
  private prevY: number
  private width: number
  private height: number
  private readonly keys: Keys

  constructor(keys: Keys, width: number, height: number) {
    this.keys = keys
    this.width = width
    this.height = height
    this.x = this.prevX = (width - PLAYER_SIZE) / 2
    this.y = this.prevY = (height - PLAYER_SIZE) / 2
  }

  /** Call when the screen size changes. */
  resize(width: number, height: number): void {
    this.width = width
    this.height = height
  }

  update(dt: number): void {
    this.prevX = this.x
    this.prevY = this.y

    const keys = this.keys
    let dx = 0
    let dy = 0
    if (keys.isDown('ArrowLeft') || keys.isDown('KeyA')) dx -= 1
    if (keys.isDown('ArrowRight') || keys.isDown('KeyD')) dx += 1
    if (keys.isDown('ArrowUp') || keys.isDown('KeyW')) dy -= 1
    if (keys.isDown('ArrowDown') || keys.isDown('KeyS')) dy += 1

    // Same speed in every direction, diagonals included.
    const length = Math.hypot(dx, dy)
    if (length > 0) {
      this.x += (dx / length) * PLAYER_SPEED * dt
      this.y += (dy / length) * PLAYER_SPEED * dt
    }

    // Stay on screen.
    this.x = clamp(this.x, 0, this.width - PLAYER_SIZE)
    this.y = clamp(this.y, 0, this.height - PLAYER_SIZE)
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    ctx.fillStyle = '#12141c'
    ctx.fillRect(0, 0, this.width, this.height)

    // Draw between the last two positions, so motion is smooth at any refresh rate.
    const x = this.prevX + (this.x - this.prevX) * alpha
    const y = this.prevY + (this.y - this.prevY) * alpha
    ctx.fillStyle = '#ffcc4d'
    ctx.fillRect(x, y, PLAYER_SIZE, PLAYER_SIZE)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
    ctx.font = '14px system-ui, sans-serif'
    ctx.fillText('Arrow keys or WASD to move', 16, 28)
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
