import type { GameObjects, Scene } from 'phaser';
import { FEEDBACK } from '../config/feedback';
import { RIFLE_BOT, TURRET } from '../config/robots';
import type { BulletState, Point, RobotState, SimulationEvent, SimulationState } from '../types/simulation';
import { drawPlayer } from './drawPlayer';
import { drawRobot, partAt, plateColor, PLATES, type RobotPart, TURRET_COVER } from './drawRobot';
import { PALETTE } from './palette';
import { Particles } from './Particles';

/** Above the room's tiles. */
const DEPTH = 10;

/** s */
const MUZZLE_FLASH_TIME = 0.04;
const HIT_FLASH_TIME = 0.09;
const RETURN_FLASH_TIME = 0.3;
/** Shorter than the visible half of a protection blink. */
const STRUCK_TINT_TIME = 0.12;
const TIME_BETWEEN_DAMAGE_SPARKS = 0.35;
/** Damage stage from which robots keep giving off sparks. */
const SPARKING_STAGE = 2;

const SPARK_COLORS = [PALETTE.white, PALETTE.playerBullet, PALETTE.core];
const COW_COLORS = [PALETTE.hide, PALETTE.hidePatch, PALETTE.hide, PALETTE.snout];

/** What is remembered about one robot between frames. */
interface RobotMemory {
  struckPart: RobotPart;
  flashLeft: number;
  flashTime: number;
  muzzleLeft: number;
  warningAge: number;
  untilSpark: number;
  barrel: Point;
}

/** Draws everything that moves. Redraws one Graphics object each frame, so nothing piles up. */
export class WorldView {
  private readonly graphics: GameObjects.Graphics;
  private readonly particles = new Particles();
  private readonly robots = new Map<number, RobotMemory>();
  private playerMuzzleLeft = 0;
  /** Starts each protection blink at the hit, so the cow never vanishes at that moment. */
  private sincePlayerHit = STRUCK_TINT_TIME;
  private clock = 0;

  constructor(scene: Scene) {
    this.graphics = scene.add.graphics().setDepth(DEPTH);
  }

  render(state: SimulationState, events: readonly SimulationEvent[], elapsedSeconds: number): void {
    this.clock += elapsedSeconds;
    this.playerMuzzleLeft -= elapsedSeconds;
    this.sincePlayerHit += elapsedSeconds;
    this.particles.update(elapsedSeconds);
    for (const robot of state.robots) this.ageMemory(robot, state, elapsedSeconds);
    for (const event of events) this.handle(event, state);
    this.draw(state);
  }

  destroy(): void {
    this.particles.clear();
    this.robots.clear();
    this.graphics.destroy();
  }

  private ageMemory(robot: RobotState, state: SimulationState, elapsedSeconds: number): void {
    const memory = this.memoryOf(robot.id);
    memory.flashLeft -= elapsedSeconds;
    memory.muzzleLeft -= elapsedSeconds;
    if (robot.phase === 'warning') {
      // The barrel locks on when the glow begins, which is where the shot will go.
      if (memory.warningAge === 0) memory.barrel = directionToPlayer(robot, state);
      memory.warningAge += elapsedSeconds;
    } else {
      memory.warningAge = 0;
    }

    if (robot.phase === 'destroyed' || robot.damageStage < SPARKING_STAGE) return;
    memory.untilSpark -= elapsedSeconds;
    if (memory.untilSpark > 0) return;
    memory.untilSpark = TIME_BETWEEN_DAMAGE_SPARKS;
    this.particles.sparks(centreOf(robot), 3, SPARK_COLORS);
  }

  private handle(event: SimulationEvent, state: SimulationState): void {
    if (event.type === 'restarted') {
      this.particles.clear();
      this.robots.clear();
      this.playerMuzzleLeft = 0;
      this.sincePlayerHit = STRUCK_TINT_TIME;
      return;
    }
    if (event.type === 'player-fired') {
      this.playerMuzzleLeft = MUZZLE_FLASH_TIME;
      return;
    }
    if (event.type === 'player-died') {
      this.particles.explosion(event.at, 24, COW_COLORS);
      return;
    }
    if (event.type === 'player-hit') {
      this.sincePlayerHit = 0;
      const { body } = state.player;
      this.particles.sparks({ x: body.x + body.width / 2, y: body.y + body.height / 2 }, 10, [PALETTE.enemyBullet, PALETTE.white]);
      return;
    }

    const robot = state.robots.find(({ id }) => id === event.robotId);
    if (!robot) return;
    const memory = this.memoryOf(robot.id);
    switch (event.type) {
      case 'enemy-fired':
        memory.muzzleLeft = MUZZLE_FLASH_TIME;
        break;
      case 'robot-hit':
        flash(memory, partAt(robot, event.at.y), HIT_FLASH_TIME);
        this.particles.sparks(event.at, 4, SPARK_COLORS);
        break;
      case 'robot-damaged':
        this.dropPlate(robot, event.damageStage, state);
        break;
      case 'robot-destroyed':
        this.particles.explosion(event.at, 36, [plateColor(robot), PALETTE.frame, PALETTE.core, PALETTE.gun]);
        this.particles.sparks(event.at, 20, SPARK_COLORS);
        break;
      case 'robot-returned':
        flash(memory, 'everything', RETURN_FLASH_TIME);
        break;
    }
  }

