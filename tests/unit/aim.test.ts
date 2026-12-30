import { describe, expect, test } from 'vitest';
import { FLOOR_Y, flatRoom, type Key, Play } from './support/play';

// The "Arrows and aim" table, one row per entry: [posture, vertical aim, aims to the side, moves].
type Cell = readonly [posture: string, aimY: number, aimsSideways: boolean, moves: boolean];

interface Row {
  readonly vertical: 'up' | 'down' | null;
  readonly side: boolean;
  readonly ground: Cell;
  readonly groundHold: Cell;
  readonly air: Cell;
}

const ROWS: readonly Row[] = [
  { vertical: null, side: false, ground: ['standing', 0, true, false], groundHold: ['standing', 0, true, false], air: ['airborne', 0, true, false] },
  { vertical: null, side: true, ground: ['running', 0, true, true], groundHold: ['standing', 0, true, false], air: ['airborne', 0, true, true] },
  { vertical: 'up', side: false, ground: ['standing', -1, false, false], groundHold: ['standing', -1, false, false], air: ['airborne', -1, false, false] },
  { vertical: 'up', side: true, ground: ['running', -1, true, true], groundHold: ['standing', -1, true, false], air: ['airborne', -1, true, true] },
  { vertical: 'down', side: false, ground: ['prone', 0, true, false], groundHold: ['standing', 1, false, false], air: ['airborne', 1, false, false] },
  { vertical: 'down', side: true, ground: ['running', 1, true, true], groundHold: ['standing', 1, true, false], air: ['airborne', 1, true, true] },
];

function check(row: Row, facing: 'left' | 'right', place: 'ground' | 'groundHold' | 'air', withHold: boolean): void {
  const sign = facing === 'left' ? -1 : 1;
  const [posture, aimY, aimsSideways, moves] = row[place];
  const play = new Play(flatRoom(400));
  play.press(facing).run(0.05).release(facing).frame();
  if (place === 'air') play.press('jump').run(0.1);
  const held: Key[] = [];
  if (row.vertical) held.push(row.vertical);
  if (row.side) held.push(facing);
  if (withHold) held.push('hold');
  play.press(...held).frame();

  const before = play.x;
  play.press('fire').frame();
  const [bullet] = play.bullets('player');
  if (!bullet) throw new Error('No bullet');
  play.run(0.1);

  const { player } = play;
  expect(player.posture).toBe(posture);
  expect(player.facing).toBe(sign);
  expect(player.aim).toEqual({ x: aimsSideways ? sign : 0, y: aimY });
  if (moves) expect((play.x - before) * sign).toBeGreaterThan(10);
  else expect(play.x).toBe(before);
  expect(player.body.height).toBe(posture === 'prone' ? 14 : 28);
  expect(player.body.width).toBe(12);

  expect(Math.sign(bullet.velocity.x)).toBe(aimsSideways ? sign : 0);
  expect(Math.sign(bullet.velocity.y)).toBe(aimY);
  expect(Math.hypot(bullet.velocity.x, bullet.velocity.y)).toBeCloseTo(360, 5);
}

for (const row of ROWS) {
  const arrows = [row.vertical, row.side ? 'side' : null].filter(Boolean).join(' + ') || 'no arrows';
  describe(arrows, () => {
    for (const facing of ['left', 'right'] as const) {
      test(`on the ground, facing ${facing}`, () => check(row, facing, 'ground', false));
      test(`on the ground with C, facing ${facing}`, () => check(row, facing, 'groundHold', true));
      test(`in the air, facing ${facing}, with and without C`, () => {
        check(row, facing, 'air', false);
        check(row, facing, 'air', true);
      });
    }
  });
}

test('holding Left then adding Right moves right; releasing Right moves left again', () => {
  const play = new Play(flatRoom(400));
  play.press('left').run(0.5);
  let before = play.x;
  play.press('right').run(0.5);
  expect(play.x).toBeGreaterThan(before + 50);
  before = play.x;
  play.release('right').run(0.5);
  expect(play.x).toBeLessThan(before - 50);
});

test('landing with Down held goes prone', () => {
  const play = new Play(flatRoom(400)).tap('jump').run(0.1).press('down');
  play.until(() => play.player.posture !== 'airborne');
  expect(play.player.posture).toBe('prone');
});

test('losing focus stops running and firing', () => {
  const play = new Play(flatRoom(400)).press('right', 'fire').run(0.3).loseFocus().run(0.05);
  const { x } = play;
  const shots = play.count('player-fired');
  play.run(0.5);
  expect(play.x).toBe(x);
  expect(play.player.posture).toBe('standing');
  expect(play.count('player-fired')).toBe(shots);
});

test('shots leave from gun height: 20 px above the feet standing, 7 px prone', () => {
  const play = new Play(flatRoom(400));
  expect(play.tap('fire').untilEvent('player-fired').at).toEqual({ x: 400, y: FLOOR_Y - 20 });
  play.press('down').run(0.3);
  expect(play.tap('fire').untilEvent('player-fired').at).toEqual({ x: 400, y: FLOOR_Y - 7 });
});
