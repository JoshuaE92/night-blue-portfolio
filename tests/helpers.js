// Shared setup: every test runs without the internet, and records any JavaScript error.
const { test: base, expect } = require('@playwright/test');

const CORS = { 'access-control-allow-origin': '*' };
const json = body => ({ contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

// 20 seconds of silence, standing in for Apple's song previews
function silence() {
  const n = 8000 * 20, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

const listen = n => ({
  listened_at: Math.floor(Date.now() / 1000) - 600 * n,
  track_metadata: { track_name: `Song ${n}`, artist_name: `Artist ${n}`,
    additional_info: { origin_url: `https://open.spotify.com/track/${n}`, duration_ms: 200000 } },
});

/** Fake versions of every outside service. `slowSong` makes one song's preview lookup slow. */
async function mockOutside(context, { slowSong, delay = 2000 } = {}) {
  await context.route(url => !['localhost', '127.0.0.1'].includes(url.hostname), async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'api.listenbrainz.org')
      return route.fulfill(json({ payload: { listens: url.pathname.endsWith('playing-now') ? [] : [listen(1), listen(2), listen(3)] } }));
    if (url.hostname === 'open.spotify.com' && url.pathname === '/oembed') return route.fulfill(json({}));
    if (url.hostname === 'itunes.apple.com') {
      const n = Number(((url.searchParams.get('term') || '').match(/song (\d)/i) || [])[1]);
      if (n === slowSong) await new Promise(done => setTimeout(done, delay));
      return route.fulfill(json({ results: n ? [{ trackId: n, trackName: `Song ${n}`, artistName: `Artist ${n}`,
        previewUrl: `https://audio.test/song-${n}.wav`, trackViewUrl: `https://music.apple.com/song-${n}`,
        artworkUrl100: 'https://art.test/100x100.png' }] : [] }));
    }
    if (url.hostname === 'audio.test') return route.fulfill({ contentType: 'audio/wav', body: silence() });
    if (req.resourceType() === 'image') return route.fulfill({ contentType: 'image/png', body: PIXEL });
    if (req.isNavigationRequest()) return route.fulfill({ status: 204 });      // an outside link: stay on the page
    return route.abort();
  });
}

const test = base.extend({
  mock: [{}, { option: true }],
  context: async ({ context, mock }, use) => {
    await mockOutside(context, mock);
    if (!mock.firstVisit) await context.addInitScript(() => { try { localStorage.setItem('launched', '1'); } catch (e) {} });   // no loading screen
    // the tests use your real Chrome, so a click on "email me" would open the Mail app on this computer. never let it through
    await context.addInitScript(() => ['click', 'auxclick'].forEach(type => window.addEventListener(type, e => {
      const a = e.composedPath().find(el => el.tagName === 'A');
      if (a && /^(mailto|tel|sms|facetime):/i.test(a.href)) e.preventDefault();
    }, true)));
    context.on('page', p => p.opener().then(o => o && p.close()).catch(() => {}));   // close pop-ups
    await use(context);
  },
  errors: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e.message || e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await use(errors);
  },
});

/** The menu hides at the top of the screen until the mouse goes up there. */
async function useMenu(page, label) {
  await page.mouse.move(600, 400);
  await page.locator('.topnav').hover({ position: { x: 300, y: 6 }, force: true });
  await page.locator('.tabs a', { hasText: label }).click();
}

const PAGES = ['index.html', 'projects.html', 'experience.html', 'skills.html', 'credits.html', 'guestbook.html', 'skills/realistic/'];

module.exports = { test, expect, useMenu, PAGES };
