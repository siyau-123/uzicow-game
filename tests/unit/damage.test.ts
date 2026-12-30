import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import { fixedRifleBot, FLOOR_Y, flatRoom, FRAME_RATES, Play } from './support/play';

const START_X = 40;

/** Standing inside a rifle-bot, so hits come as fast as the rules allow. */
const touching = (fps = 120): Play => new Play(flatRoom(800, [fixedRifleBot(800)]), fps);

const inPit = (): Play => new Play({ ...TEST_ROOM, playerStart: { x: 27 * 16, y: FLOOR_Y } }, 120).press('right');

describe('protection after a hit', () => {
  test.each(FRAME_RATES)('no further hit registers for 1.2 s, then touching hurts again (%i fps)', (fps) => {
    const play = touching(fps);
    const first = play.untilEvent('player-hit');
    expect(first.hitsLeft).toBe(2);
    expect(play.player.isProtected).toBe(true);
    const second = play.untilEvent('player-hit');
    expect(second.hitsLeft).toBe(1);
    expect(Math.abs(second.time - first.time - 1.2)).toBeLessThanOrEqual(0.04);
  });

  test('bullets pass through a protected player', () => {
    const play = new Play(flatRoom(760, [fixedRifleBot(800)]), 120);
    play.untilEvent('player-hit');
    play.untilEvent('enemy-fired');
    play.run(0.5);
    expect(play.player.hitsLeft).toBe(2);
    expect(play.bullets('enemy').some(({ body }) => body.x + body.width < play.player.body.x)).toBe(true);
  });

  test('a hit does not interrupt running', () => {
    const play = new Play(flatRoom(740, [fixedRifleBot(800)]), 120).press('right').run(1);
    expect(play.count('player-hit')).toBe(1);
    expect(Math.abs(play.x - 860)).toBeLessThanOrEqual(4);
  });

  test('a hit in mid-air does not change the jump', () => {
    const play = new Play(flatRoom(780, [fixedRifleBot(800)]), 120).press('right', 'jump');
    let rise = 0;
    const landed = play.untilLanded(() => {
      rise = Math.max(rise, FLOOR_Y - play.feet);
    });
    expect(play.count('player-hit')).toBe(1);
    expect(Math.abs(rise - 56)).toBeLessThanOrEqual(3);
    expect(Math.abs(landed - 0.8)).toBeLessThanOrEqual(0.04);
  });

  test('two hits in the same frame count as one', () => {
    const play = new Play(flatRoom(800, [fixedRifleBot(800), fixedRifleBot(804)]), 30);
    play.run(0.5);
    expect(play.player.hitsLeft).toBe(2);
  });
});

describe('death', () => {
  test('the third hit restarts the room within 1.0 s, in control, robots undamaged', () => {
    for (const fps of FRAME_RATES) {
      const play = touching(fps).press('fire');
      const died = play.untilEvent('player-died').time;
      expect(play.count('player-hit')).toBe(3);
      expect(play.robot().hitsTaken).toBeGreaterThan(0);
      play.release('fire');
      const restarted = play.untilEvent('restarted').time;
      expect(restarted - died).toBeLessThanOrEqual(1);
      expect(Math.abs(restarted - died - 0.7)).toBeLessThanOrEqual(0.04);
      expect(play.robot()).toMatchObject({ hitsTaken: 0, damageStage: 0 });
      expect(play.x).toBeCloseTo(800, 5);
      play.press('left').run(0.5);
      expect(play.x).toBeLessThan(745);
    }
  });

  test('falling below the room is death, and returns the player to the start within 1.0 s', () => {
    const play = inPit();
    const died = play.untilEvent('player-died').time;
    expect(play.player.body.y).toBeGreaterThanOrEqual(17 * 16);
    expect(play.player.body.y).toBeLessThan(17 * 16 + 8);
    play.release('right');
    const back = play.untilEvent('restarted').time;
    expect(back - died).toBeLessThanOrEqual(1);
    expect(play.player).toMatchObject({ hitsLeft: 3, isDead: false, isProtected: false });
  });

  test('protection does not save the player from the pit', () => {
    const play = new Play(
      { ...TEST_ROOM, playerStart: { x: 27 * 16, y: FLOOR_Y }, robots: [fixedRifleBot(27 * 16)] },
      120,
    ).press('right');
    play.untilEvent('player-hit');
    play.untilEvent('player-died', 1.1);
    expect(play.count('player-hit')).toBe(1);
  });

  test('a dead player cannot move, shoot or be hit again', () => {
    const play = touching();
    play.untilEvent('player-died');
    const { x } = play;
    const hits = play.count('player-hit');
    play.press('left', 'fire').tap('jump').run(0.5);
    expect(play.x).toBe(x);
    expect(play.count('player-fired')).toBe(0);
    expect(play.count('player-hit')).toBe(hits);
  });
});

