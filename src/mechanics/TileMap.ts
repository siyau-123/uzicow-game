import { WORLD } from '../config/world';
import type { Box } from '../types/simulation';

const SOLID = '#';
const THIN = '=';

export interface Support {
  readonly solid: boolean;
  readonly thin: boolean;
}

/**
 * Tile lookups and collision. Bodies are described by their horizontal centre
 * and their feet. The sides of the room are walls; above and below it is open.
 */
export class TileMap {
  readonly width: number;
  readonly height: number;
  private readonly columns: number;

  constructor(private readonly rows: readonly string[]) {
    this.columns = Math.max(0, ...rows.map((row) => row.length));
    this.width = this.columns * WORLD.tileSize;
    this.height = rows.length * WORLD.tileSize;
  }

  overlapsSolid(box: Box): boolean {
    const bottomRow = lastTile(box.y + box.height);
    for (let row = firstTile(box.y); row <= bottomRow; row++) {
      if (this.rowHas(row, box.x, box.x + box.width, SOLID)) return true;
    }
    return false;
  }

  /** What is directly under a body whose feet are at this height. */
  supportUnder(centreX: number, feet: number, width: number): Support {
    const row = feet / WORLD.tileSize;
    if (!Number.isInteger(row)) return { solid: false, thin: false };
    const left = centreX - width / 2;
    return {
      solid: this.rowHas(row, left, left + width, SOLID),
      thin: this.rowHas(row, left, left + width, THIN),
    };
  }

  /** Where the centre ends up after moving sideways, stopping against solid tiles. */
  moveSideways(centreX: number, feet: number, width: number, height: number, distance: number): number {
    const half = width / 2;
    const top = feet - height;
    if (distance > 0) {
      const edge = centreX + half;
      const lastColumn = lastTile(edge + distance);
      for (let column = firstTile(edge); column <= lastColumn; column++) {
        if (this.columnHasSolid(column, top, feet)) return column * WORLD.tileSize - half;
      }
    } else if (distance < 0) {
      const edge = centreX - half;
      const lastColumn = firstTile(edge + distance);
      for (let column = lastTile(edge); column >= lastColumn; column--) {
        if (this.columnHasSolid(column, top, feet)) return (column + 1) * WORLD.tileSize + half;
      }
    }
    return centreX + distance;
  }

  /** Where the feet end up after rising by `distance`, and whether a ceiling was hit. */
  moveUp(centreX: number, feet: number, width: number, height: number, distance: number): { feet: number; hit: boolean } {
    const left = centreX - width / 2;
    const top = feet - height;
    const lastRow = firstTile(top - distance);
    for (let row = lastTile(top); row >= lastRow; row--) {
      if (this.rowHas(row, left, left + width, SOLID)) {
        return { feet: (row + 1) * WORLD.tileSize + height, hit: true };
      }
    }
    return { feet: feet - distance, hit: false };
  }

  /**
   * Where the feet end up after falling by `distance`, and whether they landed.
   * Thin platforms catch only feet that start at or above their top.
   */
  moveDown(centreX: number, feet: number, width: number, distance: number, ignoredThinRow: number | null): { feet: number; hit: boolean } {
    const left = centreX - width / 2;
    const target = feet + distance;
    for (let row = Math.ceil(feet / WORLD.tileSize); row * WORLD.tileSize <= target; row++) {
      const caught =
        this.rowHas(row, left, left + width, SOLID) ||
        (row !== ignoredThinRow && this.rowHas(row, left, left + width, THIN));
      if (caught) return { feet: row * WORLD.tileSize, hit: true };
    }
    return { feet: target, hit: false };
  }

  private rowHas(row: number, left: number, right: number, tile: string): boolean {
    const lastColumn = lastTile(right);
    for (let column = firstTile(left); column <= lastColumn; column++) {
      if (this.tileAt(column, row) === tile) return true;
    }
    return false;
  }

  private columnHasSolid(column: number, top: number, bottom: number): boolean {
    const bottomRow = lastTile(bottom);
    for (let row = firstTile(top); row <= bottomRow; row++) {
      if (this.tileAt(column, row) === SOLID) return true;
    }
    return false;
  }

  private tileAt(column: number, row: number): string | undefined {
    if (column < 0 || column >= this.columns) return SOLID;
    return this.rows[row]?.[column];
  }
}

/** First tile touched by a span starting at this coordinate. */
function firstTile(start: number): number {
  return Math.floor(start / WORLD.tileSize);
}

/** Last tile touched by a span ending at this coordinate; touching an edge does not count. */
function lastTile(end: number): number {
  return Math.ceil(end / WORLD.tileSize) - 1;
}
