/* Experience badges: they hang still. Push one with the mouse and it moves like a heavy thing on a strap:
   slow to start, one or two swings, then it stops. Click / Enter / Space turns it over once you are close to it.
   Plain JS, no libraries. */
(() => {
  const slots = [...document.querySelectorAll('.bslot')];
  if (!slots.length) return;
  const wall = document.querySelector('.wall');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  slots.forEach(slot => {
    const b = slot.querySelector('.badge'), swing = slot.querySelector('.swing');
    const turn = () => {
      if (wall.dataset.at !== slot.dataset.org) return;      // far away: wall.js steps closer instead
      b.setAttribute('aria-pressed', slot.classList.toggle('flipped'));
    };
    b.addEventListener('click', turn);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });

    /* the push. a = angle in degrees, v = speed. PULL brings it back to straight, DRAG eats the speed.
       A big DRAG next to PULL is what makes it feel heavy; a small one would make it bouncy. */
    const PULL = 26, DRAG = 3.4;
    let a = 0, v = 0, last = 0, moving = false;
    function frame(now) {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      v += (-PULL * a - DRAG * v) * dt;
      a += v * dt;
      if (Math.abs(a) < .02 && Math.abs(v) < .05) { a = v = 0; moving = false; }   // at rest: stop drawing
      swing.style.transform = a ? `rotate(${a.toFixed(2)}deg)` : '';
      if (moving) requestAnimationFrame(frame);
    }
    b.addEventListener('pointerenter', e => {
      if (still || e.pointerType !== 'mouse') return;
      const box = b.getBoundingClientRect();
      v += e.clientX < box.left + box.width / 2 ? -16 : 16;    // pushed away from the side the mouse came from
      if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(frame); }
    });
  });
})();
