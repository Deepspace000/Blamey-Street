// Sizes are in pixels, speeds in pixels per second, times in seconds.

/** The screen, the size of a Commodore 64 display. */
export const SCREEN_W = 320
export const SCREEN_H = 200

/** A room is a grid of 40 columns and 4 floor levels. */
export const COL_W = 8
export const ROOM_COLS = 40
export const LEVELS = 4
/** Height of each level's floor surface. Level 0 is the top. */
export const LEVEL_Y = [48, 96, 144, 192] as const
export const FLOOR_H = 5
export const WALL_W = 8
export const DOOR_H = 36

/** The level whose floor is at height `y`, or -1 if `y` is between levels. */
export function levelAt(y: number): number {
  return LEVEL_Y.findIndex((floorY) => Math.abs(floorY - y) < 0.5)
}

// The agent.
export const PLAYER_HALF_W = 4
export const PLAYER_H = 24
export const RUN_SPEED = 64
export const JUMP_SPEED = 80
export const JUMP_TIME = 0.7
export const JUMP_HEIGHT = 22
/** How many columns one jump covers. */
export const JUMP_COLS = Math.round((JUMP_SPEED * JUMP_TIME) / COL_W)
export const GRAVITY = 700
export const MAX_FALL_SPEED = 320
export const LIFT_SPEED = 60
/** Seconds from dying to starting again at the door. */
export const DEATH_TIME = 2.2

// Robots and the orb.
export const ROBOT_HALF_W = 6
export const ROBOT_H = 17
export const PATROL_SPEED = 18
export const HUNT_SPEED = 34
/** How far a robot notices the agent on its own level. */
export const ROBOT_SIGHT = 150
export const ZAP_RANGE = 64
export const ORB_SPEED = 20

// The mission.
export const CARDS_NEEDED = 6
export const SLEEP_CODES = 5
export const MISSION_TIME = 6 * 60 * 60
/** Mission clock seconds that pass per real second. */
export const CLOCK_SPEED = 10
export const DEATH_PENALTY = 10 * 60
export const SLEEP_TIME = 20
