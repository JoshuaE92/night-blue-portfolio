// The loading screen: who sees it, both ways out of it, and that it never locks anyone out.
const { test, expect } = require('./helpers');
test.use({ mock: { firstVisit: true } });
const box = page => page.locator('#launch');

test('first visit asks, "skip to the site" opens it, and it does not ask again', async ({ page, errors }) => {
  await page.goto('/');
  await expect(box(page)).toBeVisible();
  await expect(page.locator('.frame')).toHaveAttribute('inert', '');
  await page.getByRole('button', { name: /skip to the site/i }).click();
  await expect(box(page)).toHaveCount(0);
  await expect(page.locator('.frame')).not.toHaveAttribute('inert', '');
  await page.reload();
  await expect(box(page)).toBeHidden();
  expect(errors).toEqual([]);
});

test('launching always ends on the site', async ({ page }) => {
  test.setTimeout(60_000);       // the one test that sits through all of it
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).click();
  await expect(box(page)).toHaveCount(0, { timeout: 45_000 });
  await expect(page.locator('.frame')).not.toHaveAttribute('inert', '');
});

test('playable asteroid dodge appears, responds to mouse, and still lands on the site', async ({ page, errors }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /skip to the launch/i }).click();
  const canvas = page.locator('#launch .ls-game');
  await expect(canvas).toBeVisible({ timeout: 14_000 });
  await page.mouse.move(200, 360);
  await page.waitForTimeout(600);
  await page.mouse.move(1050, 360);
  await expect(box(page)).toHaveCount(0, { timeout: 25_000 });
  await expect(page.locator('.frame')).not.toHaveAttribute('inert', '');
  expect(errors).toEqual([]);
});

test('the operating system loads first, and a click skips it to the film', async ({ page, errors }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).dblclick();
  const os = page.locator('#launch .ls-os');
  await page.waitForTimeout(1200);
  await expect(os).toBeVisible();                   // the double-click did not skip it
  await page.getByRole('button', { name: /skip to the launch/i }).click();
  await expect(os).toBeHidden({ timeout: 2500 });
  await expect(page.locator('#launch .ls-film')).toBeVisible();
  expect(errors).toEqual([]);
});

test('any key starts it, tab and shortcuts do not', async ({ page, errors }) => {
  await page.goto('/');
  const go = page.getByRole('button', { name: /^start$/i });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift');
  await expect(go).toBeVisible();
  await page.keyboard.press('k');
  await expect(go).toBeHidden();
  await expect(page.getByRole('button', { name: /skip to the launch/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test('enter on "skip to the site" skips, it does not start', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /skip to the site/i }).focus();
  await page.keyboard.press('Enter');
  await expect(box(page)).toHaveCount(0);
});

test('without the drawn start screen the plain buttons still work', async ({ page }) => {
  await page.route('**/launch-start.js*', r => r.abort());
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).click();
  await expect(page.locator('#launch .ls-film')).toBeVisible({ timeout: 5000 });
});

test('without launch-os.js it goes straight to the film', async ({ page }) => {
  await page.route('**/launch-os.js*', r => r.abort());
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).click();
  await expect(page.locator('#launch .ls-film')).toBeVisible({ timeout: 5000 });
});

test('escape skips the film', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^start$/i }).click();
  await page.keyboard.press('Escape');
  await expect(box(page)).toHaveCount(0);
});

test('?launch=play jumps straight to playable mode with slow-mo controls', async ({ page, errors }) => {
  await page.goto('/?launch=play&speed=0.5');
  await expect(page.locator('#launch .ls-game')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('#launch .ls-dev')).toBeVisible();
  await page.locator('#launch .ls-dev button[data-spd="0.25"]').click();
  await expect(page.locator('#launch .ls-dev button[data-spd="0.25"]')).toHaveClass(/on/);
  await page.keyboard.press('Escape');
  await expect(box(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('?launch plays it again', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Escape');
  await expect(box(page)).toHaveCount(0);
  await page.goto('/?launch');
  await expect(box(page)).toBeVisible();
});

test('the site still opens when launch.js does not load', async ({ page }) => {
  await page.route('**/launch.js*', r => r.abort());
  await page.goto('/');
  await expect(box(page)).toBeHidden({ timeout: 8000 });
});

test('not on phones, other pages, or links to a part of the homepage', async ({ page }) => {
  await page.goto('/projects.html');
  await expect(page.locator('#launch')).toHaveCount(0);
  await page.goto('/#about');
  await expect(box(page)).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(box(page)).toBeHidden();
});

test('not for people who turned motion off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(box(page)).toBeHidden();
});
