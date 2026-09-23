import { Pixels, rgb } from '../engine/pixels.ts'
import { createRng } from '../engine/rng.ts'
import { C64 } from '../game/palette.ts'
import type { Player } from '../game/player.ts'

/**
 * The agent is drawn from a skeleton: joint angles make a pose, and the pose
 * is filled in with solid, tapered limbs, so every frame keeps the same body.
 * Angles are in radians for an agent facing right. Legs and arms: 0 hangs
 * straight down, positive swings forward. Knees bend backward, elbows forward.
 * "Near" limbs are on the viewer's side and drawn on top.
 */
interface Pose {
  lean: number
  nearThigh: number
  nearKnee: number
  farThigh: number
  farKnee: number
  nearArm: number
  nearElbow: number
  farArm: number
  farElbow: number
  /** Turn of the whole body around the hips, forward positive (for the somersault). */
  spin?: number
  /** Fixed hip height. Without it, the lower foot stands on the ground. */
  hipHeight?: number
}

interface Point {
  x: number
  y: number
}

const THIGH = 7
const SHIN = 7
const TORSO = 9
const UPPER_ARM = 5.5
const FOREARM = 5
const NECK = 1.5
const HEAD = 2.9

/** Frame size, and where the feet touch the ground inside each frame. */
export const AGENT_W = 48
export const AGENT_H = 48
export const FEET_X = 24
export const FEET_Y = 40

interface Ink {
  shirt: number
  shirtShade: number
  nearLeg: number
  farLeg: number
  hair: number
  face: number
  outline: number
}

const INKS = {
  // White shirt, black trousers and hair, like a secret agent.
  normal: {
    shirt: rgb(C64.white),
    shirtShade: rgb(C64.lightGrey),
    nearLeg: rgb(C64.black),
    farLeg: rgb(C64.darkGrey),
    hair: rgb(C64.black),
    face: rgb(C64.white),
    outline: rgb(C64.black),
  },
  // Flat flash colors for when a bolt hits.
  grey: flat(C64.grey, C64.darkGrey),
  white: flat(C64.white, C64.lightBlue),
  black: flat(C64.black, C64.darkGrey),
} satisfies Record<string, Ink>

function flat(fill: string, edge: string): Ink {
  const c = rgb(fill)
  return { shirt: c, shirtShade: c, nearLeg: c, farLeg: c, hair: c, face: c, outline: rgb(edge) }
}

const STAND: Pose = {
  lean: 0.03,
  nearThigh: 0.06,
  nearKnee: 0.06,
  farThigh: -0.06,
  farKnee: 0.06,
  nearArm: 0.12,
  nearElbow: 0.2,
  farArm: -0.12,
  farElbow: 0.2,
}

// One leg through a running stride, as [phase, thigh, knee]. The other leg is half a stride behind.
const STRIDE_KEYS: [number, number, number][] = [
  [0, 0.55, 0.2], // foot lands ahead
  [0.12, 0.2, 0.45], // takes the weight
  [0.3, -0.4, 0.3], // pushes back
  [0.42, -0.75, 0.4], // toes off
  [0.55, -0.45, 1.5], // heel lifts
  [0.68, 0.25, 2.2], // heel up to the seat
  [0.82, 1.0, 1.7], // knee drives high
  [0.93, 0.95, 0.85], // shin reaches forward
  [1, 0.55, 0.2],
]

function strideAt(phase: number): [number, number] {
  const p = ((phase % 1) + 1) % 1
  for (let i = 1; i < STRIDE_KEYS.length; i++) {
    const [p1, thigh1, knee1] = STRIDE_KEYS[i]
    if (p > p1) continue
    const [p0, thigh0, knee0] = STRIDE_KEYS[i - 1]
    const f = (p - p0) / (p1 - p0)
    return [thigh0 + (thigh1 - thigh0) * f, knee0 + (knee1 - knee0) * f]
  }
  return [STRIDE_KEYS[0][1], STRIDE_KEYS[0][2]]
}

function runPose(phase: number): Pose {
  const [nearThigh, nearKnee] = strideAt(phase)
  const [farThigh, farKnee] = strideAt(phase + 0.5)
  // Each arm swings against the leg on its own side.
  const swing = Math.cos(2 * Math.PI * phase)
  return {
    lean: 0.3,
    nearThigh,
    nearKnee,
    farThigh,
    farKnee,
    nearArm: -0.85 * swing,
    nearElbow: 1.5 - 0.3 * swing,
    farArm: 0.85 * swing,
    farElbow: 1.5 + 0.3 * swing,
  }
}

const STRETCHED: Pose = {
  lean: 0.1,
  nearThigh: -0.05,
  nearKnee: 0.15,
  farThigh: -0.25,
  farKnee: 0.5,
  nearArm: 2.6,
  nearElbow: 0.6,
  farArm: 2.4,
  farElbow: 0.7,
  hipHeight: 13,
}

