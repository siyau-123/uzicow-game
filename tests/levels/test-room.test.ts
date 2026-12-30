import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import { Simulation } from '../../src/mechanics/Simulation';
import type { Box, RobotKind, RobotPlacement } from '../../src/types/simulation';

// Expected values come from the Room table in docs/design/test-room.md.

const TILE = 16;
const { tiles, playerStart, robots } = TEST_ROOM;
const FLOOR_ROW = 15;
const FLOOR_Y = FLOOR_ROW * TILE;

const robot = (kind: RobotKind): RobotPlacement => {
  const matches = robots.filter((candidate) => candidate.kind === kind);
  expect(matches).toHaveLength(1);
  return matches[0] as RobotPlacement;
};
const columnOf = (x: number): number => Math.floor(x / TILE);

/** Solid tiles stacked on the floor in this column. */
function heightAt(column: number): number {
  let height = 0;
  while (tiles[FLOOR_ROW - 1 - height]?.[column] === '#') height += 1;
  return height;
}

test('is 60 by 17 tiles, with rows of equal width and only known tiles', () => {
  expect(tiles).toHaveLength(17);
  for (const row of tiles) expect(row).toMatch(/^[.#=]{60}$/);
});

test('has a floor everywhere except the pit in columns 28 to 32, which is open to the bottom', () => {
  for (let row = FLOOR_ROW; row < tiles.length; row++) {
    for (let column = 0; column < 60; column++) {
      expect(tiles[row]?.[column], `row ${row}, column ${column}`).toBe(column >= 28 && column <= 32 ? '.' : '#');
    }
  }
});

test('has blocks 1, 2 and 3 tiles high in columns 16 to 25, and an end wall in column 59', () => {
  const heights = Array.from({ length: 59 }, (_, column) => heightAt(column));
  const expected = heights.map((_, column) => ({ 16: 1, 17: 1, 20: 2, 21: 2, 24: 3, 25: 3 })[column] ?? 0);
  expect(heights).toEqual(expected);
  for (let row = 0; row < FLOOR_ROW; row++) expect(tiles[row]?.[59]).toBe('#');
});

test('has thin platforms only in columns 36 to 43, 3 and 6 tiles above the floor', () => {
  tiles.forEach((row, index) => {
    const hasPlatform = index === FLOOR_ROW - 3 || index === FLOOR_ROW - 6;
    [...row].forEach((tile, column) => {
      expect(tile === '=', `row ${index}, column ${column}`).toBe(hasPlatform && column >= 36 && column <= 43);
    });
  });
});

test('starts the player on the floor in column 2', () => {
  expect(columnOf(playerStart.x)).toBe(2);
  expect(playerStart.y).toBe(FLOOR_Y);
});

test('places the robots as described', () => {
  expect(robots).toHaveLength(3);
  expect(columnOf(robot('dummy').position.x)).toBe(12);
  expect(robot('dummy').position.y).toBe(FLOOR_Y);

  const rifleBot = robot('rifle-bot');
  expect(rifleBot.patrol).toEqual({ left: 44 * TILE, right: 51 * TILE });
  expect(rifleBot.position.y).toBe(FLOOR_Y);

  const turret = robot('turret');
  expect(columnOf(turret.position.x)).toBe(58);
  expect(turret.position.y).toBe(FLOOR_Y - 3 * TILE);
});

describe('bodies at the start', () => {
  const { player, robots: bodies } = new Simulation(TEST_ROOM).state;
  const boxes: [string, Box, number, number][] = [
    ['player', player.body, 12, 28],
    ...bodies.map(({ kind, body }): [string, Box, number, number] => [kind, body, 16, kind === 'turret' ? 16 : 32]),
  ];

  test.each(boxes)('%s has the right size and is not inside a tile', (_name, body, width, height) => {
    expect(body).toMatchObject({ width, height });
    for (let y = body.y; y < body.y + height; y++) {
      for (let x = body.x; x < body.x + width; x++) {
        expect(tiles[columnOf(y)]?.[columnOf(x)]).not.toBe('#');
      }
    }
  });
});
