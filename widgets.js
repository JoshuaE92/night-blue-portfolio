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

/* on a phone the iPod is not floating: it stands on the desk page, with the pet and the update log (phone.css) */
(() => {
  const pod = document.getElementById('ipod-widget'), left = document.querySelector('.cols > .left'), frame = document.querySelector('.frame');
  if (!pod || !left) return;
  const small = matchMedia('(max-width: 760px)');
  const put = () => { if (small.matches) left.before(pod); else frame.after(pod); };
  small.addEventListener('change', put); put();
})();
