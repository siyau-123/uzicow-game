import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import type { RobotPlacement } from '../../src/types/simulation';
import { centreX, fixedRifleBot, FLOOR_Y, flatRoom, FRAME_RATES, nextBurstHits, Play } from './support/play';

const LOWER_PLATFORM_Y = FLOOR_Y - 48;
const UPPER_PLATFORM_Y = FLOOR_Y - 96;
const PLATFORMS = [LOWER_PLATFORM_Y, UPPER_PLATFORM_Y];
/** The rifle-bot's centre can be anywhere from here to here. */
const PATROL_CENTRES = [712, 728, 744, 760, 776, 792, 808];

function range(first: number, last: number, step: number): number[] {
  return Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, index) => first + index * step);
}

const rifleBotRoom = (playerX: number, botX: number, playerY = FLOOR_Y): Play =>
  new Play({ ...TEST_ROOM, playerStart: { x: playerX, y: playerY }, robots: [fixedRifleBot(botX)] }, 120);

const untilWarning = (play: Play): number => play.until(() => play.robot().phase === 'warning');

/** Times at which the robot entered this phase, over the next few seconds. */
function phaseChanges(play: Play, seconds: number): { phase: string; time: number }[] {
  const changes: { phase: string; time: number }[] = [];
  let previous: string = play.robot().phase;
  play.run(seconds, () => {
    const { phase } = play.robot();
    if (phase !== previous) changes.push({ phase, time: play.time });
    previous = phase;
  });
  return changes;
}

describe('toughness', () => {
  test('the turret in the test room is destroyed by its 30th hit, changing at 10 and 20', () => {
    const turret = TEST_ROOM.robots.findIndex(({ kind }) => kind === 'turret');
    // Below and left of it, so a diagonal shot connects.
    const play = new Play({ ...TEST_ROOM, playerStart: { x: 908, y: FLOOR_Y } }).press('hold', 'up', 'right');
    play.press('fire').untilEvent('robot-destroyed');
    expect(play.player.isDead).toBe(false);
    let hits = 0;
    const changes = play.events.flatMap((event) => {
      if (!('robotId' in event) || event.robotId !== turret) return [];
      if (event.type === 'robot-hit') hits += 1;
      if (event.type === 'robot-damaged') return [[hits, event.damageStage]];
      return event.type === 'robot-destroyed' ? [[hits, 'destroyed']] : [];
    });
    expect(changes).toEqual([[10, 1], [20, 2], [30, 'destroyed']]);
    expect(play.robot(turret).phase).toBe('destroyed');
  });

  test('the rifle-bot is destroyed by its 40th hit, changing at 10, 20 and 30', () => {
    const play = new Play(flatRoom(700, [fixedRifleBot(800)])).press('down');
    for (const [hits, stage] of [[9, 0], [10, 1], [19, 1], [20, 2], [29, 2], [30, 3], [39, 3]] as const) {
      play.hitUntil(hits);
      expect(play.robot().damageStage, `after ${hits} hits`).toBe(stage);
    }
    expect(play.robot().phase).not.toBe('destroyed');
    play.hitUntil(40);
    expect(play.robot().phase).toBe('destroyed');
    expect(play.bullets('enemy')).toEqual([]);
  });

  test('turret and rifle-bot stay destroyed until a restart, and do no harm', () => {
    const play = new Play(flatRoom(720, [fixedRifleBot(800)])).press('down', 'fire');
    play.untilEvent('robot-destroyed');
    play.release('down', 'fire').press('right').run(0.7);
    const { hitsLeft } = play.player;
    play.release('right').run(5);
    expect(play.player.hitsLeft).toBe(hitsLeft);
    expect(play.robot().phase).toBe('destroyed');
    play.tap('restart').run(0.05);
    expect(play.robot()).toMatchObject({ hitsTaken: 0, damageStage: 0 });
  });
});

