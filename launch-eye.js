// Him: the robot's one eye. A cage that turns by itself, and an orb inside that looks at things and blinks.
// One drawing, used everywhere he shows up. It only draws; whoever calls it decides where he looks and when he blinks.
//
//   launchEye.draw(g, x, y, r, { lookX, lookY, lid, pupil, spin, buzz, seed, scratch, alpha })
//
// x, y, r: his middle and his outer edge, on any 2D canvas, over any background
// lookX, lookY: -1 to 1, together no longer than 1    lid: 0 shut, 1 open    pupil: 1 is normal    spin: the cage's angle, keep adding to it
// buzz: 0 is fine, 1 is the worst: he breaks into squares along a big scratch and some of them drain away, but he is always still there
// seed: change it about every .05 seconds while he buzzes    scratch: any number, where the scratch runs. a new one for every glitch

window.launchEye = (() => {
  const WHT = '#e6eefb', BLU = '#a9c3ea', DIM = '#7f93b5', ER = 112, IRIS = 26, LID = 29, HALF = 126;      // he is drawn 112 big, then scaled
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a, b, x) => a + (b - a) * x;

  // the two wire shapes: an icosahedron (the orb the eye sits on) inside its twin, a dodecahedron (the cage around it)
  const F = (1 + Math.sqrt(5)) / 2, unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const ico = [], dod = [];
  for (const a of [-1, 1]) for (const b of [-F, F]) { ico.push([0, a, b], [a, b, 0], [b, 0, a]); dod.push([0, a / F, b], [a / F, b, 0], [b, 0, a / F]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) dod.push([a, b, c]);
  const wires = (pts, size) => {
    const p = pts.map(unit), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = [];
    const edge = Math.min(...p.slice(1).map(q => dist(p[0], q))) * 1.05;
    p.forEach((a, i) => p.slice(i + 1).forEach(b => dist(a, b) < edge && out.push([a.map(x => x * size), b.map(x => x * size)])));
    return out;
  };
  const CAGE = wires(dod, 84), BALL = 56;
  // the orb is turned so one of its corners points straight at you: the eye sits there and the wires run out from it
  const tip = Math.atan2(1, F), ORB = wires(ico.map(([x, y, z]) => [x, y * Math.cos(tip) - z * Math.sin(tip), y * Math.sin(tip) + z * Math.cos(tip)]), BALL);

  // his own hidden sheet: the drawing rubs parts out again, and that must not make holes in what is behind him
  const sheet = document.createElement('canvas'), g = sheet.getContext('2d');
  const sheet2 = document.createElement('canvas'), g2 = sheet2.getContext('2d');      // only for when he glitches
  function seg(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  // Two parts. The cage outside turns at its own pace and never reacts to you. The orb inside is the eye's body: it turns toward what it
  // looks at, with the eye fixed to its front, so the eye gets narrower to the side like a real one. Blinking closes the eye, not the orb.
  function paint({ lookX = 0, lookY = 0, lid: lid0 = 1, pupil = 1, spin = 0, t = performance.now() / 1000, here = 1, shutWide = 1 }) {
    const a = 1;
    // the small marks around it turn slowly, like a lens finding focus
    g.strokeStyle = DIM;
    for (let n = 0; n < 60; n++) {
      const q = n * Math.PI / 30 + spin * .35, big = n % 15 === 0;
      g.globalAlpha = here * (big ? .9 : .4); g.lineWidth = big ? 2.4 : 1.3;
      seg(Math.cos(q) * (ER - 7), Math.sin(q) * (ER - 7), Math.cos(q) * (ER - (big ? 19 : 13)), Math.sin(q) * (ER - (big ? 19 : 13)));
    }
    const off = Math.hypot(lookX, lookY), far = off < .002 ? 0 : Math.min(1, off);      // almost straight ahead counts as straight: a tiny lean makes the browser flash the glow
    const turn = far * .95, way = Math.atan2(lookY, lookX), ux = Math.cos(way), uy = Math.sin(way), c = Math.cos(turn), d = Math.sin(turn);
    const ox = ux * far * 9, oy = uy * far * 9;                             // it also leans a little that way
    const lines = (list, size, put, from, to, front) => list.forEach(([p, q]) => {
      const A = put(p), B = put(q), z = (A[2] + B[2]) / 2 / size;
      if (front !== undefined && front !== z > 0) return;
      const near = clamp(z * .55 + .5); g.globalAlpha = here * mix(from, to, near); g.lineWidth = mix(1, 2, near);
      seg(A[0], A[1], B[0], B[1]);
    });
    const cy = Math.cos(spin), sy = Math.sin(spin), ct = Math.cos(.35), st = Math.sin(.35);
    const cage = ([x, y, z]) => { const x1 = x * cy + z * sy, z1 = z * cy - x * sy; return [x1, y * ct - z1 * st, y * st + z1 * ct]; };
    const orb = ([x, y, z]) => { const a = x * ux + y * uy, b = y * ux - x * uy, a1 = a * c + z * d; return [ox + a1 * ux - b * uy, oy + a1 * uy + b * ux, z * c - a * d]; };
    // back of the cage, then the orb in front of it, then the front of the cage
    g.strokeStyle = BLU; lines(CAGE, 84, cage, .12, .5, false);
    g.globalAlpha = .75; g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(ox, oy, BALL - 3, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    const round = g.createRadialGradient(ox + ux * d * 40, oy + uy * d * 40, 0, ox, oy, BALL);
    round.addColorStop(0, 'rgba(110,145,200,.3)'); round.addColorStop(1, 'rgba(110,145,200,.04)');
    g.globalAlpha = here; g.fillStyle = round; g.beginPath(); g.arc(ox, oy, BALL - 2, 0, 7); g.fill();
    lines(ORB, BALL, orb, 0, 1);
    lines(CAGE, 84, cage, .12, .5, true);

    // the eye
    const lid = clamp(lid0), gap = Math.max(.01, lid) * LID;
    const px = ox + ux * d * 46, py = oy + uy * d * 46, r = 13 * pupil * (1 + .04 * Math.sin(t * 1.9)), R = Math.max(IRIS, r + 8);
    const disc = z => { g.beginPath(); g.ellipse(px, py, z * Math.cos(turn), z, way, 0, 7); };
    const clear = z => { g.globalAlpha = 1; g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; disc(z); g.fill(); g.globalCompositeOperation = 'source-over'; };
    // the lids lie on the orb too, so they tilt with the eye
    const lids = (w, h) => { const m = g.getTransform(); g.translate(px, py); g.rotate(way); g.scale(c, 1); g.rotate(-way); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.setTransform(m); };
    clear(R + 3);
    if (lid < .98) { g.globalAlpha = here * .34; g.fillStyle = BLU; disc(R + 1); g.fill(); g.globalAlpha = 1; g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; lids(Math.min(LID, R + 1), gap); g.fill(); g.globalCompositeOperation = 'source-over'; }
    g.save(); lids(Math.max(LID, R + 3), gap * Math.max(1, (R + 3) / LID)); g.clip();
    const shine = g.createRadialGradient(px, py, 0, px, py, R);
    shine.addColorStop(0, 'rgba(169,195,234,.5)'); shine.addColorStop(1, 'rgba(110,145,200,.08)');
    g.globalAlpha = a; g.fillStyle = shine; disc(R); g.fill();
    g.globalAlpha = a * .75; g.strokeStyle = BLU; g.lineWidth = 1.6; disc(R); g.stroke();
    clear(r);
    g.globalAlpha = a; g.strokeStyle = WHT; g.lineWidth = 2.8; disc(r); g.stroke();
    g.fillStyle = WHT; g.beginPath(); g.arc(px - r * .3, py - r * .34, 3.8, 0, 7); g.fill();
    g.restore();
    // the edge of the lids. shut, it is a line of light
    if (lid < .98) {
      const shut = 1 - clamp(lid / .25);
      g.globalAlpha = a * mix(.7 * clamp((1 - lid) * 6), 1, shut); g.strokeStyle = shut > 0 ? WHT : BLU; g.lineWidth = mix(1.8, 2.8, shut);
      lids((R + 1) * shutWide, gap); g.stroke();
    }
    g.globalAlpha = 1;
  }

  const rnd = (n, seed) => { const v = Math.sin(n * 91.7 + seed * 13.1) * 4375.5; return v - Math.floor(v); };

  function draw(to, x, y, r, look = {}) {
    const { buzz = 0, seed = 1, scratch = 1, alpha = 1 } = look, size = r / ER, m = to.getTransform();
    if (alpha <= 0) return;
    const sharp = Math.min(4, Math.ceil(Math.hypot(m.a, m.b) * size * 2) / 2), px = Math.round(HALF * 2 * sharp);
    if (sheet.width !== px) sheet.width = sheet.height = px;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.setTransform(sharp, 0, 0, sharp, px / 2, px / 2);
    paint(look);
    to.save(); to.translate(x, y); to.scale(size, size);
    if (buzz <= 0) { to.globalAlpha = alpha; to.drawImage(sheet, -HALF, -HALF, HALF * 2, HALF * 2); to.restore(); return; }
    // buzzing: one big scratch runs through him at a slant, and he breaks along it in squares. A square slides sideways in whole steps and is
    // never bent; some drain away and leave only their frame. Everything follows `scratch`, so he breaks and heals in place; `seed` makes it tremble
    const way = rnd(1, scratch) < .5 ? -1 : 1, mid = (rnd(2, scratch) < .5 ? -1 : 1) * mix(12, 30, rnd(3, scratch)), slant = mix(.2, .45, rnd(4, scratch)) * (rnd(5, scratch) < .5 ? -1 : 1);
    const moved = [], BIG = 28, STEP = 7;
    const cell = (u, v, z, n) => {
      const cu = u + z / 2, cv = v + z / 2, near = Math.exp(-(((cv - mid - cu * slant) / 30) ** 2)), eye = Math.hypot(cu, cv) < 40;
      const go = clamp(buzz * 1.5 - rnd(n + 300, scratch) * .5), shake = rnd(n, seed) < .08 * buzz ? STEP : 0;       // they don't all leave at once
      const off = way * (Math.round(go * near * mix(.35, 1, rnd(n + 400, scratch)) * (eye ? 14 : 42) / STEP) * STEP + shake * (near > .3));
      const lost = clamp((buzz * mix(.12, .62, near) - rnd(n + 500, scratch)) * 6) * (eye ? .25 : .9);
      if (off || lost) moved.push({ u, v, z, off, lost, frame: !eye && near > .25 && rnd(n + 600, scratch) < .5 });
    };
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const u = i * BIG - HALF, v = j * BIG - HALF, n = (j * 9 + i) * 4;
      if (rnd(n + 700, scratch) < .45) cell(u, v, BIG, n); else for (let q = 0; q < 4; q++) cell(u + q % 2 * 14, v + (q >> 1) * 14, 14, n + q);      // big and small squares
    }
    // put him together again on a second sheet: first everything that stayed, then the squares that slid, each one covering what it lands on
    if (sheet2.width !== px) sheet2.width = sheet2.height = px;
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalAlpha = 1; g2.clearRect(0, 0, px, px); g2.drawImage(sheet, 0, 0);
    const at = x => Math.round((x + HALF) * sharp);
    moved.forEach(({ u, v, z }) => g2.clearRect(at(u), at(v), at(u + z) - at(u), at(v + z) - at(v)));
    moved.forEach(({ u, v, z, off, lost }) => {
      const x = at(u), y = at(v), w = at(u + z) - x, h = at(v + z) - y, to = at(u + off);
      g2.clearRect(to, y, w, h); g2.globalAlpha = 1 - lost; g2.drawImage(sheet, x, y, w, h, to, y, w, h); g2.globalAlpha = 1;
    });
    to.globalAlpha = alpha; to.drawImage(sheet2, -HALF, -HALF, HALF * 2, HALF * 2);
    to.strokeStyle = BLU; to.lineWidth = 1.2;
    moved.forEach(({ u, v, z, off, frame }, n) => {
      if (!frame || Math.hypot(u + z / 2, v + z / 2) > ER) return;
      to.globalAlpha = alpha * buzz * mix(.25, .7, rnd(n + 120, seed)); to.strokeRect(u + off + 1, v + 1, z - 2, z - 2);
    });
    to.restore();
  }

  return { draw };
})();
