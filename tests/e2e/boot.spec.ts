import { expect, test } from '@playwright/test';
import { openGame } from './game';

test('the game boots into the test room without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const game = await openGame(page);

  await expect(page.locator('#game canvas')).toBeVisible();
  await expect(page.locator('#hud')).toContainText('Hits left 3');
  expect((await game.state()).robots.map(({ kind }) => kind).sort()).toEqual(['dummy', 'rifle-bot', 'turret']);
  expect(errors).toEqual([]);
});