describe('restart', () => {
  test('R resets everything at any time', () => {
    const play = new Play({ ...TEST_ROOM, playerStart: { x: START_X, y: FLOOR_Y } }).press('right', 'fire').run(1.2);
    expect(play.robot().hitsTaken).toBeGreaterThan(0);
    play.release('right', 'fire').tap('restart').frame();
    play.frame();
    expect(play.x).toBe(START_X);
    expect(play.player.hitsLeft).toBe(3);
    expect(play.state.bullets).toEqual([]);
    expect(play.state.robots.map(({ hitsTaken }) => hitsTaken)).toEqual([0, 0, 0]);
  });

  test('R while dead restarts once, with no second restart later', () => {
    const play = touching();
    play.untilEvent('player-died');
    play.run(0.2).tap('restart').run(1);
    expect(play.count('restarted')).toBe(1);
  });

  test('R every frame does not break anything', () => {
    const play = new Play(TEST_ROOM);
    play.press('right', 'fire', 'jump').run(1, () => play.tap('restart'));
    play.release('jump').run(0.5);
    expect(play.x).toBeGreaterThan(START_X + 40);
  });

  test('Z held through a restart does nothing until pressed again', () => {
    const byKey = new Play(flatRoom(100)).press('jump').run(0.2).tap('restart');
    byKey.run(1, () => expect(byKey.player.posture === 'airborne' && byKey.count('restarted') > 0).toBe(false));
    byKey.release('jump').frame();
    byKey.press('jump').run(0.1);
    expect(byKey.player.posture).toBe('airborne');

    const byDeath = touching();
    byDeath.untilEvent('player-died');
    byDeath.press('jump');
    byDeath.untilEvent('restarted');
    byDeath.run(1, () => expect(byDeath.player.posture).toBe('standing'));
  });
});

test('dying in the very frame a robot is destroyed still restarts cleanly within 1.0 s', () => {
  let sameFrame = 0;
  const dummy = { kind: 'dummy', position: { x: 700, y: FLOOR_Y } } as const;
  // Damage the dummy first, then touch the rifle-bot's edge, facing away, and vary when the last shots begin.
  for (let delay = 0; delay < 150; delay++) {
    const play = new Play(flatRoom(500, [dummy, fixedRifleBot(800)]), 120).hitUntil(30).press('right');
    play.until(() => play.x >= 788);
    play.release('right').press('left').frame();
    play.release('left').run(delay / 120).press('fire');
    const died = play.untilEvent('player-died').time;
    if (play.events.some(({ type, time }) => type === 'robot-destroyed' && time === died)) sameFrame += 1;
    play.release('fire');
    expect(play.untilEvent('restarted').time - died).toBeLessThanOrEqual(1);
    play.run(3);
    expect(play.player).toMatchObject({ hitsLeft: 3, isDead: false });
    expect(play.robot().hitsTaken).toBe(0);
    expect(play.count('restarted')).toBe(1);
  }
  expect(sameFrame).toBeGreaterThan(0);
});
