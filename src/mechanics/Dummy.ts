import { DUMMY } from '../config/robots';
import type { Box } from '../types/simulation';
import { Robot } from './Robot';
import { isDone } from './time';

/** A harmless target that comes back after being destroyed. */
export class Dummy extends Robot {
  readonly kind = 'dummy';
  readonly isHarmful = false;
  protected readonly toughness = DUMMY.toughness;
  protected readonly coreExposedStage = DUMMY.coreExposedStage;
  private returnLeft = 0;

  get body(): Box {
    const { x, y } = this.position;
    return { x: x - DUMMY.width / 2, y: y - DUMMY.height, width: DUMMY.width, height: DUMMY.height };
  }

  step(): void {}

  stepReturn(dt: number): boolean {
    if (!this.isDestroyed) return false;
    this.returnLeft -= dt;
    if (!isDone(this.returnLeft)) return false;
    this.restore();
    return true;
  }

  protected onDestroyed(): void {
    this.returnLeft = DUMMY.returnDelay;
  }

  protected onDamaged(): void {}
}
