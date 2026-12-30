import { GAME_HEIGHT, GAME_WIDTH } from '../config/display';
import { PLAYER } from '../config/player';
import { ROBOT } from '../config/robots';
import { ENEMY_BULLET, UZI } from '../config/weapons';
import { WORLD } from '../config/world';
import type { ActionState } from '../types/actions';
import type { Box, GameSimulation, Point, RoomLayout, SimulationEvent, SimulationState } from '../types/simulation';
import { type Bullet, Bullets } from './Bullets';
import { createRobot } from './createRobot';
import { centreOf, clamp, overlaps } from './geometry';
import { Player, type Presses } from './Player';
import type { Robot, Target } from './Robot';
import { TileMap } from './TileMap';
import { isDone } from './time';

const NO_PRESSES = { jump: false, fire: false, restart: false, duringFreeze: false };

/** Runs a room in fixed steps, so the result does not depend on the frame rate. */
export class Simulation implements GameSimulation {
  private readonly tiles: TileMap;
  private readonly bullets: Bullets;
  private player!: Player;
  private robots: Robot[] = [];
  private camera: Point = { x: 0, y: 0 };
  private lastRobotHitId: number | null = null;

  private unusedTime = 0;
  private freezeLeft = 0;
  private restartLeft = 0;
  /** Presses no step has used yet. */
  private waiting = { ...NO_PRESSES };
  private events: SimulationEvent[] = [];
  private currentState: SimulationState;

  constructor(private readonly layout: RoomLayout) {
    this.tiles = new TileMap(layout.tiles);
    this.bullets = new Bullets(this.tiles);
    this.reset();
    this.currentState = this.snapshot();
  }

  /** A snapshot: it does not change when the simulation moves on. */
  get state(): SimulationState {
    return this.currentState;
  }

  update(elapsedSeconds: number, actions: ActionState): readonly SimulationEvent[] {
    this.events = [];
    this.waiting.jump ||= actions.jumpPressed;
    this.waiting.fire ||= actions.firePressed;
    this.waiting.restart ||= actions.restartPressed;

    this.unusedTime += clamp(elapsedSeconds, 0, WORLD.maxFrameTime);
    while (isDone(WORLD.simulationStep - this.unusedTime)) {
      this.unusedTime -= WORLD.simulationStep;
      this.step(WORLD.simulationStep, actions);
    }
    this.currentState = this.snapshot();
    return this.events;
  }

  private step(dt: number, actions: ActionState): void {
    if (this.waiting.restart) this.restart();
    this.returnRobots(dt);
    if (!isDone(this.freezeLeft)) {
      this.freezeLeft -= dt;
      this.waiting.duringFreeze ||= this.waiting.fire;
      return;
    }
    const presses = this.waiting;
    this.waiting = { ...NO_PRESSES };

    if (this.player.isDead) {
      this.restartLeft -= dt;
      if (isDone(this.restartLeft)) {
        this.restart();
        return;
      }
    } else {
      this.stepPlayer(dt, actions, presses);
    }
    this.stepRobots(dt);
    this.bullets.step(dt, this.view, (bullet) => this.strike(bullet));
    this.touchRobots();
    this.checkFall();
  }

  private restart(): void {
    this.reset();
    this.events.push({ type: 'restarted' });
  }

  private reset(): void {
    this.player = new Player(this.tiles, this.layout.playerStart);
    this.robots = this.layout.robots.map((placement, id) => createRobot(id, placement, this.target));
    this.bullets.clear();
    this.lastRobotHitId = null;
    this.freezeLeft = 0;
    this.restartLeft = 0;
    this.waiting = { ...NO_PRESSES };
    this.followPlayer();
  }

  private stepPlayer(dt: number, actions: ActionState, presses: Presses): void {
    this.player.move(dt, actions, presses);
    this.followPlayer();
    const shot = this.player.tryFire(dt, actions, presses);
    if (!shot) return;
    this.bullets.firePlayerBullet(shot.from, shot.aim);
    this.events.push({ type: 'player-fired', at: shot.from });
  }

  private stepRobots(dt: number): void {
    const { target } = this;
    for (const robot of this.robots) {
      if (robot.isDestroyed) continue;
      robot.step(dt, target, (from, direction) => {
        this.bullets.fireEnemyBullet(robot.id, from, direction);
        this.events.push({ type: 'enemy-fired', at: from, robotId: robot.id });
      });
    }
  }

  private returnRobots(dt: number): void {
    for (const robot of this.robots) {
      if (robot.stepReturn(dt)) this.events.push({ type: 'robot-returned', robotId: robot.id });
    }
  }

  private strike(bullet: Bullet): boolean {
    if (bullet.owner === 'enemy') {
      return overlaps(bullet.body, this.player.body) && this.hurtPlayer(ENEMY_BULLET.damage);
    }
    const robot = this.robots.find((candidate) => !candidate.isDestroyed && overlaps(bullet.body, candidate.body));
    if (!robot) return false;
    this.damageRobot(robot, centreOf(bullet.body));
    return true;
  }

  private damageRobot(robot: Robot, at: Point): void {
    const { destroyed, newStage } = robot.takeDamage(UZI.damage, this.target);
    this.lastRobotHitId = robot.id;
    this.events.push({ type: 'robot-hit', at, robotId: robot.id });
    if (newStage !== null) this.events.push({ type: 'robot-damaged', robotId: robot.id, damageStage: newStage });
    if (!destroyed) return;
    this.bullets.removeFiredBy(robot.id);
    this.freezeLeft = ROBOT.destructionFreeze;
    this.events.push({ type: 'robot-destroyed', at: centreOf(robot.body), robotId: robot.id });
  }

  private touchRobots(): void {
    const { body } = this.player;
    const isTouching = this.robots.some((robot) => robot.isHarmful && !robot.isDestroyed && overlaps(body, robot.body));
    if (isTouching) this.hurtPlayer(ROBOT.touchDamage);
  }

  /** Returns false if the player was protected or already dead. */
  private hurtPlayer(damage: number): boolean {
    if (!this.player.takeHit(damage)) return false;
    this.events.push({ type: 'player-hit', hitsLeft: this.player.hitsLeft });
    if (this.player.isDead) this.startDeath();
    return true;
  }

  private checkFall(): void {
    if (this.player.isDead || this.player.body.y < this.tiles.height) return;
    this.player.die();
    this.startDeath();
  }

  private startDeath(): void {
    this.restartLeft = PLAYER.restartDelay;
    this.events.push({ type: 'player-died', at: centreOf(this.player.body) });
  }

  private followPlayer(): void {
    this.camera = {
      x: clamp(centreOf(this.player.body).x - GAME_WIDTH / 2, 0, Math.max(0, this.tiles.width - GAME_WIDTH)),
      y: this.tiles.height - GAME_HEIGHT,
    };
  }

  private get target(): Target {
    const { body, isGrounded, isDead } = this.player;
    return { centre: centreOf(body), feet: body.y + body.height, isGrounded, isAlive: !isDead };
  }

  private get view(): Box {
    return { ...this.camera, width: GAME_WIDTH, height: GAME_HEIGHT };
  }

  private snapshot(): SimulationState {
    return {
      player: this.player.state,
      robots: this.robots.map((robot) => robot.state),
      bullets: this.bullets.state,
      camera: this.camera,
      lastRobotHitId: this.lastRobotHitId,
    };
  }
}
