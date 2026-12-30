import { ROBOT } from '../config/robots';
import type { Box, Point, RobotKind, RobotPhase, RobotState } from '../types/simulation';

/** What robots know about the player. */
export interface Target {
  readonly centre: Point;
  /** Height of the bottom of the body. */
  readonly feet: number;
  readonly isGrounded: boolean;
  readonly isAlive: boolean;
}

export type Shoot = (from: Point, direction: Point) => void;

export interface DamageResult {
  readonly destroyed: boolean;
  /** Set when this damage caused a visible change short of destruction. */
  readonly newStage: number | null;
}

/** What every robot shares: toughness and damage stages. */
export abstract class Robot {
  abstract readonly kind: RobotKind;
  /** Whether touching it hurts. */
  abstract readonly isHarmful: boolean;
  protected abstract readonly toughness: number;
  protected abstract readonly coreExposedStage: number;

  protected facing: -1 | 1;
  protected phase: RobotPhase = 'idle';
  private hitsTaken = 0;

  constructor(
    readonly id: number,
    /** Bottom-centre, or the centre for a turret. */
    protected position: Point,
    target: Target,
  ) {
    this.facing = target.centre.x > position.x ? 1 : -1;
  }

  abstract get body(): Box;

  abstract step(dt: number, target: Target, shoot: Shoot): void;

  /** Runs even while the simulation is frozen. Returns whether the robot has just come back. */
  abstract stepReturn(dt: number): boolean;

  protected abstract onDestroyed(): void;

  /** `newStage` is set when the damage caused a visible change. */
  protected abstract onDamaged(newStage: number | null, target: Target): void;

  get isDestroyed(): boolean {
    return this.phase === 'destroyed';
  }

  get damageStage(): number {
    return Math.floor(this.hitsTaken / ROBOT.hitsPerDamageStage);
  }

  get isCoreExposed(): boolean {
    return this.damageStage >= this.coreExposedStage;
  }

  get state(): RobotState {
    return {
      id: this.id,
      kind: this.kind,
      body: this.body,
      facing: this.facing,
      phase: this.phase,
      hitsTaken: this.hitsTaken,
      toughness: this.toughness,
      damageStage: this.damageStage,
    };
  }

  takeDamage(hits: number, target: Target): DamageResult {
    const stageBefore = this.damageStage;
    this.hitsTaken = Math.min(this.toughness, this.hitsTaken + hits);
    if (this.hitsTaken === this.toughness) {
      this.phase = 'destroyed';
      this.onDestroyed();
      return { destroyed: true, newStage: null };
    }
    const newStage = this.damageStage > stageBefore ? this.damageStage : null;
    this.onDamaged(newStage, target);
    return { destroyed: false, newStage };
  }

  protected restore(): void {
    this.hitsTaken = 0;
    this.phase = 'idle';
  }
}
