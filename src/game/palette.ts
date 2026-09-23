/** The 16 colors of the Commodore 64 (the "Colodore" palette). */
export const C64 = {
  black: '#000000',
  white: '#ffffff',
  red: '#813338',
  cyan: '#75cec8',
  purple: '#8e3c97',
  green: '#56ac4d',
  blue: '#2e2c9b',
  yellow: '#edf171',
  orange: '#8e5029',
  brown: '#553800',
  lightRed: '#c46c71',
  darkGrey: '#4a4a4a',
  grey: '#7b7b7b',
  lightGreen: '#a9ff9f',
  lightBlue: '#706deb',
  lightGrey: '#b2b2b2',
} as const

/** Colors for one room. */
export interface Theme {
  background: string
  floor: string
  floorTop: string
  floorShade: string
  wall: string
  wallLine: string
}

export const THEMES = {
  blue: { background: C64.white, floor: C64.lightBlue, floorTop: C64.white, floorShade: C64.blue, wall: C64.lightBlue, wallLine: C64.blue },
  purple: { background: C64.white, floor: C64.purple, floorTop: C64.lightRed, floorShade: C64.black, wall: C64.purple, wallLine: C64.lightRed },
  green: { background: C64.white, floor: C64.green, floorTop: C64.lightGreen, floorShade: C64.darkGrey, wall: C64.green, wallLine: C64.lightGreen },
  orange: { background: C64.white, floor: C64.orange, floorTop: C64.yellow, floorShade: C64.brown, wall: C64.orange, wallLine: C64.brown },
  red: { background: C64.white, floor: C64.red, floorTop: C64.lightRed, floorShade: C64.black, wall: C64.red, wallLine: C64.lightRed },
  cyan: { background: C64.white, floor: C64.cyan, floorTop: C64.white, floorShade: C64.grey, wall: C64.cyan, wallLine: C64.grey },
  grey: { background: C64.white, floor: C64.grey, floorTop: C64.lightGrey, floorShade: C64.darkGrey, wall: C64.grey, wallLine: C64.darkGrey },
  control: { background: C64.black, floor: C64.darkGrey, floorTop: C64.grey, floorShade: C64.black, wall: C64.darkGrey, wallLine: C64.grey },
} satisfies Record<string, Theme>