describe('turret', () => {
  const turretAt = (x: number, y: number): RobotPlacement => ({ kind: 'turret', position: { x, y } });

  test('glows for 0.4 s, then fires at where the player was when the glow began, every 1.5 s', () => {
    const play = new Play(flatRoom(200, [turretAt(300, 150)]), 120);
    const glow = untilWarning(play);
    const from = { x: 300, y: 150 };
    const target = { x: play.x, y: FLOOR_Y - 14 };
    play.press('left');
    const first = play.untilEvent('enemy-fired');
    expect(Math.abs(first.time - glow - 0.4)).toBeLessThanOrEqual(0.04);
    expect(first.at).toEqual(from);
    const [bullet] = play.bullets('enemy');
    if (!bullet) throw new Error('No bullet');
    expect(bullet.body).toMatchObject({ width: 6, height: 6 });
    expect(Math.hypot(bullet.velocity.x, bullet.velocity.y)).toBeCloseTo(140, 5);
    expect(Math.atan2(bullet.velocity.y, bullet.velocity.x)).toBeCloseTo(Math.atan2(target.y - from.y, target.x - from.x), 1);
    play.release('left');
    const second = play.untilEvent('enemy-fired');
    expect(Math.abs(second.time - first.time - 1.5)).toBeLessThanOrEqual(0.04);
  });

  test('ignores a player beyond 192 px, until shot from there', () => {
    // Level with the gun and the player's centre, so the distance is horizontal.
    expect(new Play(flatRoom(100, [turretAt(290, 226)])).run(2).count('enemy-fired')).toBeGreaterThan(0);
    const play = new Play(flatRoom(100, [turretAt(294, 226)])).run(4);
    expect(play.count('enemy-fired')).toBe(0);
    play.hitUntil(1).press('left').run(3);
    expect(play.count('enemy-fired')).toBeGreaterThan(1);
  });
});

describe('rifle-bot rhythm', () => {
  test('walks 0.6 s, warns 0.5 s, fires 3 shots 0.2 s apart, recovers 0.5 s', () => {
    for (const fps of FRAME_RATES) {
      const play = new Play(flatRoom(700, [fixedRifleBot(800)]), fps).press('down');
      const [walk, warn, fire, recover, walkAgain] = phaseChanges(play, 2.5);
      const starts = [walk, warn, fire, recover, walkAgain];
      expect(starts.map((start) => start?.phase)).toEqual(['walking', 'warning', 'firing', 'recovering', 'walking']);
      const times = starts.map((start) => start?.time ?? 0);
      [0.6, 0.5, 0.4, 0.5].forEach((expected, index) => {
        expect(Math.abs((times[index + 1] ?? 0) - (times[index] ?? 0) - expected)).toBeLessThanOrEqual(0.04);
      });
      const shots = play.events.filter(({ type }) => type === 'enemy-fired').map(({ time }) => time);
      expect(shots).toHaveLength(3);
      expect(Math.abs((shots[2] ?? 0) - (shots[0] ?? 0) - 0.4)).toBeLessThanOrEqual(0.04);
    }
  });

  test('level bursts alternate high and low, starting high, also after a restart', () => {
    const play = new Play(flatRoom(650, [fixedRifleBot(800)]), 120).press('down');
    const heights = (from: number): number[] =>
      play.events.slice(from).flatMap((event) => (event.type === 'enemy-fired' ? [FLOOR_Y - event.at.y] : []));
    play.until(() => heights(0).length >= 9);
    expect(heights(0).slice(0, 9)).toEqual([20, 20, 20, 7, 7, 7, 20, 20, 20]);
    const seen = play.events.length;
    play.tap('restart').until(() => heights(seen).length >= 3);
    expect(heights(seen).slice(0, 3)).toEqual([20, 20, 20]);
  });

  test('ignores a player beyond 192 px, until shot from there, and then stays awake', () => {
    expect(new Play(flatRoom(609, [fixedRifleBot(800)])).run(1).robot().phase).not.toBe('idle');
    const play = new Play(flatRoom(605, [fixedRifleBot(800)])).run(3);
    expect(play.robot().phase).toBe('idle');
    play.hitUntil(1).press('left').run(2).release('left').run(3);
    expect(play.count('enemy-fired')).toBeGreaterThanOrEqual(6);
  });

  test('walks 40 px/s towards the player, 60 px/s with its core exposed, recovering in 0.25 s', () => {
    const roaming: RobotPlacement = { kind: 'rifle-bot', position: { x: 800, y: FLOOR_Y }, patrol: { left: 100, right: 950 } };
    const play = new Play(flatRoom(650, [roaming]), 120).press('down');
    play.until(() => play.robot().phase === 'walking');
    let from = centreX(play.robot().body);
    untilWarning(play);
    expect(Math.abs(from - centreX(play.robot().body) - 24)).toBeLessThanOrEqual(1);

    play.hitUntil(30);
    play.until(() => play.robot().phase === 'recovering');
    const recovering = play.time;
    play.until(() => play.robot().phase === 'walking');
    expect(Math.abs(play.time - recovering - 0.25)).toBeLessThanOrEqual(0.04);
    from = centreX(play.robot().body);
    untilWarning(play);
    expect(Math.abs(from - centreX(play.robot().body) - 36)).toBeLessThanOrEqual(1);
  });

  test('a lost plate staggers it for 0.2 s, but only after a warning or burst has finished', () => {
    for (const plate of [10, 20]) {
      const play = new Play(flatRoom(750, [fixedRifleBot(800)]), 120).press('down').hitUntil(plate - 1);
      if (play.robot().phase === 'warning') play.until(() => play.robot().phase !== 'warning');
      untilWarning(play);
      play.hitUntil(plate);
      expect(play.robot().phase).toBe('warning');
      const changes = phaseChanges(play, 1.5);
      expect(changes.slice(0, 3).map(({ phase }) => phase)).toEqual(['firing', 'staggered', 'recovering']);
      expect(Math.abs((changes[2]?.time ?? 0) - (changes[1]?.time ?? 0) - 0.2)).toBeLessThanOrEqual(0.04);
    }
  });

  test('a plate lost while walking staggers it at once; the core at hit 30 does not', () => {
    const play = new Play(flatRoom(750, [fixedRifleBot(800)]), 120).press('down').hitUntil(9);
    play.until(() => play.robot().phase !== 'walking');
    play.until(() => play.robot().phase === 'walking');
    play.hitUntil(10);
    expect(play.robot().phase).toBe('staggered');
    play.tap('restart').run(0.05);
    play.hitUntil(29);
    play.until(() => play.robot().phase !== 'walking');
    play.until(() => play.robot().phase === 'walking');
    play.hitUntil(30);
    expect(play.robot().phase).toBe('walking');
  });

  test('turns only while walking and never leaves its patrol', () => {
    const play = new Play({ ...TEST_ROOM, playerStart: { x: 690, y: FLOOR_Y } }, 120);
    const id = TEST_ROOM.robots.findIndex(({ kind }) => kind === 'rifle-bot');
    let { facing } = play.robot(id);
    for (let lap = 0; lap < 12; lap++) {
      play.release('left', 'right').press(lap % 2 ? 'left' : 'right');
      play.run(1.5, () => {
        const robot = play.robot(id);
        expect(robot.body.x).toBeGreaterThanOrEqual(44 * 16);
        expect(robot.body.x + robot.body.width).toBeLessThanOrEqual(51 * 16);
        if (robot.facing !== facing && play.count('restarted') === 0) expect(robot.phase).toBe('walking');
        facing = robot.facing;
        if (play.time % 0.5 < 0.01) play.tap('jump');
      });
    }
  });
});

