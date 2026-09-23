import { describe, expect, it } from 'vitest'
import { CARDS_NEEDED, JUMP_COLS, SLEEP_CODES } from './constants.ts'
import { parseLayout } from './layout.ts'
import { analyzeRoom } from './reach.ts'
import { START, World, type Side } from './world.ts'

const world = new World()
const SIDES: Side[] = ['left', 'right']

describe('room maps', () => {
  it('reject lines of the wrong length', () => {
    const map = ['#'.repeat(40), '#'.repeat(40), '#'.repeat(40), '#'.repeat(40), '#'.repeat(40), '#'.repeat(40), '#'.repeat(40), '#'.repeat(39)]
    expect(() => parseLayout(map)).toThrow('line 8')
  })

  it('reject furniture that floats over a gap', () => {
    const map = [
      '#  d                                   #',
      '#== ===================================#',
      ...Array.from({ length: 5 }, () => '#' + ' '.repeat(38) + '#'),
      'D======================================#',
    ]
    expect(() => parseLayout(map)).toThrow('must stand on floor')
  })

  it('assume a jump covers 7 columns', () => {
    // The room designs rely on this distance.
    expect(JUMP_COLS).toBe(7)
  })
})

describe('rooms', () => {
  for (const room of world.rooms) {
    describe(`${room.id} (${room.name})`, () => {
      const { doors, furniture } = room.layout
      for (const side of SIDES) {
        if (doors[side] === null) continue
        const result = analyzeRoom(room.layout, side)

        it(`leads to every door when entered from the ${side}`, () => {
          for (const door of SIDES) if (doors[door] !== null) expect(result.doors.has(door), `${door} door`).toBe(true)
        })

        it(`never traps the agent after entering from the ${side}`, () => {
          const traps = result.traps.map((t) => `level ${t.level}, column ${t.col}, lifts at ${t.lifts}`)
          expect(traps).toEqual([])
        })

        it(`lets the agent reach all furniture from the ${side}`, () => {
          const missed = furniture.filter((_, i) => !result.furniture.has(i)).map((f) => `${f.kind} at level ${f.level}, column ${f.col}`)
          expect(missed).toEqual([])
        })
      }
    })
  }
})

describe('world', () => {
  it('starts at a floor where the elevator stops', () => {
    expect(world.stops(START.shaft)).toContain(START.floor)
  })

  it('connects every room to the start', () => {
    const shafts = new Set([START.shaft])
    const rooms = new Set<string>()
    const queue = [START.shaft]
    while (queue.length > 0) {
      const shaft = queue.shift()!
      for (const floor of world.stops(shaft)) {
        const { left, right } = world.exits(shaft, floor)
        for (const [room, entry] of [[left, 'right'], [right, 'left']] as const) {
          if (!room || rooms.has(room.id)) continue
          rooms.add(room.id)
          for (const door of analyzeRoom(room.layout, entry).doors) {
            const next = world.shaftOf(room, door).shaft
            if (!shafts.has(next)) {
              shafts.add(next)
              queue.push(next)
            }
          }
        }
      }
    }
    expect([...rooms].sort()).toEqual(world.rooms.map((r) => r.id).sort())
  })

  it('has enough furniture to hide every card and sleep code', () => {
    const searchable = world.rooms.flatMap((r) => r.layout.furniture.filter((f) => f.searchable))
    expect(searchable.length).toBeGreaterThanOrEqual(CARDS_NEEDED + SLEEP_CODES)
  })

  it('has exactly one mainframe', () => {
    const mainframes = world.rooms.flatMap((r) => r.layout.furniture.filter((f) => f.kind === 'mainframe'))
    expect(mainframes).toHaveLength(1)
  })
})
