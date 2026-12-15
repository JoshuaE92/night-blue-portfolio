/* Sticker blurbs: a small label shows ONLY while the mouse is actually over a sticker
   (or for ~2s after a tap on a phone). The text lives in each sticker's data-blurb in index.html.

   Why it re-checks instead of trusting "mouse left" events: when the page scrolls under a still
   mouse the browser doesn't reliably say "left", so the label got stuck. Here we ask the page
   "what is under the mouse right now?" on every move / scroll / frame, so it can't get stuck. */
(() => {
  const stickers = document.querySelectorAll('.shelf-sticker[data-blurb]');
  if (!stickers.length) return;
  const tip = document.createElement('div');
  tip.className = 'sticker-tip';
  document.body.appendChild(tip);

  let x = -1, y = -1;          // last mouse position (screen coordinates)
  let tapUntil = 0;            // phones: keep the label up until this time
  let tapEl = null;
  let looping = false;

  function place(el) {
    tip.textContent = el.dataset.blurb;
    tip.classList.add('on');
    const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - t.width - 6, Math.max(6, r.left + r.width / 2 - t.width / 2)) + 'px';
    tip.style.top = Math.max(6, r.top - t.height - 6) + 'px';          // above the sticker, follows it
  }

  function check() {
    let el = null;
    if (performance.now() < tapUntil) el = tapEl;                       // a recent tap
    else if (x >= 0) { const hit = document.elementFromPoint(x, y); if (hit && hit.dataset && hit.dataset.blurb !== undefined && hit.classList.contains('shelf-sticker')) el = hit; }
    if (el) place(el); else tip.classList.remove('on');
    return !!el;
  }

  function loop() {                                                     // while a label is up, re-check every frame
    if (check()) requestAnimationFrame(loop); else looping = false;
  }
  function wake() { if (check() && !looping) { looping = true; requestAnimationFrame(loop); } }

  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; wake(); } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { x = y = -1; check(); });   // mouse left the window
  addEventListener('scroll', wake, { passive: true });
  addEventListener('wheel', wake, { passive: true });
  stickers.forEach(el => el.addEventListener('click', () => {            // touch has no hover: show for 2s
    tapEl = el; tapUntil = performance.now() + 2200; wake();
    setTimeout(check, 2300);
  }));
})();
