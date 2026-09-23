import type { Sound } from './engine/audio.ts'
import type { Sfx } from './game/game.ts'

/** Plays one of the game's sound effects. Every sound is synthesized; there are no sound files. */
export function playSfx(sound: Sound, name: Sfx): void {
  switch (name) {
    case 'start':
      notes(sound, [392, 523, 659, 784], 0.09, 'square', 0.08)
      break
    case 'step':
      sound.noise({ dur: 0.025, vol: 0.05, filter: 'highpass', freq: 3000 })
      break
    case 'jump':
      sound.tone({ freq: 180, to: 540, dur: 0.2, type: 'square', vol: 0.06 })
      break
    case 'land':
      sound.noise({ dur: 0.07, vol: 0.12, filter: 'lowpass', freq: 500 })
      break
    case 'lift':
      sound.tone({ freq: 90, to: 60, dur: 0.12, type: 'square', vol: 0.08 })
      break
    case 'tick':
      sound.tone({ freq: 1800, dur: 0.02, type: 'square', vol: 0.03 })
      break
    case 'card':
      notes(sound, [523, 659, 784, 1047, 1319], 0.07, 'square', 0.08)
      break
    case 'code':
      notes(sound, [784, 1175], 0.1, 'triangle', 0.12)
      break
    case 'nothing':
      sound.tone({ freq: 220, to: 150, dur: 0.22, type: 'sawtooth', vol: 0.06 })
      break
    case 'sleep':
      sound.tone({ freq: 1200, to: 80, dur: 0.9, type: 'triangle', vol: 0.14 })
      break
    case 'denied':
      notes(sound, [196, 147], 0.16, 'square', 0.07)
      break
    case 'charge':
      sound.tone({ freq: 300, to: 2400, dur: 0.5, type: 'sawtooth', vol: 0.04 })
      break
    case 'zap':
      sound.noise({ dur: 0.4, vol: 0.16, filter: 'bandpass', freq: 4000, to: 900, q: 3 })
      break
    case 'death':
      sound.noise({ dur: 0.7, vol: 0.2, filter: 'bandpass', freq: 2500, to: 200 })
      sound.tone({ freq: 700, to: 55, dur: 1, type: 'sawtooth', vol: 0.1, vibrato: 40 })
      break
    case 'scream':
      sound.tone({ freq: 900, to: 140, dur: 1.4, type: 'sawtooth', vol: 0.12, vibrato: 30 })
      break
    case 'depart':
      sound.tone({ freq: 440, to: 330, dur: 0.12, type: 'triangle', vol: 0.08 })
      break
    case 'arrive':
      // Ding-dong.
      sound.tone({ freq: 1568, dur: 0.5, type: 'triangle', vol: 0.1 })
      sound.tone({ freq: 1319, dur: 0.6, type: 'triangle', vol: 0.08, delay: 0.14 })
      break
    case 'door':
      sound.noise({ dur: 0.3, vol: 0.07, filter: 'bandpass', freq: 300, to: 2000, q: 1.5 })
      break
    case 'win':
      notes(sound, [523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.12, 'square', 0.08)
      break
    case 'lose':
      notes(sound, [392, 370, 349, 330, 311, 294], 0.22, 'triangle', 0.1)
      break
  }
}

/** Plays notes one after another, `step` seconds apart. */
function notes(sound: Sound, freqs: number[], step: number, type: OscillatorType, vol: number): void {
  freqs.forEach((freq, i) => sound.tone({ freq, dur: step * 1.1, type, vol, delay: i * step }))
}
