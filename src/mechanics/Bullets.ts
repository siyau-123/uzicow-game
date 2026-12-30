import { ENEMY_BULLET, UZI } from '../config/weapons';
import type { Box, BulletState, Point } from '../types/simulation';
import { boxAround, overlaps } from './geometry';
import type { TileMap } from './TileMap';

export interface Bullet extends BulletState {
  body: Box;
  /** The robot that fired it, or null for the player's. */
  readonly robotId: number | null;
}

/** Bullets in flight. They end at solid tiles, targets and the edge of the view. */
export class Bullets {
  private bullets: Bullet[] = [];
  private nextId = 0;

  constructor(private readonly tiles: TileMap) {}

  get state(): BulletState[] {
    return this.bullets.map(({ id, owner, body, velocity }) => ({ id, owner, body, velocity }));
  }

  firePlayerBullet(from: Point, direction: Point): void {
    this.add('player', null, boxAround(from, UZI.bulletWidth, UZI.bulletHeight), direction, UZI.bulletSpeed);
  }

  fireEnemyBullet(robotId: number, from: Point, direction: Point): void {
    this.add('enemy', robotId, boxAround(from, ENEMY_BULLET.width, ENEMY_BULLET.height), direction, ENEMY_BULLET.speed);
  }

  removeFiredBy(robotId: number): void {
    this.bullets = this.bullets.filter((bullet) => bullet.robotId !== robotId);
  }

  clear(): void {
    this.bullets = [];
  }

  /** `strike` applies a hit if the bullet touches a target, and returns whether that uses it up. */
  step(dt: number, view: Box, strike: (bullet: Bullet) => boolean): void {
    const flying = this.bullets.filter((bullet) => this.advance(bullet, dt, strike) && overlaps(bullet.body, view));
    // A strike can remove bullets by destroying the robot that fired them.
    const remaining = new Set(this.bullets);
    this.bullets = flying.filter((bullet) => remaining.has(bullet));
  }

  private add(owner: Bullet['owner'], robotId: number | null, body: Box, direction: Point, speed: number): void {
    if (this.tiles.overlapsSolid(body)) return;
    const length = Math.hypot(direction.x, direction.y);
    const velocity = { x: (direction.x / length) * speed, y: (direction.y / length) * speed };
    this.bullets.push({ id: this.nextId++, owner, robotId, body, velocity });
  }

  /** Moves in strides shorter than the bullet, so it cannot skip over anything. Returns whether it is still flying. */
  private advance(bullet: Bullet, dt: number, strike: (bullet: Bullet) => boolean): boolean {
    if (strike(bullet)) return false;
    const { velocity } = bullet;
    const distance = Math.hypot(velocity.x, velocity.y) * dt;
    const strides = Math.ceil(distance / (Math.min(bullet.body.width, bullet.body.height) / 2));
    for (let i = 0; i < strides; i++) {
      const { x, y, width, height } = bullet.body;
      bullet.body = { x: x + (velocity.x * dt) / strides, y: y + (velocity.y * dt) / strides, width, height };
      if (strike(bullet) || this.tiles.overlapsSolid(bullet.body)) return false;
    }
    return true;
  }
}
