import { createRng, shuffle } from '../engine/rng.ts'
import {
  CARDS_NEEDED,
  CLOCK_SPEED,
  DEATH_PENALTY,
  LEVEL_Y,
  MISSION_TIME,
  SCREEN_W,
  SLEEP_CODES,
  SLEEP_TIME,
  WALL_W,
} from './constants.ts'
import type { Controls } from './controls.ts'
import { Elevator } from './elevator.ts'
import { overlaps } from './geometry.ts'
import { Player, type PlayerEvent } from './player.ts'
import { Room, type Furniture, type FurnitureState } from './room.ts'
import { START, World, type RoomDef, type Side } from './world.ts'

export type Mode = 'title' | 'elevator' | 'room' | 'won' | 'lost'
export type Contents = 'card' | 'code' | 'nothing'

/** Sound effects the game asks for. */
export type Sfx =
  | 'start'
  | 'step'
  | 'jump'
  | 'land'
  | 'lift'
  | 'tick'
  | 'card'
  | 'code'
  | 'nothing'
  | 'sleep'
  | 'denied'
  | 'charge'
  | 'zap'
  | 'death'
  | 'scream'
  | 'depart'
  | 'arrive'
  | 'door'
  | 'win'
  | 'lose'

/** What a piece of furniture hides, and how far it has been searched. */
export interface SearchRecord extends FurnitureState {
  contents: Contents
}

export interface GameOptions {
  /** Plays a sound effect. */
  play?: (sound: Sfx) => void
  /** Picks where the cards and codes are hidden in each new mission. */
  seed?: () => number
  world?: World
}

const MESSAGE_TIME = 2.5
/** Where the agent appears, measured in from the edge of the screen. */
const DOOR_INSET = WALL_W + 6
const TICK_TIME = 0.15

/**
 * The whole game: which screen is showing, the mission clock, what the agent
 * has found, and the rules that connect the rooms, the elevators and the agent.
 */
export class Game {
  readonly world: World
  readonly player = new Player()
  mode: Mode = 'title'
  paused = false
  /** Mission seconds left. */
  clock = MISSION_TIME
  cards = 0
  /** Sleep codes carried. */
  codes = 0
  elevator: Elevator | null = null
  room: Room | null = null
  roomDef: RoomDef | null = null
  message = ''
  messageTime = 0
  /** Seconds since the current screen started, for animations. */
  screenTime = 0
  readonly visitedRooms = new Set<string>()
  readonly visitedShafts = new Set<number>()
  private entry: Side = 'left'
  private records = new Map<string, SearchRecord[]>()
  private tickTime = 0
  private readonly play: (sound: Sfx) => void
  private readonly seed: () => number

  constructor(options: GameOptions = {}) {
    this.play = options.play ?? (() => {})
    this.seed = options.seed ?? (() => Date.now())
    this.world = options.world ?? new World()
  }

  /** Starts a new mission: hides the cards and codes, and puts the agent in the first elevator. */
  start(seed = this.seed()): void {
    this.clock = MISSION_TIME
    this.cards = 0
    this.codes = 0
    this.paused = false
    this.visitedRooms.clear()
    this.visitedShafts.clear()
    this.records = this.hideContents(seed)
    this.enterShaft(START.shaft, START.floor)
    this.say(`FIND ${CARDS_NEEDED} CODE CARDS`)
    this.play('start')
  }

  /** What each piece of furniture in a room hides, in map order. */
  recordsFor(roomId: string): readonly SearchRecord[] {
    return this.records.get(roomId) ?? []
  }

  /** How many pieces of furniture in a room are not searched yet. */
  unsearched(roomId: string): number {
    const furniture = this.world.room(roomId).layout.furniture
    return this.recordsFor(roomId).filter((r, i) => furniture[i].searchable && !r.searched).length
  }

  update(dt: number, c: Controls): void {
    this.screenTime += dt
    this.messageTime = Math.max(0, this.messageTime - dt)
    if (this.mode === 'title' || this.mode === 'won' || this.mode === 'lost') {
      if (c.start) {
        if (this.mode === 'title') this.start()
        else this.setMode('title')
      }
      return
    }
    if (c.pause) this.paused = !this.paused
    if (this.paused) return

    this.clock -= dt * CLOCK_SPEED
    if (this.clock <= 0) {
      this.clock = 0
      this.setMode('lost')
      this.play('lose')
      return
    }
    if (this.mode === 'elevator') this.updateElevator(dt, c)
    else this.updateRoom(dt, c)
  }

  /** Puts the agent in the elevator of `shaft`, at `floor`. */
  enterShaft(shaft: number, floor: number): void {
    this.elevator = new Elevator(shaft, this.world.stops(shaft), floor, (f, side) => this.world.exits(shaft, f)[side] !== null)
    this.room = null
    this.roomDef = null
    this.visitedShafts.add(shaft)
    this.setMode('elevator')
  }

  /** Puts the agent just inside the `side` door of a room. */
  enterRoom(def: RoomDef, side: Side): void {
    this.roomDef = def
    this.room = new Room(def.layout, this.recordsFor(def.id))
    this.entry = side
    this.visitedRooms.add(def.id)
    this.setMode('room')
    this.placeAtEntry()
    this.say(def.name)
    this.play('door')
  }

