import { PLAYER } from '../config/player';
import { UZI } from '../config/weapons';
import { WORLD } from '../config/world';
import type { ActionState, Sign } from '../types/actions';
import type { Box, PlayerState, Point } from '../types/simulation';
import type { TileMap } from './TileMap';
import { isDone } from './time';

const GRAVITY = (2 * PLAYER.jumpHeight) / PLAYER.timeToJumpTop ** 2;
const TAKE_OFF_SPEED = (2 * PLAYER.jumpHeight) / PLAYER.timeToJumpTop;
const TIME_BETWEEN_SHOTS = 1 / UZI.fireRate;

/** Key presses handed to the first step able to act on them. */
export interface Presses {
  readonly jump: boolean;
  readonly fire: boolean;
  /** Made while the simulation was paused, so a shot is owed even if the gun is not ready yet. */
  readonly duringFreeze: boolean;
}

/** Movement, posture, aim, gun timing and health. */
export class Player {
  isDead = false;
  hitsLeft: number = PLAYER.health;

  private x: number;
  private feet: number;
  private height: number = PLAYER.standingHeight;
  private speedDown = 0;
  private grounded: boolean;
  private prone = false;
  private running = false;
  private facing: -1 | 1 = 1;
  private aim: { x: Sign; y: Sign } = { x: 1, y: 0 };

  private coyoteLeft = 0;
  private jumpBufferLeft = 0;
  /** Feet height at take-off while releasing jump can still cut the rise. */
  private cuttableFrom: number | null = null;
  /** Thin platform being dropped through, until the feet are below its top. */
  private droppingThroughRow: number | null = null;

  private untilNextShot = 0;
  private shotOwed = false;
  private protectionLeft = 0;

  constructor(
    private readonly tiles: TileMap,
    start: Point,
  ) {
    this.x = start.x;
    this.feet = start.y;
    const support = tiles.supportUnder(this.x, this.feet, PLAYER.width);
    this.grounded = support.solid || support.thin;
  }

