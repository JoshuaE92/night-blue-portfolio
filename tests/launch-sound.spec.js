// The start screen's and the J.O.S.H. loading's sounds: the right one, at the right moment.
const { test, expect } = require('@playwright/test');

// writes down every sound the page asks for, and when
const listen = page => page.addInitScript(() => {
  window.heard = [];
  let real;
  Object.defineProperty(window, 'launchSound', { configurable: true, get: () => real, set: s => {
    real = s;
    for (const k of ['play', 'loop']) { const was = s[k]; s[k] = (n, ...a) => { window.heard.push([n, performance.now()]); return was(n, ...a); }; }
  } });
});
const heard = page => page.evaluate(() => window.heard);
const names = async page => (await heard(page)).map(h => h[0]);
const button = page => page.locator('#launch .ls-sound');

test('pointing at a wing whooshes once, and the eye glitches when you touch it', async ({ page }) => {
  await listen(page); await page.goto('/');
  await page.locator('.ls-go').hover();
  await page.waitForTimeout(150);
  expect((await names(page)).filter(n => n === 'whoosh')).toHaveLength(1);
  await page.locator('.ls-skip').hover();
  await page.waitForTimeout(150);
  expect((await names(page)).filter(n => n === 'whoosh')).toHaveLength(2);
  const b = await page.locator('.ls-stage').boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height * 222 / 720);
  expect(await names(page)).toContain('poke1');
  await expect(page.locator('.ls-go')).toBeVisible();                    // touching him didn't start the show
  await expect(button(page)).toHaveText(/sound on/i);                    // but it did wake the sound up
});

test('the click that wakes the sound up does not turn it off', async ({ page }) => {
  await page.goto('/');
  await button(page).click();
  await expect(button(page)).toHaveText(/sound on/i);
  await page.waitForTimeout(700);
  await button(page).click();
  await expect(button(page)).toHaveText(/sound off/i);
  await expect(page.locator('.ls-go')).toBeVisible();
});

test('each word of the loading brings its sound, in order and on time', async ({ page }) => {
  await listen(page); await page.goto('/');
  await page.locator('.ls-go').click();
  await expect.poll(() => names(page), { timeout: 15000 }).toContain('lock');
  const all = await heard(page), at = n => all.find(h => h[0] === n)[1], t0 = at('boot');
  expect(all.map(h => h[0]).filter(n => /^(boot|plate|load\d|lock)$/.test(n))).toEqual(['boot', 'plate', 'load1', 'load2', 'load3', 'load4', 'lock']);
  expect((at('load1') - t0) / 1000).toBeCloseTo(3.95, 0);
  expect((at('lock') - t0) / 1000).toBeCloseTo(6, 0);
  expect(all.map(h => h[0])).not.toContain('notice');                    // the old beep
});

test('skipping the loading stops the word sounds', async ({ page }) => {
  await listen(page); await page.goto('/');
  await page.locator('.ls-go').click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /skip to the launch/i }).click();
  await page.waitForTimeout(4500);
  expect((await names(page)).filter(n => /^load\d$/.test(n))).toHaveLength(0);
});

test('a click just beside the sound button does not start the show', async ({ page }) => {
  await page.goto('/');
  const b = await button(page).locator('span').boundingBox();
  for (const [x, y] of [[b.x - 20, b.y + b.height / 2], [b.x + b.width - 1, b.y + b.height - 1], [b.x + 20, b.y - 10], [b.x + 20, b.y + b.height + 4]]) {
    await page.mouse.click(x, y);
    await expect(page.locator('.ls-go')).toBeVisible();
  }
});
