import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import type { RoomLayout } from '../../src/types/simulation';
import { FLOOR_Y, flatRoom, FRAME_RATES, isInsideSolid, Play } from './support/play';

const LOWER_PLATFORM_Y = FLOOR_Y - 3 * 16;
const UPPER_PLATFORM_Y = FLOOR_Y - 6 * 16;
const PLATFORM_X = 640;

const emptyTestRoom: RoomLayout = { ...TEST_ROOM, robots: [] };
const testRoomFrom = (x: number, y = FLOOR_Y): RoomLayout => ({ ...emptyTestRoom, playerStart: { x, y } });

/** Highest rise above the starting height until back on the ground. */
function measureJump(play: Play): { rise: number; seconds: number } {
  const start = play.time;
  const ground = play.feet;
  let rise = 0;
  const end = play.untilLanded(() => {
    rise = Math.max(rise, ground - play.feet);
  });
  return { rise, seconds: end - start };
}

describe.each(FRAME_RATES)('at %i fps', (fps) => {
  test('running covers 120 px in 1 second, both ways', () => {
    const play = new Play(flatRoom(300), fps);
    play.press('right').run(1);
    expect(Math.abs(play.x - 420)).toBeLessThanOrEqual(4);
    play.release('right').press('left').run(1);
    expect(Math.abs(play.x - 300)).toBeLessThanOrEqual(4);
  });

  test('a full jump rises 56 px and lands after 0.80 s', () => {
    const { rise, seconds } = measureJump(new Play(flatRoom(100), fps).press('jump'));
    expect(Math.abs(rise - 56)).toBeLessThanOrEqual(3);
    expect(Math.abs(seconds - 0.8)).toBeLessThanOrEqual(0.04);
  });

  test('the quickest tap rises 20 px', () => {
    const { rise } = measureJump(new Play(flatRoom(100), fps).tap('jump'));
    expect(Math.abs(rise - 20)).toBeLessThanOrEqual(3);
  });

  test('letting go part-way gives a height in between', () => {
    const play = new Play(flatRoom(100), fps).press('jump');
    play.until(() => FLOOR_Y - play.feet > 30);
    play.release('jump');
    let rise = 0;
    play.untilLanded(() => {
      rise = Math.max(rise, FLOOR_Y - play.feet);
    });
    expect(rise).toBeGreaterThan(30);
    expect(rise).toBeLessThan(45);
  });
});

test('gets onto the 3-tile block with a jump', () => {
  const play = new Play(testRoomFrom(24 * 16 - 20));
  play.press('jump', 'right').untilLanded();
  expect(play.feet).toBe(FLOOR_Y - 48);
});

test('a running jump clears the 5-tile pit, both ways', () => {
  for (const fps of FRAME_RATES) {
    const right = new Play(testRoomFrom(27 * 16), fps).press('right');
    right.until(() => right.x > 28 * 16 - 4);
    right.press('jump').untilLanded();
    expect(right.player.isDead).toBe(false);
    expect(right.x).toBeGreaterThan(33 * 16 - 6);

    const left = new Play(testRoomFrom(34 * 16), fps).press('left');
    left.until(() => left.x < 33 * 16 + 4);
    left.press('jump').untilLanded();
    expect(left.player.isDead).toBe(false);
    expect(left.x).toBeLessThan(28 * 16 + 6);
  }
});

test('falls no faster than 360 px/s', () => {
  const play = new Play({ tiles: Array<string>(60).fill('.'.repeat(20)), playerStart: { x: 100, y: 32 }, robots: [] });
  play.run(1);
  const before = play.feet;
  play.run(1);
  expect(play.feet - before).toBeCloseTo(360, 0);
});

describe('coyote time and jump buffer', () => {
  /** Runs off the upper platform's right end and presses Z this long after leaving it. */
  function leaveThenJump(fps: number, delay: number): boolean {
    const play = new Play(testRoomFrom(690, UPPER_PLATFORM_Y), fps).press('right');
    play.until(() => play.player.posture === 'airborne');
    play.run(delay);
    const before = play.feet;
    play.press('jump').run(0.05);
    return play.feet < before;
  }

  /** Presses Z this long before landing from a plain jump. */
  function jumpBeforeLanding(fps: number, early: number, down = false): Play {
    const dry = new Play(flatRoom(100), fps).tap('jump');
    const landing = dry.untilLanded();
    const play = new Play(flatRoom(100), fps).tap('jump');
    if (down) play.run(0.1).press('down');
    play.until(() => play.time >= landing - early - 1e-9);
    return play.press('jump').run(early + 0.1);
  }

  for (const fps of [60, 144]) {
    test(`after walking off a ledge, Z works at 0.05 s and not at 0.12 s (${fps} fps)`, () => {
      expect(leaveThenJump(fps, 0.05)).toBe(true);
      expect(leaveThenJump(fps, 0.12)).toBe(false);
    });

    test(`before landing, Z works at 0.05 s and not at 0.15 s (${fps} fps)`, () => {
      expect(jumpBeforeLanding(fps, 0.05).player.posture).toBe('airborne');
      expect(jumpBeforeLanding(fps, 0.15).player.posture).toBe('standing');
    });
  }

  test('a buffered press jumps even with Down held', () => {
    expect(jumpBeforeLanding(60, 0.05, true).player.posture).toBe('airborne');
  });

  test('there is no second jump in the air after a jump', () => {
    const play = new Play(flatRoom(100)).tap('jump').run(0.05);
    const highest = play.feet;
    play.press('jump').run(0.2);
    expect(play.feet).toBeGreaterThan(highest - 20);
  });

  test('there is no jump in the air after a drop', () => {
    const play = new Play(testRoomFrom(PLATFORM_X, UPPER_PLATFORM_Y)).press('down').run(0.1);
    play.tap('jump').run(0.04).release('down').press('jump').frame();
    const before = play.feet;
    play.run(0.05);
    expect(play.feet).toBeGreaterThan(before);
  });
});

