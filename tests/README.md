# Tests

A real browser opens the site and tries to break it. GitHub runs these on every push ([workflow](../.github/workflows/tests.yml)). Desktop only for now.

| Command | What it does |
|---|---|
| `npm install` | once, to get the test tool |
| `npm test` | everything, about 30 seconds (uses your own Chrome) |
| `npm run test:monkey` | only the random clicking |
| `SEED=12345 npm run test:monkey` | the same random clicks again |
| `npx playwright test tests/visitors.spec.js --headed` | one file, and watch it happen |

## What each file is for

| File | Question it answers |
|---|---|
| `smoke.spec.js` | Does every page open, with no errors, missing files or dead links? |
| `interactions.spec.js` | Does each toy (iPod, pet, cat cards, room, projects, aquarium) survive fast and odd use? |
| `pages.spec.js` | Going from page to page without a reload: is anything lost, doubled or left running? |
| `resilience.spec.js` | What if a service is down, slow or sends junk, or saved data is broken or blocked? |
| `monkey.spec.js` | What if someone just clicks, types and scrolls at random? |
| `a11y.spec.js` | Can people with a keyboard or a screen reader use it? (serious problems only) |
| `visitors.spec.js` | Things real visitors tripped over: finding the menu, leftover notes, an old update log |

`helpers.js` replaces every outside service with a fake one. So a test only fails when *this site* breaks, not when ListenBrainz has a bad day.

## Random, but repeatable

The monkey picks its clicks from a seed, a number that decides the whole run. It prints that number. When a run fails, use the same seed to get the same clicks back. Timing can still differ a little.

## Where the checklist comes from

- [Playwright best practices](https://playwright.dev/docs/best-practices): test what a visitor sees, fake what you don't control
- [gremlins.js](https://github.com/marmelab/gremlins.js): the idea of a random clicker
- [OWASP client-side testing](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/11-Client-side_Testing/): saved data in the browser
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [axe](https://github.com/dequelabs/axe-core): accessibility
- [Core Web Vitals](https://web.dev/articles/defining-core-web-vitals-thresholds): speed. Measured by hand, not part of the suite.

## Found a bug?

Write the test first and watch it fail. Then fix the site and watch it pass. That proves the test really catches the bug, and that it can't come back quietly.

## Not covered

Phones, Safari, Firefox, and whether something looks *good*. `tools/check.js` helps with overlaps, and the rest needs eyes.
