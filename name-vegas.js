/* the name as a floating Vegas sign, rebuilt from a real one.
   the letters are cut out of a photo of the Binion's Horseshoe casino sign (see assets/CREDITS.md).
   O, S, H and E are the real letters; J, U, A, T, I and M are spliced from pieces of them.
   two pictures: the sign with its lights off, and the light of each letter on its own.
   this file only decides how bright each light is. "lighter" adds light on top, like real light does. */
(() => {
  // ---- knobs to play with ----
  const BOB = 3;          // how far the sign floats up and down (px)
  const SWAY = 0.25;      // how far it tilts (degrees)
  const SLOW = 9;         // seconds for one float up and down (bigger = heavier)
  const BUZZ_EVERY = 5;   // about how many seconds between a letter acting up
  const BAD = 8;          // the letter with the bad wire (0 = J ... 8 = T ... 11 = E)

  const W = 1783, H = 280;   // size of the pictures
  // each letter's light: x in the strip, then where it goes on the sign: x, y, width, height
  const LETTERS = [[0, 43, 16, 158, 247],
    [160, 189, 14, 148, 248],
    [310, 324, 16, 138, 252],
    [450, 444, 15, 174, 248],
    [626, 602, 14, 164, 249],
    [792, 744, 14, 189, 248],
    [983, 922, 23, 159, 240],
    [1144, 1062, 14, 157, 253],
    [1303, 1194, 22, 136, 240],
    [1441, 1307, 16, 88, 250],
    [1531, 1388, 16, 206, 250],
    [1739, 1584, 19, 156, 244]];

  const box = document.querySelector('.name-sign');
  if (!box) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d');
  const load = n => { const i = new Image(); i.src = `assets/name/${n}.webp`; return i.decode().then(() => i); };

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

  Promise.all(['vegas-off', 'vegas-lights'].map(load)).then(([off, strip]) => {
    box.append(cv); box.classList.add('sign-on');

    function draw(letterLight) {
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.clearRect(0, 0, W, H); c.drawImage(off, 0, 0);
      c.globalCompositeOperation = 'lighter';
      LETTERS.forEach(([sx, x, y, w, h], i) => {
        c.globalAlpha = letterLight(i);
        if (c.globalAlpha > 0) c.drawImage(strip, sx, 0, w, h, x, y, w, h);
      });
    }

    // each letter catches in its own time
    const wake = LETTERS.map((_, i) => stutter(.4 + i * .09 + rnd(0, .35), 1 + Math.floor(rnd(0, 3))));
    wake[BAD] = stutter(1.6, 5);
    let bad = BAD, fault = [], next = 7, t0 = 0, raf = 0, last = 0;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!t0) t0 = now;
      const t = (now - t0) / 1000, turn = t / SLOW * Math.PI * 2;
      cv.style.transform = `translate(${(Math.sin(turn * .37) * BOB).toFixed(2)}px, ${(Math.sin(turn) * BOB).toFixed(2)}px) rotate(${(Math.sin(turn * .6 + 1) * SWAY).toFixed(3)}deg)`;
      if (now - last < 32) return;   // the lights only need about 30 pictures a second
      last = now;
      if (t > next) {
        bad = Math.random() < .7 ? BAD : Math.floor(rnd(0, LETTERS.length));
        fault = stutter(t, 1 + Math.floor(rnd(1, 4)));
        next = t + rnd(.6, 1.4) * BUZZ_EVERY;
      }
      draw(
        i => level(wake[i], t, 0) * (i === bad && t > 7 ? level(fault, t, 1) : 1) * (.97 + .03 * Math.sin(t * 9 + i))
      );
    }

    function start() {
      cancelAnimationFrame(raf);
      if (still.matches) { cv.style.transform = ''; draw(() => 1); }
      else { t0 = 0; next = 7; fault = []; raf = requestAnimationFrame(frame); }
    }
    still.addEventListener('change', start);
    start();
  });
})();
