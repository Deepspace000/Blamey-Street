import { LEVEL_Y, PLAYER_HALF_W, SCREEN_W, WALL_W, levelAt } from './constants.ts'
import type { FurnitureSpec, Layout, LiftSpec } from './layout.ts'
import { Orb } from './orb.ts'
import { Robot } from './robot.ts'

/** Half the width of the agent's feet: this much floor under them is enough to stand on. */
const FOOT = 2
/** Seconds after entering (or starting again) before robots and the orb notice the agent. */
export const WAKE_TIME = 1

/** A lift platform and where it is right now. */
export class Lift {
  readonly spec: LiftSpec
  /** The level it is at, or last stopped at while moving. */
  level: number
  /** Height of its top surface. */
  y: number

  constructor(spec: LiftSpec) {
    this.spec = spec
    this.level = spec.start
    this.y = LEVEL_Y[spec.start]
  }
}

/** Search progress for one piece of furniture. The game keeps these, so they last between visits. */
export interface FurnitureState {
  progress: number
  searched: boolean
}

export interface Furniture {
  spec: FurnitureSpec
  state: FurnitureState
}

/**
 * A room while the agent is in it: the lifts, robots and orb, plus questions
 * about the floor ("can I stand here?", "where do I land?").
 */
export class Room {
  readonly layout: Layout
  readonly furniture: Furniture[]
  lifts: Lift[] = []
  robots: Robot[] = []
  orb: Orb | null = null
  /** Seconds the robots and orb stay switched off. */
  sleepTime = 0
  /** Seconds until the robots and orb start noticing the agent. */
  wakeTime = WAKE_TIME

  constructor(layout: Layout, states: readonly FurnitureState[]) {
    this.layout = layout
    this.furniture = layout.furniture.map((spec, i) => ({ spec, state: states[i] }))
    this.reset()
  }

  /** Puts the lifts, robots and orb back where they started. Furniture keeps its search progress. */
  reset(): void {
    this.lifts = this.layout.lifts.map((spec) => new Lift(spec))
    this.robots = this.layout.robots.map((spec) => new Robot(spec))
    this.orb = this.layout.orb ? new Orb(this.layout.orb.x, this.layout.orb.y) : null
    this.sleepTime = 0
    this.wakeTime = WAKE_TIME
  }

  get asleep(): boolean {
    return this.sleepTime > 0
  }

  /** True once the robots and orb have noticed the agent is here. */
  get alert(): boolean {
    return this.wakeTime <= 0
  }

  update(dt: number): void {
    this.sleepTime = Math.max(0, this.sleepTime - dt)
    this.wakeTime = Math.max(0, this.wakeTime - dt)
  }

  /** What feet at (x, y) stand on: a lift, the floor, or nothing. */
  support(x: number, y: number): Lift | 'floor' | null {
    for (const lift of this.lifts) {
      if (Math.abs(lift.y - y) < 0.5 && x + FOOT > lift.spec.x0 && x - FOOT < lift.spec.x1) return lift
    }
    const level = levelAt(y)
    if (level < 0) return null
    const onFloor = this.layout.segments.some((s) => s.level === level && x + FOOT > s.x0 && x - FOOT < s.x1)
    return onFloor ? 'floor' : null
  }

  /** The height of the first floor or lift top that feet falling from y0 to y1 at x would hit. */
  landing(x: number, y0: number, y1: number): number | null {
    let best: number | null = null
    const check = (top: number, x0: number, x1: number) => {
      if (top > y0 && top <= y1 && x + FOOT > x0 && x - FOOT < x1 && (best === null || top < best)) best = top
    }
    for (const s of this.layout.segments) check(LEVEL_Y[s.level], s.x0, s.x1)
    for (const lift of this.lifts) check(lift.y, lift.spec.x0, lift.spec.x1)
    return best
  }

  /** The lift the agent at (x, y) is standing on, if they are centered over it. */
  liftUnder(x: number, y: number): Lift | null {
    return this.lifts.find((lift) => Math.abs(lift.y - y) < 0.5 && x >= lift.spec.x0 && x < lift.spec.x1) ?? null
  }

  /** The furniture in front of the agent at x on `level`. */
  furnitureAt(x: number, level: number): Furniture | null {
    return this.furniture.find((f) => f.spec.level === level && x >= f.spec.x0 && x < f.spec.x1) ?? null
  }

  /** How far left and right the agent's center can go on `level`. A door opens its wall. */
  limits(level: number): { min: number; max: number } {
    const { doors } = this.layout
    return {
      min: level >= 0 && doors.left === level ? -Infinity : WALL_W + PLAYER_HALF_W,
      max: level >= 0 && doors.right === level ? Infinity : SCREEN_W - WALL_W - PLAYER_HALF_W,
    }
  }
}
