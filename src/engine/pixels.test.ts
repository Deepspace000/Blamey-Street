import { describe, expect, it } from 'vitest'
import { Pixels, rgb } from './pixels.ts'

const RED = rgb('#ff0000')
const BLUE = rgb('#0000ff')

describe('rgb', () => {
  it('packs colors the way ImageData stores them (red in the lowest byte)', () => {
    expect(rgb('#ff0000')).toBe(0xff0000ff)
    expect(rgb('#00ff00')).toBe(0xff00ff00)
    expect(rgb('#0000ff')).toBe(0xffff0000)
  })
})

describe('Pixels', () => {
  it('builds an image from rows of characters', () => {
    const image = Pixels.fromRows(['r.', '.b'], { r: RED, b: BLUE })
    expect([image.get(0, 0), image.get(1, 0), image.get(0, 1), image.get(1, 1)]).toEqual([RED, 0, 0, BLUE])
  })

  it('draws a line that includes both ends', () => {
    const image = new Pixels(5, 5)
    image.line(0, 0, 4, 4, RED)
    for (let i = 0; i < 5; i++) expect(image.get(i, i)).toBe(RED)
    expect(image.get(4, 0)).toBe(0)
  })

  it('ignores pixels outside the image', () => {
    const image = new Pixels(2, 2)
    image.set(-1, 0, RED)
    image.set(2, 2, RED)
    expect(image.data.every((c) => c === 0)).toBe(true)
  })

  it('fills a polygon by the middles of its pixels', () => {
    const image = new Pixels(6, 6)
    image.polygon([{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 5, y: 4 }, { x: 1, y: 4 }], RED)
    const filled = [...image.data].filter((c) => c === RED).length
    expect(filled).toBe(4 * 3)
    expect(image.get(1, 1)).toBe(RED)
    expect(image.get(0, 0)).toBe(0)
    expect(image.get(5, 4)).toBe(0)
  })

  it('draws a limb from one point to another', () => {
    const image = new Pixels(12, 5)
    image.limb({ x: 2, y: 2.5 }, { x: 10, y: 2.5 }, 3, 1, RED)
    expect(image.get(2, 2)).toBe(RED)
    expect(image.get(10, 2)).toBe(RED)
    expect(image.get(6, 0)).toBe(0)
  })

  it('outlines shapes without covering them', () => {
    const image = new Pixels(3, 3)
    image.set(1, 1, RED)
    image.outline(BLUE)
    expect(image.get(1, 1)).toBe(RED)
    expect([image.get(1, 0), image.get(0, 1), image.get(2, 1), image.get(1, 2)]).toEqual([BLUE, BLUE, BLUE, BLUE])
    expect(image.get(0, 0)).toBe(0)
  })

  it('mirrors left and right', () => {
    const image = Pixels.fromRows(['r..'], { r: RED }).flipped()
    expect(image.get(2, 0)).toBe(RED)
    expect(image.get(0, 0)).toBe(0)
  })

  it('tints colors toward another color', () => {
    const image = Pixels.fromRows(['r'], { r: rgb('#000000') }).tinted(rgb('#ffffff'), 0.5)
    expect(image.get(0, 0)).toBe(rgb('#808080'))
  })
})
