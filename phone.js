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
  const eva = $('.eva-reveal'), quiet = matchMedia('(prefers-reduced-motion: reduce)');
  function show() {
    const main = $('.cols > .main'), board = main.querySelector('.springboard'), was = last;
    const spot = location.hash === '#eva' ? '' : location.hash.slice(1);      // eva is not an app: it is under the iPhone
    last = location.pathname + location.hash;
    if (spot && location.pathname === '/desk') $('.cols').dataset.app = spot; else delete $('.cols').dataset.app;
    if (board) main.classList.toggle('at-home', phone.matches && !spot);
    if (!phone.matches || was === last || location.hash === '#eva') return;
    if (board) {
      const at = spot && document.getElementById(spot);
      main.scrollTop = at ? main.scrollTop + at.getBoundingClientRect().top - main.getBoundingClientRect().top - 8 : 0;
    }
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
    if (phone.matches && e.target.closest('.sb-eva')) { e.preventDefault(); eva.scrollIntoView({ block: 'end', behavior: quiet.matches ? 'instant' : 'smooth' }); }
  });
  document.addEventListener('page-address', show); addEventListener('hashchange', show); phone.addEventListener('change', () => { show(); rise(); });
  show(); rise();
})();
