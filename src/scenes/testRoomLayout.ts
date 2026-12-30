import { WORLD } from '../config/world';
import type { RoomLayout } from '../types/simulation';

// The room described in docs/design/test-room.md. Columns count from 0.

const TILE = WORLD.tileSize;
const COLUMNS = 60;
const FLOOR_ROW = 15;
const FLOOR_Y = FLOOR_ROW * TILE;
const END_WALL_COLUMN = COLUMNS - 1;

/** A row of empty tiles with [first column, last column, tile] spans filled in, ending in the end wall. */
function row(...spans: readonly (readonly [number, number, '#' | '='])[]): string {
  const cells = Array<string>(COLUMNS).fill('.');
  for (const [first, last, tile] of spans) cells.fill(tile, first, last + 1);
  cells[END_WALL_COLUMN] = '#';
  return cells.join('');
}

const EMPTY = row();
const PLATFORM = row([36, 43, '=']);
const FLOOR = row([0, 27, '#'], [33, 59, '#']);

const columnCentre = (column: number): number => (column + 0.5) * TILE;

export const TEST_ROOM: RoomLayout = {
  tiles: [
    ...Array<string>(9).fill(EMPTY), // rows 0-8
    PLATFORM, // row 9: 6 tiles above the floor
    EMPTY,
    EMPTY,
    row([24, 25, '#'], [36, 43, '=']), // row 12: 3-high block, platform 3 tiles up
    row([20, 21, '#'], [24, 25, '#']), // row 13: 2-high block
    row([16, 17, '#'], [20, 21, '#'], [24, 25, '#']), // row 14: 1-high block
    FLOOR, // row 15: its top is the floor surface
    FLOOR,
  ],
  playerStart: { x: columnCentre(2), y: FLOOR_Y },
  robots: [
    { kind: 'dummy', position: { x: columnCentre(12), y: FLOOR_Y } },
    {
      kind: 'rifle-bot',
      position: { x: columnCentre(47), y: FLOOR_Y },
      patrol: { left: 44 * TILE, right: 51 * TILE },
    },
    // Touching the end wall, with its centre 3 tiles above the floor.
    { kind: 'turret', position: { x: columnCentre(END_WALL_COLUMN - 1), y: FLOOR_Y - 3 * TILE } },
  ],
};
