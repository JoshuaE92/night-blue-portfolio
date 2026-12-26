// Random clicking, typing, dragging and scrolling. The seed makes a run repeatable:
//   SEED=12345 npx playwright test tests/monkey.spec.js
const { test, expect, PAGES } = require('./helpers');

const SEED = Number(process.env.SEED || Math.floor(Math.random() * 1e9));
const STEPS = Number(process.env.STEPS || 150);

// a tiny seeded random number generator (mulberry32)
const random = seed => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const KEYS = ['Tab', 'Shift+Tab', 'Enter', 'Space', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

for (const [i, url] of PAGES.entries()) {
  test(`monkey on ${url}`, async ({ page }, info) => {
    test.setTimeout(90_000);
    // each worker rolls its own seed when SEED is not set, so print it from inside the test
    info.annotations.push({ type: 'seed', description: String(SEED) });
    console.log(`${url}: replay with SEED=${SEED}`);
    const r = random(SEED + i), pick = list => list[Math.floor(r() * list.length)];
    const crashes = [], log = [];
    // Chrome itself complains when a page fade is cut short by the next click. Nothing of ours is broken then.
    page.on('pageerror', e => e.message.startsWith('Transition was (aborted|skipped)') || crashes.push(`${e.message}\n  after: ${log.slice(-5).join(' > ')}`));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(url);

    let { width, height } = page.viewportSize();
    const point = () => [Math.floor(r() * width), Math.floor(r() * height)];
    for (let step = 0; step < STEPS; step++) {
      const roll = r(), [x, y] = point();
      log.push(`${step}:${roll.toFixed(2)}@${x},${y}`);
      if (roll < .5) await page.mouse.click(x, y);
      else if (roll < .6) await page.mouse.dblclick(x, y);
      else if (roll < .65) await page.mouse.click(x, y, { button: 'right' });
      else if (roll < .8) await page.keyboard.press(pick(KEYS));
      else if (roll < .88) { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(...point(), { steps: 3 }); await page.mouse.up(); }
      // headless Chrome sometimes never confirms a wheel turn after a pop-up closed (the page itself is fine), so do not wait forever
      else if (roll < .96) await Promise.race([page.mouse.wheel(0, (r() - .4) * 900), new Promise(done => setTimeout(done, 500))]);
      else { width = pick([1280, 1366, 1525, 1728]); await page.setViewportSize({ width, height }); }
      if (!page.url().startsWith(info.project.use.baseURL) || page.url().endsWith('.pdf')) await page.goto(url);
    }

    expect(crashes, `replay with SEED=${SEED}`).toEqual([]);
    await page.goto(url);                               // and the page still comes up afterwards, with whatever got saved
    await expect(page.locator('body')).toBeVisible();
    expect(crashes, `replay with SEED=${SEED}`).toEqual([]);
  });
}
