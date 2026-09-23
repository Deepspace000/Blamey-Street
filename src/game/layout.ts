import { COL_W, LEVEL_Y, LEVELS, ROBOT_HALF_W, ROOM_COLS } from './constants.ts'

export type FurnitureKind =
  | 'desk'
  | 'computer'
  | 'bookshelf'
  | 'plant'
  | 'lamp'
  | 'armchair'
  | 'cabinet'
  | 'vending'
  | 'sofa'
  | 'terminal'
  | 'mainframe'

export type RobotKind = 'patrol' | 'zap' | 'hunt'

/** What each letter on a room map's object lines stands for. */
export const FURNITURE_KEYS: Readonly<Record<string, { kind: FurnitureKind; cols: number; searchTime: number }>> = {
  d: { kind: 'desk', cols: 3, searchTime: 3 },
  c: { kind: 'computer', cols: 2, searchTime: 2.5 },
  b: { kind: 'bookshelf', cols: 2, searchTime: 4 },
  p: { kind: 'plant', cols: 1, searchTime: 1.5 },
  l: { kind: 'lamp', cols: 1, searchTime: 1.5 },
  a: { kind: 'armchair', cols: 2, searchTime: 2 },
  f: { kind: 'cabinet', cols: 2, searchTime: 3 },
  v: { kind: 'vending', cols: 2, searchTime: 3.5 },
  s: { kind: 'sofa', cols: 3, searchTime: 2.5 },
  // Not searched, but used with UP.
  t: { kind: 'terminal', cols: 2, searchTime: 0 },
  m: { kind: 'mainframe', cols: 4, searchTime: 0 },
}

const ROBOT_KEYS: Readonly<Record<string, RobotKind>> = { R: 'patrol', Z: 'zap', H: 'hunt' }

/** A stretch of solid floor. */
export interface Segment {
  level: number
  x0: number
  x1: number
}

/** A lift platform that rides up and down one column of the room. */
export interface LiftSpec {
  c0: number
  c1: number
  x0: number
  x1: number
  /** Highest level it reaches (smallest number). */
  min: number
  /** Lowest level it reaches. */
  max: number
  start: number
}

export interface FurnitureSpec {
  kind: FurnitureKind
  level: number
  col: number
  cols: number
  x0: number
  x1: number
  searchTime: number
  searchable: boolean
}

export interface RobotSpec {
  kind: RobotKind
  level: number
  x: number
  /** Patrol limits for the robot's center. */
  minX: number
  maxX: number
}

export interface Layout {
  /** `floors[level][col]` is true where there is solid floor (lift shafts not included). */
  floors: boolean[][]
  segments: Segment[]
  lifts: LiftSpec[]
  furniture: FurnitureSpec[]
  robots: RobotSpec[]
  orb: { x: number; y: number } | null
  /** The level of the door in each side wall, or null if that wall has none. */
  doors: { left: number | null; right: number | null }
}

/**
 * Reads a room map: 8 lines of 40 characters, two lines per level, top level first.
 * The first line of each pair shows what stands on that level; the second shows its floor.
 *
 * Floor lines: '=' floor, ' ' gap, '#' wall, 'D' door (in a wall column),
 *   'L' where a lift starts, ':' the rest of that lift's shaft.
 * Object lines: furniture letters (see FURNITURE_KEYS) at their leftmost column,
 *   'R' patrol robot, 'Z' zapper robot, 'H' hunter robot, 'O' the floating orb.
 */
