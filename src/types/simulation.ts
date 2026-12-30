import type { ActionState, Sign } from './actions';

// Positions and sizes are in pixels, with y pointing down. Speeds are in px/s.

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** An axis-aligned box. x and y are its top-left corner. */
export interface Box extends Point {
  readonly width: number;
  readonly height: number;
}

export type RobotKind = 'dummy' | 'turret' | 'rifle-bot';

export interface RobotPlacement {
  readonly kind: RobotKind;
  /** Bottom-centre of the robot, in pixels. For a wall turret, its centre. */
  readonly position: Point;
  /** Horizontal limits its body must stay within. Only for robots that walk. */
  readonly patrol?: { readonly left: number; readonly right: number };
}

export interface RoomLayout {
  /** One string per tile row, top first. '#' solid, '=' thin platform, '.' empty. */
  readonly tiles: readonly string[];
  /** Bottom-centre of the player, in pixels. */
  readonly playerStart: Point;
  readonly robots: readonly RobotPlacement[];
}

export interface PlayerState {
  readonly body: Box;
  readonly facing: -1 | 1;
  /** Direction shots travel. Never 0, 0. */
  readonly aim: { readonly x: Sign; readonly y: Sign };
  readonly posture: 'standing' | 'running' | 'airborne' | 'prone';
  readonly hitsLeft: number;
  /** Blinking and safe from hits. */
  readonly isProtected: boolean;
  readonly isDead: boolean;
}

export type RobotPhase = 'idle' | 'walking' | 'warning' | 'firing' | 'recovering' | 'staggered' | 'destroyed';

export interface RobotState {
  readonly id: number;
  readonly kind: RobotKind;
  readonly body: Box;
  readonly facing: -1 | 1;
  readonly phase: RobotPhase;
  /** Rifle-bot only: the current or next burst. High and low are level; aimed follows shotDirection. */
  readonly burst?: 'high' | 'low' | 'aimed';
  /** Unit vector of the coming shots, for drawing a warning. Set while warning or firing. */
  readonly shotDirection?: Point;
  readonly hitsTaken: number;
  /** Hits needed to destroy it. */
  readonly toughness: number;
  /** 0 undamaged, then one more for each visible change. */
  readonly damageStage: number;
}

export interface BulletState {
  readonly id: number;
  readonly owner: 'player' | 'enemy';
  readonly body: Box;
  readonly velocity: Point;
}

export interface SimulationState {
  readonly player: PlayerState;
  readonly robots: readonly RobotState[];
  readonly bullets: readonly BulletState[];
  /** Top-left of the visible area. Bullets end at its edges. */
  readonly camera: Point;
  /** The robot most recently hit, for the on-screen counter. */
  readonly lastRobotHitId: number | null;
}

/** Things that happened during an update, for effects and sound. */
export type SimulationEvent =
  | { readonly type: 'player-fired'; readonly at: Point }
  | { readonly type: 'enemy-fired'; readonly at: Point; readonly robotId: number }
  | { readonly type: 'robot-hit'; readonly at: Point; readonly robotId: number }
  | { readonly type: 'robot-damaged'; readonly robotId: number; readonly damageStage: number }
  | { readonly type: 'robot-destroyed'; readonly at: Point; readonly robotId: number }
  | { readonly type: 'robot-returned'; readonly robotId: number }
  | { readonly type: 'player-hit'; readonly hitsLeft: number }
  | { readonly type: 'player-died'; readonly at: Point }
  | { readonly type: 'restarted' };

/** The whole game world, with no knowledge of Phaser. */
export interface GameSimulation {
  readonly state: SimulationState;
  /**
   * Advance by real elapsed seconds. Runs zero or more fixed steps, so a press
   * must be remembered until a step has used it.
   */
  update(elapsedSeconds: number, actions: ActionState): readonly SimulationEvent[];
}
