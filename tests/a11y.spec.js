// Automatic accessibility check (axe). Only the serious and critical findings fail.
const { default: AxeBuilder } = require('@axe-core/playwright');
const { test, expect, PAGES } = require('./helpers');

for (const url of PAGES) {
  test(`${url} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter(v => ['serious', 'critical'].includes(v.impact))
      .map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
    expect(bad).toEqual([]);
  });
}
