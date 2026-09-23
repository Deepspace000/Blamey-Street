import { drawText, drawTextCentered } from '../engine/font.ts'
import { CARDS_NEEDED, SCREEN_W } from '../game/constants.ts'
import { FLOOR_GAP } from '../game/elevator.ts'
import type { Game } from '../game/game.ts'
import { C64 } from '../game/palette.ts'
import { FEET_X, FEET_Y, runningFrame, standingFrame } from './agent.ts'
import { ROCK_H, ROCK_W, type Art } from './art.ts'
import { formatClock } from './drawScreens.ts'

/** The shaft view fills the top of the screen; the pocket computer fills the rest. */
const VIEW_H = 120
const SHAFT_X = 136
const SHAFT_W = 48
/** Height in the view where the car's floor is. The car stays put and the rock scrolls. */
const CAR_FLOOR = 84
const CAR_X = SHAFT_X + 4
const CAR_W = 40
const CORRIDOR_H = 36
/** How fast the agent dashes out of the car, in pixels per second. */
const WALK_OUT_SPEED = 300

export function drawShaft(ctx: CanvasRenderingContext2D, game: Game, art: Art, time: number): void {
  const elevator = game.elevator!
  const top = elevator.y - CAR_FLOOR
  const toView = (shaftY: number) => Math.round(shaftY - top)

  // Rock everywhere, scrolling with the car.
  const offset = ((Math.round(top) % ROCK_H) + ROCK_H) % ROCK_H
  for (let y = -offset; y < VIEW_H; y += ROCK_H) {
    ctx.drawImage(art.rockLeft, 0, y)
    ctx.drawImage(art.rockLeft, 0, 0, SHAFT_W, ROCK_H, SHAFT_X, y, SHAFT_W, ROCK_H)
    ctx.drawImage(art.rockRight, SCREEN_W - ROCK_W, y)
  }

  // The shaft itself, from above the top floor to just below the bottom one.
  const { stops } = elevator
  const shaftTop = Math.max(0, toView(stops[0] * FLOOR_GAP - CORRIDOR_H - 40))
  const shaftBottom = Math.min(VIEW_H, toView(stops[stops.length - 1] * FLOOR_GAP + 6))
  if (shaftBottom > shaftTop) {
    ctx.fillStyle = C64.black
    ctx.fillRect(SHAFT_X, shaftTop, SHAFT_W, shaftBottom - shaftTop)
    for (const x of [SHAFT_X, SHAFT_X + SHAFT_W - 4]) {
      ctx.fillStyle = C64.lightRed
      ctx.fillRect(x, shaftTop, 4, shaftBottom - shaftTop)
      ctx.fillStyle = C64.red
      ctx.fillRect(x + 3, shaftTop, 1, shaftBottom - shaftTop)
      // Girder braces every 20 pixels, fixed to the shaft so they scroll past.
      for (let y = toView(Math.ceil(top / 20) * 20); y < shaftBottom; y += 20) {
        if (y >= shaftTop) ctx.fillRect(x, y, 4, 2)
      }
    }
  }

  // A corridor through the rock wherever a room opens onto the shaft.
  for (let floor = 0; floor < game.world.rows; floor++) {
    const exits = game.world.exits(elevator.shaft, floor)
    const y = toView(floor * FLOOR_GAP)
    if (y < 0 || y - CORRIDOR_H > VIEW_H) continue
    for (const side of ['left', 'right'] as const) {
      if (!exits[side]) continue
      const x0 = side === 'left' ? 0 : SHAFT_X + SHAFT_W - 4
      const x1 = side === 'left' ? SHAFT_X + 4 : SCREEN_W
      ctx.fillStyle = C64.black
      ctx.fillRect(x0, y - CORRIDOR_H, x1 - x0, CORRIDOR_H)
      ctx.fillStyle = C64.darkGrey
      ctx.fillRect(x0, y - CORRIDOR_H, x1 - x0, 1)
      ctx.fillStyle = C64.grey
      ctx.fillRect(x0, y, x1 - x0, 3)
      ctx.fillStyle = C64.lightGrey
      ctx.fillRect(x0, y, x1 - x0, 1)
    }
  }

  // Cables and the car.
  const carTop = CAR_FLOOR - 40
  ctx.fillStyle = C64.grey
  ctx.fillRect(CAR_X + 12, 0, 1, carTop)
  ctx.fillRect(CAR_X + 27, 0, 1, carTop)
  ctx.fillStyle = C64.lightRed
  ctx.fillRect(CAR_X + 1, carTop, CAR_W - 2, 44)
  ctx.fillRect(CAR_X, carTop + 1, CAR_W, 42)
  ctx.fillStyle = C64.cyan
  ctx.fillRect(CAR_X + 3, carTop + 3, CAR_W - 6, 37)
  ctx.fillStyle = C64.white
  ctx.fillRect(CAR_X + 3, carTop + 3, CAR_W - 6, 1)
  ctx.fillStyle = C64.red
  ctx.fillRect(CAR_X + 1, CAR_FLOOR + 3, CAR_W - 2, 1)

  // The agent, standing in the car or dashing out.
  const walk = elevator.walkOut
  const dir = walk?.side === 'left' ? -1 : 1
  const x = SHAFT_X + SHAFT_W / 2 + (walk ? dir * WALK_OUT_SPEED * walk.time : 0)
  const frame = walk ? runningFrame(walk.time * 3, dir) : standingFrame(1)
  ctx.drawImage(frame, Math.round(x) - FEET_X, CAR_FLOOR - FEET_Y - 1)

  drawPanel(ctx, game, time)
}

