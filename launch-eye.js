// Him: the robot's one eye. A cage that turns by itself, and an orb inside that looks at things and blinks.
// One drawing, used everywhere he shows up. It only draws; whoever calls it decides where he looks and when he blinks.
//
//   launchEye.draw(g, x, y, r, { lookX, lookY, lid, pupil, spin, buzz, seed, scratch, alpha })
//
// x, y, r: his middle and his outer edge, on any 2D canvas, over any background
// lookX, lookY: -1 to 1, together no longer than 1    lid: 0 shut, 1 open    pupil: 1 is normal    spin: the cage's angle, keep adding to it
// buzz: 0 is fine, 1 is the worst: a big scratch pulls him sideways and some of him drains away, but he is always still there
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
    const far = Math.min(1, Math.hypot(lookX, lookY)), turn = far * .95, way = Math.atan2(lookY, lookX), ux = Math.cos(way), uy = Math.sin(way), c = Math.cos(turn), d = Math.sin(turn);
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
    const { buzz = 0, seed = 1, scratch = 1, alpha = 1 } = look, tilt = buzz > 0 ? mix(-.3, -.12, rnd(6, scratch)) : 0, size = r / ER, m = to.getTransform();
    if (alpha <= 0) return;
    const sharp = Math.min(4, Math.ceil(Math.hypot(m.a, m.b) * size * 2) / 2), px = Math.round(HALF * 2 * sharp);
    if (sheet.width !== px) sheet.width = sheet.height = px;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.setTransform(sharp, 0, 0, sharp, px / 2, px / 2);
    g.rotate(-tilt);                                                        // the scratch runs at a slant: he is drawn turned, then turned back
    paint(look); g.rotate(tilt);
    to.save(); to.translate(x, y); to.scale(size, size);
    if (buzz <= 0) { to.globalAlpha = alpha; to.drawImage(sheet, -HALF, -HALF, HALF * 2, HALF * 2); to.restore(); return; }
    // buzzing: one big scratch runs through him and pulls him sideways. Every row is stretched, not cut loose: the side away from the pull
    // stays where it is, so all his lines still meet. Everything here follows `scratch`, so it grows and heals in place; `seed` only makes it tremble
    const way = rnd(1, scratch) < .5 ? -1 : 1, mid = (rnd(2, scratch) < .5 ? -1 : 1) * mix(16, 34, rnd(3, scratch)), pull = buzz * (62 + (rnd(4, seed) - .5) * 14);
    const near = v => Math.exp(-Math.abs(v - mid) / 24), STEP = 3;
    // parts of him drain away in small blocks, first along the scratch, and fill back in the same order. the eye itself keeps its light
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (let v = -HALF, n = 0; v < HALF; v += STEP * 2) for (let u = -HALF; u < HALF; u += 14, n++) {
      const lost = clamp((buzz * mix(.3, .8, near(v)) - rnd(n + 200, scratch)) * 5) * (Math.hypot(u + 7, v) < 40 ? .3 : .88);
      if (lost > 0) { g.globalAlpha = lost; g.fillRect(u, v, 14, STEP * 2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    to.rotate(tilt);
    for (let v = -HALF, n = 0; v < HALF; v += STEP, n++) {
      const k = near(v), far = Math.round(pull * k / 3) * 3 + (rnd(n, seed) < .12 ? 5 * buzz : 0), row = [0, (v + HALF) * sharp, px, STEP * sharp];
      const put = d => to.drawImage(sheet, ...row, way > 0 ? -HALF : -HALF - d, v, HALF * 2 + d, STEP);
      to.globalAlpha = alpha * .3 * buzz * k; put(far * 1.5);                       // a faint trail, pulled further
      to.globalAlpha = alpha * mix(1, .88, buzz); put(far);
    }
    // the scratch: a thin line of light, brightest in the middle, and a few loose bits of him on the side he is pulled to
    const shine = to.createLinearGradient(-130, 0, 130, 0);
    [[0, 0], [.5, .8], [1, 0]].forEach(([at, v]) => shine.addColorStop(at, `rgba(169,195,234,${v})`));
    to.globalAlpha = alpha * buzz * mix(.6, 1, rnd(5, seed)); to.fillStyle = shine; to.fillRect(-130 * buzz + way * 20, mid - .8, 260 * buzz, 1.6);
    to.fillStyle = BLU;
    for (let n = 0; n < 8; n++) {
      to.globalAlpha = alpha * buzz * mix(.2, .6, rnd(n + 120, seed));
      to.fillRect(way * (70 + buzz * (10 + rnd(n + 140, scratch) * 62)), mid + (rnd(n + 160, scratch) - .5) * 52, 3 + rnd(n + 180, scratch) * 11, 2);
    }
    to.restore();
  }

  return { draw };
})();
