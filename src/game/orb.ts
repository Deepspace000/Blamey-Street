import { ORB_SPEED, SCREEN_H, SCREEN_W, WALL_W } from './constants.ts'
import { clamp, type Box, type Target } from './geometry.ts'

const ACCELERATION = 30
const RADIUS = 4

/** A floating black orb. It drifts through floors toward the agent and kills on touch. */
export class Orb {
  x: number
  y: number
  vx = 0
  vy = 0
  /** Seconds alive, for the wobble and sparks. */
  time = 0

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  update(dt: number, target: Target, asleep: boolean): void {
    this.time += dt
    if (asleep) return
    if (target.alive) {
      // Head for the middle of the agent's body.
      const dx = target.x - this.x
      const dy = target.y - 14 - this.y
      const distance = Math.hypot(dx, dy) || 1
      this.vx += (dx / distance) * ACCELERATION * dt
      this.vy += (dy / distance) * ACCELERATION * dt
    }
    const speed = Math.hypot(this.vx, this.vy)
    if (speed > ORB_SPEED) {
      this.vx *= ORB_SPEED / speed
      this.vy *= ORB_SPEED / speed
    }
    this.x = clamp(this.x + this.vx * dt, WALL_W + RADIUS, SCREEN_W - WALL_W - RADIUS)
    this.y = clamp(this.y + (this.vy + Math.sin(this.time * 3) * 6) * dt, RADIUS, SCREEN_H - RADIUS)
  }

  box(): Box {
    return { x0: this.x - RADIUS, y0: this.y - RADIUS, x1: this.x + RADIUS, y1: this.y + RADIUS }
  }
}
