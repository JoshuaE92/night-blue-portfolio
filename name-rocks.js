/* the name, spelled out in real asteroids.
   every rock has a "home" spot on a letter and a spring pulling it back there.
   the cursor pushes rocks away; when it leaves, the springs win and the letters close up again.
   photos: assets/name/asteroids.webp (NASA, see assets/CREDITS.md) */
(() => {
  // ---- knobs to play with ----
  const REACH = 62;      // how far from the cursor rocks feel it (px)
  const PUSH = 0.7;      // how hard they get shoved
  const SPRING = 0.012;  // pull back home (bigger = snaps back faster)
  const DRAG = 0.91;     // 1 = slides forever, 0.8 = thick
  const FLOAT = 1.5;     // idle drift (px)

  const CELL = 150;      // each rock sits in a 150px square of the strip
  const ROCKS = [[146, 79, -2.34], [146, 101, -2.34], [146, 107, -2.43], [146, 73, 2.29], [146, 41, 1.02], [146, 120, -1.92], [146, 123, 2.98], [146, 54, -0.49], [146, 71, -0.98], [146, 64, -1.0], [146, 83, -0.98], [146, 75, -2.92], [146, 76, 3.04], [146, 53, -1.17], [146, 64, -2.12], [146, 61, -2.89], [146, 61, -0.85]];      // [width, height, direction the sunlight comes from]
  const SUN = -2.3;      // light every rock from the top left

  // letters as pen strokes, in a box 0..1 wide and 0..1 tall
  const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 25 }, (_, i) => {
    const t = (a + (b - a) * i / 24) * Math.PI / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
  const S = [[...arc(.5, .25, .47, .25, -25, -180), ...arc(.5, .25, .47, .25, 180, 90),
              ...arc(.5, .75, .47, .25, -90, 0), ...arc(.5, .75, .47, .25, 0, 155)]];
  const GLYPH = {
    J: [.8, [[[.95, 0], [.95, .68], ...arc(.48, .68, .47, .32, 0, 165)]]],
    O: [1, [arc(.5, .5, .5, .5, -90, 270)]],
    S: [.85, S],
    H: [.9, [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[.2, .5], [.8, .5]]]],
    U: [.9, [[[0, 0], [0, .62], ...arc(.5, .62, .5, .38, 180, 0), [1, 0]]]],
    A: [1, [[[.5, 0], [0, 1]], [[.56, .12], [1, 1]], [[.32, .68], [.7, .68]]]],
    E: [.75, [[[0, 0], [0, 1]], [[.25, 0], [1, 0]], [[.25, .5], [.85, .5]], [[.25, 1], [1, 1]]]],
    T: [.9, [[[0, 0], [1, 0]], [[.5, .2], [.5, 1]]]],
    I: [0, [[[0, 0], [0, 1]]]],
    M: [1.15, [[[0, 1], [0, 0]], [[.14, .14], [.5, .66]], [[.62, .5], [.86, .14]], [[1, 0], [1, 1]]]],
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
  const mouse = { x: -999, y: -999, vx: 0, vy: 0 };

  function rock(x, y, long, angle, thick) {
    let n = Math.floor(rnd() * ROCKS.length);
    // too fat for this stroke? pick a longer, thinner rock instead of squashing it
    for (let i = 0; thick && i < 20 && long * ROCKS[n][1] / ROCKS[n][0] > thick; i++) n = Math.floor(rnd() * ROCKS.length);
    const [w, h, sun] = ROCKS[n];
    // a rock can lie either way round and be mirrored: use whichever is lit closest to the sun
    let best = null;
    for (const turn of [0, Math.PI]) for (const flip of [1, -1]) {
      const a = angle + turn, d = Math.cos(a + sun * flip - SUN);
      if (!best || d > best.d) best = { d, a, flip };
    }
    const sw = long, sh = Math.min(long * h / w, thick || 99);
    // shrink each photo once, at the size it is used, so drawing stays quick and sharp
    const pic = document.createElement('canvas');
    pic.width = Math.max(1, Math.ceil(sw * dpr)); pic.height = Math.max(1, Math.ceil(sh * dpr));
    const p = pic.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.drawImage(strip, n * CELL, 0, w, h, 0, 0, pic.width, pic.height);
    rocks.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, a: best.a, flip: best.flip, spin: 0, vs: 0,
      sw, sh, pic, mass: .55 + long / 26, p1: rnd() * 6.3, p2: rnd() * 6.3, sp: mix(.5, 1) });
  }

  function build() {
    const r = box.getBoundingClientRect();
    W = r.width + PAD * 2; H = r.height + PAD * 2;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.style.left = cv.style.top = -PAD - box.clientLeft + 'px';
    rocks = []; seed = 7;

    // fit the words: letters are 0.74 as wide as they are tall
    const text = 'JOSHUA ESTIME', wide = .74, gap = .36, space = .5;
    let units = -gap;
    for (const c of text) units += c === ' ' ? space : GLYPH[c][0] * wide + gap;
    const lh = Math.min((r.height - 34), (r.width - 60) / units), fat = lh * .27;
    let x = (W - units * lh) / 2;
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
          return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
        };
        // big rocks end to end along the stroke
        const n = Math.max(2, Math.round(total / (fat * 1.05))), step = total / n;
        for (let i = 0; i < n; i++) {
          const [px, py, a] = at((i + .5) * step);
          rock(px + mix(-1, 1), py + mix(-1, 1), step * mix(1.12, 1.42), a + mix(-.22, .22), fat * 1.05);
        }
        // rubble filling the cracks
        for (let i = 0; i < n * 2; i++) {
          const [px, py, a] = at(rnd() * total), o = mix(-.55, .55) * fat;
          rock(px - Math.sin(a) * o, py + Math.cos(a) * o, mix(.2, .46) * fat, rnd() * 6.3);
        }
      }
      x += w + gap * lh;
    }
    // a little loose dust around the name
    for (let i = 0; i < 26; i++) rock(mix(PAD + 8, W - PAD - 8), mix(PAD + 6, H - PAD - 6), mix(2, 5), rnd() * 6.3);
    draw(0);
  }

  function draw(t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    for (const k of rocks) {
      const f = still.matches ? 0 : FLOAT;
      const x = k.x + Math.sin(t * k.sp + k.p1) * f, y = k.y + Math.cos(t * k.sp * .8 + k.p2) * f;
      const a = k.a + k.spin + (f ? Math.sin(t * k.sp * .6 + k.p2) * .07 : 0);
      const c = Math.cos(a) * dpr, s = Math.sin(a) * dpr;
      g.setTransform(c, s, -s * k.flip, c * k.flip, x * dpr, y * dpr);
      g.drawImage(k.pic, -k.sw / 2, -k.sh / 2, k.sw, k.sh);
    }
  }

  function step(dt) {
    for (const k of rocks) {
      const dx = k.x - mouse.x, dy = k.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      if (d < REACH) {
        const f = (1 - d / REACH) ** 1.5 * PUSH / k.mass * dt;
        k.vx += dx / d * f + mouse.vx * f * .05;
        k.vy += dy / d * f + mouse.vy * f * .05;
        k.vs += (dx * mouse.vy - dy * mouse.vx) / d * f * .0012;   // glancing hits make it turn
      }
      k.vx = (k.vx + (k.hx - k.x) * SPRING * dt) * DRAG ** dt;
      k.vy = (k.vy + (k.hy - k.y) * SPRING * dt) * DRAG ** dt;
      k.vs = (k.vs - k.spin * SPRING * dt) * DRAG ** dt;
      k.x += k.vx * dt; k.y += k.vy * dt; k.spin += k.vs * dt;
    }
    mouse.vx *= .8; mouse.vy *= .8;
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
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (mouse.x > -900) {
      mouse.vx = Math.max(-30, Math.min(30, x - mouse.x));
      mouse.vy = Math.max(-30, Math.min(30, y - mouse.y));
    }
    mouse.x = x; mouse.y = y;
  }, { passive: true });
  const gone = () => { mouse.x = mouse.y = -999; mouse.vx = mouse.vy = 0; };
  document.documentElement.addEventListener('pointerleave', gone);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') gone(); });
  addEventListener('scroll', gone, { passive: true });

  strip.onload = () => {
    box.classList.add('rocks-on');   // only now hide the plain text: no picture, no problem
    box.append(cv);
    build();
    new ResizeObserver(() => { if (Math.abs(box.getBoundingClientRect().width + PAD * 2 - W) > 1) build(); }).observe(box);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv);
    still.addEventListener('change', run);
  };
  strip.src = 'assets/name/asteroids.webp';
})();
