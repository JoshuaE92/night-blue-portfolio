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

  /* 3. which app is open. it is in the address: / = home screen, /#about = the about app, /desk#pet = vivi */
  let last = '';
  function show() {
    const main = $('.cols > .main'), board = main.querySelector('.springboard'), spot = location.hash.slice(1), was = last;
    last = location.pathname + location.hash;
    if (spot && location.pathname === '/desk') $('.cols').dataset.app = spot; else delete $('.cols').dataset.app;
    if (!board) return;
    const home = phone.matches && !spot, eva = $('.eva-reveal');
    main.classList.toggle('at-home', home);
    if (phone.matches) main.append(eva); else if (eva.parentNode === main) $('.scroll-hint').after(eva);
    if (!phone.matches || was === last) return;
    if (home) main.scrollTo({ top: 0, behavior: 'instant' });
    else document.getElementById(spot)?.scrollIntoView({ behavior: 'instant' });
    rise(main);
  }
  /* the head comes up exactly as far as you swiped. done here and not with a css scroll animation, because older iPhones don't have those */
  function rise(main) { main.querySelector('.eva-reveal')?.style.setProperty('--up', Math.min(1, main.scrollTop / (main.clientHeight || 1)).toFixed(3)); }
  document.addEventListener('scroll', e => { if (e.target.matches?.('.main.at-home')) rise(e.target); }, { capture: true, passive: true });
  document.addEventListener('click', e => {
    if (e.target.closest('.sb-eva')) { e.preventDefault(); const m = $('.main.at-home'); m.scrollTo({ top: m.clientHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
  });
  document.addEventListener('page-address', show); addEventListener('hashchange', show); phone.addEventListener('change', show);
  show();
})();