  private updateElevator(dt: number, c: Controls): void {
    const elevator = this.elevator!
    for (const event of elevator.update(dt, c)) {
      if (event.type !== 'exit') {
        this.play(event.type)
        continue
      }
      const exits = this.world.exits(elevator.shaft, elevator.floor)
      const room = event.side === 'left' ? exits.left : exits.right
      // Walking out to the left means coming in through the room's right door.
      if (room) this.enterRoom(room, event.side === 'left' ? 'right' : 'left')
      return
    }
  }

  private updateRoom(dt: number, c: Controls): void {
    const room = this.room!
    const player = this.player
    room.update(dt)
    for (const event of player.update(dt, c, room)) {
      this.onPlayerEvent(event)
      if (this.mode !== 'room') return
    }
    for (const robot of room.robots) {
      const sound = robot.update(dt, player, room.asleep, room.alert)
      if (sound) this.play(sound)
    }
    room.orb?.update(dt, player, room.asleep || !room.alert)
    if (player.alive && !room.asleep && this.touchingDanger()) {
      player.die('zap')
      this.onDeath()
    }

    if (player.state !== 'search') {
      this.tickTime = 0
    } else if ((this.tickTime -= dt) <= 0) {
      this.play('tick')
      this.tickTime = TICK_TIME
    }
  }

  private onPlayerEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'step':
      case 'jump':
      case 'land':
      case 'scream':
        this.play(event.type)
        break
      case 'liftStop':
        this.play('lift')
        break
      case 'exit': {
        const { shaft, floor } = this.world.shaftOf(this.roomDef!, event.side)
        this.enterShaft(shaft, floor)
        this.play('door')
        break
      }
      case 'searched':
        this.reveal(event.furniture)
        break
      case 'use':
        this.use(event.furniture)
        break
      case 'died':
        this.onDeath()
        break
      case 'respawn':
        this.room!.reset()
        this.placeAtEntry()
        break
    }
  }

  private reveal(furniture: Furniture): void {
    const index = this.room!.furniture.indexOf(furniture)
    const { contents } = this.recordsFor(this.roomDef!.id)[index]
    if (contents === 'card') {
      this.cards++
      this.say(`CODE CARD FOUND! ${this.cards} OF ${CARDS_NEEDED}`)
      this.play('card')
    } else if (contents === 'code') {
      this.codes++
      this.say('SLEEP CODE FOUND')
      this.play('code')
    } else {
      this.say('NOTHING HERE')
      this.play('nothing')
    }
  }

  private use(furniture: Furniture): void {
    const room = this.room!
    switch (furniture.spec.kind) {
      case 'terminal':
        if (room.asleep) {
          this.say('THE ROBOTS ARE ASLEEP')
        } else if (this.codes === 0) {
          this.say('NO SLEEP CODES')
          this.play('denied')
        } else {
          this.codes--
          room.sleepTime = SLEEP_TIME
          this.say(`ROBOTS ASLEEP FOR ${SLEEP_TIME} SECONDS`)
          this.play('sleep')
        }
        break
      case 'mainframe':
        if (this.cards < CARDS_NEEDED) {
          this.say(`ACCESS DENIED: ${this.cards} OF ${CARDS_NEEDED} CODE CARDS`)
          this.play('denied')
        } else {
          this.setMode('won')
          this.play('win')
        }
        break
      default:
        this.say('ALREADY SEARCHED')
    }
  }

  private touchingDanger(): boolean {
    const box = this.player.hitbox()
    const room = this.room!
    const hitByRobot = room.robots.some((robot) => {
      const beam = robot.beam()
      return overlaps(box, robot.body()) || (beam !== null && overlaps(box, beam))
    })
    return hitByRobot || (room.orb !== null && overlaps(box, room.orb.box()))
  }

  private onDeath(): void {
    this.clock = Math.max(0, this.clock - DEATH_PENALTY)
    this.say(`MISSION TIME -${DEATH_PENALTY / 60} MINUTES`)
    if (this.player.cause === 'zap') this.play('death')
  }

  private placeAtEntry(): void {
    const level = this.roomDef!.layout.doors[this.entry]!
    const x = this.entry === 'left' ? DOOR_INSET : SCREEN_W - DOOR_INSET
    this.player.place(x, LEVEL_Y[level], this.entry === 'left' ? 1 : -1)
  }

  private hideContents(seed: number): Map<string, SearchRecord[]> {
    const records = new Map<string, SearchRecord[]>()
    const hidingPlaces: SearchRecord[] = []
    for (const room of this.world.rooms) {
      const list = room.layout.furniture.map((): SearchRecord => ({ progress: 0, searched: false, contents: 'nothing' }))
      records.set(room.id, list)
      room.layout.furniture.forEach((item, i) => {
        if (item.searchable) hidingPlaces.push(list[i])
      })
    }
    shuffle(hidingPlaces, createRng(seed))
    hidingPlaces.forEach((record, i) => {
      if (i < CARDS_NEEDED) record.contents = 'card'
      else if (i < CARDS_NEEDED + SLEEP_CODES) record.contents = 'code'
    })
    return records
  }

  private say(text: string): void {
    this.message = text
    this.messageTime = MESSAGE_TIME
  }

  private setMode(mode: Mode): void {
    this.mode = mode
    this.screenTime = 0
  }
}
