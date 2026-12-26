/* small widgets that are on every page: dragging, etc. the home page ones are in home.js. (the commit pet lives in pet.js) */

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
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p) place(p.x, p.y);
  }
  let dx = 0, dy = 0;
  grip.addEventListener('pointerdown', e => {
    if (!wide.matches) return;
    const r = w.getBoundingClientRect();
    dx = e.clientX - r.left; dy = e.clientY - r.top;
    grip.setPointerCapture(e.pointerId); w.classList.add('dragging');
  });
  grip.addEventListener('pointermove', e => {
    if (!w.classList.contains('dragging')) return;
    place(e.clientX - dx + scrollX, e.clientY - dy + scrollY);
  });
  grip.addEventListener('pointerup', () => {
    if (!w.classList.contains('dragging')) return;
    w.classList.remove('dragging');
    localStorage.setItem(KEY, JSON.stringify({ x: parseFloat(w.style.left), y: parseFloat(w.style.top) }));
  });
  grip.addEventListener('dblclick', () => { localStorage.removeItem(KEY); w.style.left = w.style.top = w.style.right = ''; });  // double-click = back home
  wide.addEventListener('change', restore);
  restore();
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
