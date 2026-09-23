import type { Controls } from './controls.ts'
import type { Side } from './world.ts'

/** Shaft pixels between one floor and the next. */
export const FLOOR_GAP = 120
export const ELEVATOR_SPEED = 110
/** Seconds the agent takes to step out of the car into a corridor. */
export const WALK_OUT_TIME = 0.45

export type ElevatorEvent = { type: 'depart' } | { type: 'arrive' } | { type: 'exit'; side: Side }

/**
 * The elevator car in one shaft. UP and DOWN ride to the next floor with a
 * corridor (holding the key rides on); LEFT and RIGHT walk out into a corridor.
 * `y` is the car's height in the shaft, growing downward: floor f is at f × FLOOR_GAP.
 */
export class Elevator {
  readonly shaft: number
  /** Floors with a corridor, top first. */
  readonly stops: readonly number[]
  floor: number
  y: number
  /** Set while the agent walks out of the car. */
  walkOut: { side: Side; time: number } | null = null
  private target: number | null = null
  private dir: 1 | -1 = 1
  private readonly canExit: (floor: number, side: Side) => boolean

  constructor(shaft: number, stops: readonly number[], floor: number, canExit: (floor: number, side: Side) => boolean) {
    this.shaft = shaft
    this.stops = stops
    this.floor = floor
    this.y = floor * FLOOR_GAP
    this.canExit = canExit
  }

  get moving(): boolean {
    return this.target !== null
  }

  /** -1 riding up, 1 riding down, 0 stopped. */
  get heading(): -1 | 0 | 1 {
    return this.target === null ? 0 : this.dir
  }

  update(dt: number, c: Controls): ElevatorEvent[] {
    if (this.walkOut) {
      this.walkOut.time += dt
      return this.walkOut.time >= WALK_OUT_TIME ? [{ type: 'exit', side: this.walkOut.side }] : []
    }
    return this.target === null ? this.idle(c) : this.move(dt, c)
  }

  private idle(c: Controls): ElevatorEvent[] {
    const dir = c.up ? -1 : c.down ? 1 : 0
    if (dir !== 0) {
      const next = this.nextStop(dir)
      if (next === null) return []
      this.target = next
      this.dir = dir
      return [{ type: 'depart' }]
    }
    const side = c.left ? 'left' : c.right ? 'right' : null
    if (side && this.canExit(this.floor, side)) this.walkOut = { side, time: 0 }
    return []
  }

  private move(dt: number, c: Controls): ElevatorEvent[] {
    const target = this.target!
    const step = ELEVATOR_SPEED * dt
    if (Math.abs(target * FLOOR_GAP - this.y) > step) {
      this.y += Math.sign(target * FLOOR_GAP - this.y) * step
      return []
    }
    this.y = target * FLOOR_GAP
    this.floor = target
    const held = this.dir < 0 ? c.up : c.down
    const next = held ? this.nextStop(this.dir) : null
    if (next !== null) {
      this.target = next
      return []
    }
    this.target = null
    return [{ type: 'arrive' }]
  }

  private nextStop(dir: 1 | -1): number | null {
    const ahead = this.stops.filter((floor) => (dir < 0 ? floor < this.floor : floor > this.floor))
    if (ahead.length === 0) return null
    return dir < 0 ? Math.max(...ahead) : Math.min(...ahead)
  }
}
