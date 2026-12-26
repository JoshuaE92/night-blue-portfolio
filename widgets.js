/* small widgets: album, dragging, etc. (the commit pet lives in pet.js) */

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
    cap.textContent = slides[i].dataset.cap || '';
    count.textContent = (i + 1) + '/' + slides.length;
  }
  v.querySelector('.v-prev').onclick = () => show(i - 1);
  v.querySelector('.v-next').onclick = () => show(i + 1);
  v.querySelector('.v-screen').onclick = () => show(i + 1);   // clicking the picture also goes forward
  show(0);
});

/* ---------- iPod wheel extras: centre button = play/pause, MENU = open the song ---------- */
document.querySelector('.ipw-center')?.addEventListener('click', () => document.getElementById('np-play').click());
// MENU opens Joshua's Spotify profile (the song title still links to the song itself)
const SPOTIFY_PROFILE = 'https://open.spotify.com/user/tinyturtlefan';
document.querySelector('.ipw-menu')?.addEventListener('click', () => {
  window.open(SPOTIFY_PROFILE, '_blank', 'noopener');
});

/* ---------- drag the iPod widget by its grip (wide screens only) ----------
   pointer events cover mouse + touch + pen in one API. setPointerCapture keeps
   the drag going even if the cursor slips off the grip. the spot is saved in
   localStorage so it stays where you left it on every page. */
(() => {
  const w = document.getElementById('ipod-widget'), grip = w?.querySelector('.ipw-grip');
  if (!w || !grip) return;
  const wide = matchMedia('(min-width: 1290px)');
  const KEY = 'nightblue-ipod-pos';
  function place(x, y) {
    // keep it on the page
    x = Math.max(0, Math.min(x, document.documentElement.clientWidth - w.offsetWidth));
    y = Math.max(0, y);
    w.style.left = x + 'px'; w.style.top = y + 'px'; w.style.right = 'auto';
  }
  function restore() {
    if (!wide.matches) { w.style.left = w.style.top = w.style.right = ''; return; }
    const p = readSaved(KEY, v => Number.isFinite(v.x) && Number.isFinite(v.y), null);
    if (p) place(p.x, p.y);
  }
  let dx = 0, dy = 0, moved = false;
  grip.addEventListener('pointerdown', e => {
    if (!wide.matches || e.button !== 0) return;   // left button only
    moved = false;
    const r = w.getBoundingClientRect();
    dx = e.clientX - r.left; dy = e.clientY - r.top;
    grip.setPointerCapture(e.pointerId); w.classList.add('dragging');
  });
  grip.addEventListener('pointermove', e => {
    if (!w.classList.contains('dragging')) return;
    moved = true;
    place(e.clientX - dx + scrollX, e.clientY - dy + scrollY);
  });
  const drop = () => {
    if (!w.classList.contains('dragging')) return;
    w.classList.remove('dragging');
    if (moved) save(KEY, { x: parseFloat(w.style.left), y: parseFloat(w.style.top) });   // a plain click is not a move
  };
  grip.addEventListener('pointerup', drop);
  grip.addEventListener('pointercancel', drop);
  grip.addEventListener('dblclick', () => { save(KEY, null); w.style.left = w.style.top = w.style.right = ''; });  // double-click = back home
  wide.addEventListener('change', restore);
  addEventListener('resize', restore);   // a smaller window: bring it back inside
  restore();
})();

/* the menu hides behind the top edge of the screen, and new visitors never found it. so it shows itself for a moment
   when a page opens, until you have used it once (remembered until the tab closes) */
(() => {
  const nav = document.querySelector('.topnav');
  if (!nav) return;
  const KEY = 'nightblue-menu-used';
  try { if (sessionStorage.getItem(KEY)) return; } catch { /* blocked: it just shows every time */ }
  nav.classList.add('peek');
  setTimeout(() => nav.classList.remove('peek'), 3500);
  nav.addEventListener('click', e => { if (e.target.closest('.tabs a')) try { sessionStorage.setItem(KEY, 1); } catch { /* fine */ } });
})();

/* address bar on the home page: back, forward, reload, and click the address to copy it */
(() => {
  const bar = document.querySelector('.webbar');
  if (!bar) return;
  const back = bar.querySelector('.w-back'), fwd = bar.querySelector('.w-fwd'), addr = bar.querySelector('.addr'), note = addr.querySelector('i');
  // grey out an arrow when there is nowhere to go. pageshow also runs when you come back to a page the browser kept
  const sync = () => { if (window.navigation) { back.disabled = !navigation.canGoBack; fwd.disabled = !navigation.canGoForward; } };
  addEventListener('pageshow', sync); sync();
  back.onclick = () => history.back();
  fwd.onclick = () => history.forward();
  bar.querySelector('.w-load').onclick = () => location.reload();
  addr.onclick = async () => {
    try { await navigator.clipboard.writeText('https://jestime.dev/'); note.textContent = 'link copied'; }
    catch { note.textContent = 'could not copy'; }
    setTimeout(() => note.textContent = '', 1600);
  };
})();

/* quick page switches: once this page is done and the browser has nothing to do, fetch the big pictures
   the other pages open with. they wait in the browser's saved files, so a click finds them already here */
(() => {
  if (!matchMedia('(min-width: 761px)').matches || navigator.connection?.saveData) return;   // not on phones, not when the visitor saves data
  const T = 'skills/realistic/img/';
  const files = [T + 'stone.webp', T + 'btn-teal.webp', T + 'btn-green.webp', T + 'btn-purple.webp', T + 'python.webp', T + 'swift.webp',
    T + 'plant-green.webp', T + 'plant-red.webp', T + 'gravel.webp', T + 'wood.webp', 'assets/wall/wall.webp', 'assets/wall/paper.webp', 'assets/panels/bar.png'];
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  const start = () => idle(() => files.forEach(href => document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'image', href }))));
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
