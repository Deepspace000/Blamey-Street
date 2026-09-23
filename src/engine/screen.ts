/**
 * A fixed-size pixel screen, like an old home computer. The game draws at a
 * low resolution (for example 320×200), and the browser scales the canvas up
 * to fill the window, keeping the pixels sharp.
 */
export function createPixelScreen(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  const fit = () => {
    const scale = Math.min(window.innerWidth / width, window.innerHeight / height)
    canvas.style.width = `${Math.floor(width * scale)}px`
    canvas.style.height = `${Math.floor(height * scale)}px`
  }
  fit()
  window.addEventListener('resize', fit)
  return ctx
}
