import './style.css'
import { Keys, listenToKeyboard } from './engine/input.ts'
import { runLoop } from './engine/loop.ts'
import { fitCanvas } from './engine/screen.ts'
import { Game } from './game/game.ts'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ctx = canvas.getContext('2d')!

const keys = new Keys()
listenToKeyboard(keys)

const size = fitCanvas(canvas, ctx)
const game = new Game(keys, size.width, size.height)

window.addEventListener('resize', () => {
  const { width, height } = fitCanvas(canvas, ctx)
  game.resize(width, height)
})

runLoop({
  update(dt) {
    game.update(dt)
    keys.endStep()
  },
  render(alpha) {
    game.render(ctx, alpha)
  },
})
