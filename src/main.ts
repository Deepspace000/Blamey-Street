import './style.css'
import { Sound } from './engine/audio.ts'
import { Keys, listenToKeyboard, pollGamepad } from './engine/input.ts'
import { runLoop } from './engine/loop.ts'
import { createPixelScreen } from './engine/screen.ts'
import { SCREEN_H, SCREEN_W } from './game/constants.ts'
import { readControls } from './game/controls.ts'
import { Game } from './game/game.ts'
import { makeArt } from './render/art.ts'
import { drawGame } from './render/draw.ts'
import { playSfx } from './sfx.ts'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ctx = createPixelScreen(canvas, SCREEN_W, SCREEN_H)

const keys = new Keys()
listenToKeyboard(keys)

// Browsers only allow sound after a key press or click.
const sound = new Sound()
window.addEventListener('keydown', (event) => {
  sound.unlock()
  if (event.code === 'KeyM') sound.setMuted(!sound.isMuted)
})
window.addEventListener('pointerdown', () => sound.unlock())

const game = new Game({ play: (name) => playSfx(sound, name) })
const art = makeArt()

// In the dev server only, `game` is available in the browser console for poking around.
if (import.meta.env.DEV) Object.assign(window, { game })

runLoop({
  update(dt) {
    pollGamepad(keys)
    game.update(dt, readControls(keys))
    keys.endStep()
  },
  render() {
    drawGame(ctx, game, art, performance.now() / 1000, sound.isMuted)
    const running = !game.paused
    sound.drone('elevator', running && game.mode === 'elevator' && game.elevator!.moving, { freq: 48, vol: 0.08, filter: 260 })
    sound.drone('lift', running && game.mode === 'room' && game.player.state === 'lift', { freq: 70, vol: 0.06, filter: 420 })
  },
})
