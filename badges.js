/* Experience badges: tiny pendulum physics so they fall like real objects on a lanyard.
   Drop in left to right, bounce at the end of the cord, then swing and settle. Hover = a nudge.
   Click / Enter / Space flips a badge (only one at a time). Plain JS, no libraries. */
(() => {
  const slots = [...document.querySelectorAll('.bslot')];
  if (!slots.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;   // no drop, no sway

  /* ---- flip: one open at a time, Esc closes ---- */
  const setFlip = (slot, on) => {
    slot.classList.toggle('flipped', on);
    const b = slot.querySelector('.badge');
    b.setAttribute('aria-pressed', on);
    if (on) nudge(slot, 70);
  };
  slots.forEach(slot => {
    const b = slot.querySelector('.badge');
    const toggle = () => {
      const on = !slot.classList.contains('flipped');
      slots.forEach(s => s !== slot && setFlip(s, false));
      setFlip(slot, on);
    };
    b.addEventListener('click', toggle);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') nudge(slot, 26); });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') slots.forEach(s => setFlip(s, false)); });

  /* ---- physics ---- */
  const G = 2600, K = 16, C = 1.1;          // gravity (px/s^2), pendulum spring, damping
  const st = slots.map((slot, i) => ({
    slot, swing: slot.querySelector('.swing'), glares: slot.querySelectorAll('.glare'),
    y: still ? 0 : -820, vy: 0, a: 0, va: 0, bounces: 0, t0: 0.15 + i * 0.22,   // left to right
    phase: Math.random() * 6.28, kk: K * (1 + i * 0.07), dropped: still
  }));
  function nudge(slot, v) {
    const s = st[slots.indexOf(slot)];
    if (s && s.dropped) s.va += (Math.random() < .5 ? -1 : 1) * v;
  }
  if (still) { st.forEach(apply); return; }

  let last = performance.now(), time = 0;
  function frame(now) {
    const dt = Math.min(.033, (now - last) / 1000); last = now; time += dt;
    st.forEach(s => {
      if (time < s.t0) { apply(s); return; }
      if (!s.dropped) {                       // falling on the cord
        s.vy += G * dt; s.y += s.vy * dt;
        if (s.y >= 0) {                       // cord goes tight: small bounce, then it hangs
          s.y = 0;
          if (s.bounces < 2) { s.vy = -s.vy * .28; s.bounces++; s.va += (Math.random() < .5 ? -1 : 1) * (60 + 40 * Math.random()); }
          else { s.vy = 0; s.dropped = true; }
        }
      }
      const breeze = Math.sin(time * .8 + s.phase) * .6;     // tiny idle sway
      s.va += (-s.kk * s.a - C * s.va + breeze) * dt;
      s.a += s.va * dt;
      apply(s);
    });
    requestAnimationFrame(frame);
  }
  function apply(s) {
    s.swing.style.transform = `translateY(${s.y.toFixed(1)}px) rotate(${s.a.toFixed(2)}deg)`;
    s.glares.forEach(g => g.style.setProperty('--ang', s.a.toFixed(2)));
  }
  st.forEach(apply);
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
