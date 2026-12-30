import { expect, test } from '@playwright/test';

test('the game boots without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  await page.waitForFunction(() => window.__GAME__?.scene.isActive('Boot'));

  await expect(page.locator('#game canvas')).toBeVisible();
  expect(errors).toEqual([]);
});
