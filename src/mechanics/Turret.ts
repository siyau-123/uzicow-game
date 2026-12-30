import { TURRET } from '../config/robots';
import type { Box, Point } from '../types/simulation';
import { Attention } from './Attention';
import { boxAround } from './geometry';
import { Robot, type Shoot, type Target } from './Robot';
import { isDone } from './time';

/** Fixed gun: glows, then fires at where the player was when the glow began. */
export class Turret extends Robot {
  readonly kind = 'turret';
  readonly isHarmful = true;
  protected readonly toughness = TURRET.toughness;
  protected readonly coreExposedStage = TURRET.coreExposedStage;
  private readonly attention = new Attention(TURRET.range);
  private phaseLeft = 0;
  private aimedAt: Point = this.position;

  get body(): Box {
    return boxAround(this.position, TURRET.width, TURRET.height);
  }

  step(dt: number, target: Target, shoot: Shoot): void {
    this.phaseLeft = Math.max(0, this.phaseLeft - dt);
    if (!isDone(this.phaseLeft)) return;

    if (this.phase === 'warning') {
      const direction = { x: this.aimedAt.x - this.position.x, y: this.aimedAt.y - this.position.y };
      const hasDirection = direction.x !== 0 || direction.y !== 0;
      shoot(this.position, hasDirection ? direction : { x: this.facing, y: 0 });
      this.phase = 'recovering';
      this.phaseLeft = TURRET.timeBetweenShots - TURRET.glowTime;
    } else if (this.attention.wants(this.position, target)) {
      this.phase = 'warning';
      this.phaseLeft = TURRET.glowTime;
      this.aimedAt = target.centre;
      this.facing = target.centre.x > this.position.x ? 1 : -1;
    } else {
      this.phase = 'idle';
    }
  }

  /** Stays destroyed until a restart. */
  stepReturn(): boolean {
    return false;
  }

  protected onDestroyed(): void {}

  protected onDamaged(_newStage: number | null, target: Target): void {
    this.attention.noticeHit(this.position, target);
  }
}
