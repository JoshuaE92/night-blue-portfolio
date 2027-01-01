// "See all": every skill in its own tied plastic bag, hung in rows like a goldfish market.
// The button under the glass brings the whole rack down over the tank; pick a bag, or go back to the tank.
// makeBags(T): T hands over the pictures, the list of creatures and what happens when you pick one.
window.makeBags = T => {
  const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const box = document.querySelector('.tankbox'), rack = $('rack'), sign = $('sign'), cv = $('hooks'), g = cv.getContext('2d'), all30 = $('see-all');
  // the three bag photos. each file = the bag on the left half, its shine on the right half (the shine goes over the fish).
  // knot: where it hangs (share of the width). water: middle x, middle y, width, height of the part with water
  const BAGS = [{ knot: .47, water: [.5, .76, .84, .25] }, { knot: .56, water: [.53, .7, .76, .27] }, { knot: .38, water: [.53, .74, .8, .27] }];
  const get = src => { const im = new Image(); im.src = `img/${src}.webp`; return im; }, tag = get('tag'), wire = get('wire');
  BAGS.forEach((b, i) => { b.im = get('bag-' + (i + 1)); });
  let open = false, px = 1, high = 0, rows = [], now = 0, last = -1, ready = false;

  const all = T.list.map((o, i) => {
    const b = document.createElement('button'), c = { o, b, bag: BAGS[[1, 2, 0][(i * 2 + (i / 7 | 0)) % 3]], mini: [], p: rnd(0, 6), turn: i % 2, push: 0 };
    b.setAttribute('aria-label', `${T.label(o.name)}, ${T.about(o)}`); b.onclick = e => { e.stopPropagation(); slide(false); T.go(o); };
    b.onpointerenter = b.onfocus = () => { c.push = 1; }; sign.append(b); return c;
  });
  const says = () => { all30.textContent = open ? 'Back to the tank' : `Click to see all ${all.length}`; }; says();

  function slide(to) {
    if (to === open) return; open = to; const inside = rack.contains(document.activeElement) || document.activeElement === $('back');
    rack.classList.toggle('open', open); rack.inert = !open; all30.setAttribute('aria-expanded', open); says(); $('feed').hidden = open; $('back').hidden = !open;
    if (open) { rack.scrollTop = 0; paint(now, true); $('back').focus({ preventScroll: true }); } else if (inside) all30.focus({ preventScroll: true });
  }
  all30.onclick = () => slide(!open); $('back').onclick = () => slide(false); rack.onclick = () => slide(false);

  // as many bags next to each other as gives the biggest bags, with every row in view
  function layout() {
    const W = box.clientWidth, H = box.clientHeight; if (!W) return;
    const pad = 8, top = 12, n0 = all.length; let best = null;
    for (let n = 4; n <= 12; n++) {
      const cw = (W - pad * 2) / n, r = Math.ceil(n0 / n); if (cw < 58) break;
      const bh = Math.min(cw * .99 / .54, (H - top - 6) / (1 + (r - 1) * .86)); if (!best || bh > best.bh + 2) best = { n, cw, r, bh };
    }
    const { n, cw, r } = best, bh = Math.max(best.bh, 88), step = r > 1 ? Math.max(bh * .86, Math.min(bh * 1.04, (H - top - 6 - bh) / (r - 1))) : bh;
    rows = [...Array(r)].map((_, i) => top + i * step); high = Math.max(H, Math.floor(rows[r - 1] + bh + 5)); rack.style.overflowY = high > H + 1 ? '' : 'hidden';
    all.forEach((c, i) => {
      const row = i / n | 0, left = Math.min(n, n0 - row * n), x = pad + (i % n + (n - left) / 2) * cw; c.at = [x + cw / 2, rows[row], bh, cw]; c.row = row;
      Object.assign(c.b.style, { left: x + 'px', top: rows[row] + 'px', width: cw + 'px', height: Math.min(bh, step) + 'px' });
    });
    px = Math.min(devicePixelRatio || 1, 2); sign.style.height = high + 'px';
    cv.width = Math.round(W * px); cv.height = Math.round(high * px);
    for (const b of BAGS) b.cut = null; paint(now, true);
  }

  // ---------- drawing ----------
  function mini(c, back) {                                        // a small copy of the photo, dressed like the big one. small = quick to paint
    if (c.mini[back]) return c.mini[back];
    const im = T.IMG[c.o.kind || c.o.name], s = Math.min(1, 200 / im.width), m = document.createElement('canvas'); m.width = Math.max(1, im.width * s); m.height = Math.max(1, im.height * s);
    const q = m.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, m.width, m.height);
    return c.mini[back] = T.plain || m.width < 9 ? m : dressFish(m, c.o.name, !!back);
  }
  function swim(q, c, t, x, y, w, h) {                            // x, y = middle of the water. there is no room to swim: it hovers, drifts a little and never turns round
    const kind = c.o.kind, still = kind === 'starfish' || kind === 'crab', back = !still && c.turn;
    const im = mini(c, back ? 1 : 0), ratio = im.height / im.width, L = Math.min(w * (kind ? .8 : .92), h * (kind ? 1.2 : 1.4) / ratio), H = L * ratio, n = 16, iw = im.width, ih = im.height, beat = t * 1.5 + c.p;   // one steady speed: a speed that changes, times a clock that keeps growing, makes the tail jump
    q.save(); q.translate(x + (still ? 0 : Math.sin(t * .35 + c.p) * w * .03), y + (still ? 0 : Math.sin(t * .6 + c.p * 2) * h * .03)); if (kind === 'starfish') q.rotate(c.p);
    if (back) q.scale(-1, 1);
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n;
      if (kind === 'seahorse' || kind === 'octopus') q.drawImage(im, 0, ih * i / n, iw, ih / n, -L / 2 + Math.sin(beat - u * 3) * L * .03 * u * u, -H / 2 + H * i / n, L, H / n + .5);
      else q.drawImage(im, iw * i / n, 0, iw / n, ih, -L / 2 + L * i / n, -H / 2 + (kind ? 0 : Math.sin(beat + u * 3) * (1 - u) ** 1.5 * L * .03), L / n + .5, H);
    }
    q.restore();
  }
  function cut(b, h) {                                            // bag and shine at the size they are drawn, so every frame is a plain copy
    if (b.cut?.h === h) return b.cut; const w = h * b.im.width / 2 / b.im.height, one = half => { const m = document.createElement('canvas'); m.width = Math.ceil(w * px); m.height = Math.ceil(h * px); const q = m.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(b.im, half * b.im.width / 2, 0, b.im.width / 2, b.im.height, 0, 0, m.width, m.height); return m; };
    return b.cut = { h, w, back: one(0), shine: one(1) };
  }
  function bag(q, b, c, t, x, y, h, lean, says, room) {         // x = middle of the bag, y = its top
    const { w, back, shine } = cut(b, h), [wx, wy, ww, wh] = b.water, left = x - w / 2;
    q.save(); q.translate(left + w * b.knot, y + h * .03); q.rotate(lean); q.translate(-w * b.knot, -h * .03);
    q.drawImage(back, 0, 0, w, h); swim(q, c, t, w * wx, h * wy, w * ww, h * wh);
    q.globalAlpha = .8; q.drawImage(shine, 0, 0, w, h); q.globalAlpha = 1;
    if (says) {
      let s = clamp(h * .1, 11, 14); q.font = `700 ${s}px Arial, Helvetica, sans-serif`; let tw = q.measureText(says).width; const most = room - 8; if (tw > most) { s *= most / tw; tw = most; q.font = `700 ${s}px Arial, Helvetica, sans-serif`; }
      const W = Math.max(tw + 8, w * .62), H = s * 1.55; q.translate(w * .5, h * .37); q.rotate(b.knot < .5 ? .03 : -.04);
      q.shadowColor = '#01081f99'; q.shadowBlur = 2 * px; q.shadowOffsetY = px; q.drawImage(tag, -W / 2, -H / 2, W, H); q.shadowColor = 'transparent';
      q.fillStyle = '#16203f'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(says, 0, s * .06);
    }
    q.restore();
  }
  function paint(t, force) {
    now = t; if (!open || !force && t - last < 1 / 32 && t >= last) return; const dt = clamp(t - last, 0, .1); last = t;
    if (!ready) { if (![tag, wire, ...BAGS.map(b => b.im)].every(i => i.complete && i.naturalWidth)) return; ready = true; }
    const calm = T.calm.matches, still = calm ? 0 : t;
    g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    for (let r = rows.length - 1; r >= 0; r--) {                  // from the lowest row up: the tails hang in front of the next rail
      const y = rows[r] + 3; g.shadowColor = '#010a26aa'; g.shadowBlur = 4 * px; g.shadowOffsetY = 2 * px; g.drawImage(wire, 0, y, cv.width / px, 6); g.shadowColor = 'transparent';
      for (const c of all) if (c.row === r) {
        c.push = Math.max(0, c.push - dt * .7); const [x, top, h, room] = c.at;
        bag(g, c.bag, c, still, x, top, h, calm ? 0 : Math.sin(t * .6 + c.p) * .006 + Math.sin(t * 3) * .04 * c.push ** 2, T.label(c.o.name), room);
      }
    }
  }
  rack.inert = true; layout(); new ResizeObserver(layout).observe(box);
  return { paint, slide, layout, get open() { return open; } };
};
