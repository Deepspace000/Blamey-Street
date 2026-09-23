import { describe, expect, it } from 'vitest'
import { createRng, shuffle } from './rng.ts'

describe('createRng', () => {
  it('gives the same numbers for the same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    for (let i = 0; i < 5; i++) expect(a()).toBe(b())
  })

  it('stays between 0 and 1', () => {
    const random = createRng(7)
    for (let i = 0; i < 1000; i++) {
      const n = random()
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(1)
    }
  })
})

describe('shuffle', () => {
  it('keeps every item', () => {
    const items = shuffle([1, 2, 3, 4, 5], createRng(1))
    expect([...items].sort()).toEqual([1, 2, 3, 4, 5])
  })
})
