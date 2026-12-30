import { expect, test } from '@playwright/test';
import { openGame } from './game';

test('arrows move, face and lie down', async ({ page }) => {
  const game = await openGame(page);
  const start = (await game.state()).player.body.x;

  await page.keyboard.down('ArrowRight');
  await game.waitFor(({ player }, from) => player.posture === 'running' && player.body.x > from + 40, start);
  await page.keyboard.up('ArrowRight');
  await game.waitFor(({ player }) => player.posture === 'standing' && player.facing === 1);

  await page.keyboard.down('ArrowLeft');
  await game.waitFor(({ player }) => player.posture === 'running' && player.facing === -1);
  await page.keyboard.up('ArrowLeft');

  await page.keyboard.down('ArrowDown');
  await game.waitFor(({ player }) => player.posture === 'prone');
  await page.keyboard.up('ArrowDown');
  await game.waitFor(({ player }) => player.posture === 'standing');
});

test('Z jumps to full height and lands', async ({ page }) => {
  const game = await openGame(page);
  const ground = (await game.state()).player.body.y;

  await page.keyboard.down('z');
  await game.waitFor(({ player }, floor) => player.posture === 'airborne' && player.body.y < floor - 45, ground);
  await page.keyboard.up('z');
  await game.waitFor(({ player }) => player.posture === 'standing');
  expect((await game.state()).player.body.y).toBe(ground);
});

test('X shoots the dummy, the counter follows, and R resets the room', async ({ page }) => {
  const game = await openGame(page);
  const start = (await game.state()).player.body.x;

  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('x');
  await game.waitFor(({ robots }) => robots.some(({ kind, hitsTaken }) => kind === 'dummy' && hitsTaken >= 12));
  await page.keyboard.up('x');
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('#hud')).toContainText(/Robot hits \d+\/40/);

  await page.keyboard.press('r');
  await game.waitFor(({ player, robots }, x) => player.body.x === x && robots.every(({ hitsTaken }) => hitsTaken === 0), start);
  await expect(page.locator('#hud')).not.toContainText('Robot hits');
});

test('losing focus releases held keys', async ({ page }) => {
  const game = await openGame(page);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('x');
  await game.waitFor(({ player, bullets }) => player.posture === 'running' && bullets.length > 0);

  // A headless page never really loses focus, so send the event the browser would.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await game.waitFor(({ player, bullets }) => player.posture === 'standing' && bullets.length === 0);

  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowRight');
  await game.waitFor(({ player }) => player.posture === 'running');
});