let panelBackground: HTMLCanvasElement | null = null

/** The pocket computer: elevator buttons, the map screen, and the mission readouts. */
function drawPanel(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  panelBackground ??= makePanelBackground()
  ctx.drawImage(panelBackground, 0, VIEW_H)
  const heading = game.elevator?.heading ?? 0
  if (heading < 0) drawButton(ctx, 12, VIEW_H + 10, 'up', true)
  if (heading > 0) drawButton(ctx, 12, VIEW_H + 34, 'down', true)
  drawMap(ctx, game, 50, VIEW_H + 11, time)
  drawReadout(ctx, 242, VIEW_H + 8, 'TIME LEFT', formatClock(game.clock))
  drawReadout(ctx, 242, VIEW_H + 31, 'CODE CARDS', `${game.cards} OF ${CARDS_NEEDED}`)
  drawReadout(ctx, 242, VIEW_H + 54, 'SLEEP CODES', `${game.codes}`)
}

function makePanelBackground(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = SCREEN_W
  canvas.height = 80
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = C64.black
  ctx.fillRect(0, 0, SCREEN_W, 80)
  // The case, with rounded corners, a light top edge and a dark bottom edge.
  ctx.fillStyle = C64.cyan
  ctx.fillRect(6, 3, 308, 75)
  ctx.fillRect(4, 5, 312, 71)
  ctx.fillRect(5, 4, 310, 73)
  ctx.fillStyle = C64.white
  ctx.fillRect(7, 3, 306, 1)
  ctx.fillStyle = C64.grey
  ctx.fillRect(7, 77, 306, 1)

  drawButton(ctx, 12, 10, 'up', false)
  drawButton(ctx, 12, 34, 'down', false)
  drawButton(ctx, 12, 58, 'grid', false)

  // The screen, framed in hazard stripes.
  for (let y = 7; y < 73; y++) {
    for (let x = 46; x < 234; x++) {
      if (x >= 50 && x < 230 && y >= 11 && y < 69) continue
      ctx.fillStyle = ((x + y) >> 2) % 2 === 0 ? C64.yellow : C64.black
      ctx.fillRect(x, y, 1, 1)
    }
  }
  ctx.fillStyle = C64.lightGreen
  ctx.fillRect(50, 11, 180, 58)
  return canvas
}

