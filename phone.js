/* only for phones, where the site is an old iPhone (phone.css). three small jobs */
(() => {
  const phone = matchMedia('(max-width: 760px)'), $ = s => document.querySelector(s);

  /* 1. the status bar, with the real time */
  const bar = Object.assign(document.createElement('div'), { className: 'phone-bar', innerHTML: '<span>jestime<img src="assets/iphone/bar-left.webp" alt=""></span><time></time><span><img src="assets/iphone/bar-right.webp" alt=""></span>' });
  bar.setAttribute('aria-hidden', 'true');
  $('.machine').prepend(bar);
  const tick = () => { bar.querySelector('time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  tick(); setInterval(tick, 5000);

  /* 2. the iPod stands upright in its own app. on a computer it lies on its side and floats next to the page */
  const pod = $('#ipod-widget'), shell = pod?.querySelector('.ipod-shell'), side = shell?.getAttribute('src');
  function stand() {
    if (!pod) return;
    if (phone.matches) $('.cols > .left').before(pod); else $('.frame').after(pod);
    pod.querySelector('.player').classList.toggle('ipod-side', !phone.matches);
    shell.src = phone.matches ? 'assets/ipod/ipod-classic-silver.png' : side;
  }
  phone.addEventListener('change', stand); stand();

  /* 3. which app is open. it is in the address: / = safari with my page, /#apps = the home screen, /desk#pet = vivi */
  let last = '', place = 0;                                                    // place = how far down safari was when you left it
  const eva = $('.eva-reveal'), calm = matchMedia('(prefers-reduced-motion: reduce)'), button = $('.topnav .tabs a');
  function show() {
    const main = $('.cols > .main'), board = main.querySelector('.springboard'), was = last;
    const spot = location.hash.slice(1), home = spot === 'apps';
    last = location.pathname + location.hash;
    if (spot && location.pathname === '/desk') $('.cols').dataset.app = spot; else delete $('.cols').dataset.app;
    button.setAttribute('href', phone.matches ? '/#apps' : '/');               // the first menu link is the home button on a phone
    if (!board) return still();
    if (home && !main.classList.contains('at-home')) place = main.scrollTop;
    main.classList.toggle('at-home', phone.matches && home);
    if (!phone.matches || was === last || spot === 'eva') return;
    const at = !home && spot && document.getElementById(spot);
    if (home) main.scrollTop = 0;
    else if (at) main.scrollTop += at.getBoundingClientRect().top - main.getBoundingClientRect().top - 8;
    else if (was === '/#apps') main.scrollTop = place;                         // back in safari: right where you were
    if (was && !calm.matches && (home || was === '/#apps')) main.animate({ opacity: [.3, 1], transform: [home ? 'scale(1.25)' : 'scale(.6)', 'none'] }, { duration: 220, easing: 'ease-out' });
    still();
  }
  /* jumping to a spot like #about also moves the page around the iPhone. put that back, so the iPhone stays where it is */
  function still() { if (phone.matches && location.hash !== '#eva') scrollTo({ top: 0, behavior: 'instant' }); }
  addEventListener('load', () => requestAnimationFrame(still));
  document.addEventListener('page-address', () => queueMicrotask(still));      // after pages.js did its own jump

  /* the head comes up exactly as far as you scrolled past the iPhone. done here and not with a css scroll animation, because older iPhones don't have those */
  function rise() { if (phone.matches) document.documentElement.style.setProperty('--up', Math.min(1, Math.max(0, scrollY / (eva.offsetTop + eva.offsetHeight - innerHeight || 1))).toFixed(3)); }
  addEventListener('scroll', rise, { passive: true }); addEventListener('resize', rise);
  document.addEventListener('click', e => {
    if (phone.matches && e.target.closest('.sb-eva')) { e.preventDefault(); eva.scrollIntoView({ block: 'end', behavior: calm.matches ? 'instant' : 'smooth' }); }
  });
  document.addEventListener('page-address', show); addEventListener('hashchange', show); phone.addEventListener('change', () => { show(); rise(); });
  show(); rise();

  /* 4. the two buttons in safari's bar. the page comes and goes (pages.js), so listen on the document */
  document.addEventListener('click', async e => {
    const b = e.target.closest?.('.saf-load, .saf-plus');
    if (!b) return;
    const field = $('.saf-field'), main = $('.cols > .main');
    if (b.matches('.saf-load')) {                                              // only the page inside the iPhone starts over. my name, the music and the rest stay
      field.classList.remove('loading'); void field.offsetWidth; field.classList.add('loading');
      field.addEventListener('animationend', () => field.classList.remove('loading'), { once: true });
      main.scrollTo({ top: 0, behavior: 'instant' });
      main.querySelector('.mcols').animate({ opacity: [0, 0, 1] }, { duration: 700 });
      return;
    }
    const text = 'http://jestime.dev/';
    try { await navigator.clipboard.writeText('https://jestime.dev/'); field.textContent = 'link copied'; } catch { field.textContent = 'could not copy'; }
    setTimeout(() => field.textContent = text, 1600);
  });

  /* 5. nobody knows the home button works until they press it once. so it glows and says so, and then never again */
  const KEY = 'nightblue-pressed-home';
  let pressed; try { pressed = localStorage.getItem(KEY); } catch { /* blocked: the hint just comes back next time */ }
  if (!pressed) {
    const hint = Object.assign(document.createElement('p'), { className: 'press-me', textContent: 'press for more \u2192' });
    hint.setAttribute('aria-hidden', 'true'); $('.machine').append(hint); document.documentElement.classList.add('hint-on');
    const done = () => {
      if (!phone.matches || location.hash !== '#apps') return;
      hint.remove(); document.documentElement.classList.remove('hint-on');
      try { localStorage.setItem(KEY, 1); } catch { /* fine */ }
      removeEventListener('hashchange', done); document.removeEventListener('page-address', done);
    };
    addEventListener('hashchange', done); document.addEventListener('page-address', done); done();
  }
  button.addEventListener('click', () => { if (phone.matches && scrollY) scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); });
})();
