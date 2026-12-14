/* ============================================================
   small sidebar widgets (no APIs, just math)

   ☾ tonight's moon: works out the moon phase from today's date.
   The moon goes new -> full -> new every 29.53 days (a "synodic
   month"), so if we know ONE moment that was a new moon, the
   phase today is just: how many days since then, wrapped around
   29.53. "% lit" uses cos(): 0% at new moon, 100% at full.
   ============================================================ */

function moonPhase(date = new Date()) {
  const LUNAR = 29.530588853;                       // days in one moon cycle
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);    // a real new moon: Jan 6 2000, 18:14 UTC
  const age = (((date - knownNew) / 86400000) % LUNAR + LUNAR) % LUNAR;   // days into the current cycle
  const lit = Math.round((1 - Math.cos(2 * Math.PI * age / LUNAR)) / 2 * 100);
  const names = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous',
                 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
  return { name: names[Math.round(age / LUNAR * 8) % 8], lit, age };
}

const moonBox = document.getElementById('moon-phase');
if (moonBox) {
  const { name, lit, age } = moonPhase();
  const toFull = Math.round(((14.77 - age) + 29.53) % 29.53);   // full moon is ~14.77 days into the cycle
  moonBox.querySelector('.mp-name').textContent = name;
  moonBox.querySelector('.mp-lit').textContent = lit + '% lit';
  moonBox.querySelector('.mp-next').textContent = toFull === 0 ? 'full moon tonight!' : `full moon in ${toFull} day${toFull === 1 ? '' : 's'}`;
}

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
