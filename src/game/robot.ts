import {
  HUNT_SPEED,
  LEVEL_Y,
  PATROL_SPEED,
  ROBOT_H,
  ROBOT_HALF_W,
  ROBOT_SIGHT,
  SCREEN_W,
  ZAP_RANGE,
} from './constants.ts'
import { clamp, type Box, type Target } from './geometry.ts'
import type { RobotKind, RobotSpec } from './layout.ts'

export type RobotMode = 'walk' | 'turn' | 'charge' | 'fire' | 'rest'
export type RobotSound = 'charge' | 'zap'

const TURN_TIME = 0.35
const CHARGE_TIME = 0.5
const FIRE_TIME = 0.4
const REST_TIME = 1.4

/**
 * A security robot. It stays on its own stretch of floor and kills on touch.
 * - patrol: walks back and forth.
 * - zap: patrols, turns to face the agent on its level, then charges and fires a bolt.
 * - hunt: walks toward the agent whenever they share a level.
 */
export class Robot {
  readonly kind: RobotKind
  readonly level: number
  readonly minX: number
  readonly maxX: number
  x: number
  dir: 1 | -1 = 1
  mode: RobotMode = 'walk'
  timer = 0
  /** Distance moved, for animating the treads. */
  travel = 0

  constructor(spec: RobotSpec) {
    this.kind = spec.kind
    this.level = spec.level
    this.minX = spec.minX
    this.maxX = spec.maxX
    this.x = spec.x
    // Start facing the middle of the room, away from the doors.
    this.dir = spec.x < SCREEN_W / 2 ? 1 : -1
  }

  get y(): number {
    return LEVEL_Y[this.level]
  }

  /**
   * Moves the robot. While `alert` is false it patrols without noticing the agent.
   * Returns a sound to play, if it started charging or firing.
   */
  update(dt: number, target: Target, asleep: boolean, alert = true): RobotSound | null {
    if (asleep) return null
    const dx = target.x - this.x
    const sees = alert && target.alive && target.level === this.level && Math.abs(dx) < ROBOT_SIGHT
    const toward = dx < 0 ? -1 : 1
    this.timer -= dt
    switch (this.kind) {
      case 'patrol':
        this.patrol(dt)
        return null
      case 'hunt':
        if (sees) this.chase(dt, target.x, toward)
        else this.patrol(dt)
        return null
      case 'zap':
        return this.zapper(dt, sees, toward, Math.abs(dx))
    }
  }

  body(): Box {
    return { x0: this.x - ROBOT_HALF_W, y0: this.y - ROBOT_H, x1: this.x + ROBOT_HALF_W, y1: this.y }
  }

  /** The zap bolt while it is firing, otherwise null. */
  beam(): Box | null {
    if (this.mode !== 'fire') return null
    const start = this.x + this.dir * ROBOT_HALF_W
    const end = start + this.dir * ZAP_RANGE
    return { x0: Math.min(start, end), y0: this.y - 12, x1: Math.max(start, end), y1: this.y - 8 }
  }

  private zapper(dt: number, sees: boolean, toward: 1 | -1, distance: number): RobotSound | null {
    switch (this.mode) {
      case 'walk':
        this.patrol(dt)
        if (!sees) return null
        if (toward !== this.dir) {
          this.setMode('turn', TURN_TIME)
        } else if (distance < ZAP_RANGE + ROBOT_HALF_W) {
          this.setMode('charge', CHARGE_TIME)
          return 'charge'
        }
        return null
      case 'turn':
        if (this.timer <= 0) {
          this.dir = this.dir === 1 ? -1 : 1
          this.setMode('walk', 0)
        }
        return null
      case 'charge':
        if (this.timer > 0) return null
        this.setMode('fire', FIRE_TIME)
        return 'zap'
      case 'fire':
        if (this.timer <= 0) this.setMode('rest', REST_TIME)
        return null
      case 'rest':
        this.patrol(dt)
        if (this.timer <= 0) this.setMode('walk', 0)
        return null
    }
  }

  private setMode(mode: RobotMode, time: number): void {
    this.mode = mode
    this.timer = time
  }

  private patrol(dt: number): void {
    this.x += this.dir * PATROL_SPEED * dt
    this.travel += PATROL_SPEED * dt
    if (this.x <= this.minX) {
      this.x = this.minX
      this.dir = 1
    } else if (this.x >= this.maxX) {
      this.x = this.maxX
      this.dir = -1
    }
  }

  private chase(dt: number, targetX: number, toward: 1 | -1): void {
    const step = HUNT_SPEED * dt
    this.dir = toward
    const x = Math.abs(targetX - this.x) <= step ? targetX : this.x + toward * step
    const clamped = clamp(x, this.minX, this.maxX)
    this.travel += Math.abs(clamped - this.x)
    this.x = clamped
  }
}