  get body(): Box {
    return this.bodyOfHeight(this.height);
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  get isProtected(): boolean {
    return !isDone(this.protectionLeft);
  }

  get state(): PlayerState {
    return {
      body: this.body,
      facing: this.facing,
      aim: { ...this.aim },
      posture: !this.grounded ? 'airborne' : this.prone ? 'prone' : this.running ? 'running' : 'standing',
      hitsLeft: this.hitsLeft,
      isProtected: this.isProtected,
      isDead: this.isDead,
    };
  }

  move(dt: number, actions: ActionState, presses: Presses): void {
    this.protectionLeft = Math.max(0, this.protectionLeft - dt);
    this.coyoteLeft = Math.max(0, this.coyoteLeft - dt);
    this.jumpBufferLeft = Math.max(0, this.jumpBufferLeft - dt);

    // Posture first: when Down and jump arrive together, Down counts first.
    this.updatePosture(actions);
    if (presses.jump) this.pressJump();
    this.moveSideways(dt, actions);
    if (!this.grounded) this.moveVertically(dt, actions);
    this.updatePosture(actions);
  }

  /** Returns where a shot leaves from, or null if none is fired. Call once per step, after moving. */
  tryFire(dt: number, actions: ActionState, presses: Presses): { from: Point; aim: { x: Sign; y: Sign } } | null {
    // Only time spent waiting carries over; a gun that was already ready starts a fresh interval.
    this.untilNextShot = isDone(this.untilNextShot) ? 0 : this.untilNextShot - dt;
    if (presses.fire && presses.duringFreeze) this.shotOwed = true;
    if (!isDone(this.untilNextShot)) return null;
    if (!actions.fireHeld && !presses.fire && !this.shotOwed) return null;
    // Adding keeps any fraction of a step, so the rate holds over a long burst.
    this.untilNextShot += TIME_BETWEEN_SHOTS;
    this.shotOwed = false;
    const lying = this.height === PLAYER.proneHeight;
    const gunHeight = lying ? PLAYER.proneGunHeight : PLAYER.standingGunHeight;
    return { from: { x: this.x, y: this.feet - gunHeight }, aim: { ...this.aim } };
  }

  /** Returns false if the player was protected or already dead. */
  takeHit(damage: number): boolean {
    if (this.isDead || this.isProtected) return false;
    this.hitsLeft = Math.max(0, this.hitsLeft - damage);
    if (this.hitsLeft === 0) this.isDead = true;
    else this.protectionLeft = PLAYER.protectionTime;
    return true;
  }

  die(): void {
    this.hitsLeft = 0;
    this.protectionLeft = 0;
    this.isDead = true;
  }

  private bodyOfHeight(height: number): Box {
    return { x: this.x - PLAYER.width / 2, y: this.feet - height, width: PLAYER.width, height };
  }

  private updatePosture(actions: ActionState): void {
    const hasHeadroom = !this.tiles.overlapsSolid(this.bodyOfHeight(PLAYER.standingHeight));
    const wantsProne = actions.y === 1 && actions.x === 0 && !actions.holdHeld;
    this.prone = this.grounded && (wantsProne || !hasHeadroom);
    this.height = this.prone || !hasHeadroom ? PLAYER.proneHeight : PLAYER.standingHeight;
    this.running = this.grounded && !this.prone && actions.x !== 0 && !actions.holdHeld;

    if (actions.x !== 0) this.facing = actions.x;
    if (this.prone || actions.y === 0) this.aim = { x: this.facing, y: 0 };
    else this.aim = { x: actions.x, y: actions.y };
  }

  private pressJump(): void {
    if (this.prone) this.tryDrop();
    else if (this.grounded || !isDone(this.coyoteLeft)) this.jump();
    else this.jumpBufferLeft = PLAYER.jumpBuffer;
  }

  private jump(): void {
    this.leaveGround();
    this.speedDown = -TAKE_OFF_SPEED;
    this.cuttableFrom = this.feet;
  }

  private tryDrop(): void {
    const support = this.tiles.supportUnder(this.x, this.feet, PLAYER.width);
    if (support.solid || !support.thin) return;
    this.leaveGround();
    this.droppingThroughRow = this.feet / WORLD.tileSize;
  }

  private leaveGround(): void {
    this.grounded = false;
    this.prone = false;
    this.speedDown = 0;
    this.coyoteLeft = 0;
    this.jumpBufferLeft = 0;
    this.cuttableFrom = null;
    this.droppingThroughRow = null;
  }

  private moveSideways(dt: number, actions: ActionState): void {
    const canMove = this.grounded ? this.running : true;
    if (!canMove || actions.x === 0) return;
    this.x = this.tiles.moveSideways(this.x, this.feet, PLAYER.width, this.height, actions.x * PLAYER.runSpeed * dt);
    if (!this.grounded) return;
    const support = this.tiles.supportUnder(this.x, this.feet, PLAYER.width);
    if (support.solid || support.thin) return;
    this.leaveGround();
    this.coyoteLeft = PLAYER.coyoteTime;
  }

  private moveVertically(dt: number, actions: ActionState): void {
    if (!actions.jumpHeld) this.cutJump();

    // Averaging the speeds before and after the step makes the height exact.
    const before = this.speedDown;
    this.speedDown = Math.min(before + GRAVITY * dt, WORLD.fastestFall);
    const distance = ((before + this.speedDown) / 2) * dt;

    if (distance < 0) {
      const moved = this.tiles.moveUp(this.x, this.feet, PLAYER.width, this.height, -distance);
      this.feet = moved.feet;
      if (moved.hit) {
        this.speedDown = 0;
        this.cuttableFrom = null;
      }
      return;
    }

    this.cuttableFrom = null;
    const moved = this.tiles.moveDown(this.x, this.feet, PLAYER.width, distance, this.droppingThroughRow);
    this.feet = moved.feet;
    if (moved.hit) this.land();
    else if (this.droppingThroughRow !== null && this.feet > this.droppingThroughRow * WORLD.tileSize) this.droppingThroughRow = null;
  }

  private land(): void {
    const jumpAgain = !isDone(this.jumpBufferLeft);
    this.leaveGround();
    if (jumpAgain) this.jump();
    else this.grounded = true;
  }

  /** Released early: keep only the speed needed to reach the shortest height. */
  private cutJump(): void {
    if (this.cuttableFrom === null) return;
    const risen = this.cuttableFrom - this.feet;
    const stillToRise = Math.max(0, PLAYER.shortestJumpHeight - risen);
    this.speedDown = Math.max(this.speedDown, -Math.sqrt(2 * GRAVITY * stillToRise));
    this.cuttableFrom = null;
  }
}