describe('dodging level bursts', () => {
  const DISTANCES = range(30, 190, 10);

  test('a prone player is missed by every high burst, from every distance', () => {
    for (const distance of DISTANCES) {
      const play = rifleBotRoom(800 - distance, 800).press('down');
      untilWarning(play);
      expect(play.robot().burst).toBe('high');
      expect(nextBurstHits(play), `${distance} px away`).toBe(false);
    }
  });

  test('a standing player is hit by both kinds', () => {
    const play = rifleBotRoom(700, 800);
    untilWarning(play);
    expect(nextBurstHits(play)).toBe(true);
    play.press('down');
    play.until(() => play.robot().phase === 'warning' && play.robot().burst === 'low' && !play.player.isProtected);
    play.release('down');
    expect(nextBurstHits(play)).toBe(true);
  });

  test('a player standing still who jumps in time is missed by a whole low burst, from every distance', () => {
    for (const distance of DISTANCES) {
      const dodged = range(0.3, 1.8, 0.05).some((delay) => {
        const play = rifleBotRoom(800 - distance, 800).press('down');
        play.until(() => play.robot().phase === 'warning' && play.robot().burst === 'low');
        play.release('down');
        const jumpAt = play.time + delay;
        return !nextBurstHits(play, () => {
          if (play.time >= jumpAt && play.time < jumpAt + 1 / 120) play.press('jump');
        });
      });
      expect(dodged, `${distance} px away`).toBe(true);
    }
  });
});

