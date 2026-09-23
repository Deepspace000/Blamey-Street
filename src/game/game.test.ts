import { describe, expect, it } from 'vitest'
import { CARDS_NEEDED, CLOCK_SPEED, DEATH_PENALTY, LEVEL_Y, MISSION_TIME, SLEEP_CODES } from './constants.ts'
import { NO_CONTROLS, type Controls } from './controls.ts'
import { Game } from './game.ts'
import { THEMES } from './palette.ts'
import { World } from './world.ts'

const DT = 1 / 60
const EMPTY = '#' + ' '.repeat(38) + '#'
const BOTTOM = LEVEL_Y[3]

// A tiny complex: one room with a desk, a terminal and a robot, and a control room beside it.
const world = new World([
  {
    id: 'T',
    name: 'Test room',
    col: 0,
    row: 0,
    theme: THEMES.blue,
    map: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '#    d    t                   R        #', 'D======================================D'],
  },
  {
    id: 'X',
    name: 'Control room',
    col: 1,
    row: 0,
    theme: THEMES.control,
    map: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, '#                               m      #', 'D======================================#'],
  },
])

function newGame(): Game {
  const game = new Game({ world, seed: () => 1 })
  game.start()
  return game
}

function run(game: Game, controls: Partial<Controls>, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) game.update(DT, { ...NO_CONTROLS, ...controls })
}

describe('Game', () => {
  it('hides every card and sleep code in searchable furniture', () => {
    const game = new Game({ seed: () => 7 })
    game.start()
    const hidden = game.world.rooms.flatMap((room) =>
      game.recordsFor(room.id).map((record, i) => ({ contents: record.contents, item: room.layout.furniture[i] })),
    )
    expect(hidden.filter((h) => h.contents === 'card')).toHaveLength(CARDS_NEEDED)
    expect(hidden.filter((h) => h.contents === 'code')).toHaveLength(SLEEP_CODES)
    expect(hidden.every((h) => h.contents === 'nothing' || h.item.searchable)).toBe(true)
  })

  it('starts on the title screen, then in the first elevator', () => {
    const game = new Game({ world, seed: () => 1 })
    expect(game.mode).toBe('title')
    run(game, { start: true }, DT)
    expect(game.mode).toBe('elevator')
    expect(game.elevator!.shaft).toBe(0)
  })

  it('walks out of the elevator into the room beside it', () => {
    const game = newGame()
    for (let i = 0; i < 60 && game.mode === 'elevator'; i++) game.update(DT, { ...NO_CONTROLS, right: true })
    expect(game.mode).toBe('room')
    expect(game.roomDef!.id).toBe('T')
    expect(game.player.x).toBe(14)
    expect(game.player.facing).toBe(1)
  })

  it('counts down the mission clock, except while paused', () => {
    const game = newGame()
    run(game, {}, 1)
    expect(game.clock).toBeCloseTo(MISSION_TIME - CLOCK_SPEED)
    run(game, { pause: true }, DT)
    run(game, {}, 1)
    expect(game.paused).toBe(true)
    expect(game.clock).toBeCloseTo(MISSION_TIME - CLOCK_SPEED)
  })

  it('reveals what the furniture hid', () => {
    const game = newGame()
    game.enterRoom(world.room('T'), 'left')
    game.player.place(48, BOTTOM, 1)
    run(game, { up: true }, 3.2)
    // The desk is the only hiding place in this world, so it holds a card.
    expect(game.cards).toBe(1)
    expect(game.message).toBe(`CODE CARD FOUND! 1 OF ${CARDS_NEEDED}`)
    expect(game.unsearched('T')).toBe(0)
  })

  it('puts the robots to sleep with a sleep code at a terminal', () => {
    const game = newGame()
    game.enterRoom(world.room('T'), 'left')
    game.codes = 1
    game.player.place(84, BOTTOM, 1)
    run(game, { up: true, upPressed: true }, DT)
    expect(game.room!.asleep).toBe(true)
    expect(game.codes).toBe(0)
  })

  it('costs mission time when a robot gets the agent, then starts again at the door', () => {
    const game = newGame()
    game.enterRoom(world.room('T'), 'left')
    const before = game.clock
    game.player.place(game.room!.robots[0].x, BOTTOM, 1)
    run(game, {}, DT)
    expect(game.player.alive).toBe(false)
    expect(game.clock).toBeCloseTo(before - DEATH_PENALTY - CLOCK_SPEED * DT)
    run(game, {}, 2.5)
    expect(game.player.alive).toBe(true)
    expect(game.player.x).toBe(14)
  })

  it('leaves a room into the shaft on that side', () => {
    const game = newGame()
    game.enterRoom(world.room('T'), 'left')
    game.player.place(306, BOTTOM, 1)
    run(game, { right: true }, 0.5)
    expect(game.mode).toBe('elevator')
    expect(game.elevator!.shaft).toBe(1)
  })

  it('refuses the mainframe without every code card', () => {
    const game = newGame()
    game.enterRoom(world.room('X'), 'left')
    game.cards = CARDS_NEEDED - 1
    game.player.place(270, BOTTOM, 1)
    run(game, { up: true, upPressed: true }, DT)
    expect(game.mode).toBe('room')
    expect(game.message).toBe(`ACCESS DENIED: ${CARDS_NEEDED - 1} OF ${CARDS_NEEDED} CODE CARDS`)
  })

  it('wins at the mainframe with every code card', () => {
    const game = newGame()
    game.enterRoom(world.room('X'), 'left')
    game.cards = CARDS_NEEDED
    game.player.place(270, BOTTOM, 1)
    run(game, { up: true, upPressed: true }, DT)
    expect(game.mode).toBe('won')
  })

  it('ends the mission when the clock runs out', () => {
    const game = newGame()
    game.clock = 5
    run(game, {}, 1)
    expect(game.mode).toBe('lost')
    run(game, { start: true }, DT)
    expect(game.mode).toBe('title')
  })
})
