import { describe, expect, it } from 'vitest'
import { COL_W, JUMP_COLS, LEVEL_Y, RUN_SPEED } from './constants.ts'
import { NO_CONTROLS, type Controls } from './controls.ts'
import { overlaps } from './geometry.ts'
import { parseLayout } from './layout.ts'
import { Player, type PlayerEvent } from './player.ts'
import { Room } from './room.ts'

const DT = 1 / 60
const BOTTOM = LEVEL_Y[3]
const EMPTY = '#' + ' '.repeat(38) + '#'

/** Makes a room from the lines for its bottom two levels; the levels above are empty. */
function makeRoom(level2: [string, string], level3: [string, string]): Room {
  const layout = parseLayout([EMPTY, EMPTY, EMPTY, EMPTY, ...level2, ...level3])
  return new Room(layout, layout.furniture.map(() => ({ progress: 0, searched: false })))
}

const FLAT: [string, string] = [EMPTY, 'D======================================#']

function run(player: Player, room: Room, controls: Partial<Controls>, seconds: number): PlayerEvent[] {
  const events: PlayerEvent[] = []
  for (let i = 0; i < Math.round(seconds / DT); i++) events.push(...player.update(DT, { ...NO_CONTROLS, ...controls }, room))
  return events
}

function types(events: PlayerEvent[]): string[] {
  return events.map((e) => e.type)
}

describe('Player', () => {
  it('runs at RUN_SPEED', () => {
    const room = makeRoom([EMPTY, EMPTY], FLAT)
    const player = new Player()
    player.place(100, BOTTOM, 1)
    run(player, room, { right: true }, 1)
    expect(player.x).toBeCloseTo(100 + RUN_SPEED)
  })

  it('stops at a wall', () => {
    const room = makeRoom([EMPTY, EMPTY], FLAT)
    const player = new Player()
    player.place(290, BOTTOM, 1)
    run(player, room, { right: true }, 2)
    expect(player.x).toBe(308)
    expect(player.state).toBe('run')
  })

  it('leaves through a door', () => {
    const room = makeRoom([EMPTY, EMPTY], FLAT)
    const player = new Player()
    player.place(20, BOTTOM, -1)
    const events = run(player, room, { left: true }, 1)
    expect(events).toContainEqual({ type: 'exit', side: 'left' })
  })

  it('jumps exactly JUMP_COLS columns and lands', () => {
    const room = makeRoom([EMPTY, EMPTY], FLAT)
    const player = new Player()
    player.place(100, BOTTOM, 1)
    const events = run(player, room, { jump: true }, DT)
    events.push(...run(player, room, {}, 1))
    expect(player.x).toBeCloseTo(100 + JUMP_COLS * COL_W)
    expect(player.y).toBe(BOTTOM)
    expect(types(events)).toEqual(['jump', 'land'])
  })

  it('somersaults over a robot without touching it', () => {
    const layout = parseLayout([EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '#                  R                   #', FLAT[1]])
    const room = new Room(layout, [])
    const robot = room.robots[0]
    const player = new Player()
    player.place(robot.x - 26, BOTTOM, 1)
    run(player, room, { jump: true }, DT)
    for (let i = 0; i < 50; i++) {
      player.update(DT, NO_CONTROLS, room)
      expect(overlaps(player.hitbox(), robot.body()), `step ${i}`).toBe(false)
    }
    expect(player.x).toBeGreaterThan(robot.x + 20)
  })

  it('runs into a robot if it does not jump', () => {
    const layout = parseLayout([EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '#                  R                   #', FLAT[1]])
    const room = new Room(layout, [])
    const robot = room.robots[0]
    const player = new Player()
    player.place(robot.x - 26, BOTTOM, 1)
    let hit = false
    for (let i = 0; i < 60 && !hit; i++) {
      player.update(DT, { ...NO_CONTROLS, right: true }, room)
      hit = overlaps(player.hitbox(), robot.body())
    }
    expect(hit).toBe(true)
  })

  it('drops through a gap onto the floor below', () => {
    const room = makeRoom([EMPTY, '#=========     ========================#'], FLAT)
    const player = new Player()
    player.place(60, LEVEL_Y[2], 1)
    const events = run(player, room, { right: true }, 1)
    expect(types(events)).toContain('land')
    expect(player.y).toBe(BOTTOM)
  })

  it('screams and dies when it falls into the pit', () => {
    const room = makeRoom([EMPTY, EMPTY], [EMPTY, 'D=========     ========================#'])
    const player = new Player()
    player.place(60, BOTTOM, 1)
    const events = run(player, room, { right: true }, 1)
    expect(types(events)).toContain('scream')
    expect(events).toContainEqual({ type: 'died', cause: 'pit' })
    expect(player.alive).toBe(false)
  })

  it('rides a lift one level per press, or on while UP is held', () => {
    const room = makeRoom([EMPTY, '#=========:::==========================#'], [EMPTY, 'D=========LLL==========================#'])
    const player = new Player()
    player.place(84, BOTTOM, 1)
    run(player, room, { up: true }, DT)
    run(player, room, {}, 1)
    expect(player.y).toBe(LEVEL_Y[2])
    expect(player.state).toBe('stand')
    expect(room.lifts[0].level).toBe(2)

    run(player, room, { down: true }, 2)
    expect(player.y).toBe(BOTTOM)
  })

  it('does not ride a lift past the end of its shaft', () => {
    const room = makeRoom([EMPTY, EMPTY], [EMPTY, 'D=========LLL==========================#'])
    const player = new Player()
    player.place(84, BOTTOM, 1)
    run(player, room, { up: true }, 1)
    expect(player.y).toBe(BOTTOM)
  })

  it('searches while UP is held, keeping progress if interrupted', () => {
    const room = makeRoom([EMPTY, EMPTY], ['#         d                            #', FLAT[1]])
    const desk = room.furniture[0]
    const player = new Player()
    player.place(84, BOTTOM, 1)

    run(player, room, { up: true }, 1)
    expect(player.state).toBe('search')
    run(player, room, {}, DT)
    expect(player.state).toBe('stand')
    expect(desk.state.progress).toBeCloseTo(1, 1)

    const events = run(player, room, { up: true }, 2.1)
    expect(events).toContainEqual({ type: 'searched', furniture: desk })
    expect(desk.state.searched).toBe(true)
  })

  it('uses a terminal with UP', () => {
    const room = makeRoom([EMPTY, EMPTY], ['#         t                            #', FLAT[1]])
    const player = new Player()
    player.place(84, BOTTOM, 1)
    const events = run(player, room, { up: true, upPressed: true }, DT)
    expect(events).toContainEqual({ type: 'use', furniture: room.furniture[0] })
  })

  it('comes back after dying', () => {
    const room = makeRoom([EMPTY, EMPTY], FLAT)
    const player = new Player()
    player.place(100, BOTTOM, 1)
    player.die('zap')
    expect(types(run(player, room, {}, 3))).toContain('respawn')
  })
})
