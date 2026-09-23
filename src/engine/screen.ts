/**
 * Sizes the canvas to fill its box and stay sharp on high-density screens.
 * The pixel buffer matches the real screen pixels, while drawing code keeps
 * working in CSS pixels. Returns the size in CSS pixels.
 */
export function fitCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): { width: number; height: number } {
  const scale = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  return { width, height }
}