  private dropPlate(robot: RobotState, stage: number, state: SimulationState): void {
    const centre = centreOf(robot);
    const awayFromPlayer = directionToPlayer(robot, state).x > 0 ? -1 : 1;
    this.particles.sparks(centre, 10, SPARK_COLORS);
    if (robot.kind === 'turret') {
      if (stage === 1) this.particles.plate(centre, TURRET_COVER.width, TURRET_COVER.height, plateColor(robot), awayFromPlayer);
      return;
    }
    const plate = PLATES[stage - 1];
    if (!plate) return;
    const y = robot.body.y + robot.body.height + plate.y + plate.height / 2;
    this.particles.plate({ x: centre.x, y }, plate.width, plate.height, plateColor(robot), awayFromPlayer);
  }

  private draw(state: SimulationState): void {
    const { graphics } = this;
    graphics.clear();

    // The player's bullets start inside the cow, so they go underneath. Enemy ones are never hidden.
    this.drawBullets(state.bullets, 'player', PALETTE.playerBullet);
    for (const robot of state.robots) {
      if (robot.phase !== 'destroyed') this.drawOneRobot(robot, state);
    }
    const { player } = state;
    const isBlinkedOff = player.isProtected && !isBlinkOn(this.sincePlayerHit, FEEDBACK.protectionBlinkRate);
    if (!player.isDead && !isBlinkedOff) {
      const tint = this.sincePlayerHit < STRUCK_TINT_TIME ? PALETTE.enemyBullet : undefined;
      drawPlayer(graphics, player, this.playerMuzzleLeft > 0, tint);
    }
    this.particles.draw(graphics);
    this.drawBullets(state.bullets, 'enemy', PALETTE.enemyBullet);
  }

  private drawOneRobot(robot: RobotState, state: SimulationState): void {
    const memory = this.memoryOf(robot.id);
    const warningTime = robot.kind === 'turret' ? TURRET.glowTime : RIFLE_BOT.warningTime;
    const isTracking = robot.phase === 'idle' || robot.phase === 'recovering';
    if (robot.kind === 'turret' && isTracking && memory.muzzleLeft <= 0) memory.barrel = directionToPlayer(robot, state);
    drawRobot(this.graphics, robot, {
      struckPart: memory.struckPart,
      flash: Math.max(0, memory.flashLeft / memory.flashTime),
      isFiring: memory.muzzleLeft > 0,
      isCoreLit: isBlinkOn(this.clock, FEEDBACK.coreBlinkRate),
      warning: Math.min(1, memory.warningAge / warningTime),
      barrel: memory.barrel,
    });
  }

  private drawBullets(bullets: readonly BulletState[], owner: BulletState['owner'], color: number): void {
    for (const { owner: firedBy, body } of bullets) {
      if (firedBy !== owner) continue;
      const x = Math.round(body.x);
      const y = Math.round(body.y);
      this.graphics.fillStyle(color).fillRect(x, y, body.width, body.height);
      this.graphics.fillStyle(PALETTE.white).fillRect(x + 1, y + 1, body.width - 2, body.height - 2);
    }
  }

  private memoryOf(robotId: number): RobotMemory {
    let memory = this.robots.get(robotId);
    if (!memory) {
      memory = {
        struckPart: 'everything',
        flashLeft: 0,
        flashTime: HIT_FLASH_TIME,
        muzzleLeft: 0,
        warningAge: 0,
        untilSpark: 0,
        barrel: { x: -1, y: 0 },
      };
      this.robots.set(robotId, memory);
    }
    return memory;
  }
}

/** Each blink is on first, then off. */
function isBlinkOn(seconds: number, blinksPerSecond: number): boolean {
  return (seconds * blinksPerSecond) % 1 < 0.5;
}

function flash(memory: RobotMemory, part: RobotPart, seconds: number): void {
  memory.struckPart = part;
  memory.flashLeft = seconds;
  memory.flashTime = seconds;
}

function centreOf({ body }: { readonly body: RobotState['body'] }): Point {
  return { x: body.x + body.width / 2, y: body.y + body.height / 2 };
}

/** Unit vector from the robot to the player. */
function directionToPlayer(robot: RobotState, { player }: SimulationState): Point {
  const from = centreOf(robot);
  const to = centreOf(player);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return length === 0 ? { x: robot.facing, y: 0 } : { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}
