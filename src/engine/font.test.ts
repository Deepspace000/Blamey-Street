import { describe, expect, it } from 'vitest'
import { GLYPH_H, GLYPH_W, GLYPHS, textWidth } from './font.ts'

describe('font', () => {
  it('has a 5×7 glyph for every character', () => {
    for (const [ch, glyph] of Object.entries(GLYPHS)) {
      const rows = glyph.split('/')
      expect(rows, `glyph '${ch}'`).toHaveLength(GLYPH_H)
      for (const row of rows) expect(row, `glyph '${ch}'`).toMatch(new RegExp(`^[#.]{${GLYPH_W}}$`))
    }
  })

  it('covers letters and digits', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') expect(GLYPHS[ch], ch).toBeDefined()
  })

  it('measures text without the gap after the last letter', () => {
    expect(textWidth('')).toBe(0)
    expect(textWidth('A')).toBe(5)
    expect(textWidth('AB')).toBe(11)
    expect(textWidth('AB', 2)).toBe(22)
  })
})
