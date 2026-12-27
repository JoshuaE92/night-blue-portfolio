// Going from page to page swaps only the screen (pages.js). These check that nothing is lost or doubled on the way.
const { test, expect, useMenu } = require('./helpers');
const OPENS = { home: 'Welcome to my site!', projects: 'Pay Pals' };

test('no reload between pages, and the music player stays the same one', async ({ page, errors }) => {
  await page.goto('/');
  await page.evaluate(() => { window.sameVisit = true; document.querySelector('#ipod-widget').dataset.mark = 'mine'; });
  for (const name of ['projects', 'skills', 'experience', 'home']) {
    await useMenu(page, name);
    await expect(page.locator('.topnav .tabs a.on')).toHaveText(name);
  }
  await expect(page.getByText(OPENS.home)).toBeVisible();
  expect(await page.evaluate(() => window.sameVisit)).toBe(true);
  await expect(page.locator('#ipod-widget')).toHaveAttribute('data-mark', 'mine');
  await expect(page.locator('.cols > .main')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('back and forward, pressed fast, end on the right page', async ({ page, errors }) => {
  await page.goto('/');
  await useMenu(page, 'projects'); await expect(page).toHaveURL(/\/projects$/);
  await useMenu(page, 'experience'); await expect(page).toHaveURL(/\/experience$/);
  await page.evaluate(async () => { for (const n of [-1, -1, 1, 1, -1]) { history.go(n); await new Promise(r => setTimeout(r, 40)); } });
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('.sel-item.on')).toBeVisible();
  await expect(page.locator('.cols > .main')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('the room, projects and album still work on the second visit', async ({ page, errors }) => {
  await page.goto('/');
  for (let lap = 0; lap < 2; lap++) {
    await useMenu(page, 'experience');
    await page.locator('.spot[data-org="bny"] .badge').click();
    await expect(page.locator('.wall')).toHaveAttribute('data-at', 'bny');
    await page.keyboard.press('Escape');
    await expect(page.locator('.wall')).not.toHaveAttribute('data-at', /./);
    await useMenu(page, 'projects');
    await page.locator('.sel-item.on').click();
    await expect(page.locator('.sel')).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.sel')).not.toHaveClass(/open/);
    await useMenu(page, 'home');
    await page.locator('.v-next').click();
    await expect(page.locator('.v-count')).toHaveText(`${lap + 2}/${await page.locator('.v-slide').count()}`);
  }
  expect(errors).toEqual([]);
});

test('keys pressed on another page do nothing to the room you left', async ({ page }) => {
  await page.goto('/experience');
  await page.locator('.spot[data-org="bny"] .badge').click();
  await expect(page.locator('.wall')).toHaveAttribute('data-at', 'bny');
  await useMenu(page, 'projects');
  await expect(page.locator('.sel-item.on')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await useMenu(page, 'experience');
  await expect(page.locator('.wall')).toHaveAttribute('data-at', 'bny');
});

test('a page that fails to load falls back to a normal link', async ({ page }) => {
  await page.goto('/');
  let tries = 0;
  await page.route('**/projects', r => (r.request().isNavigationRequest() ? r.continue() : (tries++, r.abort())));
  await useMenu(page, 'projects');
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('.sel-item.on')).toBeVisible();
});

test('the resume link opens the pdf itself', async ({ page }) => {
  await page.goto('/');
  const link = await page.locator('.find-me a[title^="resume"]').getAttribute('href');
  const res = await page.request.get(link);
  expect(res.ok()).toBe(true);
  expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');
});
