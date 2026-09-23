import { Pixels, rgb } from '../engine/pixels.ts'
import { C64 } from '../game/palette.ts'
import { TUCK_END, TUCK_START, type Player } from '../game/player.ts'

/**
 * The agent is drawn from a stick skeleton, so every pose (running, the
 * somersault, searching) comes from a handful of joint angles.
 * Angles are in radians, for an agent facing right. Legs and arms: 0 hangs
 * straight down and positive swings forward. Knees bend backward, elbows forward.
 */
interface Pose {
  lean: number
  frontThigh: number
  frontKnee: number
  backThigh: number
  backKnee: number
  frontArm: number
  frontElbow: number
  backArm: number
  backElbow: number
  /** Turn of the whole body around the hips, forward positive. */
  spin?: number
  /** Fixed hip height. Without it the lower foot is planted on the ground. */
  hipHeight?: number
}

interface Point {
  x: number
  y: number
}

const THIGH = 6
const SHIN = 7
const TORSO = 8
const UPPER_ARM = 5
const FOREARM = 5
const HEAD = 2.5

/** Frame size, and where the feet touch the ground inside the frame. */
export const AGENT_W = 40
export const AGENT_H = 44
export const FEET_X = 20
export const FEET_Y = 36

interface Colors {
  shirt: number
  shirtShade: number
  pants: number
  pantsShade: number
  skin: number
  hair: number
  outline: number
}

const NORMAL: Colors = {
  shirt: rgb(C64.white),
  shirtShade: rgb(C64.lightGrey),
  pants: rgb(C64.darkGrey),
  pantsShade: rgb(C64.black),
  skin: rgb(C64.lightRed),
  hair: rgb(C64.black),
  outline: rgb(C64.black),
}

// The flash when a robot's bolt hits.
const SHOCKED: Colors = {
  shirt: rgb(C64.cyan),
  shirtShade: rgb(C64.cyan),
  pants: rgb(C64.white),
  pantsShade: rgb(C64.lightBlue),
  skin: rgb(C64.white),
  hair: rgb(C64.lightBlue),
  outline: rgb(C64.blue),
}

const STAND: Pose = {
  lean: 0.02,
  frontThigh: 0.06,
  frontKnee: 0.08,
  backThigh: -0.06,
  backKnee: 0.05,
  frontArm: 0.12,
  frontElbow: 0.25,
  backArm: -0.12,
  backElbow: 0.2,
}

function runPose(phase: number): Pose {
  const a = phase * Math.PI * 2
  return {
    lean: 0.22,
    frontThigh: 0.65 * Math.sin(a),
    frontKnee: 0.25 + 1.2 * Math.max(0, Math.cos(a)),
    backThigh: -0.65 * Math.sin(a),
    backKnee: 0.25 + 1.2 * Math.max(0, -Math.cos(a)),
    frontArm: -0.7 * Math.sin(a),
    frontElbow: 1.4,
    backArm: 0.7 * Math.sin(a),
    backElbow: 1.4,
  }
}

const TAKEOFF: Pose = {
  lean: 0.1,
  frontThigh: 0.15,
  frontKnee: 0.1,
  backThigh: -0.35,
  backKnee: 0.2,
  frontArm: 2.6,
  frontElbow: 0.2,
  backArm: 2.3,
  backElbow: 0.3,
}

// Knees pulled to the chest, heels to the seat, arms hugging the shins.
function tuckPose(spin: number): Pose {
  return {
    lean: 0.7,
    frontThigh: 2.0,
    frontKnee: 2.7,
    backThigh: 1.8,
    backKnee: 2.6,
    frontArm: 0.9,
    frontElbow: 0.5,
    backArm: 0.7,
    backElbow: 0.6,
    spin,
    hipHeight: 13,
  }
}

const LANDING: Pose = {
  lean: 0.5,
  frontThigh: 1.0,
  frontKnee: 1.6,
  backThigh: 0.8,
  backKnee: 1.5,
  frontArm: 1.2,
  frontElbow: 0.3,
  backArm: 1.0,
  backElbow: 0.4,
}

