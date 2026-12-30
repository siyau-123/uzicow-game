import { ActionKeys } from '../../../src/core/ActionKeys';
import { Simulation } from '../../../src/mechanics/Simulation';
import type {
  Box,
  BulletState,
  PlayerState,
  RobotPlacement,
  RobotState,
  RoomLayout,
  SimulationEvent,
  SimulationState,
} from '../../../src/types/simulation';

// Plays the simulation the way a person would: with keys, one frame at a time.
// Numbers in these tests come from docs/design/test-room.md, never from src/config,
// so that a wrong constant fails a test.

export const FRAME_RATES = [30, 60, 144];

export const KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  jump: 'KeyZ',
  fire: 'KeyX',
  hold: 'KeyC',
  restart: 'KeyR',
} as const;

export type Key = keyof typeof KEYS;

export const FLOOR_Y = 240;
const ROOM_ROWS = 17;
const FLOOR_ROWS = 2;

/** An empty room with a floor at FLOOR_Y. */
export function flatRoom(startX: number, robots: readonly RobotPlacement[] = [], columns = 60): RoomLayout {
  return {
    tiles: [
      ...Array<string>(ROOM_ROWS - FLOOR_ROWS).fill('.'.repeat(columns)),
      ...Array<string>(FLOOR_ROWS).fill('#'.repeat(columns)),
    ],
    playerStart: { x: startX, y: FLOOR_Y },
    robots,
  };
}

/** A rifle-bot that cannot leave its spot. */
export function fixedRifleBot(x: number): RobotPlacement {
  return { kind: 'rifle-bot', position: { x, y: FLOOR_Y }, patrol: { left: x - 8, right: x + 8 } };
}

export type TimedEvent = SimulationEvent & { readonly time: number };

export class Play {
  readonly simulation: Simulation;
  /** Everything that has happened, with the time at the end of its frame. */
  readonly events: TimedEvent[] = [];
  private readonly keys = new ActionKeys();
  private frames = 0;

  constructor(
    readonly layout: RoomLayout,
    readonly fps = 60,
  ) {
    this.simulation = new Simulation(layout);
  }

  get time(): number {
    return this.frames / this.fps;
  }

  get state(): SimulationState {
    return this.simulation.state;
  }

  get player(): PlayerState {
    return this.state.player;
  }

  get x(): number {
    return centreX(this.player.body);
  }

  get feet(): number {
    return feetOf(this.player.body);
  }

  bullets(owner: BulletState['owner']): BulletState[] {
    return this.state.bullets.filter((bullet) => bullet.owner === owner);
  }

  robot(id = 0): RobotState {
    const robot = this.state.robots[id];
    if (!robot) throw new Error(`No robot ${id}`);
    return robot;
  }

  press(...keys: Key[]): this {
    for (const key of keys) this.keys.keyDown(KEYS[key]);
    return this;
  }

  release(...keys: Key[]): this {
    for (const key of keys) this.keys.keyUp(KEYS[key]);
    return this;
  }

  /** Down and up again within one frame. */
  tap(key: Key): this {
    return this.press(key).release(key);
  }

  loseFocus(): this {
    this.keys.releaseAll();
    return this;
  }

  frame(seconds = 1 / this.fps): TimedEvent[] {
    this.frames += seconds * this.fps;
    const events = this.simulation.update(seconds, this.keys.read()).map((event) => ({ ...event, time: this.time }));
    this.events.push(...events);
    return events;
  }

  run(seconds: number, eachFrame?: () => void): this {
    const end = this.frames + Math.round(seconds * this.fps);
    while (this.frames < end) {
      this.frame();
      eachFrame?.();
    }
    return this;
  }

  /** Runs until the condition holds and returns the time. Throws if it never does. */
  until(condition: () => boolean, limit = 15): number {
    const end = this.time + limit;
    while (!condition()) {
      if (this.time > end) throw new Error(`Condition not met within ${limit} s`);
      this.frame();
    }
    return this.time;
  }

  /** Runs until the player has left the ground and come back to it. Returns the landing time. */
  untilLanded(eachFrame: () => void = () => {}): number {
    this.until(() => this.player.posture === 'airborne', 1);
    return this.until(() => {
      eachFrame();
      return this.player.posture !== 'airborne' || this.player.isDead;
    });
  }

  untilEvent<T extends SimulationEvent['type']>(type: T, limit = 15): Extract<TimedEvent, { type: T }> {
    let found: TimedEvent | undefined;
    const end = this.time + limit;
    while (!found) {
      if (this.time > end) throw new Error(`No ${type} within ${limit} s`);
      found = this.frame().find((event) => event.type === type);
    }
    return found as Extract<TimedEvent, { type: T }>;
  }

  count(type: SimulationEvent['type']): number {
    return this.events.filter((event) => event.type === type).length;
  }

  /** Shoots single bullets until the robot has taken this many hits in total. */
  hitUntil(hits: number, id = 0): this {
    while (this.robot(id).hitsTaken < hits) {
      const before = this.robot(id).hitsTaken;
      this.tap('fire');
      this.until(() => this.robot(id).hitsTaken > before, 3);
    }
    return this;
  }
}

export function centreX(body: Box): number {
  return body.x + body.width / 2;
}

export function feetOf(body: Box): number {
  return body.y + body.height;
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Whether the box is inside a solid tile or has left the room sideways. */
export function isInsideSolid(layout: RoomLayout, box: Box): boolean {
  const hair = 1e-6;
  const lastColumn = Math.floor((box.x + box.width - hair) / 16);
  const lastRow = Math.floor((box.y + box.height - hair) / 16);
  for (let row = Math.floor((box.y + hair) / 16); row <= lastRow; row++) {
    for (let column = Math.floor((box.x + hair) / 16); column <= lastColumn; column++) {
      if (column < 0 || column >= (layout.tiles[0]?.length ?? 0)) return true;
      if (layout.tiles[row]?.[column] === '#') return true;
    }
  }
  return false;
}

/** Follows the next three enemy shots and reports whether any of them hit the player. Touching a robot ends it as a miss. */
export function nextBurstHits(play: Play, eachFrame: () => void = () => {}): boolean {
  const burst = new Set<number>();
  const older = new Set(play.bullets('enemy').map(({ id }) => id));
  let fired = 0;
  for (let i = 0; i < play.fps * 6; i++) {
    eachFrame();
    const before = play.bullets('enemy');
    const events = play.frame();
    const after = new Set<number>();
    for (const { id } of play.bullets('enemy')) {
      after.add(id);
      if (!older.has(id) && burst.size < 3) burst.add(id);
    }
    fired += events.filter(({ type }) => type === 'enemy-fired').length;
    if (events.some(({ type }) => type === 'player-hit')) {
      const { body } = play.player;
      if (play.state.robots.some((robot) => robot.phase !== 'destroyed' && overlaps(robot.body, body))) return false;
      const near: Box = { x: body.x - 6, y: body.y - 6, width: body.width + 12, height: body.height + 12 };
      return before.some((bullet) => burst.has(bullet.id) && !after.has(bullet.id) && overlaps(bullet.body, near));
    }
    if (fired >= 3 && ![...burst].some((id) => after.has(id))) return false;
  }
  throw new Error('The burst never ended');
}