export function parseLayout(map: readonly string[]): Layout {
  if (map.length !== LEVELS * 2) throw new Error(`a room map needs ${LEVELS * 2} lines, not ${map.length}`)
  map.forEach((line, i) => {
    if (line.length !== ROOM_COLS) throw new Error(`line ${i + 1} has ${line.length} characters, not ${ROOM_COLS}`)
  })
  const objectLine = (level: number) => map[level * 2]
  const floorLine = (level: number) => map[level * 2 + 1]
  const last = ROOM_COLS - 1

  const doors: Layout['doors'] = { left: null, right: null }
  for (let level = 0; level < LEVELS; level++) {
    for (const [side, col] of [['left', 0], ['right', last]] as const) {
      const ch = floorLine(level)[col]
      if (ch === 'D') {
        if (doors[side] !== null) throw new Error(`more than one door in the ${side} wall`)
        doors[side] = level
      } else if (ch !== '#') {
        throw new Error(`level ${level}: the ${side} wall must be '#' or 'D', not '${ch}'`)
      }
    }
    if (objectLine(level)[0] !== '#' || objectLine(level)[last] !== '#') {
      throw new Error(`level ${level}: object lines must start and end with '#'`)
    }
  }

  const floors = Array.from({ length: LEVELS }, (_, level) =>
    [...floorLine(level)].map((ch) => ch === '=' || ch === 'D'),
  )

  const segments: Segment[] = []
  for (let level = 0; level < LEVELS; level++) {
    for (const [c0, c1] of runs(ROOM_COLS, (c) => floors[level][c])) {
      segments.push({ level, x0: c0 * COL_W, x1: (c1 + 1) * COL_W })
    }
  }

  const lifts = parseLifts(floorLine)

  const furniture: FurnitureSpec[] = []
  const robots: RobotSpec[] = []
  let orb: Layout['orb'] = null
  for (let level = 0; level < LEVELS; level++) {
    const taken = new Set<number>()
    const line = objectLine(level)
    for (let col = 1; col < last; col++) {
      const ch = line[col]
      if (ch === ' ' || ch === '.') continue
      const where = `level ${level}, column ${col}`
      const item = FURNITURE_KEYS[ch]
      const robot = ROBOT_KEYS[ch]
      if (item) {
        for (let c = col; c < col + item.cols; c++) {
          if (c >= last || !floors[level][c]) throw new Error(`${where}: the ${item.kind} must stand on floor`)
          if (taken.has(c)) throw new Error(`${where}: the ${item.kind} overlaps other furniture`)
          taken.add(c)
        }
        furniture.push({
          kind: item.kind,
          level,
          col,
          cols: item.cols,
          x0: col * COL_W,
          x1: (col + item.cols) * COL_W,
          searchTime: item.searchTime,
          searchable: item.searchTime > 0,
        })
      } else if (robot) {
        if (!floors[level][col]) throw new Error(`${where}: the robot must stand on floor`)
        let a = col
        while (a > 1 && floors[level][a - 1]) a--
        let b = col
        while (b < last - 1 && floors[level][b + 1]) b++
        if (b - a < 2) throw new Error(`${where}: the robot needs at least 3 columns of floor`)
        robots.push({
          kind: robot,
          level,
          x: col * COL_W + COL_W / 2,
          minX: a * COL_W + ROBOT_HALF_W,
          maxX: (b + 1) * COL_W - ROBOT_HALF_W,
        })
      } else if (ch === 'O') {
        if (orb) throw new Error(`${where}: only one orb per room`)
        orb = { x: col * COL_W + COL_W / 2, y: LEVEL_Y[level] - 16 }
      } else {
        throw new Error(`${where}: unknown map letter '${ch}'`)
      }
    }
  }

  return { floors, segments, lifts, furniture, robots, orb, doors }
}

function parseLifts(floorLine: (level: number) => string): LiftSpec[] {
  const shafts = new Map<string, { c0: number; c1: number; levels: number[]; start: number | null }>()
  for (let level = 0; level < LEVELS; level++) {
    const line = floorLine(level)
    for (const [c0, c1] of runs(ROOM_COLS, (c) => line[c] === 'L' || line[c] === ':')) {
      const run = line.slice(c0, c1 + 1)
      if (run.includes('L') && run.includes(':')) throw new Error(`level ${level}: a lift shaft mixes 'L' and ':'`)
      const key = `${c0}-${c1}`
      const shaft = shafts.get(key) ?? { c0, c1, levels: [], start: null }
      shaft.levels.push(level)
      if (run[0] === 'L') {
        if (shaft.start !== null) throw new Error(`the lift at columns ${key} starts on two levels`)
        shaft.start = level
      }
      shafts.set(key, shaft)
    }
  }

  const lifts = [...shafts.values()].map(({ c0, c1, levels, start }) => {
    if (start === null) throw new Error(`the lift at columns ${c0}-${c1} has no 'L' starting position`)
    if (levels.some((level, i) => i > 0 && level !== levels[i - 1] + 1)) {
      throw new Error(`the lift at columns ${c0}-${c1} has a break in its shaft`)
    }
    return { c0, c1, x0: c0 * COL_W, x1: (c1 + 1) * COL_W, min: levels[0], max: levels[levels.length - 1], start }
  })
  for (const a of lifts) {
    for (const b of lifts) {
      if (a !== b && a.c0 <= b.c1 && b.c0 <= a.c1) throw new Error(`lift shafts at columns ${a.c0} and ${b.c0} overlap`)
    }
  }
  return lifts
}

/** The [start, end] index pairs where `test` is true for a run of neighbors. */
function runs(length: number, test: (i: number) => boolean): [number, number][] {
  const found: [number, number][] = []
  for (let i = 0; i < length; i++) {
    if (!test(i)) continue
    let end = i
    while (end + 1 < length && test(end + 1)) end++
    found.push([i, end])
    i = end
  }
  return found
}
