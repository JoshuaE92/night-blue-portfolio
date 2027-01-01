// The controls, used the way people use them (including too fast and twice).
const { test, expect } = require('./helpers');

test.describe('home', () => {
  test.beforeEach(async ({ page }) => { await page.goto('index.html'); });

  test('photo album survives fast clicking and wraps around', async ({ page, errors }) => {
    const n = await page.locator('.v-slide').count();        // however many pictures there are
    for (let i = 0; i < 23; i++) await page.locator('.v-next').click();
    await expect(page.locator('.v-count')).toHaveText(`${23 % n + 1}/${n}`);
    await page.locator('.v-prev').click({ clickCount: 2 });
    await expect(page.locator('.v-count')).toHaveText(`${21 % n + 1}/${n}`);
    expect(errors).toEqual([]);
  });

  test('cat card: double click opens one card, Escape closes it', async ({ page }) => {
    await page.locator('.cat-reel').dblclick();
    await expect(page.locator('.cc-overlay')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.cc-overlay')).toHaveCount(0);
  });

  test('cat card: the mouse moving over it while it closes causes no error', async ({ page, errors }) => {
    await page.locator('.cat-reel').click();
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.mouse.move(762, 415, { steps: 5 });     // over the card, which is still shrinking away
    expect(errors.filter(e => e.includes("reading 'card'"))).toEqual([]);
  });

  test('pet buttons mashed 30 times', async ({ page, errors }) => {
    for (let i = 0; i < 30; i++) await page.locator(['.pet-a', '.pet-b', '.pet-c'][i % 3]).click();
    await expect(page.locator('.pet-lcd')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('music player', () => {
  const ipod = page => page.locator('#ipod-widget');
  async function drag(page, x, y) {
    const grip = await page.locator('.ipw-grip').boundingBox();
    await page.mouse.move(grip.x + 10, grip.y + 5);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.up();
  }

  test('skip buttons wrap through the list', async ({ page }) => {
    await page.goto('index.html');
    await expect(page.locator('#np-track')).toHaveText('Song 1');
    for (let i = 0; i < 7; i++) await page.locator('.ipw-next').click();
    await expect(page.locator('#np-track')).toHaveText('Song 2');
  });

  test('stays where you drag it, on the next page too', async ({ page }) => {
    await page.goto('index.html');
    await drag(page, 400, 500);
    const before = await ipod(page).boundingBox();
    await page.goto('projects.html');
    const after = await ipod(page).boundingBox();
    expect(Math.abs(after.x - before.x)).toBeLessThan(2);
    expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  });

  test('cannot be dragged off the top or left', async ({ page }) => {
    await page.goto('index.html');
    await drag(page, -500, -500);
    const box = await ipod(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
  });

  test('a plain click on the grip does not move it on the next visit', async ({ page }) => {
    await page.goto('index.html');
    const before = await ipod(page).boundingBox();
    await page.locator('.ipw-grip').click();
    await page.reload();
    const after = await ipod(page).boundingBox();
    expect(Math.abs(after.x - before.x), 'iPod jumped sideways after one click').toBeLessThan(2);
  });

  test('parked on the right, then the window shrinks: no sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('index.html');
    await drag(page, 1900, 300);
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
});

test.describe('experience room', () => {
  const wall = page => page.locator('.wall');
  test.beforeEach(async ({ page }) => { await page.goto('experience.html'); });

  for (const org of ['metil', 'bny', 'ucf', 'asa']) {
    test(`walk to ${org}, read a paper, step back`, async ({ page, errors }) => {
      await page.locator(`.spot[data-org=${org}] .badge`).click();
      await expect(wall(page)).toHaveAttribute('data-at', org);
      const target = org === 'asa' ? '.spot[data-org=asa] .pap.topsheet > img' : `.spot[data-org=${org}] .pap:not(.deco)`;
      await page.locator(target).first().click();
      await expect(page.locator('dialog.look')).toBeVisible();
      await expect(page.locator('dialog.look .cap')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog.look')).toBeHidden();
      await expect(wall(page)).toHaveAttribute('data-at', org);     // one Escape = one step
      await page.keyboard.press('Escape');
      await expect(wall(page)).not.toHaveAttribute('data-at');
      expect(errors).toEqual([]);
    });
  }

  test('mashing arrows and Escape leaves it working', async ({ page, errors }) => {
    await page.locator('.spot[data-org=bny] .badge').click();
    for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowRight');
    await expect(wall(page)).toHaveAttribute('data-at', 'bny');
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Escape'); await page.keyboard.press('Enter'); }
    await expect(wall(page)).toHaveAttribute('data-at', 'bny');
    expect(errors).toEqual([]);
  });

  test('petting the cat too much', async ({ page, errors }) => {
    for (let i = 0; i < 30; i++) await page.getByRole('button', { name: 'pet the cat' }).click();
    await expect(page.locator('.wall .say .all')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test('the x button always closes a wide paper (never covered by the paper)', async ({ page, errors }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('experience.html');
    await page.locator('.spot[data-org=ucf] .badge').click();
    await page.locator('.spot[data-org=ucf] .pap').first().click();
    await expect(page.locator('dialog.look')).toBeVisible();
    await page.locator('dialog.look .shut').click();
    await expect(page.locator('dialog.look')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('hover label shows on the whole board, never after clicking into a job', async ({ page, errors }) => {
    const what = page.locator('.wall .what');
    await page.locator('.spot[data-org=bny] .badge').hover();
    await expect(what).toBeVisible();
    await expect(what).not.toBeEmpty();
    await page.locator('.spot[data-org=bny] .badge').click();
    await expect(wall(page)).toHaveAttribute('data-at', 'bny');
    await expect(what).toBeHidden();
    await page.locator('.spot[data-org=bny] .pap').first().hover();
    await expect(what).toBeHidden();
    await page.locator('.go.next').hover();
    await expect(what).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(wall(page)).not.toHaveAttribute('data-at');
    await page.locator('.spot[data-org=bny] .badge').hover();
    await expect(what).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('stickers are decorative and do not open the popup', async ({ page, errors }) => {
    await page.locator('.spot[data-org=metil] .badge').click();
    await expect(wall(page)).toHaveAttribute('data-at', 'metil');
    await page.locator('.spot[data-org=metil] .pap.deco').first().click({ force: true });
    await expect(page.locator('dialog.look')).toBeHidden();
    expect(errors).toEqual([]);
  });
});

test.describe('projects', () => {
  test.beforeEach(async ({ page }) => { await page.goto('projects.html'); });
  const panel = page => page.locator('.sel');

  test('browse fast, open, step through every project, close', async ({ page, errors }) => {
    for (let i = 0; i < 12; i++) await page.locator('.c-next').click();
    await page.keyboard.press('ArrowRight');
    await page.locator('.sel-item.on').click();
    await expect(panel(page)).toHaveClass(/open/);
    const names = new Set();
    for (let i = 0; i < 5; i++) {       // everything about a project is on one page: text, tools, the GitHub link
      names.add(await page.locator('.i-name').textContent());
      await expect(page.locator('.i-page .pd-cols section')).toHaveCount(2);
      await expect(page.locator('.i-page .tag').first()).toBeVisible();
      await expect(page.locator('.i-acts a').first()).toHaveText('GitHub');
      await page.locator('.k-next').click();
    }
    expect(names.size).toBe(5);
    await page.keyboard.press('ArrowRight');      // the keys do the same as the button
    await expect(page.locator('.i-name')).not.toHaveText([...names][0]);
    await page.locator('.k-back').click();
    await expect(panel(page)).not.toHaveClass(/open/);
    expect(errors).toEqual([]);
  });

  test('back with Esc: no outline box on the cover until the keys move', async ({ page, errors }) => {
    const line = () => page.locator('.sel-item.on').evaluate(el => getComputedStyle(el).outlineStyle);
    await page.locator('.sel-item.on').click();
    await expect(panel(page)).toHaveClass(/open/);
    await page.keyboard.press('Escape');
    await expect(panel(page)).not.toHaveClass(/open/);
    await expect(page.locator('.sel-item.on')).toBeFocused();
    expect(await line()).toBe('none');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.sel-item.on')).toBeFocused();
    expect(await line()).toBe('solid');
    expect(errors).toEqual([]);
  });

  test('the clip: plays over the page, back leaves the clip first and the project second', async ({ page, errors }) => {
    await page.locator('.sel-item.on').click();
    await page.locator('.i-play').click();
    await expect(page.locator('.i-hero video')).toBeVisible();
    await page.locator('.k-back').click();
    await expect(page.locator('.i-hero video')).toHaveCount(0);
    await expect(panel(page)).toHaveClass(/open/);
    await expect(page.locator('.i-play')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel(page)).not.toHaveClass(/open/);
    expect(errors).toEqual([]);
  });

  test('keyboard: opening a project puts the focus on it', async ({ page }) => {
    await page.locator('.sel-item.on').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.i-name')).toBeVisible();
    await expect(page.locator('.i-name'), 'focus was dropped').toBeFocused();
  });
});

test.describe('aquarium', () => {
  test('feed a lot, call every creature, tap the glass', async ({ page, errors }) => {
    test.slow(!!process.env.CI, 'GitHub has no graphics card, so the moving water draws slowly there');   // 3x the time, same checks
    await page.goto('skills.html');
    const tank = page.frameLocator('#tank');
    await expect(tank.locator('#see-all')).toBeVisible({ timeout: 6000 });
    for (let i = 0; i < 20; i++) await tank.locator('#feed').click();
    for (const [i, bag] of (await tank.locator('#sign button').all()).entries()) {   // picking one puts the bags away, so take them out again each time
      await tank.locator('#see-all').click();
      await expect(tank.locator('#back')).toBeVisible();
      await bag.click();
      await expect(tank.locator('#back'), `bag ${i} left the rack open`).toBeHidden();
    }
    expect(await tank.locator('#stage').evaluate(s => s.scrollTop), 'the tank scrolled away').toBe(0);
    await page.keyboard.press('Escape');
    await tank.locator('#sticker').click({ force: true });     // it wobbles, so it is never "still"
    expect(errors).toEqual([]);
  });
});
