import type { GameObjects } from 'phaser';
import type { Point } from '../types/simulation';

interface Particle {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  gravity: number;
  width: number;
  height: number;
  angle: number;
  /** radians/s */
  spin: number;
  color: number;
  lifeLeft: number;
  life: number;
}

const CAPACITY = 200;
const PLATE_GRAVITY = 500;

/** Sparks, falling plates and debris. Decoration only, so randomness here is fine. */
export class Particles {
  private readonly pool: Particle[] = [];
  /** The oldest slot, reused once the pool is full. */
  private next = 0;

  clear(): void {
    this.pool.length = 0;
    this.next = 0;
  }

  sparks(at: Point, count: number, colors: readonly number[]): void {
    for (let i = 0; i < count; i++) {
      const angle = between(0, 2 * Math.PI);
      const speed = between(40, 130);
      this.add({
        x: at.x,
        y: at.y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        gravity: 200,
        width: 2,
        height: 2,
        color: colors[i % colors.length] ?? 0xffffff,
        life: between(0.1, 0.25),
      });
    }
  }

  /** A single large piece knocked off, tumbling away in the given direction. */
  plate(at: Point, width: number, height: number, color: number, direction: number): void {
    this.add({
      x: at.x,
      y: at.y,
      speedX: direction * between(50, 80),
      speedY: -between(110, 150),
      gravity: PLATE_GRAVITY,
      width,
      height,
      spin: direction * between(6, 10),
      color,
      life: 0.9,
    });
  }

  explosion(at: Point, count: number, colors: readonly number[]): void {
    for (let i = 0; i < count; i++) {
      const angle = between(0, 2 * Math.PI);
      const speed = between(50, 210);
      this.add({
        x: at.x + between(-5, 5),
        y: at.y + between(-10, 10),
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed - 70,
        gravity: PLATE_GRAVITY,
        width: between(3, 8),
        height: between(2, 6),
        spin: between(-14, 14),
        color: colors[i % colors.length] ?? 0xffffff,
        life: between(0.5, 1),
      });
    }
  }

  update(elapsedSeconds: number): void {
    for (const particle of this.pool) {
      if (particle.lifeLeft <= 0) continue;
      particle.lifeLeft -= elapsedSeconds;
      particle.speedY += particle.gravity * elapsedSeconds;
      particle.x += particle.speedX * elapsedSeconds;
      particle.y += particle.speedY * elapsedSeconds;
      particle.angle += particle.spin * elapsedSeconds;
    }
  }

  draw(graphics: GameObjects.Graphics): void {
    for (const { x, y, width, height, angle, color, lifeLeft, life } of this.pool) {
      if (lifeLeft <= 0) continue;
      const alpha = Math.min(1, (lifeLeft / life) * 2);
      graphics.save();
      graphics.translateCanvas(x, y);
      graphics.rotateCanvas(angle);
      graphics.fillStyle(color, alpha).fillRect(-width / 2, -height / 2, width, height);
      graphics.restore();
    }
  }

  private add(options: Omit<Particle, 'angle' | 'lifeLeft' | 'spin'> & { spin?: number }): void {
    this.pool[this.next] = { spin: 0, ...options, angle: 0, lifeLeft: options.life };
    this.next = (this.next + 1) % CAPACITY;
  }
}

function between(low: number, high: number): number {
  return low + Math.random() * (high - low);
}