describe('aimed bursts', () => {
  /** Every combination of platform, place on it and rifle-bot position, at the start of an aimed warning. */
  function* aimedWarnings(): Generator<{ play: Play; where: string; sideways: number }> {
    for (const platformY of PLATFORMS) {
      for (const botX of PATROL_CENTRES) {
        for (const x of [...range(576, 704, 8), 709]) {
          if (Math.hypot(x - botX, platformY - 14 - (FLOOR_Y - 16)) > 192) continue;
          const play = rifleBotRoom(x, botX, platformY);
          untilWarning(play);
          expect(play.robot().burst).toBe('aimed');
          yield { play, where: `player ${x},${platformY} bot ${botX}`, sideways: Math.abs(x - botX) };
        }
      }
    }
  }

  const hitCases = (act: (play: Play) => void, minSideways = 0): string[] => {
    const hits: string[] = [];
    for (const { play, where, sideways } of aimedWarnings()) {
      if (sideways < minSideways) continue;
      act(play);
      if (nextBurstHits(play)) hits.push(where);
    }
    return hits;
  };

  test('a player standing still on either platform is hit', () => {
    let missed = 0;
    for (const { play } of aimedWarnings()) if (!nextBurstHits(play)) missed += 1;
    expect(missed).toBe(0);
  });

  // Running towards or past the rifle-bot is a risk the spec allows, so it is not tested.
  test('a player on either platform who runs away (left, in this room) is missed', () => {
    expect(hitCases((play) => play.press('left'))).toEqual([]);
  });

  test('running away works on both sides of a rifle-bot almost directly below', () => {
    const botX = 480;
    for (const platformY of PLATFORMS) {
      const flat = flatRoom(0);
      const tiles = flat.tiles.map((row, index) => (index === platformY / 16 ? '='.repeat(60) : row));
      const warned = (offset: number): Play => {
        const playerStart = { x: botX + offset, y: platformY };
        const play = new Play({ tiles, playerStart, robots: [fixedRifleBot(botX)] }, 120);
        untilWarning(play);
        expect(play.robot().burst).toBe('aimed');
        return play;
      };
      for (const offset of [0.5, 1, 2, 4, 8, 14, 20, 32, 64].flatMap((size) => [-size, size])) {
        const where = `offset ${offset}, platform ${platformY}`;
        expect(nextBurstHits(warned(offset)), `standing still, ${where}`).toBe(true);
        expect(nextBurstHits(warned(offset).press(offset < 0 ? 'left' : 'right')), `running away, ${where}`).toBe(false);
      }
    }
  });

  test('a player who drops through is missed, with the rifle-bot at least 2 tiles to the side', () => {
    expect(hitCases((play) => {
      play.press('down').tap('jump').run(0.03);
      play.release('down');
    }, 32)).toEqual([]);
  });

  test('all 3 shots follow the line from the rifle to where the player was, at 140 px/s', () => {
    const play = rifleBotRoom(640, 744, LOWER_PLATFORM_Y);
    untilWarning(play);
    const line = { x: 640 - 744, y: LOWER_PLATFORM_Y - 14 - (FLOOR_Y - 20) };
    const length = Math.hypot(line.x, line.y);
    const shown = play.robot().shotDirection;
    expect(shown?.x).toBeCloseTo(line.x / length, 9);
    expect(shown?.y).toBeCloseTo(line.y / length, 9);
    play.press('left');
    for (let shot = 0; shot < 3; shot++) {
      expect(play.untilEvent('enemy-fired').at).toEqual({ x: 744, y: FLOOR_Y - 20 });
      const { velocity } = play.bullets('enemy').at(-1) ?? { velocity: { x: 0, y: 0 } };
      expect(velocity.x).toBeCloseTo((140 * line.x) / length, 6);
      expect(velocity.y).toBeCloseTo((140 * line.y) / length, 6);
    }
  });

  test('does not use up a turn in the high and low order', () => {
    const play = rifleBotRoom(640, 744, LOWER_PLATFORM_Y);
    untilWarning(play);
    play.press('down').tap('jump').run(1.5);
    untilWarning(play);
    expect(play.robot().burst).toBe('high');
  });

  test('a player in the air when the warning starts gets a level burst', () => {
    const play = rifleBotRoom(640, 744, LOWER_PLATFORM_Y).run(0.4).press('jump');
    untilWarning(play);
    expect(play.player.posture).toBe('airborne');
    expect(play.robot().burst).toBe('high');
  });
});

test('the player can jump over the rifle-bot without touching it', () => {
  for (const [from, side] of [[720, 'right'], [880, 'left']] as const) {
    const play = new Play(flatRoom(from, [fixedRifleBot(800)]), 60).press(side);
    play.until(() => Math.abs(play.x - 800) < 44);
    play.press('jump').untilLanded();
    expect((play.x - 800) * (side === 'right' ? 1 : -1)).toBeGreaterThan(14);
    expect(play.count('player-hit')).toBe(0);
  }
});
