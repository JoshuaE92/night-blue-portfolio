/* Sticker blurbs: hover a sticker (or tap it on a phone) and a small label pops up above it.
   The text lives in each sticker's data-blurb attribute in index.html. */
(() => {
  const stickers = document.querySelectorAll('.shelf-sticker[data-blurb]');
  if (!stickers.length) return;
  const tip = document.createElement('div');
  tip.className = 'sticker-tip';
  document.body.appendChild(tip);
  let timer;

  function show(el) {
    clearTimeout(timer);
    tip.textContent = el.dataset.blurb;
    tip.classList.add('on');
    const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
    const left = Math.min(innerWidth - t.width - 6, Math.max(6, r.left + r.width / 2 - t.width / 2));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(6, r.top - t.height - 6) + 'px';      // above the sticker
  }
  const hide = () => tip.classList.remove('on');

  stickers.forEach(el => {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(el); });
    el.addEventListener('pointerleave', hide);
    el.addEventListener('click', () => { show(el); timer = setTimeout(hide, 2200); });   // touch has no hover
  });
})();
