import { JUMP_COLS, LEVELS, ROOM_COLS } from './constants.ts'
import type { Layout } from './layout.ts'
import type { Side } from './world.ts'

/** Where the agent stands, and the level each lift is at. */
export interface SpotState {
  level: number
  col: number
  lifts: number[]
}

export interface Reachability {
  /** Doors the agent can get to. */
  doors: Set<Side>
  /** Indexes into `layout.furniture` of the pieces the agent can get to. */
  furniture: Set<number>
  /** Places the agent can get into but never out of (no door reachable any more). */
  traps: SpotState[]
}

/**
 * Finds everywhere the agent can get to after entering a room, moving the way
 * the game allows: walking, jumping JUMP_COLS columns, falling through gaps
 * and lift shafts, and riding lifts (which only move with the agent on them).
 * Robots are ignored. Used by tests to prove every room can be finished.
 */
export function analyzeRoom(layout: Layout, entry: Side): Reachability {
  const start = entryState(layout, entry)
  const states = new Map([[key(start), start]])
  const edges = new Map<string, string[]>()
  const queue = [start]
  while (queue.length > 0) {
    const state = queue.shift()!
    const next = moves(layout, state)
    edges.set(key(state), next.map(key))
    for (const n of next) {
      if (!states.has(key(n))) {
        states.set(key(n), n)
        queue.push(n)
      }
    }
  }

  const doorOf = (s: SpotState): Side | null => {
    if (s.col === 0 && layout.doors.left === s.level) return 'left'
    if (s.col === ROOM_COLS - 1 && layout.doors.right === s.level) return 'right'
    return null
  }
  const doors = new Set<Side>()
  for (const s of states.values()) {
    const door = doorOf(s)
    if (door) doors.add(door)
  }

  // Walk the moves backwards from the doors to find every state that can still get out.
  const cameFrom = new Map<string, string[]>()
  for (const [from, tos] of edges) {
    for (const to of tos) cameFrom.set(to, [...(cameFrom.get(to) ?? []), from])
  }
  const canLeave = new Set([...states.values()].filter(doorOf).map(key))
  const stack = [...canLeave]
  while (stack.length > 0) {
    for (const previous of cameFrom.get(stack.pop()!) ?? []) {
      if (!canLeave.has(previous)) {
        canLeave.add(previous)
        stack.push(previous)
      }
    }
  }
  const traps = [...states.entries()].filter(([k]) => !canLeave.has(k)).map(([, s]) => s)

  const furniture = new Set<number>()
  layout.furniture.forEach((item, i) => {
    for (const s of states.values()) {
      if (s.level === item.level && s.col >= item.col && s.col < item.col + item.cols) {
        furniture.add(i)
        break
      }
    }
  })

  return { doors, furniture, traps }
}

function entryState(layout: Layout, side: Side): SpotState {
  const level = layout.doors[side]
  if (level === null) throw new Error(`the room has no ${side} door`)
  return { level, col: side === 'left' ? 1 : ROOM_COLS - 2, lifts: layout.lifts.map((lift) => lift.start) }
}

function key(s: SpotState): string {
  return `${s.level}:${s.col}:${s.lifts.join(',')}`
}

function standable(layout: Layout, level: number, col: number, lifts: number[]): boolean {
  if (col < 0 || col >= ROOM_COLS) return false
  if (layout.floors[level][col]) return true
  return layout.lifts.some((lift, i) => lifts[i] === level && col >= lift.c0 && col <= lift.c1)
}

/** Walls block every column outside the room, except a door's own column. */
function isWall(layout: Layout, level: number, col: number): boolean {
  if (col <= 0) return !(col === 0 && layout.doors.left === level)
  if (col >= ROOM_COLS - 1) return !(col === ROOM_COLS - 1 && layout.doors.right === level)
  return false
}

function moves(layout: Layout, s: SpotState): SpotState[] {
  const found: SpotState[] = []
  // Arriving at a column on this level: stand there, or fall until something catches you.
  const arrive = (col: number) => {
    if (standable(layout, s.level, col, s.lifts)) {
      found.push({ ...s, col })
      return
    }
    for (let level = s.level + 1; level < LEVELS; level++) {
      if (standable(layout, level, col, s.lifts)) {
        found.push({ level, col, lifts: s.lifts })
        return
      }
    }
    // Nothing below: a fall into the pit, which is not a way forward.
  }

  for (const dir of [-1, 1]) {
    if (!isWall(layout, s.level, s.col + dir)) arrive(s.col + dir)
    let col = s.col
    for (let i = 0; i < JUMP_COLS && !isWall(layout, s.level, col + dir); i++) col += dir
    if (col !== s.col) arrive(col)
  }

  layout.lifts.forEach((lift, i) => {
    if (s.lifts[i] !== s.level || s.col < lift.c0 || s.col > lift.c1) return
    for (const dir of [-1, 1]) {
      const level = s.level + dir
      if (level < lift.min || level > lift.max) continue
      const lifts = [...s.lifts]
      lifts[i] = level
      found.push({ level, col: s.col, lifts })
    }
  })
  return found
}
