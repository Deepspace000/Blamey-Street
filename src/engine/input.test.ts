import { describe, expect, it } from 'vitest'
import { Keys } from './input.ts'

describe('Keys', () => {
  it('reports a new press for exactly one update', () => {
    const keys = new Keys()
    keys.press('Space')
    expect(keys.isDown('Space')).toBe(true)
    expect(keys.justPressed('Space')).toBe(true)

    keys.endStep()
    expect(keys.isDown('Space')).toBe(true)
    expect(keys.justPressed('Space')).toBe(false)
  })

  it('ignores key repeat while a key is held', () => {
    const keys = new Keys()
    keys.press('KeyW')
    keys.endStep()
    keys.press('KeyW')
    expect(keys.justPressed('KeyW')).toBe(false)
  })

  it('reports a release for exactly one update', () => {
    const keys = new Keys()
    keys.press('KeyA')
    keys.endStep()
    keys.release('KeyA')
    expect(keys.isDown('KeyA')).toBe(false)
    expect(keys.justReleased('KeyA')).toBe(true)

    keys.endStep()
    expect(keys.justReleased('KeyA')).toBe(false)
  })

  it('still sees a quick tap that starts and ends between two updates', () => {
    const keys = new Keys()
    keys.press('Space')
    keys.release('Space')
    expect(keys.justPressed('Space')).toBe(true)
    expect(keys.isDown('Space')).toBe(false)
  })

  it('ignores a release without a press', () => {
    const keys = new Keys()
    keys.release('KeyQ')
    expect(keys.justReleased('KeyQ')).toBe(false)
  })

  it('lets go of every key at once', () => {
    const keys = new Keys()
    keys.press('KeyA')
    keys.press('KeyD')
    keys.endStep()
    keys.releaseAll()
    expect(keys.isDown('KeyA')).toBe(false)
    expect(keys.isDown('KeyD')).toBe(false)
    expect(keys.justReleased('KeyA')).toBe(true)
    expect(keys.justReleased('KeyD')).toBe(true)
  })
})
