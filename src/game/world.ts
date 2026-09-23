import { parseLayout, type Layout } from './layout.ts'
import { ROOMS, type RoomSpec } from './rooms.ts'

export interface RoomDef extends RoomSpec {
  layout: Layout
}

export type Side = 'left' | 'right'

/** Where the agent starts: the top floor of the first elevator shaft. */
export const START = { shaft: 0, floor: 0 }

/**
 * The underground complex. Rooms sit on a grid of columns and rows, with an
 * elevator shaft between every two columns: shaft s runs between room columns
 * s-1 and s. A room's left door opens onto the shaft on its left, and its
 * right door onto the shaft on its right, at the room's row.
 */
export class World {
  readonly rooms: readonly RoomDef[]
  readonly shafts: number
  readonly rows: number
  private readonly grid = new Map<string, RoomDef>()

  constructor(specs: readonly RoomSpec[] = ROOMS) {
    this.rooms = specs.map((spec) => ({ ...spec, layout: parseLayout(spec.map) }))
    for (const room of this.rooms) {
      const key = `${room.col},${room.row}`
      const other = this.grid.get(key)
      if (other) throw new Error(`rooms ${other.id} and ${room.id} are in the same place`)
      this.grid.set(key, room)
    }
    this.shafts = Math.max(...this.rooms.map((r) => r.col + (r.layout.doors.right === null ? 0 : 1))) + 1
    this.rows = Math.max(...this.rooms.map((r) => r.row)) + 1
  }

  room(id: string): RoomDef {
    const room = this.rooms.find((r) => r.id === id)
    if (!room) throw new Error(`no room called ${id}`)
    return room
  }

  roomAt(col: number, row: number): RoomDef | undefined {
    return this.grid.get(`${col},${row}`)
  }

  /** The rooms you can walk into from `shaft` at `floor`, on each side. */
  exits(shaft: number, floor: number): { left: RoomDef | null; right: RoomDef | null } {
    const left = this.roomAt(shaft - 1, floor)
    const right = this.roomAt(shaft, floor)
    return {
      left: left && left.layout.doors.right !== null ? left : null,
      right: right && right.layout.doors.left !== null ? right : null,
    }
  }

  /** Floors where the elevator in `shaft` stops, top first. */
  stops(shaft: number): number[] {
    const floors: number[] = []
    for (let floor = 0; floor < this.rows; floor++) {
      const { left, right } = this.exits(shaft, floor)
      if (left || right) floors.push(floor)
    }
    return floors
  }

  /** Where you come out when leaving `room` through its `side` door. */
  shaftOf(room: RoomDef, side: Side): { shaft: number; floor: number } {
    return { shaft: side === 'left' ? room.col : room.col + 1, floor: room.row }
  }
}
