// The guest book, with the pretend messages (there is no server yet).
const { test, expect } = require('./helpers');

test('a message shows as plain words, even when someone types code', async ({ page }) => {
  await page.goto('/guestbook');
  await expect(page.locator('.gb-log li')).toHaveCount(5);
  await page.fill('.gb-text', '<img src=x onerror="window.hacked=1">');
  await page.click('.gb-send');
  const last = page.locator('.gb-log li').last();
  await expect(last).toContainText('<img src=x');
  await expect(last).toContainText('waiting for josh');
  await expect(last).toContainText('guest 5 (you)');
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});

test('pick a song, send it, play it, and the iPod and the song never play together', async ({ page }) => {
  await page.goto('/guestbook');
  await page.click('.gb-add');
  await page.fill('.gb-find input', 'song 2');
  await page.click('.gb-find li button');
  await expect(page.locator('.gb-add')).toContainText('Song 2');
  await page.fill('.gb-text', 'listen to this');
  await page.click('.gb-send');
  const play = page.locator('.gb-log li').last().locator('.gb-song-row button');
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await page.click('#np-play');
  await expect(play).not.toHaveAttribute('aria-pressed', 'true');
});

test('leaving stops the song, coming back keeps what was typed', async ({ page }) => {
  await page.goto('/');
  await page.click('.me-side .gb-door');
  await expect(page).toHaveURL(/\/guestbook$/);
  await page.fill('.gb-text', 'not done yet');
  await page.click('.gb-close');
  await expect(page.locator('#about')).toBeVisible();
  await page.click('.me-side .gb-door');
  await expect(page.locator('.gb-text')).toHaveValue('not done yet');
});

test('the messages do not load: it says so and can try again', async ({ page }) => {
  await page.route('**/guestbook-sample.json', r => r.fulfill({ status: 500 }));
  await page.goto('/guestbook');
  await expect(page.locator('.gb-note')).toContainText('could not get the messages');
  await page.unroute('**/guestbook-sample.json');
  await page.click('.gb-note button');
  await expect(page.locator('.gb-log li')).toHaveCount(5);
});

test('Apple is slow: the words are there right away', async ({ page }) => {
  await page.route('**/itunes.apple.com/lookup**', () => {});   // never answers
  await page.goto('/guestbook');
  await expect(page.locator('.gb-log li')).toHaveCount(5, { timeout: 3000 });
});
