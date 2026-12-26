/* the name as an ad in space: a junk ship with a lit billboard, drifting over the computer.
   every part is a painted picture (assets/name/sign-*.webp, see assets/CREDITS.md):
   the ship with its lights off, then the glow of each letter and three sets of bulbs.
   this file only decides how bright each glow is. "lighter" adds light on top, like real light does. */
(() => {
  // ---- knobs to play with ----
  const BOB = 5;          // how far the ship floats up and down (px)
  const SWAY = 0.5;       // how far it tilts (degrees)
  const SLOW = 11;        // seconds for one float up and down (bigger = heavier)
  const BUZZ_EVERY = 6;   // about how many seconds between a letter acting up
  const BAD = 7;          // the letter with the bad wire (0 = J ... 7 = ST)
  const TWINKLE = 0.35;   // how much the little bulbs dim (0 = steady)

  const W = 1240, H = 520;   // size of the pictures
  // each letter: x in the strip, then where it goes on the ship: x, y, width, height
  const LETTERS = [[0, 103, 38, 113, 167],
    [115, 191, 61, 96, 155],
    [213, 270, 74, 78, 155],
    [293, 338, 86, 89, 156],
    [384, 414, 103, 88, 151],
    [474, 471, 120, 106, 151],
    [582, 101, 198, 113, 182],
    [697, 198, 214, 163, 177],
    [862, 342, 234, 51, 160],
    [915, 385, 239, 104, 163],
    [1021, 479, 253, 98, 156]];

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

  Promise.all(['sign-off', 'sign-letters', 'sign-bulbs-1', 'sign-bulbs-2', 'sign-bulbs-3'].map(load)).then(([off, strip, ...bulbs]) => {
    box.append(cv); box.classList.add('sign-on');

    function draw(letterLight, bulbLight) {
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.clearRect(0, 0, W, H); c.drawImage(off, 0, 0);
      c.globalCompositeOperation = 'lighter';
      bulbs.forEach((b, i) => { c.globalAlpha = bulbLight(i); c.drawImage(b, 0, 0); });
      LETTERS.forEach(([sx, x, y, w, h], i) => {
        c.globalAlpha = letterLight(i);
        if (c.globalAlpha > 0) c.drawImage(strip, sx, 0, w, h, x, y, w, h);
      });
    }

    // first the bulbs come on, then each letter catches in its own time
    const wake = LETTERS.map((_, i) => stutter(.9 + i * .09 + rnd(0, .35), 1 + Math.floor(rnd(0, 3))));
    wake[BAD] = stutter(1.9, 5);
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
        i => level(wake[i], t, 0) * (i === bad && t > 7 ? level(fault, t, 1) : 1) * (.97 + .03 * Math.sin(t * 9 + i)),
        i => Math.max(0, Math.min(1, (t - .2 - i * .25) * 3)) * (1 - TWINKLE * (.5 + .5 * Math.sin(t * (.9 + i * .35) + i * 2)))
      );
    }

    function start() {
      cancelAnimationFrame(raf);
      if (still.matches) { cv.style.transform = ''; draw(() => 1, () => 1); }
      else { t0 = 0; next = 7; fault = []; raf = requestAnimationFrame(frame); }
    }
    still.addEventListener('change', start);
    start();
  });
})();
