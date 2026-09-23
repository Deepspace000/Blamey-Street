/** A rectangle from (x0, y0) to (x1, y1). */
export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Something robots and the orb go after: the agent. */
export interface Target {
  readonly x: number
  /** Height of the feet. */
  readonly y: number
  /** Level the agent is standing on, or -1 while falling or riding a lift. */
  readonly level: number
  readonly alive: boolean
}
