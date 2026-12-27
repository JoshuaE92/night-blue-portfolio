/* things that are only on the home page: the photo album and the address bar */

/* ---------- photo album: one screen, ◀ ▶ step through the slides ----------
   only the slide with .is-on shows. video slides play only while they're on screen
   (muted + playsinline is what lets browsers autoplay them) */
document.querySelectorAll('.viewer').forEach(v => {
  const slides = [...v.querySelectorAll('.v-slide')];
  const cap = v.querySelector('.v-cap'), count = v.querySelector('.v-count');
  let i = 0;
  function show(n) {
    i = (n + slides.length) % slides.length;          // wrap around both ways
    slides.forEach((s, k) => {
      s.classList.toggle('is-on', k === i);
      const vid = s.querySelector('video');
      if (vid) { if (k === i) vid.play().catch(() => {}); else vid.pause(); }
    });
    if (cap) cap.textContent = slides[i].dataset.cap || '';   // no caption line on the home page any more
    count.textContent = (i + 1) + '/' + slides.length;
  }
  v.querySelector('.v-prev').onclick = () => show(i - 1);
  v.querySelector('.v-next').onclick = () => show(i + 1);
  v.querySelector('.v-screen').onclick = () => show(i + 1);   // clicking the picture also goes forward
  show(0);
  // a video stops when its page is taken away (pages.js). coming back: start it again
  document.addEventListener('pageswap-done', () => { if (v.isConnected) slides[i].querySelector('video')?.play().catch(() => {}); });
});

/* address bar on the home page: back, forward, reload, and click the address to copy it */
(() => {
  const bar = document.querySelector('.webbar');
  if (!bar) return;
  const back = bar.querySelector('.w-back'), fwd = bar.querySelector('.w-fwd'), addr = bar.querySelector('.addr'), note = addr.querySelector('i');
  // grey out an arrow when there is nowhere to go. pageshow also runs when you come back to a page the browser kept
  const sync = () => { if (window.navigation) { back.disabled = !navigation.canGoBack; fwd.disabled = !navigation.canGoForward; } };
  addEventListener('pageshow', sync); document.addEventListener('pageswap-done', sync); sync();
  back.onclick = () => history.back();
  fwd.onclick = () => history.forward();
  bar.querySelector('.w-load').onclick = () => location.reload();
  addr.onclick = async () => {
    try { await navigator.clipboard.writeText('https://jestime.dev/'); note.textContent = 'link copied'; }
    catch { note.textContent = 'could not copy'; }
    setTimeout(() => note.textContent = '', 1600);
  };
})();

/* the guest book has no server yet, so its links only show on test copies. it is ready: delete this and the two "hidden" in index.html */
if (!/(^|\.)jestime\.dev$/.test(location.hostname)) document.querySelectorAll('.gb-door').forEach(a => { a.hidden = false; });
