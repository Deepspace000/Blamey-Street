import { drawText, drawTextCentered, textWidth } from '../engine/font.ts'
import { CARDS_NEEDED, SCREEN_H, SCREEN_W } from '../game/constants.ts'
import type { Game } from '../game/game.ts'
import { C64 } from '../game/palette.ts'
import { FEET_X, FEET_Y, runningFrame } from './agent.ts'

/** Mission time as H:MM:SS. */
export function formatClock(seconds: number): string {
  const total = Math.ceil(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const STORY = [
  'BREAK INTO THE UNDERGROUND COMPLEX.',
  `SEARCH THE FURNITURE FOR ${CARDS_NEEDED} CODE CARDS,`,
  'THEN SHUT DOWN THE MAINFRAME.',
  'DODGE THE ROBOTS. YOU HAVE 6 HOURS.',
]

const CONTROLS: [string, string][] = [
  ['LEFT/RIGHT', 'RUN'],
  ['UP/DOWN', 'RIDE LIFTS AND ELEVATORS'],
  ['HOLD UP', 'SEARCH, USE A TERMINAL'],
  ['SPACE', 'SOMERSAULT'],
  ['P / M', 'PAUSE / SOUND ON OR OFF'],
]

export function drawTitle(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.fillStyle = C64.black
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  drawTextCentered(ctx, 'UNTITLED GAME', SCREEN_W / 2, 16, C64.yellow, 2)
  drawTextCentered(ctx, 'A SIDE-ON INFILTRATION GAME', SCREEN_W / 2, 36, C64.grey)
  STORY.forEach((line, i) => drawTextCentered(ctx, line, SCREEN_W / 2, 56 + i * 10, C64.white))
  CONTROLS.forEach(([keys, action], i) => {
    drawText(ctx, keys, 44, 110 + i * 10, C64.yellow)
    drawText(ctx, action, 116, 110 + i * 10, C64.lightBlue)
  })
  if (Math.floor(time * 2) % 2 === 0) drawTextCentered(ctx, 'PRESS SPACE TO START', SCREEN_W / 2, 176, C64.lightGreen)
  // The agent runs on the spot beside the title.
  ctx.drawImage(runningFrame((time * 2.4) % 1, 1), 20 - FEET_X, 34 - FEET_Y)
}

export function drawEnd(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  ctx.fillStyle = C64.black
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
  if (game.mode === 'won') {
    drawTextCentered(ctx, 'MISSION COMPLETE', SCREEN_W / 2, 60, C64.lightGreen, 2)
    drawTextCentered(ctx, 'THE MAINFRAME IS SHUT DOWN.', SCREEN_W / 2, 92, C64.white)
    drawTextCentered(ctx, `TIME LEFT ${formatClock(game.clock)}`, SCREEN_W / 2, 106, C64.yellow)
  } else {
    drawTextCentered(ctx, 'MISSION FAILED', SCREEN_W / 2, 60, C64.lightRed, 2)
    drawTextCentered(ctx, 'YOU RAN OUT OF TIME.', SCREEN_W / 2, 92, C64.white)
    drawTextCentered(ctx, `CODE CARDS FOUND: ${game.cards} OF ${CARDS_NEEDED}`, SCREEN_W / 2, 106, C64.yellow)
  }
  if (game.screenTime > 1 && Math.floor(time * 2) % 2 === 0) {
    drawTextCentered(ctx, 'PRESS SPACE', SCREEN_W / 2, 170, C64.lightGreen)
  }
}

/** A short message in a box at the top of the screen. */
export function drawMessage(ctx: CanvasRenderingContext2D, text: string): void {
  const w = textWidth(text)
  const x = Math.round(SCREEN_W / 2 - w / 2)
  ctx.fillStyle = C64.black
  ctx.fillRect(x - 4, 3, w + 8, 11)
  drawText(ctx, text, x, 5, C64.yellow)
}

export function drawPaused(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = C64.black
  ctx.fillRect(90, 80, 140, 36)
  ctx.fillStyle = C64.yellow
  ctx.fillRect(90, 80, 140, 1)
  ctx.fillRect(90, 115, 140, 1)
  drawTextCentered(ctx, 'PAUSED', SCREEN_W / 2, 88, C64.yellow)
  drawTextCentered(ctx, 'PRESS P TO CARRY ON', SCREEN_W / 2, 101, C64.white)
}
