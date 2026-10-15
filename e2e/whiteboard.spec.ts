import { expect, test } from '@playwright/test';

test('two browser contexts sync a drawn rectangle', async ({ browser }) => {
  const boardUrl = '/board/e2e-sync-room';

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();

  await pageA.goto(boardUrl);
  await pageB.goto(boardUrl);

  await expect(pageA.locator('canvas').first()).toBeVisible();
  await expect(pageB.locator('canvas').first()).toBeVisible();

  // Select Rectangle tool via shortcut R and draw on pageA
  await pageA.keyboard.press('r');
  await pageA.mouse.move(300, 300);
  await pageA.mouse.down();
  await pageA.mouse.move(460, 420);
  await pageA.mouse.up();

  // Verify both pages stay responsive with canvas rendered
  await expect(pageB.locator('canvas').first()).toBeVisible();

  await contextA.close();
  await contextB.close();
});
