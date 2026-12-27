// Things real visitors tripped over: not crashes, just confusing. Each test is one finding from the review.
const { test, expect } = require('./helpers');

for (const path of ['index.html', 'projects.html', 'experience.html', 'skills.html', 'resume.html']) {
  test(`${path}: the hidden menu shows itself, then tucks away`, async ({ page }) => {
    await page.goto('/' + path);
    const home = page.locator('.topnav .tabs a', { hasText: 'home' });
    const onTop = () => home.evaluate(a => { const r = a.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!hit && a.contains(hit); });
    await expect.poll(onTop).toBe(true);
    await expect.poll(onTop, { timeout: 7000 }).toBe(false);
  });

  test(`${path}: no notes-to-self are visible`, async ({ page }) => {
    await page.goto('/' + path);
    await expect(page.locator('body')).not.toContainText(/placeholder|coming soon|lorem ipsum|TODO|rewrite in your own words|add your cats/i);
  });

  test(`${path}: the update log starts with the newest entry`, async ({ page }) => {
    const newest = (await (await page.request.get('/assets/updates.json')).json())[0];
    await page.goto('/' + path);
    await expect(page.locator('.inner.log > div').first()).toContainText(newest.text);
  });
}

test('the menu stops showing itself once you have used it', async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('.topnav .tabs a', { hasText: 'projects' }).click();
  await page.waitForURL(/projects/);
  await expect(page.locator('.topnav')).not.toHaveClass(/peek/);
});

test('a click between the jobs on the board walks up to one', async ({ page }) => {
  await page.goto('/experience.html');
  const gap = await page.evaluate(() => {                  // find an empty bit of board, in the middle of the jobs
    const r = [...document.querySelectorAll('.spot')].map(s => s.getBoundingClientRect());
    const [l, t] = [Math.min(...r.map(q => q.left)), Math.min(...r.map(q => q.top))], [R, b] = [Math.max(...r.map(q => q.right)), Math.max(...r.map(q => q.bottom))];
    for (let y = t + 5; y < b - 5; y += 3) for (let x = l + 5; x < R - 5; x += 3) {
      const el = document.elementFromPoint(x, y);
      if (el && el.closest('.wall') && !el.closest('.spot, .cat, .say, button')) return { x, y };
    }
  });
  expect(gap, 'there is a gap between the jobs').toBeTruthy();
  await page.mouse.click(gap.x, gap.y);
  await expect(page.locator('.wall')).toHaveAttribute('data-at', /.+/);
});

test('the tucked away menu still says menu, and opens when you point at it', async ({ page }) => {
  await page.goto('/projects.html');
  const nav = page.locator('.topnav'), tabs = nav.locator('.tabs');
  await expect(nav).not.toHaveClass(/peek/, { timeout: 7000 });
  const label = () => tabs.evaluate(el => { const s = getComputedStyle(el, '::after'); return s.opacity === '1' ? s.content : ''; });
  await expect.poll(label).toContain('menu');
  const box = await nav.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 8);
  await nav.locator('a', { hasText: 'home' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to my site!' })).toBeVisible();
});

test('a double click on a job walks up to it without picking up a paper', async ({ page }) => {
  await page.goto('/experience');
  await page.locator('.spot[data-org="bny"] .pap').first().dblclick();
  await expect(page.locator('.wall')).toHaveAttribute('data-at', 'bny');
  await expect(page.locator('dialog.look')).toBeHidden();
});
