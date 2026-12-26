/* the name, as an asteroid field that happens to spell it.
   every rock is on its own: its own photo, size, drift and slow tumble. each one has a "home"
   near a letter and a weak spring back to it. the cursor nudges rocks away, they bump each other,
   and they drift home once it leaves.
   photos: assets/name/asteroids-chunky.webp (NASA, see assets/CREDITS.md) */
(() => {
  // ---- knobs to play with ----
  const BIG = 21, SMALL = 9;    // biggest and smallest rock in a letter (px)
  const GAP = 1.5;        // empty space kept between rocks (px)
  const MESSY = 1.3;      // how far rocks sit off the perfect letter (px)
  const DRIFT = 2.6;      // how far each rock floats (px)
  const STRAYS = 24;      // loose rocks that are not part of any letter
  const REACH = 62;       // how far from the cursor rocks feel it (px)
  const PUSH = 0.09;      // how hard they get nudged
  const SPRING = 0.0022;  // pull back home (bigger = comes back faster)
  const DRAG = 0.91;      // 1 = slides forever, 0.8 = thick

  const CELL = 128;       // the picture is a strip of rocks, 128px each
  const ROUND = [0.69, 0.77, 0.81, 0.85, 0.72, 0.71, 0.75, 0.67, 0.71, 0.93, 0.88, 0.89, 0.91, 0.9, 0.91];   // how much of its square each rock fills

  // letters as pen strokes, in a box 0..1 wide and 0..1 tall
  const arc = (cx, cy, rx, ry, a, b) => Array.from({ length: 25 }, (_, i) => {
    const t = (a + (b - a) * i / 24) * Math.PI / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
  const S = [[...arc(.5, .25, .47, .25, -48, -180), ...arc(.5, .25, .47, .25, 180, 90),
              ...arc(.5, .75, .47, .25, -90, 0), ...arc(.5, .75, .47, .25, 0, 132)]];
  const GLYPH = {
    J: [.8, [[[1, 0], [1, .68], ...arc(.5, .68, .5, .32, 0, 165)]]],
    O: [1.05, [arc(.5, .5, .5, .5, -90, 270)]],
    S: [.95, S],
    H: [.95, [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[.36, .5], [.64, .5]]]],
    U: [.95, [[[0, 0], [0, .62], ...arc(.5, .62, .5, .38, 180, 0), [1, 0]]]],
    A: [1.1, [[[0, 1], [.5, 0], [1, 1]], [[.38, .66], [.62, .66]]]],
    E: [.78, [[[1, 0], [0, 0], [0, 1], [1, 1]], [[.46, .5], [.86, .5]]]],
    T: [.95, [[[0, 0], [1, 0]], [[.5, .25], [.5, 1]]]],
    I: [0, [[[0, 0], [0, 1]]]],
    M: [1.35, [[[0, 1], [0, 0], [.5, .62], [1, 0], [1, 1]]]],
  };

  const box = document.querySelector('.name-screen');
  if (!box || !box.querySelector('h1')) return;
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

  const PAD = 46;        // the canvas is bigger than the banner, so rocks can float past its edge
  let rocks = [], W = 0, H = 0, dpr = 1, raf = 0, seen = true, last = 0, turnNext = 0;
  const mouse = { x: -999, y: -999 };

  // draw one rock at its current angle, then the sunlight on top (always from the top left)
  function paint(k) {
    const n = k.pic.width, p = k.p;
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.globalCompositeOperation = 'source-over';
    p.clearRect(0, 0, n, n);
    const c = Math.cos(k.a), s = Math.sin(k.a), half = n / 2;
    p.setTransform(c * k.flip, s * k.flip, -s, c, half, half);
    p.drawImage(k.photo, -half, -half, n, n);
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.globalCompositeOperation = 'source-atop';     // only where there is rock
    p.fillStyle = k.sun; p.fillRect(0, 0, n, n);
  }

  let kind = 0;
  function rock(x, y, size, stray) {
    kind = (kind + 1 + Math.floor(rnd() * (ROUND.length - 2))) % ROUND.length;   // never the same one twice in a row
    const side = size / ROUND[kind], n = Math.ceil(side * dpr);
    const photo = document.createElement('canvas'), pic = document.createElement('canvas');
    photo.width = photo.height = pic.width = pic.height = n;
    const q = photo.getContext('2d'), p = pic.getContext('2d');
    q.imageSmoothingQuality = 'high';
    q.drawImage(strip, kind * CELL, 0, CELL, CELL, 0, 0, n, n);     // shrink the photo once
    const r = size / side * n / 2, h = n / 2, shade = stray ? .4 : mix(0, .16);   // some rocks are darker
    const sun = p.createRadialGradient(h - r * .5, h - r * .55, 0, h - r * .5, h - r * .55, r * 2);
    sun.addColorStop(0, `rgba(225,232,245,${.3 - shade * .6})`); sun.addColorStop(.35, `rgba(20,22,35,${shade})`);
    sun.addColorStop(.7, `rgba(0,0,10,${.45 + shade * .5})`); sun.addColorStop(1, 'rgba(0,0,10,.82)');
    // which way it floats: mostly up and down, each at its own pace
    const way = Math.PI / 2 + mix(-.7, .7), far = DRIFT * mix(.6, 1.1) * (stray ? 2 : 1);
    const k = { hx: x, hy: y, x, y, vx: 0, vy: 0, r: size / 2, side, photo, pic, p, sun, stray,
      dx: Math.cos(way) * far, dy: Math.sin(way) * far, pace: mix(.4, .8), start: rnd() * 6.3,
      a: rnd() * 6.3, flip: rnd() < .5 ? -1 : 1, turn: mix(.03, .13) * (rnd() < .5 ? -1 : 1), vs: 0,
      mass: .4 + (size / 18) ** 2 * .6 };
    paint(k); rocks.push(k);
  }

  function build() {
    const r = box.getBoundingClientRect();
    W = r.width + PAD * 2; H = r.height + PAD * 2;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.style.left = cv.style.top = -PAD - box.clientLeft + 'px';
    rocks = []; seed = 7;

    const text = 'JOSHUA ESTIME', wide = .56, gap = .47, space = .5;
    let units = -gap;
    for (const c of text) units += c === ' ' ? space : GLYPH[c][0] * wide + gap;
    const lh = Math.min(r.height - 14, (r.width - 40) / units), scale = lh / 74;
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
          return [ax + (bx - ax) * t, ay + (by - ay) * t];
        };
        const loop = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1;
        // walk along the stroke: pick a rock, leave a gap, pick the next one, until the stroke is full
        const sizes = [], spots = [0];
        for (let d = 0; ;) {
          // big and small take turns (roughly), so no letter ends up all pebbles
          sizes.push((rnd() < .6 ? mix((BIG + SMALL) / 2, BIG) : mix(SMALL, (BIG + SMALL) / 2)) * scale);
          if (sizes.length > 1) { d += (sizes.at(-1) + sizes.at(-2)) / 2 + GAP; spots.push(d); }
          if (d >= total - SMALL * scale * .6) break;
        }
        const fit = total / (loop ? spots.at(-1) : Math.max(spots.at(-1), 1));   // squeeze or stretch to land on the end
        for (let i = 0; i < sizes.length - (loop ? 1 : 0); i++) {
          const [px, py] = at(Math.min(spots[i] * fit, total));
          rock(px + mix(-MESSY, MESSY), py + mix(-MESSY, MESSY), sizes[i] * Math.min(fit, 1.1));
        }
      }
      x += w + gap * lh;
    }
    // settle: rocks that overlap move apart until there is a gap between every pair
    for (let n = 0; n < 60; n++) for (let i = 0; i < rocks.length; i++) for (let j = 0; j < i; j++) {
      const a = rocks[i], b = rocks[j], dx = a.hx - b.hx, dy = a.hy - b.hy, d = Math.hypot(dx, dy) || 1;
      const over = a.r + b.r + GAP - d;
      if (over > 0) { const m = over / d * .25; a.hx += dx * m; a.hy += dy * m; b.hx -= dx * m; b.hy -= dy * m; }
    }
    // strays: small ones wherever there is room, so the letters are part of a bigger field
    for (let tries = 0, n = 0; n < STRAYS && tries < 4000; tries++) {
      const size = mix(2.5, 6.5) * scale, sx = mix(PAD - 6, W - PAD + 6), sy = mix(PAD + 2, H - PAD - 2);
      if (rocks.every(k => Math.hypot(k.hx - sx, k.hy - sy) > k.r + size / 2 + (k.stray ? 22 : 8))) { rock(sx, sy, size, true); n++; }
    }
    for (const k of rocks) { k.x = k.hx; k.y = k.hy; }
    draw();
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    for (const k of rocks) g.drawImage(k.pic, k.x - k.side / 2, k.y - k.side / 2, k.side, k.side);
  }

  function step(dt, t) {
    for (const k of rocks) {
      const dx = k.x - mouse.x, dy = k.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      if (d < REACH) {
        const f = (1 - d / REACH) * PUSH / k.mass * dt;
        k.vx += dx / d * f; k.vy += dy / d * f;
        k.vs += dx / d * f * .02;                          // a nudge also makes it roll
      }
      // home itself slides slowly back and forth on a straight line: that is the floating
      const go = Math.sin(t * k.pace + k.start);
      k.vx = (k.vx + (k.hx + k.dx * go - k.x) * SPRING * dt) * DRAG ** dt;
      k.vy = (k.vy + (k.hy + k.dy * go - k.y) * SPRING * dt) * DRAG ** dt;
      k.vs *= .98 ** dt;
      k.a += (k.turn / 60 + k.vs) * dt;
    }
    // rocks are solid: when two touch they push off each other, the light one more
    for (let i = 0; i < rocks.length; i++) for (let j = 0; j < i; j++) {
      const a = rocks[i], b = rocks[j], dx = a.x - b.x, dy = a.y - b.y, min = a.r + b.r + .5;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 1;
      if (d >= min) continue;
      const f = (min - d) / d * .03 * dt, all = a.mass + b.mass;
      a.vx += dx * f * b.mass / all; a.vy += dy * f * b.mass / all;
      b.vx -= dx * f * a.mass / all; b.vy -= dy * f * a.mass / all;
    }
    for (const k of rocks) { k.x += k.vx * dt; k.y += k.vy * dt; }
    // they turn so slowly that repainting a dozen per frame is plenty
    for (let i = 0; i < 12; i++) paint(rocks[turnNext = (turnNext + 1) % rocks.length]);
  }

  function tick(now) {
    // dt = how many 60ths of a second passed, so it moves the same on a 120Hz screen
    const dt = Math.min((now - last) / 16.67, 2.5); last = now;
    step(dt, now / 1000); draw();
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
    build();
    new ResizeObserver(() => { if (Math.abs(box.getBoundingClientRect().width + PAD * 2 - W) > 1) build(); }).observe(box);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv);
    still.addEventListener('change', run);
  };
  strip.src = 'assets/name/asteroids-chunky.webp';
})();
