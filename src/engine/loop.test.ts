import { describe, expect, it } from 'vitest'
import { FixedStep } from './loop.ts'

describe('FixedStep', () => {
  it('runs whole steps and reports the leftover as alpha', () => {
    const clock = new FixedStep(0.25, 1)
    expect(clock.advance(0.625)).toEqual({ steps: 2, alpha: 0.5 })
  })

  it('carries leftover time into the next frame', () => {
    const clock = new FixedStep(0.25, 1)
    expect(clock.advance(0.125)).toEqual({ steps: 0, alpha: 0.5 })
    expect(clock.advance(0.125)).toEqual({ steps: 1, alpha: 0 })
  })

  it('caps a long pause instead of fast-forwarding through it', () => {
    const clock = new FixedStep(0.25, 1)
    expect(clock.advance(60)).toEqual({ steps: 4, alpha: 0 })
  })

  it('ignores time going backwards', () => {
    const clock = new FixedStep(0.25, 1)
    expect(clock.advance(-1)).toEqual({ steps: 0, alpha: 0 })
  })
})
