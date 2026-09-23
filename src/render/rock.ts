import { Pixels, rgb } from '../engine/pixels.ts'
import { createRng } from '../engine/rng.ts'
import { C64 } from '../game/palette.ts'

/** Average stone size, in pixels. */
const STONE = 10

/**
 * Cobblestone rock for the elevator shafts: random stones with dark cracks
 * and a shaded lower edge. The pattern repeats seamlessly from bottom to top,
 * so it can scroll forever. `height` must be a multiple of 10.
 */
export function makeRock(width: number, height: number, seed: number): Pixels {
  const random = createRng(seed)
  const cols = Math.ceil(width / STONE) + 1
  const rows = height / STONE
  const shades = [C64.white, C64.lightGrey, C64.lightGrey, C64.grey].map(rgb)
  const shadowOf = new Map([
    [rgb(C64.white), rgb(C64.lightGrey)],
    [rgb(C64.lightGrey), rgb(C64.grey)],
    [rgb(C64.grey), rgb(C64.darkGrey)],
  ])
  const crack = rgb(C64.darkGrey)

  // One stone center per grid cell, nudged randomly.
  const stones = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      x: (col + 0.15 + random() * 0.7) * STONE,
      y: (row + 0.15 + random() * 0.7) * STONE,
      shade: shades[Math.floor(random() * shades.length)],
    })),
  )

  const image = new Pixels(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5
      const py = y + 0.5
      let nearest = stones[0][0]
      let nearestY = 0
      let d1 = Infinity
      let d2 = Infinity
      const row0 = Math.floor(y / STONE)
      const col0 = Math.floor(x / STONE)
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const col = col0 + dc
          if (col < 0 || col >= cols) continue
          const row = row0 + dr
          const stone = stones[(row + rows) % rows][col]
          // Stones past the top or bottom wrap around, which makes the texture repeat.
          const sy = stone.y + (row < 0 ? -height : row >= rows ? height : 0)
          const d = Math.hypot(px - stone.x, py - sy)
          if (d < d1) {
            d2 = d1
            d1 = d
            nearest = stone
            nearestY = sy
          } else if (d < d2) {
            d2 = d
          }
        }
      }
      const edge = d2 - d1
      let color = nearest.shade
      if (edge < 1.2) color = crack
      else if (edge < 2.6 && px - nearest.x + (py - nearestY) > 0) color = shadowOf.get(nearest.shade)!
      image.set(x, y, color)
    }
  }
  return image
}