// Knees to the chest, heels to the seat, arms hugging the shins.
const TUCKED: Pose = {
  lean: 0.9,
  nearThigh: 2.3,
  nearKnee: 2.8,
  farThigh: 2.1,
  farKnee: 2.7,
  nearArm: -0.3,
  nearElbow: 1.2,
  farArm: -0.1,
  farElbow: 1.1,
  hipHeight: 13,
}

/** The somersault: a diving forward roll in 13 frames. */
const JUMP_FRAMES: Pose[] = [
  // Gather: a small crouch, arms back.
  { lean: 0.2, nearThigh: 0.35, nearKnee: 0.7, farThigh: 0.15, farKnee: 0.6, nearArm: -0.7, nearElbow: 0.3, farArm: -0.9, farElbow: 0.3 },
  // Spring: legs straighten, arms swing up, the body tips forward.
  { lean: 0.45, nearThigh: -0.15, nearKnee: 0.2, farThigh: -0.45, farKnee: 0.3, nearArm: 2.2, nearElbow: 0.2, farArm: 1.9, farElbow: 0.3, hipHeight: 14, spin: 0.2 },
  // Dive, then fly flat out with arms reaching ahead.
  { ...STRETCHED, spin: 0.9 },
  { ...STRETCHED, spin: 1.45 },
  // Curl up and roll over.
  { lean: 0.45, nearThigh: 1.1, nearKnee: 1.3, farThigh: 0.9, farKnee: 1.1, nearArm: 2.0, nearElbow: 0.8, farArm: 1.8, farElbow: 0.9, hipHeight: 13, spin: 2.0 },
  { ...TUCKED, spin: 2.7 },
  { ...TUCKED, spin: 3.4 },
  { ...TUCKED, spin: 4.1 },
  // Open out and bring the legs down.
  { lean: 0.4, nearThigh: 1.2, nearKnee: 1.0, farThigh: 1.0, farKnee: 0.9, nearArm: 1.6, nearElbow: 0.5, farArm: 1.4, farElbow: 0.6, hipHeight: 13, spin: 4.9 },
  { lean: 0.2, nearThigh: 0.45, nearKnee: 0.3, farThigh: 0.2, farKnee: 0.45, nearArm: 2.0, nearElbow: 0.3, farArm: 1.7, farElbow: 0.4, hipHeight: 13, spin: 5.6 },
  { lean: 0.25, nearThigh: 0.35, nearKnee: 0.3, farThigh: 0.1, farKnee: 0.25, nearArm: 1.4, nearElbow: 0.3, farArm: 1.2, farElbow: 0.4, hipHeight: 13.5, spin: 6.1 },
  // Land: absorb the fall, then straighten up.
  { lean: 0.5, nearThigh: 1.0, nearKnee: 1.6, farThigh: 0.8, farKnee: 1.5, nearArm: 1.2, nearElbow: 0.3, farArm: 1.0, farElbow: 0.4 },
  { lean: 0.15, nearThigh: 0.3, nearKnee: 0.5, farThigh: 0.15, farKnee: 0.4, nearArm: 0.5, nearElbow: 0.3, farArm: 0.3, farElbow: 0.3 },
]

/** Where each somersault frame starts, as a share of the jump (0 to 1). */
const JUMP_TIMES = [0, 0.06, 0.13, 0.22, 0.31, 0.4, 0.49, 0.58, 0.67, 0.76, 0.84, 0.91, 0.96]

const FALLING: Pose = {
  lean: -0.15,
  nearThigh: 0.45,
  nearKnee: 0.9,
  farThigh: -0.2,
  farKnee: 0.5,
  nearArm: 2.8,
  nearElbow: 0.3,
  farArm: 2.5,
  farElbow: 0.4,
}

// Hit by a bolt: hunched over, arms jerked up.
const SHOCKED: Pose = {
  lean: 0.3,
  nearThigh: 0.8,
  nearKnee: 1.3,
  farThigh: 0.6,
  farKnee: 1.2,
  nearArm: 2.3,
  nearElbow: 1.3,
  farArm: 2.0,
  farElbow: 1.5,
}

// Searching: seen from behind, facing the furniture.
const SEARCH_ROWS = [
  '....kkkkk....',
  '...kkkkkkk...',
  '...kkkkkkk...',
  '...kkkkkkk...',
  '....kkkkk....',
  '.....lll.....',
  '..wwwwwwwww..',
  '.wwwwwwwwwww.',
  '.wwwwwwwwwww.',
  '.wlwwwwwwwlw.',
  'wl.wwwwwww.lw',
  'wl.wwwwwww.lw',
  'wl.wwwlwww.lw',
  'wl.wwwlwww.lw',
  'wl.wwwwwww.lw',
  'll.wwwwwww.ll',
  '...kkkkkkk...',
  '...kkkkkkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '...kkk.kkk...',
  '..kkkk.kkkk..',
]

