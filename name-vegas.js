/* the name as a floating Vegas sign, rebuilt from a real one.
   the letters are cut out of a photo of the Binion's Horseshoe casino sign (see assets/CREDITS.md).
   O, S, H and E are the real letters; J, U, A, T, I and M are spliced from pieces of them.
   two versions: "loose" = every letter floats on its own gray metal plate, "board" = all on one gray billboard.
   the light of each letter is its own picture. this file only decides how bright each light is.
   "lighter" adds light on top, like real light does. */
(() => {
  // ---- knobs to play with ----
  const BOB = 1;          // how far the sign or a letter floats up and down (px)
  const SWAY = 0.1;       // billboard: how far it tilts (degrees)
  const LOOSE_SWAY = 0.35; // loose letters: how far each one tilts (degrees)
  const SLOW = 14;        // seconds for one float up and down (bigger = heavier)
  const BAD_EVERY = 8;    // about how many seconds between the bad letter acting up
  const FIRST_EVERY = 11; // same, for a random letter in JOSHUA
  const REACH = 60;       // loose letters: how close the cursor has to be to push one (px)
  const PUSH = 5;         // how far it gets pushed (px)
  const SPRING = 0.03;    // how hard it pulls back home (bigger = faster)
  const DRAG = 0.86;      // 1 = never settles, 0.8 = thick
  const BAD = 8;          // the letter with the bad wire (0 = J ... 8 = T ... 11 = E)

  // letters: x in the strip, then where it goes on the sign: x, y, width, height
  const SIGNS = {
    loose: { pics: ['vegas-plates', 'vegas-loose-lights'], W: 1844, H: 254, letters: [
      [0, 8, 27, 161, 208],
      [163, 156, 26, 159, 209],
      [324, 303, 27, 145, 206],
      [471, 440, 26, 178, 208],
      [651, 606, 25, 176, 210],
      [829, 769, 26, 179, 208],
      [1010, 975, 29, 146, 202],
      [1158, 1111, 25, 145, 208],
      [1305, 1248, 30, 149, 204],
      [1456, 1386, 27, 96, 207],
      [1554, 1469, 27, 222, 207],
      [1778, 1679, 29, 147, 202]] },
    board: { pics: ['vegas-board', 'vegas-board-lights'], W: 1808, H: 392, drop: 18, letters: [
      [0, 233, 127, 130, 176],
      [132, 341, 126, 129, 176],
      [263, 443, 127, 124, 179],
      [389, 538, 126, 153, 178],
      [544, 663, 125, 148, 178],
      [694, 780, 125, 153, 178],
      [849, 942, 130, 121, 173],
      [972, 1038, 125, 124, 180],
      [1098, 1136, 134, 126, 169],
      [1226, 1235, 127, 86, 176],
      [1314, 1290, 127, 188, 176],
      [1504, 1452, 130, 122, 173],
      [1628, 35, 10, 1737, 338]] },
  };
  const kind = new URLSearchParams(location.search).get('sign') === 'board' ? 'board' : 'loose';
  const gold = new URLSearchParams(location.search).get('lights') === 'gold';
  if (gold) SIGNS.loose.pics[1] = 'vegas-loose-gold';   // same bulbs, rusty gold color
  const { pics, W, H, drop = 0, letters: LETTERS } = SIGNS[kind];
  const loose = kind === 'loose';
  const ROOM = 50;        // empty edge so a pushed letter is never cut off (picture pixels)
  const NAME = 12;        // letters in the name. anything after that is the billboard's own bulbs

  const box = document.querySelector('.name-sign');
  if (!box) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas');
  cv.width = W + ROOM * 2; cv.height = H + ROOM * 2; cv.style.width = cv.width / 2 * (loose ? .93 : 1) + 'px';   // the loose letters take more room, so a bit smaller
  cv.style.setProperty('--drop', drop + 'px');   // the billboard is taller, so it hangs a little over the computer
  cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d');
  // onload, not decode(): decode() can wait a long time in a tab the browser has slowed down
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/name/${n}.webp`; });

  // a buzz is a list of [seconds, brightness] steps, like a tube trying to catch
  const rnd = (a, b) => a + Math.random() * (b - a);
  function stutter(start, tries) {
    const steps = []; let t = start;
    for (let i = 0; i < tries; i++) {
      steps.push([t, rnd(.35, .9)]); t += rnd(.03, .09);
      steps.push([t, rnd(0, .15)]); t += rnd(.05, .22);
    }
    steps.push([t, 1]);
    return steps;
  }
  const level = (steps, t, before) => {
    let v = before;
    for (const [at, b] of steps) { if (t < at) break; v = b; }
    return v;
  };

  Promise.all(pics.map(load)).then(([off, strip]) => {
    box.append(cv); box.classList.add('sign-on');

    // where a letter is right now. on the billboard they are bolted down.
    // each loose letter has its own speed and starting point, so they never move together
    const own = LETTERS.map((_, i) => ({ speed: rnd(.8, 1.25), at: i * 2.4 + rnd(0, 1), x: 0, y: 0, vx: 0, vy: 0 }));
    function place(i, turn, paint) {
      const [sx, x, y, w, h] = LETTERS[i];
      c.save();
      c.translate(ROOM + x + w / 2, ROOM + y + h / 2);
      if (loose && turn !== null) {
        const a = turn * own[i].speed + own[i].at;
        const o = own[i];
        c.translate((Math.sin(a * .6) * BOB * .5 + o.x) * 2, (Math.sin(a) * BOB + o.y) * 2);   // 2 picture pixels = 1 screen pixel
        c.rotate((Math.sin(a * .7 + 1) * LOOSE_SWAY + o.x * .5) * Math.PI / 180);   // a pushed letter leans too
      }
      paint(sx, w, h);
      c.restore();
    }

    function draw(letterLight, turn) {
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.clearRect(0, 0, cv.width, cv.height);
      if (!loose) c.drawImage(off, ROOM, ROOM);
      else LETTERS.forEach((_, i) => place(i, turn, (sx, w, h) => c.drawImage(off, sx, 0, w, h, -w / 2, -h / 2, w, h)));
      c.globalCompositeOperation = 'lighter';
      LETTERS.forEach((_, i) => place(i, turn, (sx, w, h) => {
        c.globalAlpha = letterLight(i);
        if (c.globalAlpha > 0) c.drawImage(strip, sx, 0, w, h, -w / 2, -h / 2, w, h);
      }));
    }

    // the cursor pushes letters away, a spring pulls each one home, drag settles it
    let mouse = null, busy = false;
    if (loose) {
      addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; }, { passive: true });
      document.documentElement.addEventListener('pointerleave', () => { mouse = null; });
    }
    function push(steps) {
      let mx = -1e4, my = -1e4;
      const size = cv.offsetWidth / cv.width;             // screen pixels per picture pixel
      if (mouse) { const b = cv.getBoundingClientRect(); mx = (mouse[0] - b.left) / size; my = (mouse[1] - b.top) / size; }
      busy = false;
      LETTERS.forEach(([, x, y, w, h], i) => {
        const o = own[i], dx = (ROOM + x + w / 2 - mx) * size, dy = (ROOM + y + h / 2 - my) * size;
        const far = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - far / REACH);
        const tx = dx / far * near * PUSH, ty = dy / far * near * PUSH;   // where the push wants it
        for (let n = 0; n < steps; n++) {
          o.vx = (o.vx + (tx - o.x) * SPRING) * DRAG; o.vy = (o.vy + (ty - o.y) * SPRING) * DRAG;
          o.x += o.vx; o.y += o.vy;
        }
        if (Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.vx) + Math.abs(o.vy) > .05) busy = true;
      });
    }

    // each letter catches in its own time
    const wake = LETTERS.map((_, i) => stutter(.4 + i * .09 + rnd(0, .35), 1 + Math.floor(rnd(0, 3))));
    wake[BAD] = stutter(1.6, 5);
    for (let i = NAME; i < LETTERS.length; i++) wake[i] = stutter(.2, 2);   // the border bulbs come on first, then stay on
    // two loose wires, each on its own timer: the bad letter, and one that jumps around JOSHUA (letters 0 to 5)
    let wires, t0 = 0, raf = 0, last = 0;
    const newWires = () => [
      { pick: () => BAD, every: BAD_EVERY, next: 6 },
      { pick: () => Math.floor(rnd(0, 6)), every: FIRST_EVERY, next: 4 },
    ].map(w => ({ ...w, letter: -1, fault: [] }));

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!t0) t0 = now;
      const t = (now - t0) / 1000, turn = t / SLOW * Math.PI * 2;
      if (!loose) cv.style.transform = `translate(${(Math.sin(turn * .37) * BOB).toFixed(2)}px, ${(Math.sin(turn) * BOB).toFixed(2)}px) rotate(${(Math.sin(turn * .6 + 1) * SWAY).toFixed(3)}deg)`;
      if (now - last < 32 && !busy) return;   // 30 pictures a second is plenty, unless a letter is being pushed
      if (loose) push(Math.min(6, Math.max(1, Math.round((now - last) / 16.7))));   // same speed on slow and fast screens
      last = now;
      for (const w of wires) if (t > w.next) {
        w.letter = w.pick();
        w.fault = stutter(t, 2 + Math.floor(rnd(0, 3)));
        w.next = t + rnd(.6, 1.4) * w.every;
      }
      draw(
        i => level(wake[i], t, 0) * wires.reduce((v, w) => i === w.letter ? v * level(w.fault, t, 1) : v, 1) * (.97 + .03 * Math.sin(t * 9 + i)),
        turn
      );
    }

    function start() {
      cancelAnimationFrame(raf);
      if (still.matches) { cv.style.transform = ''; draw(() => 1, null); }
      else { t0 = 0; wires = newWires(); raf = requestAnimationFrame(frame); }
    }
    still.addEventListener('change', start);
    start();
  });
})();
