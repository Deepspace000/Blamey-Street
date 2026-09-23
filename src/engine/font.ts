/**
 * A small 5×7 pixel font for crisp text on the pixel screen.
 * Each glyph is 7 rows of 5 characters ('#' = pixel on), rows split by '/'.
 */
export const GLYPH_W = 5
export const GLYPH_H = 7
/** Distance from one letter to the next, in pixels. */
export const ADVANCE = 6

export const GLYPHS: Readonly<Record<string, string>> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.####',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '.###./..#../..#../..#../..#../..#../.###.',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/#...#/##..#/#.#.#/#..##/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/#.#.#/.#.#.',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../.###.',
  '2': '.###./#...#/....#/...#./..#../.#.../#####',
  '3': '####./....#/....#/.###./....#/....#/####.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '.###./#..../#..../####./#...#/#...#/.###.',
  '7': '#####/....#/...#./..#../.#.../.#.../.#...',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/....#/.###.',
  ' ': '...../...../...../...../...../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  ',': '...../...../...../...../.##../..#../.#...',
  ':': '...../.##../.##../...../.##../.##../.....',
  '!': '..#../..#../..#../..#../..#../...../..#..',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  '-': '...../...../...../.###./...../...../.....',
  '/': '....#/....#/...#./..#../.#.../#..../#....',
  '(': '...#./..#../.#.../.#.../.#.../..#../...#.',
  ')': '.#.../..#../...#./...#./...#./..#../.#...',
  "'": '..#../..#../.#.../...../...../...../.....',
  '+': '...../..#../..#../#####/..#../..#../.....',
  '=': '...../...../#####/...../#####/...../.....',
  '>': '.#.../..#../...#./....#/...#./..#../.#...',
  '<': '...#./..#../.#.../#..../.#.../..#../...#.',
  '*': '...../#.#.#/.###./#####/.###./#.#.#/.....',
}

const CHARS = Object.keys(GLYPHS)
const INDEX = new Map(CHARS.map((ch, i) => [ch, i]))

/** Width of `text` in pixels. */
export function textWidth(text: string, scale = 1): number {
  return text.length === 0 ? 0 : (text.length * ADVANCE - 1) * scale
}

// One strip of all glyphs per color, drawn once and reused.
const strips = new Map<string, HTMLCanvasElement>()

function strip(color: string): HTMLCanvasElement {
  let canvas = strips.get(color)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = CHARS.length * ADVANCE
    canvas.height = GLYPH_H
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = color
    CHARS.forEach((ch, i) => {
      GLYPHS[ch].split('/').forEach((row, y) => {
        for (let x = 0; x < GLYPH_W; x++) if (row[x] === '#') ctx.fillRect(i * ADVANCE + x, y, 1, 1)
      })
    })
    strips.set(color, canvas)
  }
  return canvas
}

/** Draws `text` with its top-left corner at (x, y). Lowercase is shown as uppercase. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
): void {
  const source = strip(color)
  const upper = text.toUpperCase()
  for (let i = 0; i < upper.length; i++) {
    const index = INDEX.get(upper[i])
    if (index === undefined || upper[i] === ' ') continue
    ctx.drawImage(
      source,
      index * ADVANCE,
      0,
      GLYPH_W,
      GLYPH_H,
      Math.round(x + i * ADVANCE * scale),
      Math.round(y),
      GLYPH_W * scale,
      GLYPH_H * scale,
    )
  }
}

/** Draws `text` centered on x. */
export function drawTextCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
): void {
  drawText(ctx, text, Math.round(x - textWidth(text, scale) / 2), y, color, scale)
}
