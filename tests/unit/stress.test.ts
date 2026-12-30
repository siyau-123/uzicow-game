import { describe, expect, test } from 'vitest';
import { TEST_ROOM } from '../../src/scenes/testRoomLayout';
import type { RoomLayout } from '../../src/types/simulation';
import { fixedRifleBot, isInsideSolid, type Key, KEYS, Play } from './support/play';

/** Repeatable random numbers from 0 to 1 (mulberry32). */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Low ceilings, one-tile gaps, and thin platforms touching solid ones. */
const AWKWARD_ROOM: RoomLayout = {
  tiles: [
    '........................................',
    '........................................',
    '....====....####........==..==..........',
    '........................................',
    '..====####====......#...................',
    '....................#===#...............',
    '......####..........#...#.......====....',
    '............====........................',
    '...#................####======####......',
    '...#====............#.............#.....',
    '...#....#######.........................',
    '...#.................==.................',
    '..........####..............######......',
    '#######=======###########...#....#######',
    '#######.......#.........................',
    '#######################...##############',
    '#######################...##############',
  ],
  playerStart: { x: 72, y: 208 },
  robots: [fixedRifleBot(480)],
};

const ALL_KEYS = Object.keys(KEYS) as Key[];

function playRandomly(layout: RoomLayout, seed: number, seconds: number, restartChance: number): Play {
  const random = seededRandom(seed);
  const play = new Play(layout);
  const down = new Set<Key>();
  let elapsed = 0;
  let lastX = play.x;
  while (elapsed < seconds) {
    for (const key of ALL_KEYS) {
      if (random() > (key === 'restart' ? restartChance : 0.12)) continue;
      if (down.delete(key)) play.release(key);
      else if (random() < 0.3) play.tap(key);
      else {
        down.add(key);
        play.press(key);
      }
    }
    if (random() < 0.002) {
      down.clear();
      play.loseFocus();
    }
    // From 200 fps down to 5 fps.
    const frame = 0.005 + random() ** 4 * 0.195;
    const events = play.frame(frame);
    elapsed += frame;

    const { player, robots, bullets } = play.state;
    const where = `seed ${seed} at ${elapsed.toFixed(2)} s: ${JSON.stringify(player)}`;
    if (isInsideSolid(layout, player.body)) throw new Error(`Player inside a tile, ${where}`);
    if (![player.body.x, player.body.y].every(Number.isFinite)) throw new Error(`Player lost, ${where}`);
    if (player.hitsLeft < 0 || player.hitsLeft > 3 || player.isDead !== (player.hitsLeft === 0)) throw new Error(`Bad health, ${where}`);
    if (player.aim.x === 0 && player.aim.y === 0) throw new Error(`No aim, ${where}`);
    if (bullets.length > 60) throw new Error(`${bullets.length} bullets, ${where}`);
    const moved = Math.abs(play.x - lastX);
    const reset = events.some(({ type }) => type === 'restarted');
    if (!reset && moved > 120 * Math.min(frame, 0.1) + 1.01) throw new Error(`Moved ${moved} px in ${frame} s, ${where}`);
    lastX = play.x;
    for (const robot of robots) {
      const patrol = layout.robots[robot.id]?.patrol;
      if (patrol && (robot.body.x < patrol.left || robot.body.x + robot.body.width > patrol.right)) throw new Error(`Robot left its patrol, ${where}`);
      if (robot.hitsTaken > robot.toughness) throw new Error(`Too many hits, ${where}`);
    }
  }
  return play;
}

describe('random input', () => {
  test('never breaks the test room', () => {
    let destroyed = 0;
    let deaths = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const play = playRandomly(TEST_ROOM, seed, 60, seed % 2 ? 0 : 0.002);
      destroyed += play.count('robot-destroyed');
      deaths += play.count('player-died');
    }
    // Proves the runs reached the interesting parts.
    expect(deaths).toBeGreaterThan(0);
    expect(destroyed).toBeGreaterThan(0);
  });

  test('never breaks a room full of low ceilings and awkward corners', () => {
    for (let seed = 100; seed < 120; seed++) playRandomly(AWKWARD_ROOM, seed, 60, 0.004);
  });
});

test('the same keys at the same moments give the same result at 30, 60 and 120 fps', () => {
  const results = [30, 60, 120].map((fps) => {
    const play = new Play(TEST_ROOM, fps);
    play.press('right', 'fire').run(1).press('jump').run(0.5).release('jump').press('up').run(2);
    return play.press('jump').run(1).release('right').run(2).state;
  });
  expect(results[1]).toEqual(results[0]);
  expect(results[2]).toEqual(results[0]);
});

test('very slow frames slow the game down instead of jumping ahead', () => {
  const play = new Play({ ...TEST_ROOM, robots: [] });
  play.press('right').frame(5);
  expect(play.x).toBeLessThanOrEqual(40 + 12.01);
  play.run(0.5);
  expect(play.x).toBeLessThanOrEqual(40 + 12 + 61);
});

test('ten minutes of continuous fire does not pile up bullets', () => {
  const play = new Play({ ...TEST_ROOM, playerStart: { x: 640, y: 144 } }).press('fire', 'right', 'hold');
  let most = 0;
  play.run(600, () => {
    most = Math.max(most, play.state.bullets.length);
  });
  expect(most).toBeLessThan(40);
  expect(play.count('player-fired')).toBeGreaterThan(4500);
});
