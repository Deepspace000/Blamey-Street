import { describe, expect, it } from 'vitest'
import { NO_CONTROLS, type Controls } from './controls.ts'
import { Elevator, FLOOR_GAP, WALK_OUT_TIME, type ElevatorEvent } from './elevator.ts'

const DT = 1 / 60
const anywhere = () => true

function run(elevator: Elevator, controls: Partial<Controls>, seconds: number): ElevatorEvent[] {
  const events: ElevatorEvent[] = []
  for (let i = 0; i < Math.round(seconds / DT); i++) events.push(...elevator.update(DT, { ...NO_CONTROLS, ...controls }))
  return events
}

describe('Elevator', () => {
  it('rides to the next floor and stops there', () => {
    const elevator = new Elevator(0, [0, 1, 2], 0, anywhere)
    const events = run(elevator, { down: true }, DT)
    events.push(...run(elevator, {}, 2))
    expect(events.map((e) => e.type)).toEqual(['depart', 'arrive'])
    expect(elevator.floor).toBe(1)
    expect(elevator.y).toBe(FLOOR_GAP)
    expect(elevator.moving).toBe(false)
  })

  it('rides on while the key is held', () => {
    const elevator = new Elevator(0, [0, 1, 2], 0, anywhere)
    run(elevator, { down: true }, 3)
    expect(elevator.floor).toBe(2)
  })

  it('only stops at floors with a corridor', () => {
    const elevator = new Elevator(0, [0, 2], 2, anywhere)
    run(elevator, { up: true }, DT)
    run(elevator, {}, 3)
    expect(elevator.floor).toBe(0)
  })

  it('stays put at the end of the shaft', () => {
    const elevator = new Elevator(0, [0, 1], 0, anywhere)
    expect(run(elevator, { up: true }, 1)).toEqual([])
    expect(elevator.y).toBe(0)
  })

  it('lets the agent walk out only where there is a corridor', () => {
    const elevator = new Elevator(0, [0], 0, (_, side) => side === 'right')
    expect(run(elevator, { left: true }, 1)).toEqual([])
    const events = run(elevator, { right: true }, WALK_OUT_TIME + 0.1)
    expect(events).toContainEqual({ type: 'exit', side: 'right' })
  })
})
