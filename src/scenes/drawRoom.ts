import type { Scene } from 'phaser';
import { WORLD } from '../config/world';
import type { RoomLayout } from '../types/simulation';

const TILE = WORLD.tileSize;
const GRID_SPACING = 4 * TILE;

const GRID_COLOR = 0x262d42;
const SOLID_COLOR = 0x4a5470;
const SOLID_EDGE_COLOR = 0x8390b5;
const THIN_COLOR = 0xc79a4b;
const THIN_HEIGHT = 4;

/** Draws the room once as plain shapes, behind everything else. */
export function drawRoom(scene: Scene, layout: RoomLayout): void {
  const graphics = scene.add.graphics().setDepth(-1);
  const height = layout.tiles.length * TILE;
  const width = (layout.tiles[0]?.length ?? 0) * TILE;

  graphics.fillStyle(GRID_COLOR);
  for (let x = 0; x < width; x += GRID_SPACING) graphics.fillRect(x, 0, 1, height);
  for (let y = 0; y < height; y += GRID_SPACING) graphics.fillRect(0, y, width, 1);

  layout.tiles.forEach((tiles, row) => {
    [...tiles].forEach((tile, column) => {
      const x = column * TILE;
      const y = row * TILE;
      if (tile === '#') {
        graphics.fillStyle(SOLID_COLOR).fillRect(x, y, TILE, TILE);
        if (row > 0 && layout.tiles[row - 1]?.[column] !== '#') {
          graphics.fillStyle(SOLID_EDGE_COLOR).fillRect(x, y, TILE, 2);
        }
      } else if (tile === '=') {
        graphics.fillStyle(THIN_COLOR).fillRect(x, y, TILE, THIN_HEIGHT);
      }
    });
  });
}
