import { drawText } from '../engine/font.ts'
import { COL_W, DOOR_H, FLOOR_H, LEVEL_Y, SCREEN_H, SCREEN_W, WALL_W } from '../game/constants.ts'
import type { Game } from '../game/game.ts'
import type { Box } from '../game/geometry.ts'
import type { Layout } from '../game/layout.ts'
import { C64, type Theme } from '../game/palette.ts'
import type { Player } from '../game/player.ts'
import type { Room } from '../game/room.ts'
import { agentFrame, FEET_X, FEET_Y } from './agent.ts'
import type { Art } from './art.ts'
import { MAINFRAME_LIGHTS, ROBOT_H, ROBOT_W, robotFrame } from './sprites.ts'

const LIGHT_COLORS = [C64.red, C64.yellow, C64.lightGreen, C64.cyan, C64.lightRed]

export function drawRoom(ctx: CanvasRenderingContext2D, game: Game, art: Art, time: number): void {
  const room = game.room!
  const { layout, theme } = game.roomDef!
  ctx.fillStyle = theme.background
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)

  drawLiftShafts(ctx, layout)
  drawWalls(ctx, layout, theme)
  drawFloors(ctx, layout, theme)
  for (const lift of room.lifts) ctx.drawImage(art.lift, lift.spec.x0, Math.round(lift.y))
  drawFurniture(ctx, room, art, time)
  drawRobots(ctx, room, time)
  if (room.orb) drawOrb(ctx, art, room.orb.x, room.orb.y, room.asleep)
  drawAgent(ctx, game.player, time)
  drawSearchBar(ctx, game.player)
}

/** Dotted rails showing where each lift can travel. */
function drawLiftShafts(ctx: CanvasRenderingContext2D, layout: Layout): void {
  ctx.fillStyle = C64.lightGrey
  for (const lift of layout.lifts) {
    const bottom = LEVEL_Y[lift.max] + FLOOR_H
    for (let y = LEVEL_Y[lift.min] - DOOR_H; y < bottom; y += 4) {
      ctx.fillRect(lift.x0, y, 1, 2)
      ctx.fillRect(lift.x1 - 1, y, 1, 2)
    }
  }
}

/** Brick walls down both sides, with a dark opening for each door. */
function drawWalls(ctx: CanvasRenderingContext2D, layout: Layout, theme: Theme): void {
  for (const [side, x] of [['left', 0], ['right', SCREEN_W - WALL_W]] as const) {
    for (let y = 0; y < SCREEN_H; y += 4) {
      ctx.fillStyle = theme.wall
      ctx.fillRect(x, y, WALL_W, 3)
      ctx.fillStyle = theme.wallLine
      ctx.fillRect(x, y + 3, WALL_W, 1)
      ctx.fillRect(x + ((y / 4) % 2 === 0 ? 2 : 6), y, 1, 3)
    }
    const level = layout.doors[side]
    if (level === null) continue
    const top = LEVEL_Y[level] - DOOR_H
    ctx.fillStyle = C64.black
    ctx.fillRect(x, top, WALL_W, DOOR_H)
    ctx.fillStyle = theme.wallLine
    ctx.fillRect(x, top - 1, WALL_W, 1)
  }
}

/** Floors are rows of 8-pixel blocks with a light top edge and a dark lower edge. */
function drawFloors(ctx: CanvasRenderingContext2D, layout: Layout, theme: Theme): void {
  for (const segment of layout.segments) {
    const y = LEVEL_Y[segment.level]
    for (let x = segment.x0; x < segment.x1; x += COL_W) {
      ctx.fillStyle = theme.floor
      ctx.fillRect(x, y, COL_W, FLOOR_H)
      ctx.fillStyle = theme.floorTop
      ctx.fillRect(x, y, COL_W, 1)
      ctx.fillStyle = theme.floorShade
      ctx.fillRect(x + COL_W - 1, y + 1, 1, FLOOR_H - 1)
      ctx.fillRect(x, y + FLOOR_H - 1, COL_W, 1)
    }
  }
}

