// The loading screen: a robot's boot menu, then a 16 second film that crash lands on the homepage.
// index.html's head decides who sees it. This file only runs the menu.
(() => {
  const root = document.documentElement, box = document.getElementById('launch');
  if (!box || !root.classList.contains('launching')) return;
  window.launchReady = true;
  const A = 'assets/launch/';
  box.innerHTML = `<div class="ls-stage">
    <img class="ls-m0" src="${A}menu0.jpg" alt=""><img class="ls-m1" src="${A}menu1.jpg" alt="" hidden><img class="ls-m2" src="${A}menu2.jpg" alt="" hidden>
    <video class="ls-spin" src="${A}spin.mp4" muted loop playsinline preload="auto"></video>
    <video class="ls-film" muted playsinline preload="none" hidden></video>
    <video class="ls-start" src="${A}start.mp4" muted playsinline autoplay></video>
    <button type="button" class="ls-go" aria-label="Launch the robot. Full intro, 16 seconds"></button>
    <button type="button" class="ls-skip" aria-label="Go to the site. No intro, opens right away"></button></div>`;
  const $ = s => box.querySelector(s), go = $('.ls-go'), skip = $('.ls-skip'), film = $('.ls-film'), start = $('.ls-start'), spin = $('.ls-spin');
  const quiet = v => v.play().catch(() => {});          // a video that can't play is fine: the picture under it stays
  let state = 'menu', wait;

  const show = n => [0, 1, 2].forEach(i => { $('.ls-m' + i).hidden = i !== n; });
  const menu = () => { if (start.hidden) return; start.hidden = true; quiet(spin); };
  start.onended = start.onerror = menu;
  start.play().catch(menu);

  // nothing behind the loading screen can be clicked, tabbed to or read out until it is gone
  const rest = on => [...document.body.children].forEach(el => { if (el !== box) el.inert = on; });
  const block = () => state !== 'gone' && rest(true);
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', block) : block();
  box.focus();

  // the film is 4 MB: fetch it once the page itself is done loading, or right away if they press launch
  const load = () => { if (!film.src) { film.preload = 'auto'; film.src = A + 'launch.mp4'; } };
  addEventListener('load', () => state === 'menu' && load());

  function done() {
    if (state === 'gone') return;
    state = 'gone'; clearTimeout(wait);
    try { localStorage.setItem('launched', '1'); } catch (e) {}
    rest(false); removeEventListener('keydown', keys); box.classList.add('off');
    setTimeout(() => { root.classList.remove('launching'); film.removeAttribute('src'); film.load(); box.remove(); }, 400);
  }
  function launch() {
    if (state !== 'menu') return;
    state = 'film'; menu(); show(1); go.hidden = skip.hidden = true; go.disabled = skip.disabled = true; box.focus();
    film.onplaying = () => { clearTimeout(wait); film.hidden = false; spin.hidden = true; };
    film.onended = film.onerror = done;
    wait = setTimeout(done, 8000);                       // slow internet: don't keep anyone waiting
    load(); film.play().catch(done);
  }
  function keys(e) {
    if (e.key === 'Escape') done();
    if (state === 'menu' && /^Arrow/.test(e.key)) { e.preventDefault(); (/Up|Left/.test(e.key) ? go : skip).focus(); }
  }
  [[go, 1], [skip, 2]].forEach(([b, n]) => {
    b.onmouseenter = b.onfocus = () => { if (state === 'menu') { menu(); show(n); } };
    b.onmouseleave = b.onblur = () => { if (state === 'menu') show(0); };
  });
  go.onclick = launch; skip.onclick = done;
  addEventListener('keydown', keys);
})();
