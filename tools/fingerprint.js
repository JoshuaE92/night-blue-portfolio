/* Layout fingerprint: proves a change didn't move anything at this window size.
     await fetch('/tools/fingerprint.js').then(r => r.text()).then(eval)
     fpSave()     // before the change: remembers every element's box
     fpCompare()  // after: lists elements whose position or size changed
   Saved per page + window size in localStorage. Animated things (carousel, pet, CD,
   iPod screen, badges swinging, the bobbing scroll hint) are skipped because they move on their own. */
(() => {
  const skip = '.cat-reel *, .pet-box *, .cd, .ipod-screen *, .swing, .swing *, .eva-reveal *, .v-slide, .log *, .scroll-hint';
  const key = () => 'fp:' + location.pathname + ':' + innerWidth + 'x' + innerHeight;
  const snap = () => {
    scrollTo(0, 0);
    document.querySelectorAll('*').forEach(el => { if (el.scrollTop) el.scrollTop = 0; });
    const out = {};
    document.querySelectorAll('body *').forEach((el, i) => {
      if (el.matches(skip)) return;
      const r = el.getBoundingClientRect();
      out[i + ':' + el.tagName + '.' + (typeof el.className === 'string' ? el.className : '')] =
        [r.left, r.top, r.width, r.height].map(Math.round).join(',');
    });
    return out;
  };
  window.fpSave = () => { const s = snap(); localStorage.setItem(key(), JSON.stringify(s)); return Object.keys(s).length + ' boxes saved for ' + key(); };
  window.fpCompare = () => {
    const old = JSON.parse(localStorage.getItem(key()) || 'null');
    if (!old) return 'nothing saved for ' + key();
    const now = snap(), diff = [];
    for (const k in old) if (now[k] !== old[k]) diff.push(k + ' was ' + old[k] + ' now ' + now[k]);
    return diff.length ? diff.slice(0, 20) : 'same: ' + Object.keys(old).length + ' boxes unchanged';
  };
})();
