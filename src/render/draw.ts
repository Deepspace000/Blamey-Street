import { drawText } from '../engine/font.ts'
import type { Game } from '../game/game.ts'
import { C64 } from '../game/palette.ts'
import type { Art } from './art.ts'
import { drawRoom } from './drawRoom.ts'
import { drawEnd, drawMessage, drawPaused, drawTitle } from './drawScreens.ts'
import { drawShaft } from './drawShaft.ts'

/** Draws the whole screen for the game's current state. `time` is in seconds, for animations. */
export function drawGame(ctx: CanvasRenderingContext2D, game: Game, art: Art, time: number, muted: boolean): void {
  switch (game.mode) {
    case 'title':
      drawTitle(ctx, time)
      break
    case 'elevator':
      drawShaft(ctx, game, art, time)
      break
    case 'room':
      drawRoom(ctx, game, art, time)
      break
    case 'won':
    case 'lost':
      drawEnd(ctx, game, time)
      break
  }
  if (game.messageTime > 0 && (game.mode === 'room' || game.mode === 'elevator')) drawMessage(ctx, game.message)
  if (game.paused) drawPaused(ctx)
  if (muted) {
    ctx.fillStyle = C64.black
    ctx.fillRect(250, 3, 57, 11)
    drawText(ctx, 'SOUND OFF', 252, 5, C64.lightGrey)
  }
}
