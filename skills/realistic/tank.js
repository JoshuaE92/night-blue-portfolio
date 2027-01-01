// Realistic tank: photo cutouts bent into swimming fish on one canvas.
(async () => {
  const $ = id => document.getElementById(id);
  const cv = $('tank'), ctx = cv.getContext('2d');
  const qs = new URLSearchParams(location.search);
  const calm = qs.has('calm') ? { matches: true } : matchMedia('(prefers-reduced-motion: reduce)');   // ?calm = test it
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });

  /* ---------- tilt: on a phone the water stays level when you turn the phone ----------
     the phone tells us where "up" is. on an iPhone you have to say yes first, and Safari only asks right after a tap (PLAY).
     we listen on the page around the aquarium: some iPhones never send these events into a frame.
     slosh.want = how steep gravity wants the water, slosh.a = how steep it is now, slosh.v = how fast that changes */
  const slosh = { a: 0, v: 0, want: 0 }, finger = matchMedia('(pointer: coarse)').matches;
  let outer = window; try { if (top.document) outer = top; } catch { /* someone else's page around us */ }
  function felt(e) {
    if (e.beta === null || e.gamma === null) return;
    const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
    const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b);     // "up", seen on the glass
    const sure = clamp((Math.hypot(x, y) - .2) / .35, 0, 1);   // phone flat on a table: no up or down on the glass, so the water calms down
    slosh.want = Math.tanh(Math.atan2(x, y) * 1.9) * .165 * sure;   // tanh = a small tilt counts fully, a big one only a bit more, so the tank never tips over
  }
  let asked = false;
  function askTilt() {
    if (asked || !finger || calm.matches) return; asked = true;
    const on = () => { outer.addEventListener('deviceorientation', felt); addEventListener('pagehide', () => outer.removeEventListener('deviceorientation', felt)); };
    const D = outer.DeviceOrientationEvent;
    if (D?.requestPermission) D.requestPermission().then(yes => { if (yes === 'granted') on(); }).catch(() => {}); else if (D) on();
  }
  /* the surface is a row of 57 columns. each one is pulled by the ones next to it, so a push travels along the glass, hits the
     side and comes back. tilting only pushes at the two walls: the rest of the water has to find out, like in a real tank */
  const N = 57, high = new Float32Array(N), fast = new Float32Array(N); let spare = 0;
  function wave(dt) {
    if (calm.matches || W > 900) return;
    const dx = W / (N - 1), pull = (620 / dx) ** 2, h = 1 / 240;
    for (spare = Math.min(spare + dt, .05); spare > h; spare -= h) {
      for (let i = 0; i < N; i++) {
        const l = i ? high[i - 1] : high[0] - slosh.want * dx, r = i < N - 1 ? high[i + 1] : high[N - 1] + slosh.want * dx;
        fast[i] += (pull * (l + r - 2 * high[i]) - 1.5 * fast[i]) * h;
      }
      let mean = 0; for (let i = 0; i < N; i++) { high[i] += fast[i] * h; mean += high[i] / N; }
      for (let i = 0; i < N; i++) high[i] = clamp(high[i] - mean, -50, 50);   // no water gets lost
    }
    let a = 0; for (let i = 0; i < N; i++) a += high[i] * (i - (N - 1) / 2); a *= 12 / (N * (N * N - 1)) / dx;   // the straight line that fits it best
    slosh.v += ((a - slosh.a) / Math.max(dt, .004) - slosh.v) * Math.min(1, dt * 8); slosh.a = a;
  }
  const push = (x, by) => { for (let i = 0; i < N; i++) fast[i] += by * Math.exp(-((((i / (N - 1)) * W - x) / 46) ** 2)); };
  function surface(x) {
    if (W > 900) return TOP + (calm.matches ? 0 : Math.sin(x * .03 + now * 1.6) * 1.3 + Math.sin(x * .011 - now) * 1.2);
    const p = clamp(x / W, 0, 1) * (N - 1), i = Math.min(N - 2, p | 0);
    return TOP + high[i] + (high[i + 1] - high[i]) * (p - i) + (calm.matches ? 0 : Math.sin(x * .021 + now * 1.5) * 1.1 + Math.sin(x * .047 - now * 2.1) * .6 + Math.sin(x * .009 - now * .8) * 1.2);
  }

  addEventListener('pointerdown', askTilt, { once: true });   // iOS tilt permission needs a tap

  // ---------- pictures ----------
  const imgCache = {};
  const load = src => imgCache[src] || (imgCache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => { console.error('missing picture', src); res(canvas(1, 1)); }; i.src = src; }));
  const label = n => window.LABEL?.[n] || n;                   // python -> Python
  const slug = n => n.replace(/\W+/g, '-');
  const names = ['plant-red', 'plant-green', 'plant-fern', 'plant-vallis', 'wood', 'rocks', 'shell', 'gravel', 'lift-rock'];
  const kinds = [...new Set(CRITTERS.map(c => c.kind))];
  const IMG = { paw: canvas(1, 1) };
  // Load paw in the background (465 KB, only needed if someone taps the glass or seashell)
  load('../paw.png').then(i => IMG.paw = i);
  const reveal = () => { document.documentElement.classList.add('ready'); if (self !== top) frameElement?.classList.add('ready'); };
  const revealFallback = setTimeout(reveal, 3500);
  await Promise.all([
    ...names.map(async n => IMG[n] = await load(`img/${n}.webp`)),
    ...FISH.map(async f => IMG[f.name] = await load(`img/${f.photo || slug(f.name)}.webp`)),
    ...kinds.map(async n => IMG[n] = await load(`img/${n}.webp`)),
    document.fonts.load('600 16px "Pixelify Sans"'),
  ]);

  // each fish wears its skill's colors and logo (dress.js). two copies, because a flipped photo would mirror the logo. ?plain = the original photos
  // dress only what is visible on frame 1 right away so the tank appears seamlessly, then dress the rest in the background (1 per frame) or on demand
  const PAIR = {}, dressed = new Set(), meta = new Map();
  for (const d of [...FISH, ...CRITTERS]) { const img = IMG[d.kind || d.name]; PAIR[d.name] = [img, img]; meta.set(d.name, d); }
  let fish = [], tiny = null;
  function dressOne(name, back) {
    if (qs.has('plain')) return;
    const key = name + ':' + back;
    if (dressed.has(key)) return;
    dressed.add(key);
    const d = meta.get(name); if (!d) return;
    const painted = dressFish(IMG[d.kind || name], name, !!back);
    PAIR[name][back] = painted;
    if (d.kind) tiny?.update(name, back, painted);
    else { const f = fish.find(o => o.name === name); if (f) { if (back) f.back = painted; else f.img = painted; } }
  }

  // ---------- world: 960 wide on a computer, 560 wide on a phone ----------
  let W = 960, H = 430, S = 1, dpr = 1, floor = 340, k = 1, scene = null, glass = null;
  let TOP = 30; const SIDE = 52;                                   // waterline, and how far in the back corners of the tank are
  const LEN = { 1: 104, 2: 138, 3: 186, 4: 256 };            // fish length by number of uses (4 or more = the biggest)
  const FAT = { language: 1, framework: 1.06, tool: 1.16 };   // loaches are thin, so give them some length
  const BACK = .3;                                             // depth: 1 = right behind the glass, BACK = far, smaller and bluer
  fish = FISH.map((d, i) => ({
    ...d, i, img: PAIR[d.name][0], back: PAIR[d.name][1], x: 0, y: 0, vx: 0, vy: 0, dir: i % 2 ? 1 : -1, face: i % 2 ? 1 : -1,
    z: BACK, front: false, at: 'off', free: false, age: rnd(0, 40), layAge: 0, pop: 0, phase: rnd(0, 6), pace: rnd(.8, 1.2), fed: rnd(.3, .6),
    tx: 0, ty: 0, wait: 0, fear: 0, tilt: 0, bite: 0, tagY: null,
  }));
  const len = f => LEN[Math.min(4, f.uses.length)] * FAT[f.type] * k * (.6 + .4 * f.z) * (1 + .22 * f.pop);
  const tall = f => len(f) * f.img.height / f.img.width;

  tiny = makeCritters({ get W() { return W; }, get H() { return H; }, get px() { return S * dpr; }, ctx, shadow: (...a) => shadow(...a), ensure: dressOne }, IMG, PAIR);

  function resize() {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const oldW = W, oldH = H;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = matchMedia('(max-width: 620px) and (orientation: portrait)').matches ? 560 : 960; /* same breakpoint as the css */ TOP = W < 900 ? 58 : 30; S = r.width / W; H = r.height / S; k = W < 900 ? .84 : clamp(H / 560, .74, 1.05);   /* a short tank gets smaller fish */ floor = H - 88;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    for (const f of fish) { f.x *= W / oldW; f.y *= H / oldH; aim(f); }
    buildScene(); buildGlass(); tiny.place(); seatCard();
  }

  // ---------- scenery ----------
  const tinted = (img, colour, amount) => { const c = canvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amount; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c; };
  const FAR = { red: tinted(IMG['plant-red'], '#1560c8', .5), green: tinted(IMG['plant-green'], '#1560c8', .5), vallis: tinted(IMG['plant-vallis'], '#1258b8', .35) };
  let plants = [];
  function buildScene() {
    const px = S * dpr; scene = canvas(W * px, H * px); const g = scene.getContext('2d'); g.scale(px, px);
    const w = g.createLinearGradient(0, 0, 0, H); w.addColorStop(0, '#35b2f6'); w.addColorStop(.3, '#0f80ee'); w.addColorStop(1, '#0a45b8');
    g.fillStyle = w; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * .5, 0, 10, W * .5, 0, W * .6); glow.addColorStop(0, '#a9ecff55'); glow.addColorStop(1, '#c9f3ff00');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // a box seen from the front: side walls run from the front corners to the back corners, gravel fills the floor between them
    const back = H - 122, shape = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    for (const s of [0, 1]) {
      g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); }
      const e = g.createLinearGradient(0, 0, SIDE, 0); e.addColorStop(0, '#0a3f9ecc'); e.addColorStop(1, '#052a78cc'); g.fillStyle = e; shape(g, [[0, 0], [SIDE, 0], [SIDE, back], [0, H - 20]]); g.fill();
      g.clip(); g.globalAlpha = .28; const pl = s ? IMG['plant-red'] : IMG['plant-green']; g.drawImage(pl, -SIDE * .9, H * .3, SIDE * 1.7, H * .6); g.restore();   // faint mirror image in the side glass
      g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } g.fillStyle = '#03184a88'; g.fillRect(SIDE - 2, 0, 3, back); g.fillStyle = '#c9f4ff66'; g.fillRect(SIDE + 1, 0, 1.5, back); g.restore();
    }
    const gr = IMG.gravel, gh = 132; g.save(); shape(g, [[SIDE, back], [W - SIDE, back], [W, H - 20], [W, H], [0, H], [0, H - 20]]); g.clip();
    g.drawImage(gr, (gr.width - W * 1.2) / 2, 0, W * 1.2, gr.height, 0, H - gh, W, gh);
    const sh = g.createLinearGradient(0, back, 0, back + 46); sh.addColorStop(0, '#0b3f9cdd'); sh.addColorStop(1, '#0b4fc000'); g.fillStyle = sh; g.fillRect(0, back, W, 46); g.restore();
    // [picture, centre x, foot y, height, layer (0 back, 1 middle, 2 front), sway]
    const n = W < 900, tall = Math.min(H * .74, 400);
    plants = [
      [FAR.vallis, W * .36, floor + 4, tall * .8, 0, 9], [FAR.green, W * (n ? .30 : .27), floor + 2, tall * .66, 0, 4], [FAR.red, W * (n ? .72 : .75), floor + 2, tall * .62, 0, 4], [FAR.vallis, W * .63, floor + 2, tall * .62, 0, 9],
      [IMG['plant-green'], W * .11, floor + 26, tall * .98, 1, 5], [IMG['plant-red'], W * .9, floor + 26, tall * .92, 1, 5], [IMG['plant-vallis'], W * (n ? .30 : .225), floor + 30, tall * .72, 1, 11],
      [IMG['plant-fern'], W * .07, H + 8, 92, 2, 3], [IMG['plant-vallis'], W * .975, H + 10, tall * .42, 2, 8],
    ].map(([img, x, y, h, layer, sway], i) => ({ img, x, y, h, w: h * img.width / img.height, layer, sway, p: i * 1.7 }));
  }
  // everything that sits in front of the fish: the air gap, the thick glass edges, the gravel pressed against the front pane, reflections
  function buildGlass() {
    const px = S * dpr; glass = canvas(W * px, H * px); const g = glass.getContext('2d'); g.scale(px, px);
    const grad = (x0, y0, x1, y1, ...stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    // gravel cut, seen side-on through the front pane
    g.drawImage(IMG.gravel, 100, IMG.gravel.height * .55, IMG.gravel.width - 200, IMG.gravel.height * .4, 0, H - 21, W, 21);
    g.fillStyle = grad(0, H - 21, 0, H, [0, '#2a1c1a55'], [1, '#120a18d0']); g.fillRect(0, H - 21, W, 21); g.fillStyle = '#fff6dc66'; g.fillRect(0, H - 22, W, 1.5);
    // air above the water, then the water's surface seen from just below: a strip narrowing toward the back
    if (W > 900) {                                             // on a phone the water moves, so there it is drawn every time: see air()
    g.fillStyle = grad(0, 0, 0, TOP, [0, '#e8f6ff'], [.12, '#8fb4dc'], [.4, '#3a5c98'], [1, '#22417e']); g.fillRect(0, 0, W, TOP);
    g.fillStyle = grad(0, TOP, 0, TOP + 17, [0, '#d9f7ffcc'], [1, '#7fd0f544']); g.beginPath(); g.moveTo(0, TOP); g.lineTo(W, TOP); g.lineTo(W - SIDE, TOP + 17); g.lineTo(SIDE, TOP + 17); g.fill();
    g.fillStyle = '#eafcff99'; g.fillRect(SIDE, TOP + 16, W - SIDE * 2, 1.5);
    }
    // light sliding across the front pane
    for (const [x, w, a] of [[.07, .10, .13], [.19, .025, .1], [.80, .07, .08]]) { g.fillStyle = grad(0, 0, 0, H, [0, `rgba(255,255,255,${a})`], [.75, `rgba(255,255,255,${a * .25})`], [1, 'rgba(255,255,255,0)']); g.beginPath(); g.moveTo(W * x, 0); g.lineTo(W * (x + w), 0); g.lineTo(W * (x + w) - H * .42, H); g.lineTo(W * x - H * .42, H); g.fill(); }
    // glass edges: dark seam, green-tinted thickness, bright rim
    for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } g.fillStyle = grad(0, 0, 13, 0, [0, '#e6fffb'], [.14, '#5fb8b0'], [.5, '#1d6a78'], [.8, '#0a2f4a'], [.84, '#d8fff8'], [1, '#d8fff800']); g.fillRect(0, 0, 13, H); g.fillStyle = grad(13, 0, 60, 0, [0, '#031a5066'], [1, '#031a5000']); g.fillRect(13, 0, 47, H); g.restore(); }
    g.fillStyle = grad(0, H - 6, 0, H, [0, '#bff5ec'], [.3, '#2f8790'], [1, '#0a2f4a']); g.fillRect(0, H - 6, W, 6);
  }
  /* looking up at the water from inside a tank it is a mirror: under the edge you see the tank again, upside down.
     so that strip is the real picture of the tank, flipped, cut in slices that follow the waves */
  const edge = (f, to) => { for (let x = to ? 0 : W; to ? x <= W : x >= 0; x += to ? 8 : -8) ctx.lineTo(x, f(x)); };
  function mirror() {                                          // painted before the fish, so they swim in front of it
    const step = 8, deep = 26;
    const k = scene.width / W;
    for (let x = 0; x < W; x += step) {
      const y = surface(x + step / 2), bend = (surface(x + step + 14) - surface(x - 14)) * 1.6;
      ctx.save(); ctx.translate(0, y); ctx.scale(1, -1);
      ctx.drawImage(scene, clamp(x + bend, 0, W - step) * k, (TOP + 24) * k, step * k, deep * 3.2 * k, x, -deep, step + .6, deep); ctx.restore();
    }
    // the mirror fades out going down
    ctx.fillStyle = '#8fd0ee'; for (let n = 0; n < 5; n++) { ctx.globalAlpha = .075; ctx.beginPath(); edge(surface, true); edge(x => surface(x) + deep * (1 - n * .19), false); ctx.fill(); } ctx.globalAlpha = 1;
  }
  function air() {
    const back = x => surface(x * .94 + W * .03) - 9;          // the same water at the far glass, a bit higher because it is further away
    // the surface seen from the front: a thin lit band between the near and the far edge
    ctx.beginPath(); edge(back, true); edge(surface, false); const lit = ctx.createLinearGradient(0, 0, W, 0); lit.addColorStop(0, '#5d9cc4'); lit.addColorStop(.35, '#b9e2f2'); lit.addColorStop(.6, '#7fb9d8'); lit.addColorStop(1, '#4a86b2'); ctx.fillStyle = lit; ctx.fill();
    // the air above it
    const sky = ctx.createLinearGradient(0, 0, 0, TOP + 40); sky.addColorStop(0, '#0d1c3c'); sky.addColorStop(.5, '#1d3a68'); sky.addColorStop(1, '#3a659a');
    ctx.fillStyle = sky; ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(0, 0); edge(back, true); ctx.fill();
    // light catches the slopes that face the lamp, not the whole line
    for (let x = 0; x < W; x += 8) { const s = (surface(x + 8) - surface(x)) / 8; ctx.globalAlpha = clamp(.38 + s * 3.2 + .22 * Math.sin(x * .031 + now * .9), .1, .95); ctx.strokeStyle = '#f2fcff'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(x, surface(x)); ctx.lineTo(x + 8.4, surface(x + 8.4)); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function plant(p, t) {                                       // same trick as the fish, but slices go up the stem
    const n = 22, ih = p.img.height, a = calm.matches ? 0 : p.sway;
    for (let i = 0; i < n; i++) {
      const up = 1 - (i + .5) / n, dx = (Math.sin(t * .8 + p.p + up * 2.2) * a - (W < 900 ? slosh.v * 22 + slosh.a * 30 : 0)) * up * up;
      ctx.drawImage(p.img, 0, ih * i / n, p.img.width, ih / n + 1, p.x - p.w / 2 + dx, p.y - p.h + p.h * i / n, p.w, p.h / n + .8);
    }
  }
  function shadow(x, y, rx, ry, a) { ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(20,14,40,${a})`); g.addColorStop(1, 'rgba(20,14,40,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore(); }

  // ---------- the fish ----------
  const buf = canvas(900, 800), bg = buf.getContext('2d', { willReadFrequently: false });
  // Bend: cut the photo into thin upright strips, slide each up/down on a wave that grows toward the
  // tail, and squeeze the tail strips a bit, because a real tail swings toward and away from you.
  function bend(f, L, px) {
    dressOne(f.name, f.face < 0 ? 1 : 0);
    const w = Math.max(8, Math.round(L * px)), h = Math.round(w * f.img.height / f.img.width), pad = Math.round(h * .12);
    const n = Math.min(60, Math.ceil(w / 4)), iw = f.img.width, ih = f.img.height;
    const speed = Math.hypot(f.vx, f.vy), amp = calm.matches ? .008 : .016 + clamp(speed / 160, 0, 1) * .026;
    bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'source-over'; bg.globalAlpha = 1; bg.clearRect(0, 0, w + 4, h + pad * 2 + 4);
    let x = w, ex = 0, ey = 0; const E = f.stare > 0 && fishEye(f.name);
    // build from the nose (right) back to the tail
    for (let i = n - 1; i >= 0; i--) {
      const u = (i + .5) / n, back = Math.pow(1 - u, 1.5), wave = Math.sin(f.phase + u * 4.6);
      const sw = w / n * (1 - back * .3 * (.5 + .5 * Math.sin(f.phase * 1 + u * 4.6 + 1.2)));
      x -= sw;
      bg.drawImage(f.face < 0 ? f.back : f.img, iw * i / n, 0, iw / n, ih, x, pad + wave * back * amp * w, sw + .7, h);
      if (E && !ex && u <= E[0]) { ex = x + sw / 2; ey = pad + wave * back * amp * w + E[1] * h; }
    }
    if (E && f.gaze) {                                          // paint a new pupil over the photo's, slid toward the mouse
      const s = f.face < 0 ? -1 : 1, R = E[2] * w, my = f.y + (E[1] - .5) * tall(f), mx = f.x + s * (E[0] - .5) * L, dx = (f.gaze[0] - mx) * s, dy = f.gaze[1] - my, d = Math.hypot(dx, dy) + 60, a = -f.tilt;
      const vx = (dx * Math.cos(a) - dy * Math.sin(a)) / d, vy = (dx * Math.sin(a) + dy * Math.cos(a)) / d;
      bg.globalAlpha = f.stare; const q = bg.createRadialGradient(ex, ey, R * .2, ex, ey, R * .82); q.addColorStop(0, '#ffb03a'); q.addColorStop(.75, '#e2551b'); q.addColorStop(1, '#5a1608'); bg.fillStyle = q; bg.beginPath(); bg.arc(ex, ey, R * .8, 0, 7); bg.fill();
      bg.fillStyle = '#080509'; bg.beginPath(); bg.arc(ex + vx * R * EYE_REACH, ey + vy * R * EYE_REACH, R * .4, 0, 7); bg.fill();
      bg.fillStyle = '#ffffffdd'; bg.beginPath(); bg.arc(ex + vx * R * EYE_REACH - R * .14, ey + vy * R * EYE_REACH - R * .16, R * .11, 0, 7); bg.fill(); bg.globalAlpha = 1;
    }
    const haze = (1 - Math.min(1, f.z + f.pop)) * .34, turn = 1 - Math.abs(f.face);
    if (haze > .01 || turn > .02) {                            // far fish pick up the water colour
      bg.globalCompositeOperation = 'source-atop'; bg.globalAlpha = haze; bg.fillStyle = '#1b74dd'; bg.fillRect(0, 0, w + 4, h + pad * 2 + 4);
      bg.globalAlpha = turn * .3; bg.fillStyle = '#052a66'; bg.fillRect(0, 0, w + 4, h + pad * 2 + 4); bg.globalAlpha = 1;
    }
    return { w, h: h + pad * 2 };
  }
  function drawFish(g, f, x, y, L, px) {
    const b = bend(f, L, px), s = f.face < 0 ? -1 : 1;
    g.save(); g.translate(x, y); g.scale(s * Math.max(.16, Math.abs(f.face)), 1); g.rotate(f.tilt * s * Math.sign(f.dir * s || 1));
    g.drawImage(buf, 0, 0, b.w, b.h, -L / 2, -b.h / px / 2, L, b.h / px); g.restore();
  }

  function aim(f) {                                            // pick somewhere new to swim to
    const mx = Math.max(len(f) / 2 + 22, f.z < .4 ? W * .27 : 0), my = tall(f) / 2 + TOP + 12, low = f.type === 'tool';
    const top = low ? H * .52 : my, bot = low ? H - tall(f) / 2 - 66 : H - my - 48;
    let best = -1;                                             // try a few spots, keep the emptiest one
    for (let n = 0; n < 9; n++) {
      const x = rnd(mx, W - mx), y = rnd(Math.min(top, bot), bot); let room = Math.min(1.1, Math.abs(x - f.x) / 160);
      for (const o of fish) if (o !== f && o.at === 'in') room = Math.min(room, Math.hypot((x - o.tx) / (len(f) + len(o)), (y - o.ty) / (tall(f) + tall(o))) * 1.8, Math.hypot((x - o.x) / (len(f) + len(o)), (y - o.y) / (tall(f) + tall(o))) * 2.2);
      if (W > 900 && x > W * .64 && y < H * .38) room *= .1;     // don't park behind the sticker
      if (room > best) { best = room; f.tx = x; f.ty = y; }
    }
    f.wait = rnd(5, 11);
  }
  function scatterStart() {
    const spots = W > 900 ? [[.50, .36], [.27, .24], [.80, .54], [.16, .56], [.40, .76], [.63, .22], [.62, .84], [.33, .9], [.66, .56], [.84, .85]]
      : [[.46, .40], [.28, .15], [.72, .25], [.18, .62], [.76, .55], [.24, .38], [.42, .78], [.70, .87], [.80, .37], [.26, .9]];
    spots.push(...(W > 900 ? [[.56, .70], [.30, .42], [.88, .33], [.13, .38], [.62, .22], [.42, .56], [.76, .70]] : [[.60, .66], [.20, .27], [.82, .13], [.52, .28], [.50, .56], [.80, .46], [.22, .5]]));
    cast().forEach((f, i) => { f.at = 'in'; f.front = i < crowd()[1]; f.z = f.front ? 1 : BACK; const m = len(f) / 2 + 16; f.x = clamp(spots[i % 17][0] * W, m, W - m); f.y = clamp(spots[i % 17][1] * H, tall(f) / 2 + 10, H - tall(f) / 2 - 24); aim(f); });
  }

  // ---------- taking turns: only a few fish are out at once. used more = stays longer ----------
  // at: 'in' = in the tank, 'go' = swimming off, 'off' = waiting its turn. free = may be past the edge of the glass
  const crowd = () => W < 900 ? [5, 3] : [7, 4];               // [fish out at once, how many of those are up front]
  const cast = () => { const mix = [...fish].sort(() => Math.random() - .5), big = mix.filter(f => f.uses.length > 2).sort((a, b) => b.uses.length - a.uses.length).slice(0, 3); return [...big, ...mix.filter(f => !big.includes(f))].slice(0, crowd()[0]); };
  const most = (list, score) => list.reduce((a, b) => !a || score(b) > score(a) ? b : a, null);
  let beat = 0, nextBeat = 7;
  function bring(f) {
    if (f.at === 'off') { const s = Math.random() < .5 ? -1 : 1; f.z = BACK; f.front = false; f.layAge = 0; f.x = s < 0 ? -len(f) / 2 - 8 : W + len(f) / 2 + 8; f.y = rnd(H * .3, H * .7); f.dir = f.face = -s; f.vx = -s * 60; f.vy = f.fear = f.tilt = 0; f.tagY = null; }
    f.at = 'in'; f.free = true; f.age = 0; aim(f);
    if (calm.matches) { f.x = W / 2; f.free = false; }
  }
  function takeTurns(dt) {
    for (const f of fish) { f.age += dt; f.layAge += dt; }
    if (picked || paw) return;
    const [max, up] = crowd(), here = () => fish.filter(f => f.at === 'in'), idle = f => f !== watcher;
    const layer = (f, front) => { if (f) { f.front = front; f.layAge = 0; } };
    const send = () => { const f = most(here().filter(idle), f => f.age / f.uses.length ** 1.6); if (f) { f.at = calm.matches ? 'off' : 'go'; f.free = true; f.age = 0; } };
    if (calm.matches) { if (here().length > max) send(); }     // reduced motion: nobody comes and goes, the sign still calls them
    else if ((nextBeat -= dt) < 0) {
      nextBeat = 7;
      if (beat++ % 2) layer(most(here().filter(f => f.front && idle(f)), f => f.layAge / f.uses.length), false);   // someone drops back
      else { if (here().length >= max) send(); while (here().length < max) bring(most(fish.filter(f => f.at === 'off'), f => f.age * f.uses.length ** .5)); }
    }
    const front = here().filter(f => f.front);
    if (front.length < up) layer(most(here().filter(f => !f.front), f => f.layAge), true);
    if (front.length > up) layer(most(front.filter(idle), f => f.layAge / f.uses.length), false);
  }

  // The last fish you clicked watches the mouse. While its card is open it stays put; once you click off, it drifts after you.
  const FOLLOW = 38;                                           // how fast it follows, in tank units a second (small fish go a bit quicker)
  const EYE_REACH = .2, EYE_SPEED = 1.8;                       // how far the pupil slides (share of the eye), and how quickly it catches up with the mouse
  let watcher = null, mouse = null;
  let held = null;                                            // the little one you clicked
  let picked = null, food = [], bubbles = [], paw = null, now = 0;
  const mouth = f => [f.x + f.dir * len(f) * .46, f.y + tall(f) * (f.type === 'language' ? .1 : -.02)];

  const chasing = f => f === watcher && f !== picked && mouse && !calm.matches;
  function step(dt) {
    wave(dt); now += dt; const slow = calm.matches ? .22 : 1; tiny.step(dt, now, held, calm.matches); takeTurns(dt);
    // food drifts down; each flake is meant for one fish so the big one can't eat everything
    for (const m of food) {
      if (m.y < H - m.rest) { m.y += m.v * dt; m.x += Math.sin(now * 2 + m.p) * 9 * dt; } else m.old += dt;
      const f = m.f, [mxx, myy] = mouth(f), reach = 14 + len(f) * .08;
      if (m.y > TOP && Math.hypot(m.x - mxx, m.y - myy) < reach) { m.gone = true; f.fed = Math.min(1, f.fed + .22); f.bite = .25; if (f === picked) fedBar(); }
    }
    food = food.filter(m => !m.gone && m.old < 8);

    const live = fish.filter(f => f.at !== 'off');
    for (const f of live) {
      f.z += ((f === picked || f.front ? 1 : BACK) - f.z) * Math.min(1, dt * (f === picked ? 4 : .7));
      const L = len(f), hh = tall(f) / 2, meal = f.fear <= 0 && f !== picked && food.filter(m => m.f === f && m.y > TOP).sort((a, b) => b.y - a.y)[0];
      f.fear = Math.max(0, f.fear - dt); f.bite = Math.max(0, f.bite - dt); f.wait -= dt; f.fed = Math.max(.08, f.fed - dt * .002);
      f.stare = clamp((f.stare || 0) + (f === watcher && mouse && f.fear <= 0 && !meal ? dt : -dt) * 4, 0, 1);
      if (f.stare && mouse) { const k = 1 - Math.exp(-dt * EYE_SPEED); f.gaze ||= [...mouse]; f.gaze[0] += (mouse[0] - f.gaze[0]) * k; f.gaze[1] += (mouse[1] - f.gaze[1]) * k; } else if (!f.stare) f.gaze = null;
      f.pop += ((f === picked ? 1 : 0) - f.pop) * Math.min(1, dt * 4);
      let tx = f.tx, ty = f.ty, top = 26 * f.pace * (f.uses.length > 3 ? .8 : 1);
      if (f === picked) { [tx, ty] = f.seat; top = 280; }
      else if (meal) { const d = Math.sign(meal.x - f.x) || 1; const side = Math.abs(meal.x - f.x) < L * .3 ? f.dir : d; if (side !== f.dir && Math.abs(f.face) > .95) f.dir = side; tx = meal.x - side * L * .46; ty = meal.y - (f.type === 'language' ? hh * .2 : 0); top = 175; }
      else if (f.fear > 0) top = 330;
      else if (f.at === 'go') { tx = f.x < W / 2 ? -L : W + L; ty = f.y; top = 62; }
      else if (f.free) top = 62;
      else if (chasing(f)) { const s = Math.sign(mouse[0] - f.x) || 1; tx = clamp(mouse[0] - s * (L / 2 + 30), L / 2 + 14, W - L / 2 - 14); ty = clamp(mouse[1], hh + TOP + 4, H - hh - 22); top = FOLLOW + 2200 / L; }   // stop just short, so it never sits under the cursor
      else if (f.wait < 0 || Math.hypot(tx - f.x, ty - f.y) < 20) aim(f);
      let dx = tx - f.x, dy = ty - f.y; const d = Math.hypot(dx, dy) || 1;
      if (f.fear > 0 && paw) { dx = f.x < paw.x ? -1 : 1; dy = (f.y - H * .5) / H; const q = Math.hypot(dx, dy); dx /= q; dy /= q; } else { dx /= d; dy /= d; }
      const chase = chasing(f) && !meal && f.fear <= 0, ease = (f === picked || meal || chase) ? Math.min(1, d / 45) : 1, glide = f === picked || meal || f.fear || chase ? 1 : .72 + .28 * Math.sin(now * .7 * f.pace + f.i * 2);
      let wx = dx * top * ease * glide, wy = dy * top * ease * glide * (chase ? 1 : .7);
      if (f !== picked) for (const o of live) if (o !== f && f.at === 'in' && (o === picked || Math.abs(o.z - f.z) < .4)) {   // personal space, only from fish at the same depth
        const ox = f.x - o.x, oy = f.y - o.y, rx = (L + len(o)) * .55, ry = (tall(f) + tall(o)) * .5 + 24, q = (ox / rx) ** 2 + (oy / ry) ** 2;
        if (q < 1) { const p = (1 - q) * (o === picked ? 330 : meal || chase ? 14 : 60); wx += Math.sign(ox || f.i - o.i) * p * .55; wy += Math.sign(oy || f.i - o.i) * p; }
      }
      const grip = Math.min(1, dt * (f.fear > 0 ? 9 : meal || f === picked ? 5 : 1.4));
      f.vx += (wx * slow - f.vx) * grip; f.vy += (wy * slow - f.vy) * grip;
      if (!calm.matches || f === picked || meal || Math.abs(f.vx) > 1) {
        const turnAt = f.fear > 0 ? 12 : 7;                    // only turn round when really going the other way
        if (chase) { if (Math.abs(mouse[0] - f.x) > 24) f.dir = Math.sign(mouse[0] - f.x); }   // a follower always faces the mouse
        else if (!meal && f.vx * f.dir < -turnAt * slow) f.dir = -f.dir;
      }
      const df = f.dir - f.face, rate = dt * (f.fear > 0 ? 9 : calm.matches ? 1.2 : 3.4);
      f.face = Math.abs(df) < rate ? f.dir : f.face + Math.sign(df) * rate;
      const hold = .25 + .75 * Math.abs(f.face);               // slow down in the middle of a turn
      if (W < 900 && f.at === 'in' && f !== picked) f.x -= slosh.v * 40 * dt;   // the water takes them along a bit
      f.x += f.vx * hold * dt; f.y += (f.vy + (calm.matches ? 0 : Math.sin(now * 1.3 + f.i * 1.9) * 3.5)) * dt;
      const mx = L / 2 + 14, past = f.x < -L / 2 - 6 || f.x > W + L / 2 + 6;
      if (f.at === 'go' && past) { f.at = 'off'; f.age = 0; f.tag = null; continue; }
      if (f.at === 'in' && f.x >= mx && f.x <= W - mx) f.free = false;
      f.x = f.free ? clamp(f.x, -L, W + L) : clamp(f.x, mx, W - mx); f.y = clamp(f.y, Math.min(hh + surface(f.x) + 4, H - hh - 22), H - hh - 22);
      const lean = clamp(f.vy / (Math.abs(f.vx) + 60), -.32, .32); f.tilt += (lean - f.tilt) * Math.min(1, dt * 4);
      f.phase += dt * (calm.matches ? .8 : 2.4 + Math.hypot(f.vx, f.vy) * .055) * (120 / (70 + L * .5));
    }

    if (!calm.matches && Math.random() < dt * 1.6) bubbles.push({ x: W * (W < 900 ? .62 : .585) + rnd(-4, 4), y: floor + 10, r: rnd(1.5, 4), p: rnd(0, 6) });
    for (const b of bubbles) { b.y -= (34 + b.r * 9) * dt; b.x += Math.sin(now * 4 + b.p) * 10 * dt; } bubbles = bubbles.filter(b => b.y > surface(b.x) + 2);
    if (paw) {
      paw.t += dt;
      if (!paw.hit && paw.t > .12) { paw.hit = true; pick(null); if (!calm.matches) tiny.scare(paw.x); for (const f of fish) f.fear = calm.matches ? 0 : rnd(1.5, 2.3); if (!calm.matches) for (let i = 0; i < 34; i++) bubbles.push({ x: paw.x + rnd(-70, 70), y: rnd(20, H * .7), r: rnd(1.5, 6), p: rnd(0, 6) }); }
      if (paw.t > 2.5) { paw = null; for (const f of fish) aim(f); }
    }
  }

  // ---------- drawing ----------
  function tags() {
    const size = Math.max(15, 13 / S), boxes = []; ctx.font = `600 ${size}px "Pixelify Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.fontVariantLigatures = 'none';
    for (const f of fish) f.tag = null;
    for (const f of fish.filter(f => f.at !== 'off' && (f.z > .6 || f === over)).sort((a, b) => a.y - b.y)) {   // only the front fish wear their names, the rest show theirs when you point at them
      ctx.globalAlpha = f === over ? 1 : clamp((f.z - .6) * 4, 0, 1);
      const w = ctx.measureText(label(f.name)).width + 8, x = clamp(f.x, w / 2 + 4, W - w / 2 - 4);
      let y = Math.min(f.y + tall(f) * (f.type === 'tool' ? .52 : .47) + size * .55, H - size * .7);
      const clash = v => v > H - size * .6 || boxes.some(b => Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - v) < size * 1.1);
      for (const n of [0, 1, -1, 2, -2, 3, -3, 4, -4]) if (!clash(y + n * size * .6)) { y += n * size * .6; break; }
      f.tagY = f.tagY == null || Math.abs(f.tagY - y) > 60 ? y : f.tagY + (y - f.tagY) * .35; if (clash(f.tagY)) f.tagY = y; y = f.tagY;
      boxes.push({ x, y, w }); f.tag = { x, y, w, h: size * 1.3 };
      ctx.lineWidth = size * .34; ctx.strokeStyle = '#071038'; ctx.strokeText(label(f.name), x, y); ctx.fillStyle = f === picked ? '#ffd23c' : '#fff'; ctx.fillText(label(f.name), x, y);
    }
    ctx.globalAlpha = 1; const s2 = Math.max(13, 12 / S); ctx.font = `500 ${s2}px "Pixelify Sans", sans-serif`;   // smaller names for the little ones
    for (const c of tiny.all) if (tiny.out(c) && (c.under || c === over || c === held)) {
      const w = ctx.measureText(label(c.name)).width + 6, x = clamp(c.x, w / 2 + 16, W - w / 2 - 16); let y = Math.min(c.y + tiny.h(c) / 2 + s2 * .5, H - s2 * .6);
      const clash = v => v > H - s2 * .5 || boxes.some(b => Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - v) < s2 * 1.15);
      for (const n of [0, -1, 1, -2, 2, -3, -4, -5]) if (!clash(y + n * s2 * .6)) { y += n * s2 * .6; break; }
      c.tagY = c.tagY == null || Math.abs(c.tagY - y) > 40 ? y : c.tagY + (y - c.tagY) * .35; if (clash(c.tagY)) c.tagY = y; y = c.tagY; boxes.push({ x, y, w });
      ctx.lineWidth = s2 * .34; ctx.strokeStyle = '#071038'; ctx.strokeText(label(c.name), x, y); ctx.fillStyle = c === held ? '#ffd23c' : '#d5ecff'; ctx.fillText(label(c.name), x, y);
    }
  }
  function drawPaw() {
    const img = IMG.paw, h = H * 1.02, w = h * img.width / img.height, t = paw.t; let out, a = 1, swipe = 0;
    if (calm.matches) { out = .3; a = clamp(Math.min(t, 2.5 - t) * 2, 0, 1); }
    else { out = t < .2 ? 1 - (1 - (1 - t / .2) ** 3) : t < 1.8 ? 0 : ((t - 1.8) / .7) ** 2; swipe = t > .2 && t < 1.9 ? Math.sin((t - .2) * 11) : 0; }
    ctx.save(); ctx.globalAlpha = a; ctx.translate(paw.x, -h * .16 - out * h); ctx.rotate(swipe * .13); ctx.drawImage(img, -w / 2, 0, w, h); ctx.restore();
  }
  function draw() {
    const px = S * dpr; ctx.setTransform(px, 0, 0, px, 0, 0); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(scene, 0, 0, W, H); if (W < 900) mirror();
    if (!calm.matches) {                                       // soft moving light from above
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const x = W * (i + .5) / 6 + Math.sin(now * .25 + i * 2) * 40, a = .035 + .03 * Math.sin(now * .6 + i * 1.7); const g = ctx.createLinearGradient(0, 0, 0, H * .8); g.addColorStop(0, `rgba(190,240,255,${a * 2})`); g.addColorStop(1, 'rgba(190,240,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 18, 0); ctx.lineTo(x + 26, 0); ctx.lineTo(x + 90, H * .8); ctx.lineTo(x - 80, H * .8); ctx.fill(); }
      ctx.restore();
    }
    const order = fish.filter(f => f.at !== 'off' && f !== picked && f.pop < .3).sort((a, b) => a.z - b.z), put = f => drawFish(ctx, f, f.x, f.y, len(f), px);
    for (const p of plants) if (p.layer === 0) plant(p, now);
    tiny.paint('back', now, calm.matches);
    for (const f of order) if (f.z < .4) put(f);
    const n = W < 900, ww = n ? 400 : 520, wh = ww * IMG.wood.height / IMG.wood.width, rk = IMG.rocks, rw = n ? 130 : 170;
    for (const p of plants) if (p.layer === 1) { shadow(p.x, p.y - 2, p.w * .42, 13, .5); plant(p, now); }
    shadow(W * .52, floor + 36, ww * .52, 24, .6); ctx.drawImage(rk, W * .68, floor + 40 - rw * rk.height / rk.width, rw, rw * rk.height / rk.width);
    ctx.drawImage(IMG.wood, W * .51 - ww / 2, floor + 44 - wh, ww, wh);
    shadow(W * .36, H - 21, 46, 9, .5); ctx.drawImage(IMG.shell, W * .36 - 38, H - 62, 76, 76 * IMG.shell.height / IMG.shell.width);
    tiny.paint('floor', now, calm.matches);
    for (const f of order) if (f.type === 'tool') shadow(f.x, Math.max(floor + 30, Math.min(H - 10, f.y + 60)), len(f) * .4, 8, .3 * clamp(1 - (floor - f.y) / 160, 0, 1));
    for (const f of order) if (f.z >= .4) put(f);
    for (const p of plants) if (p.layer === 2) plant(p, now);
    for (const m of food) { ctx.globalAlpha = clamp(8 - m.old, 0, 1); ctx.fillStyle = m.c; ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.p + now); ctx.fillRect(-m.r, -m.r * .6, m.r * 2, m.r * 1.2); ctx.restore(); ctx.globalAlpha = 1; }
    for (const b of bubbles) { const g = ctx.createRadialGradient(b.x - b.r * .3, b.y - b.r * .3, 0, b.x, b.y, b.r); g.addColorStop(0, '#ffffffcc'); g.addColorStop(.35, '#d8f4ff33'); g.addColorStop(.85, '#d8f4ff55'); g.addColorStop(1, '#ffffffbb'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
    tiny.paint('walk', now, calm.matches);
    if (picked) { ctx.fillStyle = `rgba(3,8,44,${.42 * picked.pop})`; ctx.fillRect(0, 0, W, H); }   // dim the rest while a card is open
    for (const f of fish) if (f.at !== 'off' && (f === picked || f.pop >= .3)) put(f);
    tiny.paint('near', now, calm.matches);
    if (W < 900) air();
    ctx.drawImage(glass, 0, 0, W, H);
    if (W > 900) { ctx.beginPath(); for (let x = 12; x <= W - 12; x += 12) ctx.lineTo(x, surface(x)); ctx.lineWidth = 2.6; ctx.strokeStyle = '#f4fdff'; ctx.stroke(); }
    if (paw) drawPaw();
    if (!picked) tags();
  }

  // ---------- panel ----------
  const card = $('card');
  const fedBar = () => { const b = card.querySelector('i'); if (b) b.style.width = picked.fed * 100 + '%'; };
  // Park the fish and its card side by side in the middle of the tank (stacked on a phone).
  function seatCard() {
    if (!picked) return;
    const f = picked, cw = card.offsetWidth / S, ch = card.offsetHeight / S, L = len({ ...f, pop: 1, z: 1 }), T = L * f.img.height / f.img.width, gap = 18; let x, y;
    if (W < 900) { const y0 = Math.max(TOP + 14, (H - T - gap - ch) / 2); f.seat = [W / 2, y0 + T / 2]; x = (W - cw) / 2; y = y0 + T + gap; }
    else { const s = f.side, x0 = (W - L - gap - cw) / 2; y = clamp(H * .5 - ch / 2, TOP + 6, H - ch - 10); f.seat = [s > 0 ? x0 + L / 2 : W - x0 - L / 2, clamp(H * .5, T / 2 + TOP + 6, H - T / 2 - 24)]; x = s > 0 ? x0 + L + gap : x0; }
    card.style.left = x * S + 'px'; card.style.top = Math.max(0, Math.min(y, H - ch - 8)) * S + 'px';
  }
  const pop = () => { card.style.animation = 'none'; card.offsetWidth; card.style.animation = ''; };
  function poke(c) { pick(null); held = c; tiny.show(c); }     // a little one just comes closer and shows its name, no card
  let calling = 0;                                            // timer: the ones under the rock need a moment to come out
  function pick(f) {
    held = null; clearTimeout(calling);
    if (picked && picked !== f) aim(picked);
    if (f) { if (watcher && watcher !== f) aim(watcher); watcher = f; }
    if (f && f.at !== 'in') bring(f);
    picked = f; card.hidden = !f; card.textContent = ''; if (!f) return;
    const add = (tag, text, to = card) => { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; };
    add('h2', label(f.name)); add('p', `${f.type} · used in ${f.uses.length} place${f.uses.length > 1 ? 's' : ''}`);
    add('p', 'spotted in').className = 'lead'; const ul = add('ul', ''); for (const u of f.uses) add('li', u, ul);
    const fed = add('div', 'fed'); fed.id = 'fed'; add('i', '', add('span', '', fed));
    f.side = f.x < W / 2 ? 1 : -1; pop(); seatCard(); fedBar();
  }
  function feed() {
    const colours = ['#c2452d', '#e08a2e', '#6d9a35', '#d8b04a'], x0 = W / 2;
    fish.filter(f => f.at === 'in').forEach(f => { for (let i = 0; i < 2; i++) food.push({ f, x: clamp(f.x * .75 + x0 * .25 + rnd(-110, 110), 40, W - 40), y: rnd(-70, -4), v: rnd(26, 40), r: rnd(2.6, 4), p: rnd(0, 6), c: colours[Math.random() * 4 | 0], old: 0, rest: rnd(34, 84) }); });
  }
  const strike = x => { if (!paw) paw = { x: clamp(x, W * .16, W * .84), t: 0 }; };

  // The seashell calls the cat: one click on it brings the paw in.
  const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const onShell = (x, y) => { const h = 76 * IMG.shell.height / IMG.shell.width; return Math.hypot((x - W * .36) / 42, (y - (H - 62 + h / 2)) / (h / 2 + 5)) < 1; };
  function fishAt(x, y) {
    const near = f => Math.min(((x - f.x) / (len(f) * .5)) ** 2 + ((y - f.y) / (tall(f) * .5)) ** 2, f.tag && Math.abs(x - f.tag.x) < f.tag.w / 2 && Math.abs(y - f.tag.y) < f.tag.h / 2 ? .2 : 9);
    return fish.filter(f => f.at !== 'off' && near(f) < 1.1).sort((a, b) => (b === picked) - (a === picked) || b.front - a.front || near(a) - near(b))[0];
  }
  let over = null;                                            // what the mouse is pointing at
  const tinyAt = (x, y, f) => { const c = tiny.at(x, y); return c && (c.under || c === held || !f) ? c : null; };   // fish swim in front of the little ones
  cv.addEventListener('pointerdown', e => {
    if (bags.open) return bags.slide(false);                   // the bags are out: a tap only puts them away
    const [x, y] = mouse = spot(e), f = fishAt(x, y);
    if (picked) return pick(f && f !== picked ? f : null);     // a card is open: another fish switches, anything else closes it
    if (onShell(x, y)) return strike(x);
    const c = tinyAt(x, y, f);
    if (held) return c && c !== held ? poke(c) : pick(null);
    if (c) return poke(c);
    if (!f && tiny.onRock(x, y)) return tiny.lift();
    if (f && f === watcher) { watcher = null; aim(f); return; } // clicking your follower lets it go
    pick(f || null);
  });
  let was = null;                                              // a finger across the glass pushes the water too, also without the tilt
  addEventListener('pointermove', e => { mouse = spot(e); if (e.pointerType === 'touch' && W < 900) { if (was !== null) { const by = clamp((mouse[0] - was) * 5, -130, 130); push(mouse[0] + Math.sign(by) * 40, -Math.abs(by)); push(mouse[0] - Math.sign(by) * 40, Math.abs(by) * .8); } was = mouse[0]; } });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { was = null; });
  document.documentElement.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mouse = null; if (watcher) aim(watcher); } });
  cv.addEventListener('pointermove', e => { const [x, y] = spot(e), f = fishAt(x, y); over = tiny.over = tinyAt(x, y, f) || f || null; cv.style.cursor = over || onShell(x, y) || tiny.onRock(x, y) ? 'pointer' : 'default'; });
  cv.addEventListener('pointerleave', () => { over = tiny.over = null; });
  addEventListener('keydown', e => { if (e.key === 'Escape') bags.open ? bags.slide(false) : pick(null); });
  // The sticker on the glass does exactly what it warns you about.
  const sticker = $('sticker');
  sticker.onclick = () => {
    const a = sticker.getBoundingClientRect(), r = cv.getBoundingClientRect(); strike(((a.left + a.right) / 2 - r.left) / r.width * W);
    sticker.classList.remove('tapped'); sticker.offsetWidth; sticker.classList.add('tapped');
  };
  $('feed').onclick = feed;
  // See all: every skill in its own plastic bag (bags.js). A click on a bag calls that fish to the front of the tank.
  const bags = makeBags({
    IMG, label, calm, plain: qs.has('plain'), list: [...[...fish].sort((a, b) => b.uses.length - a.uses.length), ...tiny.all],
    about: o => o.kind || `fish, ${o.uses.length} use${o.uses.length > 1 ? 's' : ''}`,
    go(o) { if (!o.kind) return pick(o); pick(null); if (!o.under || tiny.rock.open) return poke(o); tiny.lift(); calling = setTimeout(() => poke(o), 1800); },
  });
  { const b = document.createElement('button'); b.textContent = 'lift the rock'; b.onclick = () => tiny.lift(); $('list').append(b); }
  { const b = document.createElement('button'); b.textContent = 'poke the seashell'; b.onclick = () => strike(W * .36); $('list').append(b); }

  resize(); scatterStart(); bags.layout(); pick(null);
  // Dress only the visible starters before frame 1 so the reveal is instant and complete
  for (const f of fish) if (f.at === 'in') dressOne(f.name, f.face < 0 ? 1 : 0);
  for (const c of tiny.all) if (c.on) dressOne(c.name, c.kind !== 'crab' && c.face < 0 ? 1 : 0);
  draw();
  clearTimeout(revealFallback);
  requestAnimationFrame(reveal);
  // Dress the remaining off-screen fish and reverse sides 1 per frame in the background
  const rest = [];
  for (const d of [...FISH, ...CRITTERS]) for (const back of [0, 1]) if (!dressed.has(d.name + ':' + back)) rest.push([d.name, back]);
  (function warm() {
    while (rest.length) { const [n, b] = rest.shift(); if (!dressed.has(n + ':' + b)) { dressOne(n, b); break; } }
    if (rest.length) requestAnimationFrame(warm);
  })();
  new ResizeObserver(resize).observe(cv);
  if (qs.has('paw')) setTimeout(() => strike(W / 2), 1000);

  let last = performance.now();
  const loop = t => { const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; step(dt); draw(); bags.paint(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  window.TANK = { tiny, bags, poke, get watcher() { return watcher?.name; }, fish, step, draw, feed, pick, strike, get W() { return W; }, get H() { return H; }, run(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); draw(); } };
})();
