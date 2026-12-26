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
    gemini: { on: { ...LOACH, logo: [.52, .5, .26] }, body: '#4a7cf0', fin: '#b9a2f7' }, swiftui: { on: BETTA, body: '#58b4ff', fin: '#1257d6' }, arkit: { on: BETTA, body: '#e9dcff', fin: '#7a3fd0' }, realitykit: { on: BETTA, body: '#ffd9a8', fin: '#c2571a' },
    javascript: { on: DISCUS, body: '#f7df1e', fin: '#4a4420' }, html: { on: DISCUS, body: '#e34f26', fin: '#ffd2bd' }, css: { on: DISCUS, body: '#663399', fin: '#cdb0ef' },
  };
  // the little ones. rest: true = only color the body patch and leave the rest of the photo alone
  const HORSE = { body: [.42, .33, .4, .16, 0], eye: [.63, .15, .05], logo: [.36, .335, .42] }, STAR = { body: [.43, .55, .3, .3, 0], eye: [0, 0, .001], logo: [.43, .565, .3] };
  const SHRIMP = { body: [.62, .4, .24, .3, -.3], eye: [.745, .265, .05], logo: [.585, .42, .17] }, CRAB = { body: [.5, .46, .3, .34, 0], eye: [0, 0, .001], logo: [.47, .47, .24] };
  const HERMIT = { body: [.33, .29, .46, .37, .12], eye: [0, 0, .001], logo: [.42, .2, .2], rest: true }, OCTO = { body: [.8, .16, .3, .3, 0], eye: [.70, .1, .055], logo: [.87, .16, .16] };
  Object.assign(SKILL, {
    c: { on: HORSE, body: '#5c6bc0', fin: '#a8b9cc' }, prometheus: { on: HORSE, body: '#e6522c', fin: '#ffb199' }, tailwind: { on: HORSE, body: '#0fa5c4', fin: '#8be9f7' },
    java: { on: STAR, body: '#e76f00', fin: '#4f86a8' }, firebase: { on: STAR, body: '#e8590c', fin: '#ffc62e' }, figma: { on: STAR, body: '#a259ff', fin: '#f2684a' },
    flask: { on: SHRIMP, body: '#2f8fa0', fin: '#a9dde4' }, 'node.js': { on: SHRIMP, body: '#3f8f3a', fin: '#a6d85a' }, express: { on: SHRIMP, body: '#3b3b44', fin: '#d9d9e2' },
    azure: { on: CRAB, body: '#0078d4', fin: '#6cc0f5' }, 'scikit-learn': { on: CRAB, body: '#2b8fc0', fin: '#f7931e' }, rag: { on: CRAB, body: '#7b3fd1', fin: '#d8b4f8' },
    docker: { on: HERMIT, body: '#1d86e0', fin: '#1d86e0' }, git: { on: OCTO, body: '#f05133', fin: '#f58a6c' },
  });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const px = g => g.getImageData(0, 0, g.canvas.width, g.canvas.height).data;

  window.fishEye = name => SKILL[name]?.on.eye;
  window.dressFish = (img, name, back) => {
    const s = SKILL[name]; if (!s) return img;
    const w = img.width, h = img.height, { body, eye, logo } = s.on;
    const photo = canvas(w, h); photo.drawImage(img, 0, 0);
    // a tiny copy stretched back up = the average light around each pixel. dividing by it removes the fish's own pattern but keeps the scales
    const tiny = canvas(Math.max(1, Math.round(w / 22)), Math.max(1, Math.round(h / 22))); tiny.imageSmoothingQuality = 'high'; tiny.drawImage(img, 0, 0, tiny.canvas.width, tiny.canvas.height);
    const soft = canvas(w, h); soft.imageSmoothingQuality = 'high'; soft.drawImage(tiny.canvas, 0, 0, w, h);
    // the new colors: fins, then a soft-edged body
    const map = canvas(w, h); map.fillStyle = s.fin; map.fillRect(0, 0, w, h);
    const spot = canvas(w, h); if (s.on.rest) { spot.translate(body[0] * w, body[1] * h); spot.rotate(body[4]); spot.scale(body[2] * w, body[3] * h); const q = spot.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(.86, '#000'); q.addColorStop(1, '#0000'); spot.fillStyle = q; spot.fillRect(-1, -1, 2, 2); }
    map.save(); map.translate(body[0] * w, body[1] * h); map.rotate(body[4]); map.scale(body[2] * w, body[3] * h);
    const r = map.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, s.body); r.addColorStop(.84, s.body); r.addColorStop(1, s.body + '00');
    map.fillStyle = r; map.beginPath(); map.arc(0, 0, 1, 0, 7); map.fill(); map.restore();
    const mark = canvas(w, h); drawLogo(mark, name, logo[0] * w, logo[1] * h, logo[2] * w, back); map.drawImage(mark.canvas, 0, 0);

    const out = photo.getImageData(0, 0, w, h), p = out.data, a = px(soft), m = px(map), k = px(mark), patch = s.on.rest && px(spot);
    const light = (d, i) => (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const x = i / 4 % w, y = i / 4 / w | 0, inLogo = k[i + 3] / 255, all = light(a, i);
      const e = Math.hypot(x - eye[0] * w, y - eye[1] * h) / (eye[2] * w), keep = Math.min(1, Math.max(0, (1.25 - e) * 4));   // leave the real eye alone
      const tone = 1 + (Math.min(1.9, light(p, i) / (all + .05)) - 1) * (inLogo ? .4 : .95) + (all - .45) * (inLogo ? .15 : .45);
      for (let c = 0; c < 3; c++) {
        const own = s.on.rest ? 1 - patch[i + 3] / 255 : 0, t = m[i + c], v = tone < 1 ? t * Math.max(.12, tone) : t + (255 - t) * (tone - 1) * .5;
        p[i + c] = v * (1 - Math.max(keep, own)) + p[i + c] * Math.max(keep, own);
      }
    }
    photo.putImageData(out, 0, 0); return photo.canvas;
  };
})();
