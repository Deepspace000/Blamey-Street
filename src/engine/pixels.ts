/** Converts '#rrggbb' to the 32-bit value an ImageData pixel uses. */
export function rgb(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16)
  // ImageData bytes are red, green, blue, alpha; read as one little-endian number that is 0xAABBGGRR.
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | ((n >> 16) & 0xff)) >>> 0
}

/**
 * A small image drawn pixel by pixel, for sprites and textures.
 * Colors are numbers from `rgb()`. 0 means transparent.
 */
export class Pixels {
  readonly width: number
  readonly height: number
  readonly data: Uint32Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Uint32Array(width * height)
  }

  /**
   * Builds an image from rows of characters. Each character is looked up in
   * `colors`. Characters without a color are transparent.
   */
  static fromRows(rows: readonly string[], colors: Readonly<Record<string, number>>): Pixels {
    const image = new Pixels(Math.max(...rows.map((row) => row.length)), rows.length)
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = colors[row[x]]
        if (color) image.set(x, y, color)
      }
    })
    return image
  }

  get(x: number, y: number): number {
    x = Math.floor(x)
    y = Math.floor(y)
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0
    return this.data[y * this.width + x]
  }

  set(x: number, y: number, color: number): void {
    x = Math.floor(x)
    y = Math.floor(y)
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.data[y * this.width + x] = color
  }

  rect(x: number, y: number, width: number, height: number, color: number): void {
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) this.set(x + i, y + j, color)
    }
  }

  /** Draws a straight line of square dots, `size` pixels across. */
  line(x0: number, y0: number, x1: number, y1: number, color: number, size = 1): void {
    x0 = Math.round(x0)
    y0 = Math.round(y0)
    x1 = Math.round(x1)
    y1 = Math.round(y1)
    const dx = Math.abs(x1 - x0)
    const dy = -Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    const offset = Math.floor(size / 2)
    let err = dx + dy
    for (;;) {
      this.rect(x0 - offset, y0 - offset, size, size, color)
      if (x0 === x1 && y0 === y1) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        x0 += sx
      }
      if (e2 <= dx) {
        err += dx
        y0 += sy
      }
    }
  }

  /** Fills a circle. */
  disc(cx: number, cy: number, radius: number, color: number): void {
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= radius * radius) this.set(x, y, color)
      }
    }
  }

  /** Fills a convex polygon: every pixel whose middle is inside it. */
  polygon(points: readonly { x: number; y: number }[], color: number): void {
    const ys = points.map((p) => p.y)
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const middle = y + 0.5
      let left = Infinity
      let right = -Infinity
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length]
        if ((a.y <= middle && b.y > middle) || (b.y <= middle && a.y > middle)) {
          const x = a.x + ((middle - a.y) / (b.y - a.y)) * (b.x - a.x)
          left = Math.min(left, x)
          right = Math.max(right, x)
        }
      })
      for (let x = Math.ceil(left - 0.5); x <= Math.floor(right - 0.5); x++) this.set(x, y, color)
    }
  }

  /**
   * Fills a tapered bar from a to b, `startWidth` pixels wide at a and
   * `endWidth` at b, with rounded ends. Good for arms and legs.
   */
  limb(a: { x: number; y: number }, b: { x: number; y: number }, startWidth: number, endWidth: number, color: number): void {
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / length
    const ny = (b.x - a.x) / length
    this.polygon(
      [
        { x: a.x + (nx * startWidth) / 2, y: a.y + (ny * startWidth) / 2 },
        { x: b.x + (nx * endWidth) / 2, y: b.y + (ny * endWidth) / 2 },
        { x: b.x - (nx * endWidth) / 2, y: b.y - (ny * endWidth) / 2 },
        { x: a.x - (nx * startWidth) / 2, y: a.y - (ny * startWidth) / 2 },
      ],
      color,
    )
    this.disc(a.x, a.y, startWidth / 2, color)
    this.disc(b.x, b.y, endWidth / 2, color)
  }

  /** Copies `image` onto this one with its top-left corner at (x, y). Transparent pixels are skipped. */
  draw(image: Pixels, x: number, y: number): void {
    for (let j = 0; j < image.height; j++) {
      for (let i = 0; i < image.width; i++) {
        const color = image.data[j * image.width + i]
        if (color) this.set(x + i, y + j, color)
      }
    }
  }

  /** Surrounds everything drawn so far with a 1-pixel outline. */
  outline(color: number): void {
    const { width, height } = this
    const before = this.data.slice()
    const filled = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < width && y < height && before[y * width + x] !== 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (filled(x, y)) continue
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
          this.data[y * width + x] = color
        }
      }
    }
  }

  /** A copy with a transparent border of `size` pixels, to make room for an outline. */
  padded(size: number): Pixels {
    const image = new Pixels(this.width + size * 2, this.height + size * 2)
    image.draw(this, size, size)
    return image
  }

  /** A mirror-image copy (left and right swapped). */
  flipped(): Pixels {
    const image = new Pixels(this.width, this.height)
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) image.data[y * this.width + (this.width - 1 - x)] = this.data[y * this.width + x]
    }
    return image
  }

  /** A copy with every pixel moved `amount` (0 to 1) of the way toward `color`. */
  tinted(color: number, amount: number): Pixels {
    const image = new Pixels(this.width, this.height)
    const mix = (a: number, b: number) => Math.round(a + (b - a) * amount)
    for (let i = 0; i < this.data.length; i++) {
      const c = this.data[i]
      if (!c) continue
      image.data[i] =
        (0xff000000 |
          (mix((c >> 16) & 0xff, (color >> 16) & 0xff) << 16) |
          (mix((c >> 8) & 0xff, (color >> 8) & 0xff) << 8) |
          mix(c & 0xff, color & 0xff)) >>>
        0
    }
    return image
  }

  /** Makes a canvas to draw with `drawImage`. Needs a browser. */
  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas')
    canvas.width = this.width
    canvas.height = this.height
    const ctx = canvas.getContext('2d')!
    const image = ctx.createImageData(this.width, this.height)
    new Uint32Array(image.data.buffer).set(this.data)
    ctx.putImageData(image, 0, 0)
    return canvas
  }
}