function skeleton(p: Pose) {
  const drop = (thigh: number, knee: number) => THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh - knee)
  const height = p.hipHeight ?? Math.max(drop(p.nearThigh, p.nearKnee), drop(p.farThigh, p.farKnee))
  const hip = { x: 0, y: -height }
  const along = (from: Point, angle: number, length: number): Point => ({
    x: from.x + length * Math.sin(angle),
    y: from.y + length * Math.cos(angle),
  })
  const up = { x: Math.sin(p.lean), y: -Math.cos(p.lean) }
  const shoulder = { x: hip.x + TORSO * up.x, y: hip.y + TORSO * up.y }
  const head = { x: shoulder.x + (NECK + HEAD) * up.x, y: shoulder.y + (NECK + HEAD) * up.y }
  const leg = (thigh: number, knee: number) => {
    const kneeAt = along(hip, thigh, THIGH)
    const shin = thigh - knee
    const ankle = along(kneeAt, shin, SHIN)
    // The shoe points forward, square to the shin.
    return { knee: kneeAt, ankle, toe: { x: ankle.x + 3 * Math.cos(shin), y: ankle.y - 3 * Math.sin(shin) } }
  }
  const arm = (upper: number, elbow: number) => {
    const elbowAt = along(shoulder, upper, UPPER_ARM)
    return { elbow: elbowAt, hand: along(elbowAt, upper + elbow, FOREARM) }
  }
  const body = {
    hip,
    shoulder,
    head,
    near: leg(p.nearThigh, p.nearKnee),
    far: leg(p.farThigh, p.farKnee),
    nearArm: arm(p.nearArm, p.nearElbow),
    farArm: arm(p.farArm, p.farElbow),
  }
  if (p.spin) {
    const cos = Math.cos(p.spin)
    const sin = Math.sin(p.spin)
    const { near, far, nearArm, farArm } = body
    for (const q of [shoulder, head, near.knee, near.ankle, near.toe, far.knee, far.ankle, far.toe, nearArm.elbow, nearArm.hand, farArm.elbow, farArm.hand]) {
      const dx = q.x - hip.x
      const dy = q.y - hip.y
      q.x = hip.x + dx * cos - dy * sin
      q.y = hip.y + dx * sin + dy * cos
    }
  }
  return body
}

function paint(pose: Pose, ink: Ink): Pixels {
  const image = new Pixels(AGENT_W, AGENT_H)
  const body = skeleton(pose)
  const at = (q: Point): Point => ({ x: FEET_X + q.x, y: FEET_Y + q.y })
  const hip = at(body.hip)
  const shoulder = at(body.shoulder)
  const head = at(body.head)
  const length = Math.hypot(shoulder.x - hip.x, shoulder.y - hip.y)
  const up = { x: (shoulder.x - hip.x) / length, y: (shoulder.y - hip.y) / length }
  const back = { x: up.y, y: -up.x }

  // Far side first, so the near side covers it.
  image.limb(shoulder, at(body.farArm.elbow), 2, 2, ink.shirtShade)
  image.limb(at(body.farArm.elbow), at(body.farArm.hand), 2, 1.5, ink.shirtShade)
  image.limb(hip, at(body.far.knee), 3.5, 3, ink.farLeg)
  image.limb(at(body.far.knee), at(body.far.ankle), 3, 2.2, ink.farLeg)
  image.limb(at(body.far.ankle), at(body.far.toe), 2, 1.6, ink.hair)

  // The body, with a shaded strip down the back, and the neck.
  image.limb(hip, shoulder, 4.2, 5.2, ink.shirt)
  image.line(hip.x + back.x * 1.6, hip.y + back.y * 1.6, shoulder.x + back.x * 2.1, shoulder.y + back.y * 2.1, ink.shirtShade)
  image.limb(shoulder, head, 2, 2, ink.face)

  image.limb(hip, at(body.near.knee), 3.5, 3, ink.nearLeg)
  image.limb(at(body.near.knee), at(body.near.ankle), 3, 2.2, ink.nearLeg)
  image.limb(at(body.near.ankle), at(body.near.toe), 2, 1.6, ink.hair)

  // The head: hair on top and at the back, face in front.
  for (let y = Math.floor(head.y - HEAD - 1); y <= head.y + HEAD + 1; y++) {
    for (let x = Math.floor(head.x - HEAD - 1); x <= head.x + HEAD + 1; x++) {
      const vx = x + 0.5 - head.x
      const vy = y + 0.5 - head.y
      if (vx * vx + vy * vy > HEAD * HEAD) continue
      const top = vx * up.x + vy * up.y
      const rear = vx * back.x + vy * back.y
      image.set(x, y, top > 0.6 || rear > 0.8 ? ink.hair : ink.face)
    }
  }

  image.limb(shoulder, at(body.nearArm.elbow), 2, 2, ink.shirt)
  image.limb(at(body.nearArm.elbow), at(body.nearArm.hand), 2, 1.5, ink.shirt)

  image.outline(ink.outline)
  return image
}

