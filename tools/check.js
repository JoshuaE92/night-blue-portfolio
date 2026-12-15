/* Page check: the "ruler" half of checking a change (the other half is looking).
   Run it in the browser on any page of the site:

     await fetch('/tools/check.js').then(r => r.text()).then(eval); await siteCheck()

   It scrolls every scroll area top to bottom and reports what eyes miss in a
   downscaled screenshot: big blocks overlapping each other, links/buttons covered
   by something else, broken images, the page wider than the window, the first
   screen not fitting. Returns { ok, issues[] }. Empty issues = pass. */
window.siteCheck = async function siteCheck() {
  const issues = [];
  const add = (kind, msg) => issues.push(`${kind}: ${msg}`);
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const name = el => el.id ? '#' + el.id
    : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const label = el => (name(el) + ' "' + (el.textContent || el.alt || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"');
  const overlap = (a, b) => {
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const w = Math.min(r.right, q.right) - Math.max(r.left, q.left);
    const h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
    return w > 2 && h > 2 ? Math.round(w) + 'x' + Math.round(h) : null;
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // the site uses scroll-behavior: smooth, which makes every scroll glide instead of
  // jump, so probes (and screenshots) would happen mid-glide. switch it off while checking.
  const noSmooth = document.createElement('style');
  noSmooth.textContent = '*, html { scroll-behavior: auto !important; }';
  document.head.appendChild(noSmooth);
  window.scrollTo(0, 0); await wait(50);

  // 1. page wider than the window (shifts the whole site off-center)
  if (document.documentElement.scrollWidth > innerWidth + 1)
    add('WIDTH', `page is ${document.documentElement.scrollWidth}px wide, window is ${innerWidth}px`);

  // 2. first screen: the machine should end inside the window on wide screens
  const machine = document.querySelector('.machine');
  if (machine && innerWidth >= 1290 && machine.getBoundingClientRect().bottom > innerHeight + 1)
    add('FIT', `.machine ends at ${Math.round(machine.getBoundingClientRect().bottom)}px, window is ${innerHeight}px tall`);

  // 3. big blocks that must never overlap each other
  const blocks = ['.logo', '.machine', 'aside.left', 'aside.side', '#ipod-widget']
    .flatMap(s => [...document.querySelectorAll(s)]).filter(vis);
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    if (blocks[i].contains(blocks[j]) || blocks[j].contains(blocks[i])) continue;
    const o = overlap(blocks[i], blocks[j]);
    if (o) add('OVERLAP', `${name(blocks[i])} and ${name(blocks[j])} overlap by ${o}px`);
  }

  // 4. boxes stacked in the same column must not overlap (stickers are allowed to)
  document.querySelectorAll('.mcol, aside.left, aside.side, main.main').forEach(col => {
    const boxes = [...col.children].filter(el => vis(el) && !el.matches('.sticker, .shelf-sticker'));
    for (let i = 0; i < boxes.length - 1; i++) {
      const o = overlap(boxes[i], boxes[i + 1]);
      if (o) add('OVERLAP', `${label(boxes[i])} and ${label(boxes[i + 1])} in ${name(col)} overlap by ${o}px`);
    }
  });

  // 4b. nothing may spill out of its own box. (added 12-14 after the email icon in
  //     "Find me" stuck out past the box's right edge and the check still said ok.)
  //     every visible thing inside a .inner must sit fully inside that .inner;
  //     stickers are the only things allowed to poke over an edge on purpose.
  document.querySelectorAll('.box .inner').forEach(inner => {
    if (!vis(inner)) return;
    const q = inner.getBoundingClientRect();
    if (inner.scrollWidth > inner.clientWidth + 1)
      add('SPILL', `${label(inner)} content is ${inner.scrollWidth}px wide but the box only fits ${inner.clientWidth}px`);
    inner.querySelectorAll('*').forEach(el => {
      if (!vis(el) || el.closest('.sticker, .shelf-sticker, .sticker-cluster') || el.matches('.sticker, .shelf-sticker')) return;
      if (el.closest('[class*="carousel"], [class*="track"], .album')) return;   // sliding strips are clipped on purpose
      const r = el.getBoundingClientRect();
      const out = Math.max(q.left - r.left, r.right - q.right);
      if (out > 1) add('SPILL', `${label(el)} sticks out of its box by ${Math.round(out)}px`);
    });
  });

  // 5. scroll every scroll area top to bottom; at each stop, every link/button/input
  //    that is on screen must be the thing actually under its own centre (not covered)
  const scrollers = [document.scrollingElement, ...[...document.querySelectorAll('*')].filter(el =>
    el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY) && vis(el))];
  const covered = new Map(), seen = new Set();
  const probe = () => document.querySelectorAll('a, button, input, select, label').forEach(el => {
    if (!vis(el) || el.closest('#picker')) return;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    // only judge points that are visible inside every scrolling ancestor
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (!/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowY)) continue;
      const q = p.getBoundingClientRect();
      if (y < q.top || y > q.bottom || x < q.left || x > q.right) return;
    }
    seen.add(el);
    const top = document.elementFromPoint(x, y);
    if (top && !top.closest('#picker') && top !== el && !el.contains(top) && !top.contains(el) && !(el.control && el.control === top))   // the picker is a temporary dev tool
      covered.set(el, top);
    else covered.delete(el);
  });
  for (const sc of scrollers) {
    const start = sc.scrollTop, step = Math.max(80, sc.clientHeight * 0.8);
    for (let t = 0; t <= sc.scrollHeight; t += step) { sc.scrollTop = t; await wait(30); probe(); }
    sc.scrollTop = start;
  }
  covered.forEach((top, el) => add('COVERED', `${label(el)} is under ${label(top)}`));

  // 6. broken images (lazy ones get scrolled into view above)
  await wait(300);
  [...document.images].filter(i => i.complete && !i.naturalWidth && i.getAttribute('src'))
    .forEach(i => add('IMAGE', `broken: ${i.getAttribute('src')}`));

  window.scrollTo(0, 0);
  noSmooth.remove();
  return { page: location.pathname, size: `${innerWidth}x${innerHeight}`, checkedControls: seen.size, ok: !issues.length, issues };
};

/* jump (no glide) so an element sits near the top of whatever scrolls it, for screenshots:
     await fetch('/tools/check.js').then(r => r.text()).then(eval); showEl('.shelf') */
window.showEl = function showEl(sel, offset = 40) {
  const el = document.querySelector(sel);
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
      p.scrollTo({ top: p.scrollTop + el.getBoundingClientRect().top - p.getBoundingClientRect().top - offset, behavior: 'instant' });
      break;
    }
  }
  return el.getBoundingClientRect().top;
};