const FALLING: Pose = {
  lean: -0.1,
  frontThigh: 0.3,
  frontKnee: 0.6,
  backThigh: -0.3,
  backKnee: 0.4,
  frontArm: 2.7,
  frontElbow: 0.3,
  backArm: 2.3,
  backElbow: 0.3,
}

function searchPose(phase: number): Pose {
  const wiggle = 0.25 * Math.sin(phase * Math.PI * 2)
  return { ...STAND, lean: 0.1, frontArm: 1.9 + wiggle, frontElbow: 0.5, backArm: 1.6 - wiggle, backElbow: 0.6 }
}

const SHOCK: Pose = {
  lean: -0.05,
  frontThigh: 0.35,
  frontKnee: 0.1,
  backThigh: -0.35,
  backKnee: 0.1,
  frontArm: 2.2,
  frontElbow: 0.1,
  backArm: 2.0,
  backElbow: 0.1,
}

function skeleton(p: Pose) {
  const drop = (thigh: number, knee: number) => THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh - knee)
  const hipHeight = p.hipHeight ?? Math.max(drop(p.frontThigh, p.frontKnee), drop(p.backThigh, p.backKnee))
  const hip = { x: 0, y: -hipHeight }
  const reach = (from: Point, angle: number, length: number): Point => ({
    x: from.x + length * Math.sin(angle),
    y: from.y + length * Math.cos(angle),
  })
  const shoulder = { x: hip.x + TORSO * Math.sin(p.lean), y: hip.y - TORSO * Math.cos(p.lean) }
  const head = { x: shoulder.x + (HEAD + 1) * Math.sin(p.lean), y: shoulder.y - (HEAD + 1) * Math.cos(p.lean) }
  const leg = (thigh: number, knee: number) => {
    const kneePoint = reach(hip, thigh, THIGH)
    const shin = thigh - knee
    const foot = reach(kneePoint, shin, SHIN)
    // The shoe points forward, square to the shin.
    const toe = { x: foot.x + 2 * Math.cos(shin), y: foot.y - 2 * Math.sin(shin) }
    return { knee: kneePoint, foot, toe }
  }
  const arm = (upper: number, elbow: number) => {
    const elbowPoint = reach(shoulder, upper, UPPER_ARM)
    return { elbow: elbowPoint, hand: reach(elbowPoint, upper + elbow, FOREARM) }
  }
  const parts = {
    hip,
    shoulder,
    head,
    frontLeg: leg(p.frontThigh, p.frontKnee),
    backLeg: leg(p.backThigh, p.backKnee),
    frontArm: arm(p.frontArm, p.frontElbow),
    backArm: arm(p.backArm, p.backElbow),
  }
  if (p.spin) {
    const cos = Math.cos(p.spin)
    const sin = Math.sin(p.spin)
    const turn = (q: Point) => {
      const dx = q.x - hip.x
      const dy = q.y - hip.y
      q.x = hip.x + dx * cos - dy * sin
      q.y = hip.y + dx * sin + dy * cos
    }
    const { frontLeg, backLeg, frontArm, backArm } = parts
    for (const q of [shoulder, parts.head, frontLeg.knee, frontLeg.foot, frontLeg.toe, backLeg.knee, backLeg.foot, backLeg.toe, frontArm.elbow, frontArm.hand, backArm.elbow, backArm.hand]) {
      turn(q)
    }
  }
  return parts
}