/** The electrified agent breaking up into scattered pixels. `amount` goes from 0 to 1. */
function dissolve(source: Pixels, amount: number): Pixels {
  const image = new Pixels(source.width, source.height)
  // The same seed every time, so each pixel keeps its own path from frame to frame.
  const random = createRng(7)
  for (let i = 0; i < source.data.length; i++) {
    const [gone, drift, sink] = [random(), random(), random()]
    const color = source.data[i]
    if (!color || gone < amount) continue
    const x = (i % source.width) + Math.round((drift - 0.5) * 10 * amount)
    const y = Math.floor(i / source.width) + Math.round(sink * 8 * amount)
    image.set(x, y, color)
  }
  return image
}

const RUN_FRAMES = 15
const FLASH_STEP = 0.05
const FLASHES: (keyof typeof INKS)[] = ['grey', 'grey', 'white', 'black', 'normal', 'white', 'black', 'grey', 'white', 'black', 'grey', 'white']
const DISSOLVE_FRAMES = 16
const DISSOLVE_TIME = 1.2

const cache = new Map<string, HTMLCanvasElement>()

function frame(key: string, facing: 1 | -1, make: () => Pixels): HTMLCanvasElement {
  const fullKey = `${key}:${facing}`
  let canvas = cache.get(fullKey)
  if (!canvas) {
    const image = make()
    canvas = (facing === 1 ? image : image.flipped()).toCanvas()
    cache.set(fullKey, canvas)
  }
  return canvas
}

function searchImage(): Pixels {
  const colors = { k: rgb(C64.black), w: rgb(C64.white), l: rgb(C64.lightGrey) }
  const rows = SEARCH_ROWS
  const image = new Pixels(AGENT_W, AGENT_H)
  // Stand the back view on the same feet line as the other frames.
  image.draw(Pixels.fromRows(rows, colors), FEET_X - Math.floor(rows[0].length / 2), FEET_Y + 1 - rows.length)
  image.outline(rgb(C64.black))
  return image
}

/** The frame for the agent standing still. */
export function standingFrame(facing: 1 | -1): HTMLCanvasElement {
  return frame('stand', facing, () => paint(STAND, INKS.normal))
}

/** A frame of the running cycle, `phase` from 0 to 1. */
export function runningFrame(phase: number, facing: 1 | -1): HTMLCanvasElement {
  const i = Math.floor((((phase % 1) + 1) % 1) * RUN_FRAMES) % RUN_FRAMES
  return frame(`run${i}`, facing, () => paint(runPose(i / RUN_FRAMES), INKS.normal))
}

/** A frame of the somersault, `progress` from 0 to 1. */
export function jumpingFrame(progress: number, facing: 1 | -1): HTMLCanvasElement {
  let i = JUMP_TIMES.length - 1
  while (i > 0 && progress < JUMP_TIMES[i]) i--
  return frame(`jump${i}`, facing, () => paint(JUMP_FRAMES[i], INKS.normal))
}

/** A frame of being electrified, `time` seconds after the hit. Null once nothing is left. */
export function electrifiedFrame(time: number, facing: 1 | -1): HTMLCanvasElement | null {
  const flash = Math.floor(time / FLASH_STEP)
  if (flash < FLASHES.length) return frame(`shock-${FLASHES[flash]}`, facing, () => paint(SHOCKED, INKS[FLASHES[flash]]))
  const step = Math.floor(((time - FLASHES.length * FLASH_STEP) / DISSOLVE_TIME) * DISSOLVE_FRAMES)
  if (step >= DISSOLVE_FRAMES) return null
  return frame(`dissolve${step}`, facing, () => dissolve(paint(SHOCKED, INKS.normal), (step + 1) / (DISSOLVE_FRAMES + 1)))
}

/** The frame for the agent right now, or null when they should not be drawn. */
export function agentFrame(player: Player): HTMLCanvasElement | null {
  const { facing } = player
  switch (player.state) {
    case 'stand':
    case 'lift':
      return standingFrame(facing)
    case 'run':
      return runningFrame(player.stride, facing)
    case 'search':
      return frame('search', 1, searchImage)
    case 'fall':
      return frame('fall', facing, () => paint(FALLING, INKS.normal))
    case 'jump':
      return jumpingFrame(player.jumpProgress, facing)
    case 'dead':
      if (player.cause === 'pit') return frame('fall', facing, () => paint(FALLING, INKS.normal))
      return electrifiedFrame(player.time, facing)
  }
}
