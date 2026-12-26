/* Cat carousel: click a picture -> it grows into a big card, and the card tilts in 3D
   toward your mouse / finger with a light shine (like a holo trading card).
   Plain JS, no libraries. Close: click outside, Esc. */
(() => {
  const reel = document.querySelector('.cat-reel');
  if (!reel) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;   // no tilt, no zoom animation
  const TILT = 16;                                                        // max degrees each way
  let open = null;                                                        // {overlay, card, from}

  reel.addEventListener('click', e => {
    const img = e.target.closest('img');
    if (img && !open) show(img);
  });

  function show(img) {
    const from = img.getBoundingClientRect();
    const ratio = (img.naturalWidth / img.naturalHeight) || 1;
    // final size: as big as fits in ~80% of the window, capped so it still feels like a card
    const maxW = Math.min(innerWidth * 0.86, 460), maxH = innerHeight * 0.82;
    const w = Math.min(maxW, maxH * ratio), h = w / ratio;

    const overlay = document.createElement('div');
    overlay.className = 'cc-overlay';
    overlay.innerHTML = '<div class="cc-card"><img alt=""><div class="cc-shine"></div></div>';
    const card = overlay.firstChild;
    card.firstChild.src = img.currentSrc || img.src;
    card.firstChild.alt = img.alt;
    place(card, from);                                     // start exactly on top of the thumbnail
    document.body.appendChild(overlay);
    open = { overlay, card, from };

    card.getBoundingClientRect();                          // force a layout so the next change animates
    overlay.classList.add('on');
    place(card, { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2, width: w, height: h });

    if (!still) {
      card.addEventListener('pointermove', tilt);
      card.addEventListener('pointerdown', e => { card.setPointerCapture(e.pointerId); tilt(e); });
      card.addEventListener('pointerleave', flat);
      card.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') flat(); });
    }
    overlay.addEventListener('click', e => { if (!card.contains(e.target)) close(); });
  }

  function place(el, r) {
    el.style.left = r.left + 'px'; el.style.top = r.top + 'px';
    el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
  }

  function tilt(e) {                                       // pointer position (0..1) -> rotation + shine spot
    if (!open) return;                                     // it is already shrinking away
    const r = open.card.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const s = open.card.style;
    s.setProperty('--ry', ((x - 0.5) * 2 * TILT).toFixed(1) + 'deg');
    s.setProperty('--rx', ((0.5 - y) * 2 * TILT).toFixed(1) + 'deg');
    s.setProperty('--sx', (x * 100).toFixed(0) + '%');
    s.setProperty('--sy', (y * 100).toFixed(0) + '%');
    open.card.classList.add('tilting');
  }
  function flat() {
    if (!open) return;
    open.card.classList.remove('tilting');
    open.card.style.setProperty('--rx', '0deg');
    open.card.style.setProperty('--ry', '0deg');
  }

  function close() {
    if (!open) return;
    const { overlay, card, from } = open;
    open = null;
    flat();
    overlay.classList.remove('on');
    place(card, from);                                     // shrink back to where it came from
    setTimeout(() => overlay.remove(), still ? 0 : 320);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
