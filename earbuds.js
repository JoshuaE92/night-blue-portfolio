/* the iPod's earbuds, floating in space. the buds and the plug are cut out of real photos (see assets/CREDITS.md).
   the cable is a row of points. each point has a "home", and it works like the letters of the name (name.js):
   the cursor pushes points away, a weak spring pulls each one home, drag settles it.
   points near the plug have a stiff spring and points near the buds a weak one, so when you drag the iPod the buds trail behind. */
(() => {
  // ---- knobs to play with ----
  const BOB = 3.5;        // how far the buds float (px). the cable floats less and less toward the plug
  const SLOW = 11;        // seconds for one float (bigger = heavier)
  const REACH = 85;       // how close the cursor has to be to push the cable (px)
  const PUSH = 17;        // how far it gets pushed (px)
  const SPRING = 0.0022;  // how hard a bud pulls back home. same as the name
  const STIFF = 0.03;     // the same, right at the plug
  const DRAG = 0.91;      // 1 = never settles, 0.8 = thick
  const BUD = 74;         // how long a bud is on screen (px)
  const JACK = 0.83;      // where the headphone jack is along the top of the iPod (a real one has it on the right)

  // where the cable goes, starting at the jack: [px to the side, how far up (0 = the jack, 1 = the top)]
  const CORD = [[0, 0], [1, .1], [12, .22], [2, .35], [10, .47], [2, .56]];   // one cable, up to where it splits
  const LEFT = [[-14, .64], [-52, .67], [-92, .7]];                           // then one to each bud
  const RIGHT = [[4, .65], [-10, .73], [-8, .8]];

  const pod = document.getElementById('ipod-widget');
  if (!pod) return;
  const wide = matchMedia('(min-width: 1290px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'earbuds'; cv.setAttribute('aria-hidden', 'true');
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/ipod/earbud-${n}.webp`; });

  Promise.all(['front', 'back', 'plug'].map(load)).then(([front, back, plug]) => {
    document.body.append(cv);
    const all = [...CORD, ...LEFT, ...RIGHT], n = CORD.length;
    const depth = all.map((_, i) => (i < n ? i : i < n + LEFT.length ? i : i - LEFT.length) / (n + LEFT.length - 1));   // 0 = plug, 1 = bud
    const pts = all.map((_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, at: i * .7, k: STIFF * (1 - depth[i]) ** 2 + SPRING }));
    const cord = pts.slice(0, n), left = [cord[n - 1], ...pts.slice(n, n + LEFT.length)], right = [cord[n - 1], ...pts.slice(n + LEFT.length)];
    let spot = '', size = 0, ox = 0, oy = 0, dpr = 1, mouse = null, last = 0, t0 = 0, raf = 0;

    // find every point's home from where the iPod is now. only does work when the iPod moved or the window changed
    function settle(jump) {
      const now = [pod.offsetLeft, pod.offsetTop, pod.offsetWidth, innerWidth, devicePixelRatio].join();
      if (now === spot) return;
      const first = !spot || jump || size !== innerWidth; spot = now; size = innerWidth;   // first = jump there, don't drift
      cv.classList.toggle('front', !!pod.style.left);            // you moved the iPod: its cable comes along in front of the computer
      const jx = pod.offsetLeft + pod.offsetWidth * JACK, jy = pod.offsetTop + 3;
      const up = jy > 260;                                       // no room above: the cable hangs down beside the iPod
      const tall = up ? Math.min(jy - 8, 470) : 420, side = jx < 200 ? -1 : 1;
      pts.forEach((p, i) => {
        const [x, y] = all[i];
        p.hx = jx + x * side; p.hy = jy - y * tall;
        if (!up && i > 1) { p.hx = jx - side * (pod.offsetWidth * JACK + 34 - x * .5); p.hy = jy - 40 + (y - .2) * tall; }
        if (first) { p.x = p.hx; p.y = p.hy; }
      });
      const xs = pts.map(p => p.hx), ys = pts.map(p => p.hy), pad = 130;
      ox = Math.max(0, Math.min(...xs) - pad); oy = Math.max(0, Math.min(...ys) - pad); dpr = Math.min(devicePixelRatio, 2);
      // never past the edge of the page, or it would scroll sideways
      const w = Math.min(Math.max(...xs) + pad, document.documentElement.clientWidth) - ox, h = Math.max(...ys) + pad - oy;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.cssText = `left:${ox}px;top:${oy}px;width:${w}px;height:${h}px`;
    }

    function move(steps, turn) {
      pts.forEach((p, i) => {
        if (!i) { p.x = p.hx; p.y = p.hy; return; }              // the plug stays in the jack
        const bud = p === left.at(-1) || p === right.at(-1);
        const dx = p.x - (mouse ? mouse[0] + scrollX : -1e4), dy = p.y - (bud ? BUD / 2 : 0) - (mouse ? mouse[1] + scrollY : -1e4);   // a bud is felt at its middle
        const far = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - far / REACH) * PUSH * Math.min(1, depth[i] * 2.5);
        const tx = p.hx + dx / far * near + Math.sin(turn * .6 + p.at) * BOB * depth[i];
        const ty = p.hy + dy / far * near + Math.sin(turn + p.at) * BOB * depth[i];
        for (let s = 0; s < steps; s++) {
          p.vx = (p.vx + (tx - p.x) * p.k) * DRAG; p.vy = (p.vy + (ty - p.y) * p.k) * DRAG;
          p.x += p.vx; p.y += p.vy;
        }
      });
    }

    // one smooth line through the points (catmull-rom), drawn three times: dark edge, white rubber, a line of light
    function line(ps) {
      const path = new Path2D(); path.moveTo(ps[0].x, ps[0].y);
      for (let i = 0; i < ps.length - 1; i++) {
        const a = ps[i - 1] || ps[i], b = ps[i], d = ps[i + 1], e = ps[i + 2] || d;
        path.bezierCurveTo(b.x + (d.x - a.x) / 6, b.y + (d.y - a.y) / 6, d.x - (e.x - b.x) / 6, d.y - (e.y - b.y) / 6, d.x, d.y);
      }
      return path;
    }
    function cable(ps, w) {
      const path = line(ps);
      for (const [color, width, off] of [['#6d7178', w + 1, 0], ['#d9dadc', w, 0], ['#ffffff', w * .35, -w * .2]]) {
        c.save(); c.translate(off, off); c.strokeStyle = color; c.lineWidth = width; c.stroke(path); c.restore();
      }
    }
    function bud(img, ps) {
      const end = ps.at(-1), from = ps.at(-2), h = BUD, w = img.width / img.height * h;
      c.save(); c.translate(end.x, end.y); c.rotate(Math.atan2(end.x - from.x, from.y - end.y) * .8);
      c.drawImage(img, -w * (img === front ? .27 : .24), -h + 2, w, h); c.restore();
    }
    function draw() {
      c.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr);
      c.clearRect(ox, oy, cv.width, cv.height); c.lineCap = 'round'; c.imageSmoothingQuality = 'high';
      cable(left, 2); cable(right, 2); cable(cord, 2.8);
      const s = cord[n - 1], q = cord[n - 2], a = Math.atan2(s.y - q.y, s.x - q.x);       // the little white piece where it splits
      cable([{ x: s.x - Math.cos(a) * 7, y: s.y - Math.sin(a) * 7 }, { x: s.x + Math.cos(a) * 3, y: s.y + Math.sin(a) * 3 }], 5);
      bud(back, left); bud(front, right);
      const w = 15, h = plug.height / plug.width * w;
      c.drawImage(plug, cord[0].x - w / 2, cord[0].y - h + 5, w, h);
    }

    addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY]; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mouse = null; });

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (scrollY > oy + cv.height / dpr && spot) return;        // scrolled away: rest
      if (!t0) t0 = now;
      settle(false);
      move(Math.min(6, Math.max(1, Math.round((now - (last || now)) / 16.7))), (now - t0) / 1000 / SLOW * Math.PI * 2);
      last = now;
      draw();
    }
    function start() {
      cancelAnimationFrame(raf); cv.hidden = !wide.matches; spot = '';
      if (!wide.matches) return;
      settle(true);
      if (still.matches) draw(); else raf = requestAnimationFrame(frame);
    }
    wide.addEventListener('change', start); still.addEventListener('change', start);
    new ResizeObserver(() => { if (still.matches) start(); }).observe(document.body);
    start();
  });
})();
