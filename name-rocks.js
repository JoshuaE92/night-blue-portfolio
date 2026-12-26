/* the name, spelled out in real asteroids.
   every rock has a "home" spot on a letter and a weak spring pulling it back there.
   the cursor nudges rocks away; when it leaves they slowly drift home, like things do with no gravity.
   photos: assets/name/asteroids-round.webp (NASA, see assets/CREDITS.md) */
(() => {
  // ---- knobs to play with ----
  const SIZE = 1.22;      // rock size (1 = just touching the next one)
  const REACH = 62;       // how far from the cursor rocks feel it (px)
  const PUSH = 0.09;      // how hard they get nudged
  const SPRING = 0.0022;  // pull back home (bigger = comes back faster)
  const DRAG = 0.91;      // 1 = slides forever, 0.8 = thick
  const BOB = 3;          // how far a letter floats up and down (px)
  const TUMBLE = 0.09;    // how fast rocks turn

  const CELL = 128, KINDS = 14;   // the picture is a strip of 14 rocks, 128px each

  // letters as pen strokes, in a box 0..1 wide and 0..1 tall
  const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 25 }, (_, i) => {
    const t = (a + (b - a) * i / 24) * Math.PI / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
  const S = [[...arc(.5, .25, .47, .25, -25, -180), ...arc(.5, .25, .47, .25, 180, 90),
              ...arc(.5, .75, .47, .25, -90, 0), ...arc(.5, .75, .47, .25, 0, 155)]];
  const GLYPH = {
    J: [.8, [[[1, 0], [1, .68], ...arc(.5, .68, .5, .32, 0, 165)]]],
    O: [1, [arc(.5, .5, .5, .5, -90, 270)]],
    S: [.9, S],
    H: [.95, [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[.36, .5], [.64, .5]]]],
    U: [.95, [[[0, 0], [0, .62], ...arc(.5, .62, .5, .38, 180, 0), [1, 0]]]],
    A: [1.1, [[[0, 1], [.5, 0], [1, 1]], [[.38, .66], [.62, .66]]]],
    E: [.75, [[[1, 0], [0, 0], [0, 1], [1, 1]], [[.46, .5], [.86, .5]]]],
    T: [.95, [[[0, 0], [1, 0]], [[.5, .25], [.5, 1]]]],
    I: [0, [[[0, 0], [0, 1]]]],
    M: [1.35, [[[0, 1], [0, 0], [.5, .62], [1, 0], [1, 1]]]],
  };

  const box = document.querySelector('.name-screen');
  const h1 = box && box.querySelector('h1');
  if (!h1) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas');
  cv.className = 'name-rocks';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  const strip = new Image();

  // same "random" numbers every visit, so the name always looks the same
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mix = (a, b) => a + (b - a) * rnd();

  const PAD = 46;        // the canvas is bigger than the banner, so pushed rocks can leave it
  let rocks = [], W = 0, H = 0, dpr = 1, raf = 0, seen = true, last = 0;
  const mouse = { x: -999, y: -999 };

  // one shared sunlight: bright top left edge, dark bottom right. it stays put while the rocks turn under it
  const light = document.createElement('canvas');
  function makeLight() {
    const n = light.width = light.height = 96, c = light.getContext('2d');
    const l = c.createRadialGradient(n * .3, n * .26, 0, n * .3, n * .26, n * .85);
    l.addColorStop(0, 'rgba(225,232,245,.34)'); l.addColorStop(.32, 'rgba(200,210,230,.1)');
    l.addColorStop(.5, 'rgba(0,0,8,.08)'); l.addColorStop(.78, 'rgba(0,0,8,.62)'); l.addColorStop(1, 'rgba(0,0,8,.85)');
    c.beginPath(); c.arc(n / 2, n / 2, n * .47, 0, 7); c.fillStyle = l; c.fill();
  }

  let kind = 0;
  function rock(x, y, size, letter) {
    kind = (kind + 1 + Math.floor(rnd() * 4)) % KINDS;     // never the same photo twice in a row
    const pic = document.createElement('canvas');           // shrink each photo once, so drawing stays quick
    pic.width = pic.height = Math.ceil(size * dpr);
    const p = pic.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.drawImage(strip, kind * CELL, 0, CELL, CELL, 0, 0, pic.width, pic.height);
    rocks.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, size, pic, letter, a: rnd() * 6.3,
      turn: mix(.4, 1) * (rnd() < .5 ? -1 : 1), vs: 0, mass: .4 + (size / 20) ** 2 * .6 });
  }

  function build() {
    const r = box.getBoundingClientRect();
    W = r.width + PAD * 2; H = r.height + PAD * 2;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.style.left = cv.style.top = -PAD - box.clientLeft + 'px';
    rocks = []; seed = 7;

    // fit the words: rocks sit on the strokes, one letter is 4 rock-steps tall
    const text = 'JOSHUA ESTIME', wide = .62, gap = .4, space = .55;
    let units = -gap;
    for (const c of text) units += c === ' ' ? space : GLYPH[c][0] * wide + gap;
    const lh = Math.min((r.height - 3) / (1 + SIZE / 4), (r.width - 24) / (units + SIZE / 4)), gapPx = lh / 4;
    let x = (W - units * lh) / 2, letter = 0;
    const top = (H - lh) / 2;
    for (const c of text) {
      if (c === ' ') { x += space * lh; continue; }
      const [gw, strokes] = GLYPH[c], w = gw * wide * lh;
      for (const s of strokes) {
        const pts = s.map(([a, b]) => [x + a * w, top + b * lh]);
        const len = [0];
        for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const total = len[len.length - 1];
        const at = d => {
          let i = 1; while (i < len.length - 1 && len[i] < d) i++;
          const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), [ax, ay] = pts[i - 1], [bx, by] = pts[i];
          return [ax + (bx - ax) * t, ay + (by - ay) * t];
        };
        const loop = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1;
        const n = Math.max(1, Math.round(total / gapPx));
        for (let i = 0; i < n + (loop ? 0 : 1); i++) {
          const [px, py] = at(i * total / n);
          rock(px, py, gapPx * SIZE * mix(.88, 1.1), letter);
        }
      }
      x += w + gap * lh; letter++;
    }
    draw(0);
  }

  function draw(t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    for (const k of rocks) {
      // the whole letter rises and sinks as one heavy thing (rocks wobbling on their own look like water)
      const up = still.matches ? 0 : Math.sin(t * (.62 + k.letter % 3 * .09) + k.letter * 2.1) * BOB;
      const c = Math.cos(k.a) * dpr, s = Math.sin(k.a) * dpr, h = k.size / 2;
      g.setTransform(c, s, -s, c, k.x * dpr, (k.y + up) * dpr);
      g.drawImage(k.pic, -h, -h, k.size, k.size);
      g.setTransform(dpr, 0, 0, dpr, k.x * dpr, (k.y + up) * dpr);
      g.drawImage(light, -h, -h, k.size, k.size);
    }
  }

  function step(dt) {
    for (const k of rocks) {
      const dx = k.x - mouse.x, dy = k.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      if (d < REACH) {
        const f = (1 - d / REACH) * PUSH / k.mass * dt;
        k.vx += dx / d * f; k.vy += dy / d * f;
        k.vs += dx / d * f * .02;                          // a nudge also makes it roll
      }
      k.vx = (k.vx + (k.hx - k.x) * SPRING * dt) * DRAG ** dt;
      k.vy = (k.vy + (k.hy - k.y) * SPRING * dt) * DRAG ** dt;
      k.vs *= .97 ** dt;
      k.x += k.vx * dt; k.y += k.vy * dt;
      k.a += (k.turn * TUMBLE / 60 + k.vs) * dt;
    }
  }

  function tick(now) {
    // dt = how many 60ths of a second passed, so it moves the same on a 120Hz screen
    const dt = Math.min((now - last) / 16.67, 2.5); last = now;
    step(dt); draw(now / 1000);
    raf = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (still.matches) { build(); return; }
    if (seen) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  }, { passive: true });
  const gone = () => { mouse.x = mouse.y = -999; };
  document.documentElement.addEventListener('pointerleave', gone);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') gone(); });
  addEventListener('scroll', gone, { passive: true });

  strip.onload = () => {
    box.classList.add('rocks-on');   // only now hide the plain text: no picture, no problem
    box.append(cv);
    makeLight();
    build();
    new ResizeObserver(() => { if (Math.abs(box.getBoundingClientRect().width + PAD * 2 - W) > 1) build(); }).observe(box);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv);
    still.addEventListener('change', run);
  };
  strip.src = 'assets/name/asteroids-round.webp';
})();
