import { RIFLE_BOT } from '../config/robots';
import type { Box, Point, RobotPhase, RobotPlacement, RobotState } from '../types/simulation';
import { Attention } from './Attention';
import { centreOf, clamp } from './geometry';
import { Robot, type Shoot, type Target } from './Robot';
import { isDone } from './time';

type LevelBurst = 'high' | 'low';

interface Attack {
  readonly burst: LevelBurst | 'aimed';
  /** Unit vector. */
  readonly direction: Point;
}

/**
 * Walks towards the player, warns, fires a burst, recovers. Level bursts alternate
 * high and low; a player standing somewhere above its head gets an aimed one instead.
 */
export class RifleBot extends Robot {
  readonly kind = 'rifle-bot';
  readonly isHarmful = true;
  protected readonly toughness = RIFLE_BOT.toughness;
  protected readonly coreExposedStage = RIFLE_BOT.coreExposedStage;
  private readonly attention = new Attention(RIFLE_BOT.range);
  private readonly minX: number;
  private readonly maxX: number;

  private phaseLeft = 0;
  private nextLevelBurst: LevelBurst = 'high';
  /** Decided when the warning starts; null outside a warning or burst. */
  private attack: Attack | null = null;
  private shotsLeft = 0;
  private staggerWaiting = false;
  /** What a stagger interrupted. */
  private interrupted: { phase: RobotPhase; timeLeft: number } = { phase: 'idle', timeLeft: 0 };

  constructor(id: number, position: Point, patrol: RobotPlacement['patrol'], target: Target) {
    super(id, position, target);
    this.minX = patrol ? patrol.left + RIFLE_BOT.width / 2 : position.x;
    this.maxX = patrol ? patrol.right - RIFLE_BOT.width / 2 : position.x;
  }

  get body(): Box {
    const { x, y } = this.position;
    return { x: x - RIFLE_BOT.width / 2, y: y - RIFLE_BOT.height, width: RIFLE_BOT.width, height: RIFLE_BOT.height };
  }

  override get state(): RobotState {
    const isAttacking = this.phase === 'warning' || this.phase === 'firing';
    if (!this.attack || !isAttacking) return { ...super.state, burst: this.nextLevelBurst };
    return { ...super.state, burst: this.attack.burst, shotDirection: this.attack.direction };
  }

  step(dt: number, target: Target, shoot: Shoot): void {
    this.phaseLeft -= dt;
    switch (this.phase) {
      case 'idle':
        this.chooseNext(target);
        break;
      case 'walking':
        if (!this.wants(target)) this.enter('idle', 0);
        else {
          this.walk(dt, target);
          if (isDone(this.phaseLeft)) this.warn(target);
        }
        break;
      case 'warning':
        if (isDone(this.phaseLeft)) {
          this.enter('firing', 0);
          this.shotsLeft = RIFLE_BOT.burstSize;
          this.fire(shoot);
        }
        break;
      case 'firing':
        if (isDone(this.phaseLeft)) this.fire(shoot);
        break;
      case 'recovering':
        if (isDone(this.phaseLeft)) this.chooseNext(target);
        break;
      case 'staggered':
        if (isDone(this.phaseLeft)) this.enter(this.interrupted.phase, this.interrupted.timeLeft);
        break;
    }
  }

  /** Stays destroyed until a restart. */
  stepReturn(): boolean {
    return false;
  }

  protected onDestroyed(): void {}

  protected onDamaged(newStage: number | null, target: Target): void {
    this.attention.noticeHit(centreOf(this.body), target);
    const lostPlate = newStage !== null && newStage < RIFLE_BOT.coreExposedStage;
    if (!lostPlate) return;
    if (this.phase === 'warning' || this.phase === 'firing') this.staggerWaiting = true;
    else this.stagger();
  }

  private wants(target: Target): boolean {
    return this.attention.wants(centreOf(this.body), target);
  }

  private enter(phase: RobotPhase, seconds: number): void {
    this.phase = phase;
    this.phaseLeft = seconds;
  }

  private chooseNext(target: Target): void {
    if (this.wants(target)) this.enter('walking', RIFLE_BOT.walkTime);
    else this.enter('idle', 0);
  }

  private walk(dt: number, target: Target): void {
    const { x, y } = this.position;
    const offset = target.centre.x - x;
    if (offset !== 0) this.facing = offset > 0 ? 1 : -1;
    const speed = this.isCoreExposed ? RIFLE_BOT.exposedWalkSpeed : RIFLE_BOT.walkSpeed;
    const stride = Math.min(speed * dt, Math.abs(offset));
    this.position = { x: clamp(x + this.facing * stride, this.minX, this.maxX), y };
  }

  private warn(target: Target): void {
    this.attack = this.planAttack(target);
    this.enter('warning', RIFLE_BOT.warningTime);
  }

  private planAttack(target: Target): Attack {
    const isAbove = target.isGrounded && target.feet < this.body.y;
    if (!isAbove) return { burst: this.nextLevelBurst, direction: { x: this.facing, y: 0 } };
    const x = target.centre.x - this.position.x;
    const y = target.centre.y - (this.position.y - RIFLE_BOT.highShotHeight);
    const length = Math.hypot(x, y);
    return { burst: 'aimed', direction: { x: x / length, y: y / length } };
  }

  private fire(shoot: Shoot): void {
    if (!this.attack) return;
    const { burst, direction } = this.attack;
    const height = burst === 'low' ? RIFLE_BOT.lowShotHeight : RIFLE_BOT.highShotHeight;
    shoot({ x: this.position.x, y: this.position.y - height }, direction);
    this.shotsLeft -= 1;
    if (this.shotsLeft > 0) this.phaseLeft += RIFLE_BOT.timeBetweenBurstShots;
    else this.finishBurst();
  }

  private finishBurst(): void {
    // An aimed burst does not use up a turn.
    if (this.attack?.burst !== 'aimed') this.nextLevelBurst = this.nextLevelBurst === 'high' ? 'low' : 'high';
    this.attack = null;
    this.enter('recovering', this.isCoreExposed ? RIFLE_BOT.exposedRecoveryTime : RIFLE_BOT.recoveryTime);
    if (!this.staggerWaiting) return;
    this.staggerWaiting = false;
    this.stagger();
  }

  private stagger(): void {
    // A plate lost during a stagger restarts it, but still returns to the same place.
    if (this.phase !== 'staggered') this.interrupted = { phase: this.phase, timeLeft: this.phaseLeft };
    this.enter('staggered', RIFLE_BOT.staggerTime);
  }
}
