// The robot's operating system starting up: plays between "launch the robot" and the film (launch.js calls it).
// Motion from the Gundam SEED boot screen (big initials, each word lights up in turn, the full name lands last).
// Look from Barbatos' start-up (round emblem, type, name, number, then lines load in under it).
// the wide lettering. only fetched when the loading screen is really showing
if (document.documentElement.classList.contains('launching')) {
  new FontFace('Goldman', 'url(assets/fonts/goldman-bold.ttf)', { weight: '700' }).load().then(f => document.fonts.add(f)).catch(() => {});
}

window.launchOS = (canvas, robot, film, end) => {
  const g = canvas.getContext('2d'), W = 1280, H = 720;
  const k = Math.min(2, Math.max(1, canvas.clientWidth * devicePixelRatio / W));   // sharp on big screens
  canvas.width = W * k; canvas.height = H * k;

  const WHT = '#e6eefb', BLU = '#a9c3ea', DIM = '#7f93b5', AMB = '#dba45c';
  const ROWS = [['J', 'OINT', '//ARMS AND LEGS LINKED'], ['O', 'PERATING', '//COCKPIT CONTROLS READY'],
    ['S', 'YSTEM', '//MAIN POWER STEADY'], ['H', 'UMANOIDS', '//PILOT CONFIRMED']];
  // seconds: screen opens, emblem and name, name moves up, words light up one by one, letters join
  const T = { name: .3, head: 1.75, rows: 2.2, word: .46, join: 4.25, out: 5.7 };
  const CX = 990, CY = 350, R = 262;

  const clamp = x => Math.min(1, Math.max(0, x));
  const ramp = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const wide = z => `700 ${z}px Goldman, VT323, monospace`, term = z => `${z}px VT323, monospace`;
  const text = (s, x, y, font, color, glow = 0, a = 1) => {
    if (a <= 0 || !s) return;
    g.globalAlpha = a; g.font = font; g.fillStyle = color;
    g.shadowColor = '#5f8fd6'; g.shadowBlur = glow * k;
    g.fillText(s, x, y);
    g.shadowBlur = 0; g.globalAlpha = 1;
  };
  const typed = (s, t, at, speed = 45) => s.slice(0, Math.max(0, Math.floor((t - at) * speed)));
  const width = (s, font) => { g.font = font; return g.measureText(s).width; };

  function emblem(t) {
    const on = ramp(.3, 1, t), lit = i => ramp(T.rows + i * T.word, T.rows + i * T.word + .25, t);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = ramp(.3, .55, t);
    if (robot.readyState > 1) g.drawImage(robot, CX - 172, CY - 257, 345, 515);
    g.restore();
    g.strokeStyle = BLU; g.shadowColor = '#5f8fd6'; g.shadowBlur = 16 * k;
    [[R, 4], [R - 48, 3]].forEach(([r, w], i) => {
      g.lineWidth = w; g.beginPath();
      g.arc(CX, CY, r, -Math.PI / 2, -Math.PI / 2 + (i ? -1 : 1) * Math.PI * 2 * on, !!i); g.stroke();
    });
    g.shadowBlur = 0;
    // small marks between the letters. each quarter fills up as its word loads
    for (let n = 0; n < 72; n++) {
      if (n % 18 < 3 || n % 18 > 15 || n / 72 > on) continue;
      const q = Math.floor(n / 18), a = n * Math.PI / 36 - Math.PI / 2, full = clamp(lit(q) * 13 - (n % 18 - 3));
      g.globalAlpha = mix(.28, .95, full); g.lineWidth = mix(1.5, 4, full);
      g.beginPath(); g.moveTo(CX + Math.cos(a) * (R - 32), CY + Math.sin(a) * (R - 32));
      g.lineTo(CX + Math.cos(a) * (R - 16), CY + Math.sin(a) * (R - 16)); g.stroke();
    }
    g.globalAlpha = 1;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ROWS.forEach(([c], i) => {
      const a = i * Math.PI / 2;
      g.save(); g.translate(CX + Math.sin(a) * (R - 24), CY - Math.cos(a) * (R - 24)); g.rotate(a);
      text(c, 0, 2, wide(40), lit(i) > .5 ? WHT : BLU, 6 + 14 * lit(i), mix(.45, 1, lit(i)) * ramp(.5, .9, t));
      g.restore();
    });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }

  // the screen: dark, then a blue glow behind the name. launch.css (.ls-blue) paints the same one behind the boot menu
  function screen(heat) {
    g.fillStyle = '#060c18'; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(520, 360, 40, 620, 360, 820);
    glow.addColorStop(0, `rgba(62,98,156,${heat})`); glow.addColorStop(.55, `rgba(34,58,102,${heat * .8})`); glow.addColorStop(1, 'rgba(8,16,32,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
  }

  function draw(t) {
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalAlpha = 1;
    const big = ramp(T.name, .7, t) * (1 - ramp(T.head - .15, T.head + .2, t)), join = ramp(T.join, T.join + .45, t);
    screen(.34 + .5 * Math.max(big, join * (1 - .4 * ramp(T.join + .5, T.out, t))));

    emblem(t);

    // who it is: big first, then small at the top
    text('HUMANOID TYPE', 72, 292, wide(32), BLU, 14, big);
    text('UNIT-J', 64, 408, wide(128), WHT, 34, big);
    text('WK-01', 72, 462, wide(34), BLU, 14, big);
    const h = T.head + .1;
    text(typed('HUMANOID TYPE', t, h, 60), 72, 84, wide(22), BLU, 8);
    text(typed('UNIT-J', t, h + .12, 40), 70, 134, wide(50), WHT, 14);
    text(typed('WK-01', t, h + .25, 40), 70 + width('UNIT-J', wide(50)) + 22, 134, wide(24), BLU, 8);

    // J / O / S / H: the words are there but faint, then each one loads
    if (t > T.head + .2) {
      const inn = ramp(T.head + .2, T.rows, t), out = 1 - ramp(T.join - .1, T.join + .15, t);
      const jf = wide(122), gap = 10; let jx = 64;
      ROWS.forEach(([c, rest, note], i) => {
        const at = T.rows + i * T.word, lit = ramp(at, at + .1, t), y = 236 + i * 92;
        const tx = jx; jx += width(c + '.', jf) + gap;
        text(rest, 146, y, wide(50), DIM, 0, .38 * inn * out * (t < at + .03 ? 1 : 0));
        text(typed(rest, t, at, 34), 146, y, wide(50), WHT, 16, out);
        if (i === 2) text('FOR', 146 + width(rest, wide(50)) + 20, y, wide(22), BLU, 6, mix(.38, 1, lit) * inn * out);
        text(typed(note, t, at + .1, 70), 148, y + 28, term(25), BLU, 4, .9 * out);
        // the letter itself never leaves: it flies from the column into the name
        const e = ramp(T.join + i * .04, T.join + .4 + i * .04, t), z = mix(72, 122, e);
        text(c, mix(72, tx, e), mix(y, 400, e), wide(z), lit > .5 || e ? WHT : BLU, mix(10 + 10 * lit, 34, e), mix(.7, 1, lit) * inn);
        text('.', tx + width(c, jf), 400, jf, WHT, 24, ramp(T.join + .4, T.join + .55, t));
      });
      text(typed('OPERATING SYSTEM LOADED', t, T.join + .5, 60), 72, 462, term(44), AMB, 0);
    }

    const blink = Math.floor(t * 4) % 2 === 0;
    if (t > T.head && t < T.join + .5) { text('LOADING', 540, 664, wide(26), WHT, 10); if (blink) { g.fillStyle = BLU; g.fillRect(672, 646, 14, 18); } }
    text('CLICK TO SKIP', 72, 664, term(28), DIM, 0, ramp(.5, .8, t));

    // old screen: thin lines and darker corners
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6);
    const v = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 800);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);

    // the first moment: a bar of light opens up, then fades off the screen
    if (t < .2) screen(.34);
    if (t < .55) { const o = ramp(0, .2, t); g.globalAlpha = .8 * (1 - ramp(.2, .55, t)); g.fillStyle = '#8fa6c9'; g.fillRect(0, H / 2 * (1 - Math.max(.01, o)), W, H * Math.max(.01, o)); g.globalAlpha = 1; }
  }

  // the cut to the film, along its own slanted white line: left half goes down, right half goes up
  function wipe(p) {
    const at = y => 780 - .394 * y, y = H * p;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(at(0), 0); g.lineTo(at(y), y); g.lineTo(0, y); g.fill();
    g.beginPath(); g.moveTo(W, H); g.lineTo(at(H), H); g.lineTo(at(H - y), H - y); g.lineTo(W, H - y); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = WHT; g.lineWidth = 8; g.beginPath(); g.moveTo(at(0), 0); g.lineTo(at(H), H); g.stroke();
  }

  let raf = 0, t0 = performance.now(), t = 0, leaving = 0, cut = 0;
  const MENU = .25, CUT = .17;     // the film's first quarter second still shows the menu: keep it covered
  const leave = () => { if (!leaving) { leaving = performance.now(); film.hidden = false; film.play().catch(() => end(false)); } };
  const tick = now => {
    raf = requestAnimationFrame(tick);
    t = Math.max(0, (now - t0) / 1000);
    if (!cut) draw(t);
    if (!leaving && t >= T.out) leave();
    if (leaving && film.currentTime >= MENU) {
      cut = (film.currentTime - MENU) / CUT;
      if (cut >= 1) { stop(); end(true); } else { draw(t); wipe(cut); }
    } else if (leaving && now - leaving > 8000) { stop(); end(false); }   // slow internet: don't keep anyone waiting
  };
  const stop = () => cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
  // a double-click on "launch" should not skip it by accident
  return { skip: () => { if (performance.now() - t0 > 450) leave(); }, stop };
};
