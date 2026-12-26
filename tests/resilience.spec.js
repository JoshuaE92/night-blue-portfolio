// Things going wrong that the visitor did not do: services down, bad saved data, pictures not arriving.
const { test, expect } = require('./helpers');
const cors = { 'access-control-allow-origin': '*' };

const BROKEN = {
  'a bot-check page instead of data': { contentType: 'text/html', body: '<h1>Verifying your browser</h1>' },
  'a server error': { status: 500, body: 'no' },
  'broken JSON': { contentType: 'application/json', body: '{nope' },
  'the wrong shape': { contentType: 'application/json', body: '{"error":1}' },
  'nothing at all (never answers)': null,
};
for (const [what, reply] of Object.entries(BROKEN)) {
  test(`music services answer with ${what}: the player still shows a song`, async ({ page }) => {
    const crashes = [];
    page.on('pageerror', e => crashes.push(e.message));
    await page.route(/listenbrainz|itunes\.apple|open\.spotify/, r => reply && r.fulfill({ ...reply, headers: cors }));
    await page.goto('index.html');
    await expect(page.locator('#np-track')).toHaveText('Nostalgia');
    await page.locator('#np-play').click();
    expect(crashes).toEqual([]);
  });
}

for (const file of ['updates.json', 'pet.json']) {
  test(`${file} comes back as HTML: the page carries on`, async ({ page, errors }) => {
    await page.route(`**/assets/${file}*`, r => r.fulfill({ contentType: 'text/html', body: '<h1>404</h1>' }));
    await page.goto('index.html');
    await expect(page.locator('.pet-status')).toContainText('commits');
    await expect(page.locator('.inner.log div').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

// what a visitor should still get, whatever is in storage
async function siteWorks(page) {
  await expect(page.locator('#np-track'), 'music player is stuck').not.toHaveText('song title');
  await expect(page.locator('#np-track')).not.toBeEmpty();
  await page.locator('.addr').click();
  await expect(page.locator('.addr i'), 'address bar is dead').not.toBeEmpty();
}

const JUNK = {
  'nightblue-playlist': '{oops',
  'nightblue-song-extras': 'null',
  'nightblue-ipod-pos': '{oops',
  'vivi-happy': '{oops',
  'vivi-hints': 'abc',
};
for (const [key, value] of Object.entries(JUNK)) {
  test(`saved data "${key}" is garbage`, async ({ page }) => {
    // services down, so the saved copy is really used
    await page.route(/listenbrainz/, r => r.abort());
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [key, value]);
    await page.goto('index.html');
    await siteWorks(page);
  });
}

test('browser blocks storage completely', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
  await page.goto('index.html');
  await siteWorks(page);
});

test('storage is full', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await page.goto('index.html');
  await siteWorks(page);
});

test.describe('slow song lookup', () => {
  test.use({ mock: { slowSong: 1, delay: 1500 } });
  test('play, then skip before it answers: you hear the song on screen', async ({ page }) => {
    await page.addInitScript(() => { const Real = window.Audio; window.Audio = function () { return (window.player = new Real()); }; });
    await page.goto('index.html');
    await expect(page.locator('#np-track')).toHaveText('Song 1');
    const answered = page.waitForResponse(/itunes.*song(%20| |\+)1/i);
    await page.locator('#np-play').click();
    await page.locator('.ipw-next').click();
    await answered;
    await page.waitForTimeout(300);
    await expect(page.locator('#np-track')).toHaveText('Song 2');
    expect(await page.evaluate(() => window.player.src)).toContain('song-2');
  });
});

test('one fish photo fails to load: the aquarium still plays', async ({ page }) => {
  await page.route('**/img/python.webp', r => r.abort());
  await page.goto('skills/realistic/');
  await page.locator('#play').click();
  await expect(page.locator('#title')).toBeHidden({ timeout: 4000 });
});

test('no pictures at all: the name and the text are still there', async ({ page }) => {
  await page.route(/\.(png|jpe?g|webp|gif|svg)(\?|$)/, r => r.abort());
  await page.goto('index.html');
  await expect(page.getByRole('heading', { name: 'Joshua Estime' })).toBeVisible();
  await expect(page.locator('.lede')).toBeVisible();
});

test('JavaScript off: home, projects and resume are still readable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const [url, text] of [['index.html', 'Welcome to my site'], ['projects.html', 'Pay Pals'], ['resume.html', 'download my resume']]) {
    await page.goto(url);
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await context.close();
});