function drawButton(ctx: CanvasRenderingContext2D, x: number, y: number, icon: 'up' | 'down' | 'grid', lit: boolean): void {
  const w = 26
  const h = 20
  ctx.fillStyle = C64.black
  ctx.fillRect(x + 1, y + 1, w, h)
  ctx.fillStyle = lit ? C64.lightBlue : C64.blue
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = C64.lightBlue
  ctx.fillRect(x, y, w, 1)
  ctx.fillRect(x, y, 1, h)
  ctx.fillStyle = lit ? C64.white : C64.yellow
  const cx = x + w / 2 - 1
  if (icon === 'grid') {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ctx.fillRect(cx - 5 + i * 4, y + 5 + j * 4, 3, 3)
    return
  }
  // An arrow: a triangle head and a short stem.
  for (let i = 0; i < 5; i++) {
    const row = icon === 'up' ? y + 4 + i : y + h - 5 - i
    ctx.fillRect(cx - i, row, i * 2 + 2, 1)
  }
  ctx.fillRect(cx - 1, icon === 'up' ? y + 9 : y + 5, 4, 6)
}

function drawReadout(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, value: string): void {
  drawText(ctx, label, x, y, C64.blue)
  ctx.fillStyle = C64.black
  ctx.fillRect(x, y + 8, 70, 11)
  drawText(ctx, value, x + 3, y + 10, C64.lightGreen)
}

/** The map of the complex: shafts you have used, rooms you know about, and where you are. */
function drawMap(ctx: CanvasRenderingContext2D, game: Game, x0: number, y0: number, time: number): void {
  const { world } = game
  const shaftX = (shaft: number) => x0 + 10 + shaft * 42
  const rowY = (row: number) => y0 + 5 + row * 18

  ctx.fillStyle = C64.black
  for (const shaft of game.visitedShafts) {
    const stops = world.stops(shaft)
    ctx.fillRect(shaftX(shaft), rowY(stops[0]) + 1, 2, rowY(stops[stops.length - 1]) - rowY(stops[0]) + 10)
  }

  for (const room of world.rooms) {
    const { doors } = room.layout
    const visited = game.visitedRooms.has(room.id)
    // A room shows up once you have seen its door from a shaft.
    const seen =
      visited ||
      (doors.left !== null && game.visitedShafts.has(room.col)) ||
      (doors.right !== null && game.visitedShafts.has(room.col + 1))
    if (!seen) continue
    const x = shaftX(room.col) + 6
    const y = rowY(room.row)
    const w = 30
    const h = 12
    ctx.fillStyle = C64.black
    if (doors.left !== null) ctx.fillRect(shaftX(room.col) + 2, y + 5, 4, 2)
    if (doors.right !== null) ctx.fillRect(x + w, y + 5, shaftX(room.col + 1) - x - w, 2)
    if (visited) {
      ctx.fillRect(x, y, w, h)
      const control = room.layout.furniture.some((f) => f.kind === 'mainframe')
      // Inside each visited room: how much furniture is left to search.
      drawTextCentered(ctx, control ? '*' : String(game.unsearched(room.id)), x + w / 2, y + 3, C64.lightGreen)
    } else {
      ctx.fillStyle = C64.darkGrey
      for (let i = 0; i < w; i += 2) {
        ctx.fillRect(x + i, y, 1, 1)
        ctx.fillRect(x + i, y + h - 1, 1, 1)
      }
      for (let j = 0; j < h; j += 2) {
        ctx.fillRect(x, y + j, 1, 1)
        ctx.fillRect(x + w - 1, y + j, 1, 1)
      }
    }
  }

  const elevator = game.elevator
  if (elevator && Math.floor(time * 3) % 2 === 0) {
    ctx.fillStyle = C64.red
    ctx.fillRect(shaftX(elevator.shaft) - 2, Math.round(rowY(0) + (elevator.y / FLOOR_GAP) * 18 + 3), 6, 6)
  }
}
