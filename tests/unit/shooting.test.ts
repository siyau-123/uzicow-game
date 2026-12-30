import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import type { RobotPlacement, RoomLayout } from '../../src/types/simulation';
import { FLOOR_Y, flatRoom, FRAME_RATES, Play } from './support/play';

const dummyAt = (x: number): RobotPlacement => ({ kind: 'dummy', position: { x, y: FLOOR_Y } });

describe.each(FRAME_RATES)('at %i fps', (fps) => {
  test('holding X for 5 seconds fires 50 shots', () => {
    const play = new Play(flatRoom(100), fps).press('fire').run(5);
    expect(Math.abs(play.count('player-fired') - 50)).toBeLessThanOrEqual(1);
  });

  test('tapping cannot beat the fire rate', () => {
    const play = new Play(flatRoom(100), fps);
    play.run(5, () => play.tap('fire'));
    expect(play.count('player-fired')).toBeLessThanOrEqual(51);
  });

  test('the dummy is destroyed 3.9 s after the first hit under continuous fire', () => {
    const play = new Play(flatRoom(100, [dummyAt(250)]), fps).press('fire');
    const first = play.untilEvent('robot-hit').time;
    const destroyed = play.untilEvent('robot-destroyed').time;
    expect(Math.abs(destroyed - first - 3.9)).toBeLessThanOrEqual(0.1);
    expect(play.count('robot-hit')).toBe(40);
  });

  test('the dummy returns undamaged 2.0 s after it is destroyed', () => {
    const play = new Play(flatRoom(100, [dummyAt(150)]), fps).press('fire');
    const destroyed = play.untilEvent('robot-destroyed').time;
    play.release('fire');
    const returned = play.untilEvent('robot-returned').time;
    expect(Math.abs(returned - destroyed - 2)).toBeLessThanOrEqual(0.04);
    expect(play.robot()).toMatchObject({ phase: 'idle', hitsTaken: 0, damageStage: 0 });
  });
});

test('the first shot leaves on the frame X is pressed', () => {
  const play = new Play(flatRoom(100)).run(1).tap('fire');
  expect(play.frame().map(({ type }) => type)).toContain('player-fired');
});

test('the dummy changes at hits 10, 20 and 30 and is destroyed by hit 40, not 39', () => {
  const play = new Play({ ...TEST_ROOM, playerStart: { x: 150, y: FLOOR_Y } });
  for (const [hits, stage] of [[9, 0], [10, 1], [19, 1], [20, 2], [29, 2], [30, 3], [39, 3]] as const) {
    play.hitUntil(hits);
    expect(play.robot().damageStage, `after ${hits} hits`).toBe(stage);
    expect(play.robot().phase).not.toBe('destroyed');
  }
  play.hitUntil(40);
  expect(play.robot().phase).toBe('destroyed');
  expect(play.events.flatMap((event) => (event.type === 'robot-damaged' ? [event.damageStage] : []))).toEqual([1, 2, 3]);
});

test('after 15 hits and a 10-second pause, the dummy needs exactly 25 more', () => {
  const play = new Play(flatRoom(100, [dummyAt(150)])).hitUntil(15).run(10);
  expect(play.robot().hitsTaken).toBe(15);
  play.hitUntil(39);
  expect(play.count('robot-destroyed')).toBe(0);
  play.hitUntil(40);
  expect(play.count('robot-hit')).toBe(40);
  expect(play.count('robot-destroyed')).toBe(1);
});

test('the dummy never attacks and is harmless to touch', () => {
  const play = new Play(flatRoom(150, [dummyAt(150)])).run(5);
  expect(play.count('player-hit') + play.count('enemy-fired')).toBe(0);
});

test('the counter follows the robot shot last and clears on restart', () => {
  const play = new Play(flatRoom(150, [dummyAt(100), dummyAt(200)]));
  expect(play.state.lastRobotHitId).toBeNull();
  play.press('left').frame();
  play.release('left').hitUntil(1, 0);
  expect(play.state.lastRobotHitId).toBe(0);
  play.press('right').frame();
  play.release('right').hitUntil(1, 1);
  expect(play.state.lastRobotHitId).toBe(1);
  play.tap('restart').run(0.05);
  expect(play.state.lastRobotHitId).toBeNull();
});

describe('player bullets', () => {
  const withRow = (row: number, tiles: string): RoomLayout => {
    const layout = flatRoom(100, [dummyAt(200)]);
    return { ...layout, tiles: layout.tiles.map((line, index) => (index === row ? tiles : line)) };
  };

  test('are 4 px squares', () => {
    const play = new Play(flatRoom(100)).tap('fire');
    play.frame();
    expect(play.bullets('player')[0]?.body).toMatchObject({ width: 4, height: 4 });
  });

  test('stop at solid tiles', () => {
    const play = new Play(withRow(13, '.'.repeat(9) + '#' + '.'.repeat(50))).press('fire').run(1);
    expect(play.count('robot-hit')).toBe(0);
  });

  test('pass through thin platforms', () => {
    const play = new Play(withRow(13, '.'.repeat(9) + '=' + '.'.repeat(50))).press('fire').run(1);
    expect(play.count('robot-hit')).toBeGreaterThan(5);
  });

  test('stop at the screen edge', () => {
    const beyond = new Play(flatRoom(100, [dummyAt(500)])).press('fire').run(3);
    expect(beyond.count('robot-hit')).toBe(0);
    const within = new Play(flatRoom(100, [dummyAt(460)])).press('fire').run(3);
    expect(within.count('robot-hit')).toBeGreaterThan(5);
  });
});

describe('destruction freeze', () => {
  /** Stops on the frame in which the dummy is destroyed. */
  function destroyDummy(): Play {
    const play = new Play(flatRoom(100, [dummyAt(150)]), 120).press('fire');
    play.untilEvent('robot-destroyed');
    play.release('fire');
    return play;
  }

  test('pauses everything for 0.08 s', () => {
    const play = destroyDummy();
    const start = play.time;
    const before = play.x;
    play.press('right');
    play.until(() => play.x !== before);
    expect(Math.abs(play.time - start - 0.08)).toBeLessThanOrEqual(0.02);
  });

  test('remembers a jump and a shot tapped during it', () => {
    for (const key of ['jump', 'fire'] as const) {
      const play = destroyDummy();
      const shots = play.count('player-fired');
      play.run(0.03).tap(key).run(0.2);
      if (key === 'jump') expect(play.player.posture).toBe('airborne');
      else expect(play.count('player-fired')).toBe(shots + 1);
    }
  });

  test('R works during it, and the freeze does not carry over', () => {
    const play = destroyDummy().run(0.03);
    play.tap('restart').press('right').run(0.1);
    expect(play.robot()).toMatchObject({ phase: 'idle', hitsTaken: 0 });
    expect(play.x).toBeGreaterThan(108);
  });
});

