/* going from page to page without a reload.
   every page is a real .html file with the same outside: name, menu, pet, iPod, update log. only the middle is different.
   so a click on a menu icon does not need a whole new page. this file:
     1. fetches the next page in the background and reads the middle out of it
     2. swaps that in, and leaves everything around it alone (the name keeps glowing, the music keeps playing)
     3. changes the address by hand (history.pushState), so links, back and forward still work
   a page you already opened is kept, so going back to it is instant and it is how you left it.
   no javascript, or something fails = the links are still normal links and the browser loads the page the old way. */
(() => {
  const PAGES = ['/', '/projects', '/skills', '/experience', '/resume', '/desk'];
  const PARTS = '.topnav > .webbar, .cols > .main, .machine > .foot, body > dialog.proj-dialog';   // what belongs to one page and not to all
  const clean = path => path.replace(/index\.html$/, '').replace(/\.html$/, '');

  // came in through an old link with .html in it? same page, nicer address
  if (clean(location.pathname) !== location.pathname) history.replaceState(null, '', clean(location.pathname) + location.search + location.hash);
  if (!PAGES.includes(location.pathname)) return;

  const kept = new Map();                                     // address -> promise of that page
  const files = d => [...d.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
  const styles = d => [...d.querySelectorAll('link[rel="stylesheet"]')].map(l => l.getAttribute('href'));
  const bare = src => src.split('?')[0];
  const ran = new Set(files(document).map(bare));             // each script runs once, the first time its page is opened
  const read = d => ({ title: d.title, body: d.body.className, styles: styles(d), parts: [...d.querySelectorAll(PARTS)], scripts: [], top: 0 });

  let now = read(document), here = location.pathname, trip = 0;
  kept.set(here, Promise.resolve(now));

  async function text(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.text();
  }
  // a stylesheet waits with media="not all" (loaded, but used by nobody) until its page is on
  const sheet = href => document.querySelector(`link[rel="stylesheet"][href="${href}"]`) ? null : new Promise((ok, no) => {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href, media: 'not all', onload: ok, onerror: no }));
  });
  function get(path) {
    if (!kept.has(path)) {
      const page = (async () => {
        const d = new DOMParser().parseFromString(await text(path), 'text/html'), p = read(d);
        const mine = files(d).filter(src => !ran.has(bare(src)));
        const [code] = await Promise.all([Promise.all(mine.map(text)), ...p.styles.map(sheet)]);
        p.scripts = mine.map((src, i) => [src, code[i]]);
        return p;
      })();
      page.catch(() => kept.delete(path));                    // failed: let the next click try again
      kept.set(path, page);
    }
    return kept.get(path);
  }

  const tabs = [...document.querySelectorAll('.topnav .tabs a')];
  function mark(path) {
    for (const a of tabs) {
      const on = a.getAttribute('href') === path;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
  }
  // a real page load is read out by screen readers. this one is not, so say it
  const said = Object.assign(document.createElement('p'), { className: 'page-said' });
  said.setAttribute('role', 'status');
  document.body.append(said);

  const tell = () => document.dispatchEvent(new Event('page-address'));   // for phone.js: same page, other app
  const find = (p, sel) => p.parts.find(el => el.matches(sel));
  function swap(p) {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    document.querySelector('.cc-overlay')?.click();           // a cat card that is still open
    now.top = find(now, '.main').scrollTop;
    now.parts.forEach(el => el.remove());

    document.querySelectorAll('link[rel="stylesheet"]').forEach(l => { l.media = p.styles.includes(l.getAttribute('href')) ? 'all' : 'not all'; });
    document.body.className = p.body;
    document.title = p.title;
    for (const el of p.parts) {
      el.querySelector('#tank')?.classList.remove('ready');   // the aquarium starts again, so hide it until it is drawn
      if (el.matches('.webbar')) document.querySelector('.topnav').prepend(el);
      else if (el.matches('.main')) document.querySelector('.cols > .side').before(el);
      else if (el.matches('.foot')) document.querySelector('.machine').append(el);
      else document.body.append(el);
    }
    now = p;
    for (const [src, code] of p.scripts) {
      if (ran.has(bare(src))) continue;
      ran.add(bare(src));
      document.head.append(Object.assign(document.createElement('script'), { textContent: code + '\n//# sourceURL=/' + src }));   // runs right here, before anything is drawn
    }
    p.scripts = [];
    document.dispatchEvent(new Event('pageswap-done'));
    said.textContent = p.title;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) find(p, '.main').animate(matchMedia('(max-width: 760px)').matches ? { opacity: [.3, 1], transform: ['scale(.6)', 'none'] } : { opacity: [0, 1] }, { duration: matchMedia('(max-width: 760px)').matches ? 220 : 160, easing: 'ease-out' });   // on a phone an app grows open
  }

  async function open(url, back) {
    const mine = ++trip;
    mark(url.pathname);
    let p;
    try { p = await get(url.pathname); }
    catch { if (mine === trip) { if (back) location.reload(); else location.href = url.href; } return; }
    if (mine !== trip) return;                                // clicked something else while waiting
    if (!back) history.pushState(null, '', url.pathname + url.search + url.hash);
    here = url.pathname;
    if (p !== now) swap(p);
    tell();
    const main = find(p, '.main'), spot = url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (back) main.scrollTo({ top: p.top, behavior: 'instant' });
    else {
      scrollTo({ top: 0, behavior: 'instant' });
      main.scrollTo({ top: 0, behavior: 'instant' });
      spot?.scrollIntoView({ behavior: 'instant' });
    }
  }

  const ours = e => {                                         // the link to one of my pages that this event is about, if any
    const a = e.target.closest?.('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return null;
    const url = new URL(a.href);
    url.pathname = clean(url.pathname);
    return url.origin === location.origin && PAGES.includes(url.pathname) ? url : null;
  };
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab, new window: leave it to the browser
    const url = ours(e);
    if (!url) return;
    if (url.pathname === here && url.pathname === location.pathname && url.hash) { trip++; mark(here); return; }   // a spot on this page: the browser glides there itself
    e.preventDefault();
    e.target.closest('a').blur();                             // so the arrow keys go to the new page, not the menu
    if (url.pathname === here) {                              // already here: just go to the top
      trip++; mark(here);
      if (location.hash) history.pushState(null, '', here);
      find(now, '.main').scrollTo({ top: 0 });
      tell();
      return;
    }
    open(url);
  });
  addEventListener('popstate', () => {                        // back and forward: the address already changed, the page has to follow
    if (location.pathname !== here) open(new URL(location.href), true);
    else { trip++; mark(here); tell(); }
  });

  // point at a link = start getting that page, so it is ready by the time you click
  const early = e => { const url = ours(e); if (url) get(url.pathname).catch(() => {}); };
  document.addEventListener('pointerover', early, { passive: true });
  document.addEventListener('focusin', early);

  /* get the other pages ready before anyone clicks: once this page is done and the browser has nothing to do, fetch them one by one
     (small), then the pictures they open with. the pictures wait in the browser's saved files, so they don't pop in late.
     PICTURES = the ones the stylesheets and scripts ask for. the <img> ones are read out of the page itself */
  const T = 'skills/realistic/img/', C = 'assets/select/cases/', R = 'assets/room/';
  const PICTURES = {
    '/experience': ['room-small.webp', 'cat.webp?v=5', 'grain.webp', 'worn/asa-paper-back.webp?v=3', 'brush-black.png?v=1'].map(f => R + f),
    '/projects': ['paypals', 'slaythechoir', 'troygpt', 'scantoplan', 'portfolio'].flatMap(n => [`${C}cd-${n}.webp`, `${C}cd-${n}-spine.webp`, `${C}world-${n}.webp`, `assets/select/covers/${n}.webp`])
      .concat(['edge-cd', 'open-cd-tray', 'open-cd-lid'].map(n => `${C}${n}.webp`)),
    '/skills': ['stone', 'btn-teal', 'btn-green', 'btn-purple', 'python', 'swift', 'plant-green', 'plant-red', 'gravel', 'wood'].map(n => `${T}${n}.webp`),
    '/': ['assets/panels/bar.png'], '/resume': [], '/desk': [],
  };
  const saving = navigator.connection?.saveData, big = matchMedia('(min-width: 761px)').matches;   // no pictures on phones, nothing at all when the visitor saves data
  const quiet = () => new Promise(ok => (window.requestIdleCallback || (f => setTimeout(f, 300)))(ok));
  async function ready() {
    for (const path of ['/experience', '/projects', '/skills', '/', '/resume', '/desk']) {
      if (path === here) continue;
      await quiet();
      const p = await get(path).catch(() => null);
      if (!p || !big) continue;
      const own = p === now ? [] : p.parts.flatMap(el => [...el.querySelectorAll('img[src]:not([loading="lazy"])')]).map(i => i.getAttribute('src'));
      for (const href of new Set([...PICTURES[path], ...own])) document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'image', href }));
    }
  }
  if (!saving) { if (document.readyState === 'complete') ready(); else addEventListener('load', ready); }
})();