describe('dropping through thin platforms', () => {
  test('prone + Z on the upper platform lands on the lower one, then on the floor', () => {
    for (const fps of FRAME_RATES) {
      const play = new Play(testRoomFrom(PLATFORM_X, UPPER_PLATFORM_Y), fps).press('down').run(0.1);
      expect(play.player.posture).toBe('prone');
      play.tap('jump').untilLanded();
      expect(play.feet).toBe(LOWER_PLATFORM_Y);
      play.tap('jump').untilLanded();
      expect(play.feet).toBe(FLOOR_Y);
    }
  });

  test('Down and Z in the same frame drop rather than jump', () => {
    const play = new Play(testRoomFrom(PLATFORM_X, UPPER_PLATFORM_Y)).press('jump', 'down').run(0.1);
    expect(play.feet).toBeGreaterThan(UPPER_PLATFORM_Y);
  });

  test('on solid floor the player never leaves the ground', () => {
    const play = new Play(flatRoom(100)).press('down').run(0.1);
    for (let i = 0; i < 10; i++) {
      play.tap('jump').run(0.05, () => {
        expect(play.feet).toBe(FLOOR_Y);
        expect(play.player.posture).toBe('prone');
      });
    }
  });

  test('does nothing if any part of the body is over solid ground', () => {
    const tiles = [...flatRoom(0).tiles];
    tiles[9] = '#'.repeat(10) + '='.repeat(10) + '.'.repeat(40);
    for (const [x, drops] of [[165, false], [166, true], [172, true]] as const) {
      const play = new Play({ tiles, playerStart: { x, y: 144 }, robots: [] }).press('down').run(0.05);
      play.tap('jump').run(0.1);
      expect(play.feet > 144, `x ${x}`).toBe(drops);
    }
  });

  test('works with one pixel of the body on the very end of a platform', () => {
    for (const x of [576 - 5, 704 + 5]) {
      const play = new Play(testRoomFrom(x, UPPER_PLATFORM_Y)).run(0.1);
      expect(play.feet).toBe(UPPER_PLATFORM_Y);
      play.press('down').run(0.05).tap('jump').untilLanded();
      expect(play.feet).toBe(LOWER_PLATFORM_Y);
    }
  });

  test('platforms can be jumped up through', () => {
    const play = new Play(testRoomFrom(PLATFORM_X)).press('jump').run(1);
    expect(play.feet).toBe(LOWER_PLATFORM_Y);
    play.release('jump').frame();
    play.press('jump').run(1);
    expect(play.feet).toBe(UPPER_PLATFORM_Y);
  });

  test('Down + side + Z and C + Down + Z jump, on floor and platform', () => {
    for (const [x, y] of [[100, FLOOR_Y], [PLATFORM_X, UPPER_PLATFORM_Y]] as const) {
      for (const held of [['down', 'left'], ['down', 'right'], ['hold', 'down']] as const) {
        const play = new Play(testRoomFrom(x, y)).press(...held).run(0.1);
        play.press('jump').run(0.1);
        expect(play.feet, `${held.join(' + ')} at ${x}`).toBeLessThan(y - 10);
      }
    }
  });
});

describe('tight spaces', () => {
  test('hitting a ceiling ends the rise at once', () => {
    const tiles = [...flatRoom(0).tiles];
    tiles[12] = '#'.repeat(60); // leaves 32 px above the floor
    const layout = { tiles, playerStart: { x: 100, y: FLOOR_Y }, robots: [] };
    const { rise, seconds } = measureJump(new Play(layout).press('jump'));
    expect(rise).toBeCloseTo(4, 5);
    // 4 px at 280 px/s up, then a 4 px fall from rest.
    expect(seconds).toBeLessThan(0.16);
  });

  test('prone, standing up and jumping under a low ceiling never enters a tile', () => {
    const tiles = [...flatRoom(0).tiles];
    tiles[12] = '#'.repeat(60);
    const layout = { tiles, playerStart: { x: 100, y: FLOOR_Y }, robots: [] };
    const play = new Play(layout);
    for (let i = 0; i < 40; i++) {
      if (i % 2) play.press('down');
      else play.release('down');
      if (i % 3 === 0) play.tap('jump');
      play.run(0.05, () => expect(isInsideSolid(layout, play.player.body)).toBe(false));
    }
  });

  test('a gap lower than the standing body stops the player', () => {
    const tiles = [...flatRoom(0).tiles];
    tiles[13] = '.'.repeat(10) + '#'.repeat(50); // leaves 16 px above the floor
    const play = new Play({ tiles, playerStart: { x: 100, y: FLOOR_Y }, robots: [] });
    play.press('right', 'down').run(1);
    expect(play.x).toBe(154);
  });

  test('the sides of the room are walls', () => {
    const play = new Play(emptyTestRoom).press('left').run(1);
    expect(play.x).toBe(6);
    expect(new Play(testRoomFrom(900)).press('right').run(1).x).toBe(59 * 16 - 6);
  });

  test('jumping into every block from every distance never enters a tile', () => {
    for (let x = 180; x < 470; x += 7) {
      for (const side of ['left', 'right'] as const) {
        const layout = testRoomFrom(x);
        if (isInsideSolid(layout, { x: x - 6, y: FLOOR_Y - 28, width: 12, height: 28 })) continue;
        const play = new Play(layout, 144).press('jump', side);
        play.run(0.9, () => expect(isInsideSolid(layout, play.player.body)).toBe(false));
      }
    }
  });
});
