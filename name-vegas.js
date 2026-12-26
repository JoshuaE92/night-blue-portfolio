/* the name as a floating Vegas sign, rebuilt from a real one.
   the letters are cut out of a photo of the Binion's Horseshoe casino sign (see assets/CREDITS.md).
   O, S, H and E are the real letters; J, U, A, T, I and M are spliced from pieces of them.
   two versions: "loose" = every letter floats on its own gray metal plate, "board" = all on one gray billboard.
   the light of each letter is its own picture. this file only decides how bright each light is.
   "lighter" adds light on top, like real light does. */
(() => {
  // ---- knobs to play with ----
  const BOB = 3;          // how far the sign floats up and down (px)
  const SWAY = 0.25;      // how far it tilts (degrees)
  const SLOW = 9;         // seconds for one float up and down (bigger = heavier)
  const LOOSE_BOB = 5;    // loose letters: how far each one floats (px)
  const LOOSE_SWAY = 1.6; // loose letters: how far each one tilts (degrees)
  const BUZZ_EVERY = 5;   // about how many seconds between a letter acting up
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
    board: { pics: ['vegas-board', 'vegas-board-lights'], W: 1718, H: 274, letters: [
      [0, 32, 25, 165, 224],
      [167, 166, 23, 165, 225],
      [334, 292, 24, 158, 229],
      [494, 411, 23, 193, 227],
      [689, 566, 23, 188, 226],
      [879, 711, 23, 195, 226],
      [1076, 907, 29, 154, 220],
      [1232, 1025, 23, 159, 229],
      [1393, 1148, 34, 160, 215],
      [1555, 1270, 25, 111, 224],
      [1668, 1337, 24, 239, 226],
      [1909, 1540, 29, 156, 220]] },
  };
  const kind = new URLSearchParams(location.search).get('sign') === 'board' ? 'board' : 'loose';
  const { pics, W, H, letters: LETTERS } = SIGNS[kind];
  const loose = kind === 'loose';
  const ROOM = 16;        // empty edge so a tilted letter is never cut off (picture pixels)

  const box = document.querySelector('.name-sign');
  if (!box) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas');
  cv.width = W + ROOM * 2; cv.height = H + ROOM * 2; cv.style.width = cv.width / 2 * (loose ? .93 : 1) + 'px';   // the loose letters take more room, so a bit smaller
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
    const own = LETTERS.map((_, i) => ({ speed: rnd(.8, 1.25), at: i * 2.4 + rnd(0, 1) }));
    function place(i, turn, paint) {
      const [sx, x, y, w, h] = LETTERS[i];
      c.save();
      c.translate(ROOM + x + w / 2, ROOM + y + h / 2);
      if (loose && turn !== null) {
        const a = turn * own[i].speed + own[i].at;
        c.translate(Math.sin(a * .6) * LOOSE_BOB * .5, Math.sin(a) * LOOSE_BOB * 2);   // 2 picture pixels = 1 screen pixel
        c.rotate(Math.sin(a * .7 + 1) * LOOSE_SWAY * Math.PI / 180);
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

    // each letter catches in its own time
    const wake = LETTERS.map((_, i) => stutter(.4 + i * .09 + rnd(0, .35), 1 + Math.floor(rnd(0, 3))));
    wake[BAD] = stutter(1.6, 5);
    let bad = BAD, fault = [], next = 7, t0 = 0, raf = 0, last = 0;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!t0) t0 = now;
      const t = (now - t0) / 1000, turn = t / SLOW * Math.PI * 2;
      if (!loose) cv.style.transform = `translate(${(Math.sin(turn * .37) * BOB).toFixed(2)}px, ${(Math.sin(turn) * BOB).toFixed(2)}px) rotate(${(Math.sin(turn * .6 + 1) * SWAY).toFixed(3)}deg)`;
      if (now - last < (loose ? 15 : 32)) return;   // lights only need about 30 pictures a second, moving letters need 60
      last = now;
      if (t > next) {
        bad = Math.random() < .7 ? BAD : Math.floor(rnd(0, LETTERS.length));
        fault = stutter(t, 1 + Math.floor(rnd(1, 4)));
        next = t + rnd(.6, 1.4) * BUZZ_EVERY;
      }
      draw(
        i => level(wake[i], t, 0) * (i === bad && t > 7 ? level(fault, t, 1) : 1) * (.97 + .03 * Math.sin(t * 9 + i)),
        turn
      );
    }

    function start() {
      cancelAnimationFrame(raf);
      if (still.matches) { cv.style.transform = ''; draw(() => 1, null); }
      else { t0 = 0; next = 7; fault = []; raf = requestAnimationFrame(frame); }
    }
    still.addEventListener('change', start);
    start();
  });
})();
