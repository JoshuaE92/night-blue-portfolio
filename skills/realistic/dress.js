// Dress a fish photo as its skill: keep the photo's light and scales, swap in the skill's colors and logo.
(() => {
  // where things are on each photo, as fractions of its size: body [x, y, rx, ry, tilt], eye [x, y, r], logo [x, y, size]
  const BIG = { body: [.6, .5, .42, .46, 0], eye: [.885, .49, .055], logo: [.5, .5, .42] };
  const DISCUS = { body: [.62, .5, .38, .43, 0], eye: [.93, .6, .05], logo: [.5, .45, .36] };
  const BETTA = { body: [.7, .33, .33, .13, -.2], eye: [.945, .26, .025], logo: [.215, .55, .36] };
  const LOACH = { body: [.6, .45, .42, .5, -.1], eye: [.86, .31, .03], logo: [.53, .5, .2] };
  const SKILL = {
    python: { on: BIG, body: '#3f7fb8', fin: '#ffd43b' }, typescript: { on: DISCUS, body: '#3178c6', fin: '#a9cdf2' }, swift: { on: DISCUS, body: '#f05138', fin: '#ffae4a' },
    react: { on: BETTA, body: '#61dafb', fin: '#1d2430' }, fastapi: { on: BETTA, body: '#3fd6c0', fin: '#009485' }, 'next.js': { on: BETTA, body: '#d8d8de', fin: '#17171a' }, 'three.js': { on: { ...BETTA, logo: [.225, .52, .32] }, body: '#3a3a40', fin: '#f4f4f4' },
    postgresql: { on: LOACH, body: '#336791', fin: '#7fb0d8' }, mongodb: { on: LOACH, body: '#0b4a36', fin: '#22c55e' }, sqlalchemy: { on: { ...LOACH, logo: [.52, .5, .34] }, body: '#c8280d', fin: '#f2a08c' },
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const px = g => g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;

  window.fishEye = name => SKILL[name]?.on.eye;
  window.dressFish = (img, name, back) => {
    const s = SKILL[name]; if (!s) return img;
    const w = img.width, h = img.height, { body, eye, logo } = s.on;
    const photo = canvas(w, h); photo.drawImage(img, 0, 0);
    // a tiny copy stretched back up = the average light around each pixel. dividing by it removes the fish's own pattern but keeps the scales
    const tiny = canvas(Math.round(w / 22), Math.round(h / 22)); tiny.imageSmoothingQuality = 'high'; tiny.drawImage(img, 0, 0, tiny.canvas.width, tiny.canvas.height);
    const soft = canvas(w, h); soft.imageSmoothingQuality = 'high'; soft.drawImage(tiny.canvas, 0, 0, w, h);
    // the new colors: fins, then a soft-edged body
    const map = canvas(w, h); map.fillStyle = s.fin; map.fillRect(0, 0, w, h);
    map.save(); map.translate(body[0] * w, body[1] * h); map.rotate(body[4]); map.scale(body[2] * w, body[3] * h);
    const r = map.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, s.body); r.addColorStop(.84, s.body); r.addColorStop(1, s.body + '00');
    map.fillStyle = r; map.beginPath(); map.arc(0, 0, 1, 0, 7); map.fill(); map.restore();
    const mark = canvas(w, h); drawLogo(mark, name, logo[0] * w, logo[1] * h, logo[2] * w, back); map.drawImage(mark.canvas, 0, 0);

    const out = photo.getImageData(0, 0, w, h), p = out.data, a = px(soft), m = px(map), k = px(mark);
    const light = (d, i) => (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const x = i / 4 % w, y = i / 4 / w | 0, inLogo = k[i + 3] / 255, all = light(a, i);
      const e = Math.hypot(x - eye[0] * w, y - eye[1] * h) / (eye[2] * w), keep = Math.min(1, Math.max(0, (1.25 - e) * 4));   // leave the real eye alone
      const tone = 1 + (Math.min(1.9, light(p, i) / (all + .05)) - 1) * (inLogo ? .4 : .95) + (all - .45) * (inLogo ? .15 : .45);
      for (let c = 0; c < 3; c++) {
        const t = m[i + c], v = tone < 1 ? t * Math.max(.12, tone) : t + (255 - t) * (tone - 1) * .5;
        p[i + c] = v * (1 - keep) + p[i + c] * keep;
      }
    }
    photo.putImageData(out, 0, 0); return photo.canvas;
  };
})();
