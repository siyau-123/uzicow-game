import type { GameObjects } from 'phaser';

/** Draws in whole pixels around an origin. Positive x is forwards, whichever way the subject faces. */
export class Pen {
  private readonly originX: number;
  private readonly originY: number;

  constructor(
    private readonly graphics: GameObjects.Graphics,
    originX: number,
    originY: number,
    private readonly facing: -1 | 1,
    /** Replaces every colour. */
    private readonly tint?: number,
  ) {
    this.originX = Math.round(originX);
    this.originY = Math.round(originY);
  }

  rect(color: number, x: number, y: number, width: number, height: number, alpha = 1): void {
    const left = this.facing === 1 ? this.originX + x : this.originX - x - width;
    this.graphics.fillStyle(this.tint ?? color, alpha).fillRect(left, this.originY + y, width, height);
  }

  circle(color: number, x: number, y: number, radius: number, alpha = 1): void {
    this.graphics.fillStyle(this.tint ?? color, alpha).fillCircle(this.toX(x), this.originY + y, radius);
  }

  line(color: number, thickness: number, x1: number, y1: number, x2: number, y2: number): void {
    this.graphics.lineStyle(thickness, this.tint ?? color).lineBetween(this.toX(x1), this.originY + y1, this.toX(x2), this.originY + y2);
  }

  triangle(color: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void {
    const { originY } = this;
    this.graphics
      .fillStyle(this.tint ?? color)
      .fillTriangle(this.toX(x1), originY + y1, this.toX(x2), originY + y2, this.toX(x3), originY + y3);
  }

  private toX(x: number): number {
    return this.originX + this.facing * x;
  }
}
