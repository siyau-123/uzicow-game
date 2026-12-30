import { beforeEach, describe, expect, test } from 'vitest';
import { ActionKeys } from '../../src/core/ActionKeys';

let keys: ActionKeys;
beforeEach(() => {
  keys = new ActionKeys();
});

describe('opposite keys', () => {
  for (const [first, second, axis] of [
    ['ArrowLeft', 'ArrowRight', 'x'],
    ['ArrowUp', 'ArrowDown', 'y'],
  ] as const) {
    test(`${first} then ${second}: the last pressed wins, and releasing it gives the other back`, () => {
      keys.keyDown(first);
      expect(keys.read()[axis]).toBe(-1);
      keys.keyDown(second);
      expect(keys.read()[axis]).toBe(1);
      keys.keyUp(second);
      expect(keys.read()[axis]).toBe(-1);
      keys.keyDown(second);
      keys.read();
      keys.keyUp(first);
      expect(keys.read()[axis]).toBe(1);
      keys.keyUp(second);
      expect(keys.read()[axis]).toBe(0);
    });

    test(`${first} and ${second} in the same frame cancel until one is released`, () => {
      keys.keyDown(first);
      keys.keyDown(second);
      expect(keys.read()[axis]).toBe(0);
      expect(keys.read()[axis]).toBe(0);
      keys.keyUp(first);
      expect(keys.read()[axis]).toBe(1);
      keys.keyDown(first);
      expect(keys.read()[axis]).toBe(-1);
    });
  }

  test('automatic key repeat does not count as a new press', () => {
    keys.keyDown('ArrowLeft');
    keys.read();
    keys.keyDown('ArrowRight');
    keys.read();
    keys.keyDown('ArrowLeft', true);
    expect(keys.read().x).toBe(1);
  });
});

describe('presses', () => {
  test('a tap within one frame is reported once, as pressed and not held', () => {
    for (const code of ['KeyZ', 'KeyX', 'KeyR']) {
      keys.keyDown(code);
      keys.keyUp(code);
    }
    expect(keys.read()).toMatchObject({
      jumpPressed: true, jumpHeld: false, firePressed: true, fireHeld: false, restartPressed: true,
    });
    expect(keys.read()).toMatchObject({ jumpPressed: false, firePressed: false, restartPressed: false });
  });

  test('a held key is pressed for one frame only, even while it repeats', () => {
    keys.keyDown('KeyZ');
    expect(keys.read()).toMatchObject({ jumpPressed: true, jumpHeld: true });
    keys.keyDown('KeyZ', true);
    expect(keys.read()).toMatchObject({ jumpPressed: false, jumpHeld: true });
  });

  test('releasing and pressing again within a frame counts as a new press', () => {
    keys.keyDown('KeyZ');
    keys.read();
    keys.keyUp('KeyZ');
    keys.keyDown('KeyZ');
    expect(keys.read()).toMatchObject({ jumpPressed: true, jumpHeld: true });
  });
});

describe('losing focus', () => {
  test('releases every key and forgets presses not yet read', () => {
    for (const code of ['ArrowLeft', 'ArrowUp', 'KeyZ', 'KeyX', 'KeyC', 'KeyR']) keys.keyDown(code);
    keys.releaseAll();
    expect(keys.read()).toEqual({
      x: 0, y: 0, jumpPressed: false, jumpHeld: false, firePressed: false, fireHeld: false, holdHeld: false, restartPressed: false,
    });
  });

  test('a key still down afterwards stays released until pressed again', () => {
    keys.keyDown('ArrowRight');
    keys.read();
    keys.releaseAll();
    keys.keyDown('ArrowRight', true);
    expect(keys.read().x).toBe(0);
    keys.keyUp('ArrowRight');
    keys.keyDown('ArrowRight');
    expect(keys.read().x).toBe(1);
  });
});

test('reports which keys belong to the game', () => {
  expect(keys.keyDown('ArrowUp')).toBe(true);
  expect(keys.keyDown('ArrowUp', true)).toBe(true);
  expect(keys.keyDown('KeyQ')).toBe(false);
  expect(() => keys.keyUp('KeyQ')).not.toThrow();
});
