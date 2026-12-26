// Does every page load cleanly, with nothing broken on it?
const fs = require('fs');
const path = require('path');
const { test, expect, useMenu, PAGES } = require('./helpers');
const checker = fs.readFileSync(path.join(__dirname, '../tools/check.js'), 'utf8');

for (const url of PAGES) {
  test(`${url} loads with no errors or missing files`, async ({ page, errors }) => {
    const missing = [];
    page.on('response', r => { if (r.url().includes('localhost') && r.status() >= 400) missing.push(`${r.status()} ${r.url()}`); });
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(missing).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`${url} has no broken internal links`, async ({ page, request }) => {
    await page.goto(url);
    const links = await page.locator('a[href]').evaluateAll(as => [...new Set(as.map(a => a.href))].filter(h => h.startsWith(location.origin)));
    const broken = [];
    for (const link of links) {
      const res = await request.get(link);
      const id = new URL(link).hash.slice(1);
      if (!res.ok()) broken.push(`${res.status()} ${link}`);
      else if (id && !(await res.text()).includes(`id="${id}"`)) broken.push(`no #${id} on ${link}`);
    }
    expect(broken).toEqual([]);
  });
}

for (const [width, height] of [[1280, 800], [1525, 830], [1920, 1080]]) {
  for (const url of PAGES.slice(0, 5)) {
    test(`layout: ${url} at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(url);
      await page.addScriptTag({ content: checker });
      const { issues } = await page.evaluate(() => window.siteCheck());
      // "COVERED" is left out: the room's paper flap, the cd cases and the aquarium's title screen cover things on purpose
      expect(issues.filter(i => !i.startsWith('COVERED'))).toEqual([]);
    });
  }
}

test('old addresses still land somewhere', async ({ page }) => {
  await page.goto('about.html');
  await expect(page).toHaveURL(/\/#about$/);
  await page.goto('contact.html');
  await expect(page).toHaveURL(/:8791\/$/);
});

test('the menu takes you to every page', async ({ page }) => {
  await page.goto('index.html');
  for (const name of ['projects', 'skills', 'experience', 'home']) {
    await useMenu(page, name);
    await expect(page).toHaveURL(name === 'home' ? /:8791\/$/ : new RegExp("/" + name + "$"));
  }
});