function drawFurniture(ctx: CanvasRenderingContext2D, room: Room, art: Art, time: number): void {
  for (const { spec, state } of room.furniture) {
    const sprites = art.furniture[spec.kind]
    const image = state.searched ? sprites.searched : sprites.normal
    const x = spec.x0 + Math.floor((spec.x1 - spec.x0 - image.width) / 2)
    const y = LEVEL_Y[spec.level] - image.height + 1
    ctx.drawImage(image, x, y)
    if (spec.kind === 'mainframe') drawMainframeLights(ctx, x, y, time)
  }
}

function drawMainframeLights(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const { cols, rows } = MAINFRAME_LIGHTS
  const tick = Math.floor(time * 6)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col += 2) {
      // A cheap pseudo-random pattern that changes a few times a second.
      const n = (col * 7 + row * 13 + tick * 5 + ((col * row + tick) % 7)) % 11
      if (n > 5) continue
      ctx.fillStyle = LIGHT_COLORS[n % LIGHT_COLORS.length]
      ctx.fillRect(x + MAINFRAME_LIGHTS.x + col, y + MAINFRAME_LIGHTS.y + row, 1, 1)
    }
  }
}

function drawRobots(ctx: CanvasRenderingContext2D, room: Room, time: number): void {
  for (const robot of room.robots) {
    const x = Math.round(robot.x)
    ctx.drawImage(robotFrame(robot, room.asleep, time), x - ROBOT_W / 2, robot.y - ROBOT_H + 1)
    if (room.asleep) {
      const rise = (time * 6) % 8
      drawText(ctx, 'Z', x + 3, robot.y - ROBOT_H - 6 - rise, C64.blue)
    } else if (robot.mode === 'charge') {
      drawSparks(ctx, x + robot.dir * 7, robot.y - 10, 5)
    }
    const beam = robot.beam()
    if (beam) drawBolt(ctx, beam)
  }
}

/** A jagged electric bolt along the beam. */
function drawBolt(ctx: CanvasRenderingContext2D, beam: Box): void {
  const middle = Math.round((beam.y0 + beam.y1) / 2)
  let y = middle
  for (let x = Math.round(beam.x0); x < beam.x1; x += 2) {
    y = Math.max(middle - 2, Math.min(middle + 2, y + (Math.random() < 0.5 ? -1 : 1)))
    ctx.fillStyle = C64.cyan
    ctx.fillRect(x, y - 1, 2, 3)
    ctx.fillStyle = C64.white
    ctx.fillRect(x, y, 2, 1)
  }
}

function drawSparks(ctx: CanvasRenderingContext2D, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i % 2 ? C64.cyan : C64.white
    ctx.fillRect(x + Math.round((Math.random() - 0.5) * 10), y + Math.round((Math.random() - 0.5) * 10), 1, 1)
  }
}

function drawOrb(ctx: CanvasRenderingContext2D, art: Art, x: number, y: number, asleep: boolean): void {
  ctx.drawImage(art.orb, Math.round(x) - 5, Math.round(y) - 5)
  if (!asleep) drawSparks(ctx, Math.round(x), Math.round(y), 3)
}

function drawAgent(ctx: CanvasRenderingContext2D, player: Player, time: number): void {
  const frame = agentFrame(player, time)
  if (frame) ctx.drawImage(frame, Math.round(player.x) - FEET_X, Math.round(player.y) - FEET_Y - 1)
}

/** How far through searching: a small bar over the agent's head. */
function drawSearchBar(ctx: CanvasRenderingContext2D, player: Player): void {
  const item = player.searchTarget
  if (!item) return
  const x = Math.round(player.x) - 12
  const y = Math.round(player.y) - 36
  ctx.fillStyle = C64.black
  ctx.fillRect(x - 1, y - 1, 26, 5)
  ctx.fillStyle = C64.yellow
  ctx.fillRect(x, y, Math.round(24 * (item.state.progress / item.spec.searchTime)), 3)
}
