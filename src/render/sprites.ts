import { Pixels, rgb } from '../engine/pixels.ts'
import type { FurnitureKind, RobotKind } from '../game/layout.ts'
import { C64 } from '../game/palette.ts'
import type { Robot } from '../game/robot.ts'

/** Pixel-art colors: one character per color. '.' is transparent. */
const COLORS: Record<string, number> = {
  k: rgb(C64.black),
  w: rgb(C64.white),
  l: rgb(C64.lightGrey),
  g: rgb(C64.grey),
  G: rgb(C64.darkGrey),
  r: rgb(C64.red),
  R: rgb(C64.lightRed),
  y: rgb(C64.yellow),
  o: rgb(C64.orange),
  b: rgb(C64.brown),
  n: rgb(C64.green),
  N: rgb(C64.lightGreen),
  u: rgb(C64.blue),
  U: rgb(C64.lightBlue),
  c: rgb(C64.cyan),
  p: rgb(C64.purple),
}

/** The mainframe: two tape-reel windows, a panel of lights, and cabinet doors. 30×28. */
function mainframeRows(): string[] {
  const reels = ['kkkkkkkkkkk', 'klllllllllk', 'kllGGGGGllk', 'klGGwwwGGlk', 'kllGGGGGllk', 'klllllllllk', 'kllGGGGGllk', 'klGGwwwGGlk', 'kllGGGGGllk', 'klllllllllk', 'kkkkkkkkkkk']
  const plain = 'l' + 'g'.repeat(28) + 'l'
  return [
    'l'.repeat(30),
    plain,
    ...reels.map((row) => 'lg' + row + 'gggg' + row + 'gl'),
    plain,
    'lgG' + 'G'.repeat(24) + 'Ggl',
    ...Array.from({ length: 4 }, () => 'lgG' + 'k'.repeat(24) + 'Ggl'),
    'lgG' + 'G'.repeat(24) + 'Ggl',
    plain,
    plain,
    plain,
    'l' + 'g'.repeat(6) + 'GGGG' + 'g'.repeat(8) + 'GGGG' + 'g'.repeat(6) + 'l',
    plain,
    plain,
    'l' + 'G'.repeat(28) + 'l',
    'l'.repeat(30),
    '.GG' + '.'.repeat(24) + 'GG.',
  ]
}

