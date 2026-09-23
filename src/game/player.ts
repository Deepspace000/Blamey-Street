import {
  DEATH_TIME,
  GRAVITY,
  JUMP_HEIGHT,
  JUMP_SPEED,
  JUMP_TIME,
  LEVEL_Y,
  LEVELS,
  LIFT_SPEED,
  MAX_FALL_SPEED,
  PLAYER_H,
  PLAYER_HALF_W,
  RUN_SPEED,
  SCREEN_H,
  SCREEN_W,
  WALL_W,
  levelAt,
} from './constants.ts'
import type { Controls } from './controls.ts'
import { clamp, type Box, type Target } from './geometry.ts'
import type { Furniture, Lift, Room } from './room.ts'
import type { Side } from './world.ts'

export type PlayerState = 'stand' | 'run' | 'jump' | 'fall' | 'lift' | 'search' | 'dead'
export type DeathCause = 'zap' | 'pit'

/** Things that happened during an update, for the game to react to (sounds, messages, leaving). */
export type PlayerEvent =
  | { type: 'step' }
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'liftStop' }
  /** Fell past the bottom floor: nothing left to land on. */
  | { type: 'scream' }
  | { type: 'exit'; side: Side }
  | { type: 'searched'; furniture: Furniture }
  /** Pressed UP at furniture that isn't searched: a terminal, the mainframe, or something already searched. */
  | { type: 'use'; furniture: Furniture }
  | { type: 'died'; cause: DeathCause }
  | { type: 'respawn' }

/** Parts of the jump (0 to 1) spent taking off and landing. In between, the agent is tucked into a ball. */
export const TUCK_START = 0.12
export const TUCK_END = 0.88
/** The feet leave the ground this far into the jump, and touch down again here. */
const LIFT_OFF = 0.06
const TOUCH_DOWN = 0.9
/** Pixels run per full stride (two steps). */
const STRIDE = 30
/** Getting this close to the screen edge through a door leaves the room. */
const EXIT_MARGIN = 2

/** The agent. Positions are the middle of the feet. */
export class Player implements Target {
  x = 0
  y = 0
  facing: 1 | -1 = 1
  state: PlayerState = 'stand'
  /** Seconds in the current state. */
  time = 0
  /** Running animation position, 0 to 1. */
  stride = 0
  cause: DeathCause = 'zap'
  private vx = 0
  private vy = 0
  private jumpX = 0
  private jumpY = 0
  private lift: Lift | null = null
  private liftDir: 1 | -1 = 1
  private searching: Furniture | null = null
  private screamed = false

  /** Puts the agent somewhere, standing still. */
  place(x: number, y: number, facing: 1 | -1): void {
    this.x = x
    this.y = y
    this.facing = facing
    this.state = 'stand'
    this.time = 0
    this.stride = 0
    this.vx = 0
    this.vy = 0
    this.lift = null
    this.searching = null
  }

  get alive(): boolean {
    return this.state !== 'dead'
  }

  /** The level the agent stands on or jumped from; -1 while falling, riding a lift, or dead. */
  get level(): number {
    switch (this.state) {
      case 'jump':
        return levelAt(this.jumpY)
      case 'fall':
      case 'lift':
      case 'dead':
        return -1
      default:
        return levelAt(this.y)
    }
  }

  /** How far through the jump, from 0 to 1. */
  get jumpProgress(): number {
    return this.state === 'jump' ? Math.min(1, this.time / JUMP_TIME) : 0
  }

  /** Curled up mid-somersault, which makes the agent a smaller target. */
  get tucked(): boolean {
    const t = this.jumpProgress
    return this.state === 'jump' && t > TUCK_START && t < TUCK_END
  }

  /** The furniture being searched right now. */
  get searchTarget(): Furniture | null {
    return this.searching
  }

  /** The part of the agent that robots, bolts and the orb can hit. */
  hitbox(): Box {
    if (this.tucked) {
      const middle = this.y - 13
      return { x0: this.x - 6, y0: middle - 6, x1: this.x + 6, y1: middle + 6 }
    }
    return { x0: this.x - PLAYER_HALF_W, y0: this.y - PLAYER_H, x1: this.x + PLAYER_HALF_W, y1: this.y }
  }

  die(cause: DeathCause): void {
    if (!this.alive) return
    this.cause = cause
    this.setState('dead')
    this.lift = null
    this.searching = null
  }

  update(dt: number, controls: Controls, room: Room): PlayerEvent[] {
    const events: PlayerEvent[] = []
    this.time += dt
    switch (this.state) {
      case 'stand':
      case 'run':
        this.updateGround(dt, controls, room, events)
        break
      case 'search':
        this.updateSearch(dt, controls, room, events)
        break
      case 'jump':
        this.updateJump(dt, room, events)
        break
      case 'fall':
        this.updateFall(dt, room, events)
        break
      case 'lift':
        this.updateLift(dt, controls, events)
        break
      case 'dead':
        if (this.time >= DEATH_TIME) events.push({ type: 'respawn' })
        break
    }
    return events
  }

  private updateGround(dt: number, c: Controls, room: Room, events: PlayerEvent[]): void {
    if (!room.support(this.x, this.y)) return this.startFall(0)
    if (c.jump) {
      this.jumpX = this.x
      this.jumpY = this.y
      this.setState('jump')
      events.push({ type: 'jump' })
      return
    }

    const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0)
    if (dir === 0) {
      this.setState('stand')
      this.standStill(c, room, events)
      return
    }

