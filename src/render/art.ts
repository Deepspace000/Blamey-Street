import { FLOOR_H } from '../game/constants.ts'
import type { FurnitureKind } from '../game/layout.ts'
import { makeRock } from './rock.ts'
import { makeFurniture, makeLift, makeOrb, type FurnitureArt } from './sprites.ts'

/** Images drawn once at startup and reused every frame. */
export interface Art {
  furniture: Record<FurnitureKind, FurnitureArt>
  orb: HTMLCanvasElement
  /** A lift platform, 3 columns wide. */
  lift: HTMLCanvasElement
  rockLeft: HTMLCanvasElement
  rockRight: HTMLCanvasElement
}

export const ROCK_W = 136
export const ROCK_H = 240

export function makeArt(): Art {
  return {
    furniture: makeFurniture(),
    orb: makeOrb(),
    lift: makeLift(24, FLOOR_H),
    rockLeft: makeRock(ROCK_W, ROCK_H, 11).toCanvas(),
    rockRight: makeRock(ROCK_W, ROCK_H, 29).toCanvas(),
  }
}
