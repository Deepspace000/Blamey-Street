import { describe, expect, it } from 'vitest'
import { Keys } from '../engine/input.ts'
import { Game, PLAYER_SIZE, PLAYER_SPEED } from './game.ts'

const STEP = 1 / 60

/** Runs the game for `seconds` of game time. */
function run(game: Game, seconds: number) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) game.update(STEP)
}

describe('Game', () => {
  it('starts with the player in the middle of the screen', () => {
    const game = new Game(new Keys(), 800, 600)
    expect(game.x).toBe((800 - PLAYER_SIZE) / 2)
    expect(game.y).toBe((600 - PLAYER_SIZE) / 2)
  })

  it('moves the player PLAYER_SPEED pixels per second', () => {
    const keys = new Keys()
    const game = new Game(keys, 4000, 4000)
    const startX = game.x
    keys.press('ArrowRight')
    run(game, 1)
    expect(game.x - startX).toBeCloseTo(PLAYER_SPEED)
  })

  it('moves diagonally at the same speed', () => {
    const keys = new Keys()
    const game = new Game(keys, 4000, 4000)
    const startX = game.x
    const startY = game.y
    keys.press('KeyD')
    keys.press('KeyS')
    run(game, 1)
    expect(Math.hypot(game.x - startX, game.y - startY)).toBeCloseTo(PLAYER_SPEED)
  })

  it('keeps the player on screen', () => {
    const keys = new Keys()
    const game = new Game(keys, 800, 600)
    keys.press('ArrowLeft')
    keys.press('ArrowUp')
    run(game, 10)
    expect(game.x).toBe(0)
    expect(game.y).toBe(0)
  })
})