    this.facing = dir > 0 ? 1 : -1
    this.setState('run')
    const { min, max } = room.limits(this.level)
    const x = clamp(this.x + dir * RUN_SPEED * dt, min, max)
    const before = this.stride
    this.stride = (this.stride + Math.abs(x - this.x) / STRIDE) % 1
    if (Math.floor(before * 2) !== Math.floor(this.stride * 2)) events.push({ type: 'step' })
    this.x = x
    if (this.leaving(events)) return
    if (!room.support(this.x, this.y)) this.startFall(0)
  }

  /** UP and DOWN while standing: ride a lift, search, or use something. */
  private standStill(c: Controls, room: Room, events: PlayerEvent[]): void {
    if (c.up || c.down) {
      const lift = room.liftUnder(this.x, this.y)
      const dir = c.up ? -1 : 1
      const next = lift ? lift.level + dir : -1
      if (lift && next >= lift.spec.min && next <= lift.spec.max) {
        this.lift = lift
        this.liftDir = dir
        this.setState('lift')
        return
      }
    }
    if (!c.up) return
    const item = room.furnitureAt(this.x, this.level)
    if (item?.spec.searchable && !item.state.searched) {
      this.searching = item
      this.setState('search')
    } else if (item && c.upPressed) {
      events.push({ type: 'use', furniture: item })
    }
  }

  private updateSearch(dt: number, c: Controls, room: Room, events: PlayerEvent[]): void {
    const item = this.searching!
    if (!c.up || c.left || c.right || c.jump) {
      // Stop, keeping the progress so far, and react to the new input straight away.
      this.searching = null
      this.setState('stand')
      this.updateGround(dt, c, room, events)
      return
    }
    item.state.progress += dt
    if (item.state.progress >= item.spec.searchTime) {
      item.state.progress = item.spec.searchTime
      item.state.searched = true
      this.searching = null
      this.setState('stand')
      events.push({ type: 'searched', furniture: item })
    }
  }

  private updateJump(dt: number, room: Room, events: PlayerEvent[]): void {
    // Position comes from the progress, so every jump covers exactly the same distance.
    const t = Math.min(1, this.time / JUMP_TIME)
    const done = t > 1 - 1e-6
    const { min, max } = room.limits(levelAt(this.jumpY))
    this.x = clamp(this.jumpX + this.facing * JUMP_SPEED * JUMP_TIME * (done ? 1 : t), min, max)
    // A gather on the ground, an arc through the air, then a landing crouch on the ground.
    const air = clamp((t - LIFT_OFF) / (TOUCH_DOWN - LIFT_OFF), 0, 1)
    this.y = this.jumpY - JUMP_HEIGHT * 4 * air * (1 - air)
    if (this.leaving(events)) return
    if (t >= TOUCH_DOWN) {
      if (!room.support(this.x, this.y)) return this.startFall(this.facing * JUMP_SPEED)
      if ((this.time - dt) / JUMP_TIME < TOUCH_DOWN) events.push({ type: 'land' })
    }
    if (done) this.setState('stand')
  }

  private startFall(vx: number): void {
    this.setState('fall')
    this.vx = vx
    this.vy = 0
    this.screamed = false
  }

  private updateFall(dt: number, room: Room, events: PlayerEvent[]): void {
    this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt)
    this.x = clamp(this.x + this.vx * dt, WALL_W + PLAYER_HALF_W, SCREEN_W - WALL_W - PLAYER_HALF_W)
    const y = this.y + this.vy * dt
    const landing = room.landing(this.x, this.y, y)
    if (landing !== null) {
      this.y = landing
      this.setState('stand')
      events.push({ type: 'land' })
      return
    }
    this.y = y
    if (!this.screamed && this.y > LEVEL_Y[LEVELS - 1] + 2) {
      this.screamed = true
      events.push({ type: 'scream' })
    }
    if (this.y > SCREEN_H + PLAYER_H + 10) {
      this.die('pit')
      events.push({ type: 'died', cause: 'pit' })
    }
  }

  private updateLift(dt: number, c: Controls, events: PlayerEvent[]): void {
    const lift = this.lift!
    const target = lift.level + this.liftDir
    const step = LIFT_SPEED * dt
    if (Math.abs(LEVEL_Y[target] - lift.y) > step) {
      lift.y += Math.sign(LEVEL_Y[target] - lift.y) * step
    } else {
      lift.y = LEVEL_Y[target]
      lift.level = target
      // Keep going while the key is held and the shaft goes further.
      const held = this.liftDir < 0 ? c.up : c.down
      const next = target + this.liftDir
      if (!held || next < lift.spec.min || next > lift.spec.max) {
        this.lift = null
        this.setState('stand')
        events.push({ type: 'liftStop' })
      }
    }
    this.y = lift.y
  }

  /** Reports leaving the room when the agent walks or jumps out through a door. */
  private leaving(events: PlayerEvent[]): boolean {
    if (this.x < EXIT_MARGIN) events.push({ type: 'exit', side: 'left' })
    else if (this.x > SCREEN_W - EXIT_MARGIN) events.push({ type: 'exit', side: 'right' })
    else return false
    return true
  }

  private setState(state: PlayerState): void {
    if (this.state !== state) {
      this.state = state
      this.time = 0
    }
  }
}
