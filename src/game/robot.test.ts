import { describe, expect, it } from 'vitest'
import { LEVEL_Y, ZAP_RANGE } from './constants.ts'
import type { Target } from './geometry.ts'
import { Robot } from './robot.ts'

const DT = 1 / 60

function makeRobot(kind: Robot['kind'], x = 150): Robot {
  return new Robot({ kind, level: 3, x, minX: 50, maxX: 250 })
}

function agentAt(x: number, level = 3): Target {
  return { x, y: LEVEL_Y[level], level, alive: true }
}

function run(robot: Robot, target: Target, seconds: number, asleep = false): string[] {
  const sounds: string[] = []
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const sound = robot.update(DT, target, asleep)
    if (sound) sounds.push(sound)
  }
  return sounds
}

describe('Robot', () => {
  it('starts facing the middle of the room, away from the doors', () => {
    expect(makeRobot('patrol', 60).dir).toBe(1)
    expect(makeRobot('patrol', 260).dir).toBe(-1)
  })

  it('patrols between the ends of its floor', () => {
    const robot = new Robot({ kind: 'patrol', level: 3, x: 175, minX: 170, maxX: 250 })
    const far = agentAt(0, 0)
    run(robot, far, 1)
    expect(robot.dir).toBe(1)
    expect(robot.x).toBeCloseTo(183, 0)
    run(robot, far, 20)
    expect(robot.x).toBeGreaterThanOrEqual(170)
    expect(robot.x).toBeLessThanOrEqual(250)
  })

  it('ignores the agent until it is alert', () => {
    const robot = makeRobot('zap')
    const agent = agentAt(190)
    for (let i = 0; i < 60; i++) expect(robot.update(DT, agent, false, false)).toBeNull()
    expect(robot.mode).toBe('walk')
  })

  it('turns to face the agent, charges, then fires a bolt', () => {
    const robot = makeRobot('zap')
    const agent = agentAt(110)
    const sounds = run(robot, agent, 1)
    expect(robot.dir).toBe(-1)
    expect(sounds).toEqual(['charge', 'zap'])
    expect(robot.mode).toBe('fire')
    const beam = robot.beam()!
    expect(beam.x1 - beam.x0).toBe(ZAP_RANGE)
    expect(beam.x0).toBeLessThan(agent.x)
  })

  it('ignores the agent on another level', () => {
    const robot = makeRobot('zap')
    expect(run(robot, agentAt(130, 2), 2)).toEqual([])
    expect(robot.beam()).toBeNull()
  })

  it('rests after firing before it can fire again', () => {
    const robot = makeRobot('zap')
    const agent = agentAt(190)
    run(robot, agent, 1.2)
    expect(robot.mode).toBe('rest')
    expect(robot.beam()).toBeNull()
  })

  it('hunts the agent but stays on its own floor', () => {
    const robot = makeRobot('hunt')
    run(robot, agentAt(20), 5)
    expect(robot.x).toBe(50)
  })

  it('does nothing while asleep', () => {
    const robot = makeRobot('zap')
    expect(run(robot, agentAt(130), 3, true)).toEqual([])
    expect(robot.x).toBe(150)
  })
})