// Furniture, seen from the front. Each gets a black outline, which adds a pixel on every side.
const FURNITURE_ART: Record<FurnitureKind, string[]> = {
  desk: [
    'yyyyyyyyyyyyyyyyyyyyyy',
    'oooooooooooooooooooooo',
    'bbbbbbbbbbbbbbbbbbbbbb',
    '.ob..........bbbbbbbb.',
    '.ob..........boooooob.',
    '.ob..........booyyoob.',
    '.ob..........boooooob.',
    '.ob..........bbbbbbbb.',
    '.ob..........boooooob.',
    '.ob..........booyyoob.',
    '.ob..........boooooob.',
    '.ob..........bbbbbbbb.',
    '.ob..........booyyoob.',
    '.bb..........bbbbbbbb.',
  ],
  computer: [
    'llllllllllllll',
    'lkkkkkkkkkkkkl',
    'lknnnnnnnnnnkl',
    'lknNNNnnNNnnkl',
    'lknnnnnnnnnnkl',
    'lknNNnNNNnnnkl',
    'lknnnnnnnnnnkl',
    'lkkkkkkkkkkkkl',
    'llllllllllllgl',
    '.....gggg.....',
    '..llllllllll..',
    '..lGlGlGlGlG..',
    'oooooooooooooo',
    'bbbbbbbbbbbbbb',
    '.b..........b.',
    '.b..........b.',
    '.b..........b.',
  ],
  bookshelf: [
    'bbbbbbbbbbbbbb',
    'bu.RR.y.nn.U.b',
    'buRRRyy.nnUUcb',
    'buRRRyyonnUUcb',
    'buRRRyyonnUUcb',
    'buRRRyyonnUUcb',
    'bbbbbbbbbbbbbb',
    'b.nn..pp..u..b',
    'bynnwwppGGuuRb',
    'bynnwwppGGuuRb',
    'bynnwwppGGuuRb',
    'bynnwwppGGuuRb',
    'bbbbbbbbbbbbbb',
    'bc..RR.y..nnob',
    'bcuuRR.yUUnnob',
    'bcuuRRgyUUnnob',
    'bcuuRRgyUUnnob',
    'bcuuRRgyUUnnob',
    'bbbbbbbbbbbbbb',
    'booooobbooooob',
    'booooobbooooob',
    'boooyobboyooob',
    'booooobbooooob',
    'bbbbbbbbbbbbbb',
  ],
  plant: [
    '..n...',
    'n.nN.n',
    '.nNnNn',
    'nNnnNn',
    'NnNnnN',
    '.nnNn.',
    'nNnnNn',
    '.nNnn.',
    '..nn..',
    'RRRRRR',
    'oooooo',
    '.oooo.',
    '.oooo.',
    '.oooo.',
    '..oo..',
  ],
  lamp: [
    '.wwww.',
    'wwwwww',
    'wwwwwl',
    'wwwwwl',
    'llllll',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '..gg..',
    '.gggg.',
    'gGGGGg',
  ],
  armchair: [
    '..UUUUUUUUUU..',
    '.UUuuuuuuuuUU.',
    '.UuuuuuuuuuuU.',
    '.UuuuuuuuuuuU.',
    'UUUuuuuuuuuUUU',
    'UuUuuuuuuuuUuU',
    'UuUUUUUUUUUUuU',
    'UuUUUUUUUUUUuU',
    'UuuuuuuuuuuuuU',
    'UUUUUUUUUUUUUU',
    '.bb........bb.',
    '.bb........bb.',
  ],
  cabinet: [
    'gggggggggggggg',
    'gllllllllllllg',
    'gllllGGGGllllg',
    'gllllllllllllg',
    'gllllllllllllg',
    'gggggggggggggg',
    'gllllllllllllg',
    'gllllGGGGllllg',
    'gllllllllllllg',
    'gllllllllllllg',
    'gggggggggggggg',
    'gllllllllllllg',
    'gllllGGGGllllg',
    'gllllllllllllg',
    'gllllllllllllg',
    'gggggggggggggg',
    '.G..........G.',
  ],
  vending: [
    'RRRRRRRRRRRRRR',
    'RrrrrrrrrrrrrR',
    'RrwwwwwwwwrrrR',
    'RrwyyNNccwrggR',
    'RrwyyNNccwrykR',
    'RrwwwwwwwwrggR',
    'RrwRRuuyywrrrR',
    'RrwRRuuyywrgkR',
    'RrwwwwwwwwrggR',
    'RrwNNccRRwrkkR',
    'RrwNNccRRwrrrR',
    'RrwwwwwwwwrrrR',
    'RrwyyRRuuwrrrR',
    'RrwyyRRuuwrrrR',
    'RrwwwwwwwwrrrR',
    'RrrrrrrrrrrrrR',
    'RrrrrrrrrrrrrR',
    'RrrkkkkkkkkrrR',
    'RrrkkkkkkkkrrR',
    'RrrrrrrrrrrrrR',
    'RrrrrrrrrrrrrR',
    'RRRRRRRRRRRRRR',
    '.GG........GG.',
  ],
  sofa: [
    '..RRRRRRRRRRRRRRRRRR..',
    '.RRrrrrrrrrrrrrrrrrRR.',
    '.RrrrrrrrrrrrrrrrrrrR.',
    'RRRrrrrrrrrrrrrrrrrRRR',
    'RrRRRRRRRRRRRRRRRRRRrR',
    'RrRrrrrrrrRRrrrrrrrRrR',
    'RrRRRRRRRRRRRRRRRRRRrR',
    'RrrrrrrrrrrrrrrrrrrrrR',
    'RRRRRRRRRRRRRRRRRRRRRR',
    '.bb................bb.',
  ],
  terminal: [
    'UUUUUUUUUUUUUU',
    'UuuuuuuuuuuuuU',
    'UukkkkkkkkkkuU',
    'UukcccccccckuU',
    'UukcwccccwckuU',
    'UukccwccwcckuU',
    'UukcccwwccckuU',
    'UukcccccccckuU',
    'UukkkkkkkkkkuU',
    'UuuuuuuuuuuuuU',
    'UUUUUUUUUUUUUU',
    '.UulululululU.',
    '.UuuuuuuuuuuU.',
    '.UulululululU.',
    '.UuuuuuuuuuuU.',
    '.UuuuuRRuuuuU.',
    '.UuuuuRRuuuuU.',
    '.UuuuuuuuuuuU.',
    '.UUUUUUUUUUUU.',
  ],
  mainframe: mainframeRows(),
}

