import type { Point } from '../types/simulation';
import type { Target } from './Robot';

/** Whether a robot is interested in the player: within range, or woken by a shot from beyond it. */
export class Attention {
  private isAwake = false;

  constructor(private readonly range: number) {}

  wants(centre: Point, target: Target): boolean {
    return target.isAlive && (this.isAwake || this.isInRange(centre, target));
  }

  noticeHit(centre: Point, target: Target): void {
    if (!this.isInRange(centre, target)) this.isAwake = true;
  }

  private isInRange(centre: Point, target: Target): boolean {
    return Math.hypot(target.centre.x - centre.x, target.centre.y - centre.y) <= this.range;
  }
}