function paint(pose: Pose, colors: Colors): Pixels {
  const image = new Pixels(AGENT_W, AGENT_H)
  const s = skeleton(pose)
  const at = (q: Point) => [FEET_X + q.x, FEET_Y + q.y] as const
  const line = (a: Point, b: Point, color: number, size: number) => image.line(...at(a), ...at(b), color, size)

  line(s.shoulder, s.backArm.elbow, colors.shirtShade, 2)
  line(s.backArm.elbow, s.backArm.hand, colors.shirtShade, 1)
  image.set(...at(s.backArm.hand), colors.skin)
  line(s.hip, s.backLeg.knee, colors.pantsShade, 2)
  line(s.backLeg.knee, s.backLeg.foot, colors.pantsShade, 2)
  line(s.backLeg.foot, s.backLeg.toe, colors.hair, 1)

  line(s.hip, s.shoulder, colors.shirt, 3)
  line(s.hip, s.frontLeg.knee, colors.pants, 2)
  line(s.frontLeg.knee, s.frontLeg.foot, colors.pants, 2)
  line(s.frontLeg.foot, s.frontLeg.toe, colors.hair, 2)

  const [hx, hy] = at(s.head)
  image.disc(hx, hy, HEAD, colors.skin)
  // Hair on the top and back of the head.
  for (let y = Math.floor(hy - HEAD); y <= hy; y++) {
    for (let x = Math.floor(hx - HEAD); x <= hx + HEAD; x++) {
      const back = x < hx - 0.5 || y < hy - 1
      if (back && image.get(x, y) === colors.skin) image.set(x, y, colors.hair)
    }
  }

  line(s.shoulder, s.frontArm.elbow, colors.shirt, 2)
  line(s.frontArm.elbow, s.frontArm.hand, colors.shirt, 1)
  image.set(...at(s.frontArm.hand), colors.skin)

  image.outline(colors.outline)
  return image
}

const RUN_FRAMES = 8
const SPIN_FRAMES = 16
const SEARCH_FRAMES = 4

const cache = new Map<string, HTMLCanvasElement>()

function frame(key: string, facing: 1 | -1, make: () => Pose, colors = NORMAL): HTMLCanvasElement {
  const fullKey = `${key}:${facing}:${colors === NORMAL ? 'n' : 's'}`
  let canvas = cache.get(fullKey)
  if (!canvas) {
    const image = paint(make(), colors)
    canvas = (facing === 1 ? image : image.flipped()).toCanvas()
    cache.set(fullKey, canvas)
  }
  return canvas
}

/** The frame for the agent standing still, facing `facing`. */
export function standingFrame(facing: 1 | -1): HTMLCanvasElement {
  return frame('stand', facing, () => STAND)
}

/** A frame of the running cycle, `phase` from 0 to 1. */
export function runningFrame(phase: number, facing: 1 | -1): HTMLCanvasElement {
  const i = Math.floor(phase * RUN_FRAMES) % RUN_FRAMES
  return frame(`run${i}`, facing, () => runPose(i / RUN_FRAMES))
}

/** The frame for the agent right now, or null when they should not be drawn. */
export function agentFrame(player: Player, time: number): HTMLCanvasElement | null {
  const { facing } = player
  switch (player.state) {
    case 'stand':
    case 'lift':
      return standingFrame(facing)
    case 'run':
      return runningFrame(player.stride, facing)
    case 'search': {
      const i = Math.floor(time * 6) % SEARCH_FRAMES
      return frame(`search${i}`, facing, () => searchPose(i / SEARCH_FRAMES))
    }
    case 'fall':
      return frame('fall', facing, () => FALLING)
    case 'jump': {
      const t = player.jumpProgress
      if (t < TUCK_START) return frame('takeoff', facing, () => TAKEOFF)
      if (t > TUCK_END) return frame('landing', facing, () => LANDING)
      const i = Math.floor(((t - TUCK_START) / (TUCK_END - TUCK_START)) * SPIN_FRAMES) % SPIN_FRAMES
      return frame(`tuck${i}`, facing, () => tuckPose((i / SPIN_FRAMES) * Math.PI * 2))
    }
    case 'dead':
      if (player.cause === 'pit') return frame('fall', facing, () => FALLING)
      if (player.time > 1.2) return null
      return frame('shock', facing, () => SHOCK, Math.floor(player.time * 16) % 2 ? SHOCKED : NORMAL)
  }
}