/** Where the mainframe's blinking lights go, inside its (outlined) frame. */
export const MAINFRAME_LIGHTS = { x: 4, y: 16, cols: 24, rows: 4 }

export interface FurnitureArt {
  normal: HTMLCanvasElement
  /** Faded, to show it has been searched. */
  searched: HTMLCanvasElement
}

function outlined(rows: string[]): Pixels {
  const image = Pixels.fromRows(rows, COLORS).padded(1)
  image.outline(COLORS.k)
  return image
}

export function makeFurniture(): Record<FurnitureKind, FurnitureArt> {
  const white = rgb(C64.white)
  const art = {} as Record<FurnitureKind, FurnitureArt>
  for (const [kind, rows] of Object.entries(FURNITURE_ART) as [FurnitureKind, string[]][]) {
    const image = outlined(rows)
    art[kind] = { normal: image.toCanvas(), searched: image.tinted(white, 0.6).toCanvas() }
  }
  return art
}

// Security robots: a domed body with a visor, colored stripes, and treads.
const ROBOT_ROWS = [
  '....wwwwww....',
  '..wwwwwwwwww..',
  '.wwwwwwwwwwwl.',
  '.wwwwwwwwwwwl.',
  'kkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkk',
  '.wwwwwwwwwwwl.',
  '.sssssssssssS.',
  '.wwwwwwwwwwwl.',
  '.sssssssssssS.',
  '.wwwwwwwwwwwl.',
  '.sssssssssssS.',
  '..wwwwwwwwwl..',
  '..gggggggggg..',
  '.TTTTTTTTTTTT.',
  '..gggggggggg..',
]

const ROBOT_COLORS: Record<RobotKind, { stripe: string; stripeShade: string; eye: string }> = {
  patrol: { stripe: C64.grey, stripeShade: C64.darkGrey, eye: C64.cyan },
  zap: { stripe: C64.red, stripeShade: C64.black, eye: C64.yellow },
  hunt: { stripe: C64.purple, stripeShade: C64.black, eye: C64.lightRed },
}

/** Robot frames are this size; the robot's feet are at the bottom middle. */
export const ROBOT_W = 16
export const ROBOT_H = 19

const robotCache = new Map<string, HTMLCanvasElement>()

/** The frame for a robot right now. */
export function robotFrame(robot: Robot, asleep: boolean, time: number): HTMLCanvasElement {
  const scan = asleep ? -1 : robot.mode === 'charge' ? 3 + (Math.floor(time * 20) % 2) : Math.floor(time * 3) % 3
  const tread = Math.floor(robot.travel / 3) % 2
  const key = `${robot.kind}:${scan}:${tread}:${robot.dir}`
  let canvas = robotCache.get(key)
  if (!canvas) {
    const colors = ROBOT_COLORS[robot.kind]
    const image = Pixels.fromRows(ROBOT_ROWS, {
      ...COLORS,
      s: rgb(colors.stripe),
      S: rgb(colors.stripeShade),
      T: COLORS.g,
    })
    for (let x = 1; x < 13; x++) if ((x + tread) % 2 === 0) image.set(x, 15, COLORS.G)
    if (scan >= 0) {
      // The eye sweeps along the visor; while charging it flashes white.
      const eye = scan >= 3 ? (scan === 3 ? COLORS.w : rgb(colors.eye)) : rgb(colors.eye)
      const x = scan >= 3 ? 9 : 7 + scan
      image.rect(x, 5, 3, 1, eye)
    }
    const framed = image.padded(1)
    framed.outline(COLORS.k)
    canvas = (robot.dir === 1 ? framed : framed.flipped()).toCanvas()
    robotCache.set(key, canvas)
  }
  return canvas
}

const ORB_ROWS = ['...kkkk...', '.kkkkkkkk.', '.kwwkkkkk.', 'kkwkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkGk', '.kkkkkkGk.', '.kkkkkkkk.', '...kkkk...']

export function makeOrb(): HTMLCanvasElement {
  return Pixels.fromRows(ORB_ROWS, COLORS).toCanvas()
}

/** A lift platform: yellow and black hazard stripes. */
export function makeLift(width: number, height: number): HTMLCanvasElement {
  const image = new Pixels(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) image.set(x, y, ((x + y) >> 2) % 2 === 0 ? COLORS.y : COLORS.k)
  }
  return image.toCanvas()
}
