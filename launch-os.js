// The robot's operating system starting up: plays between "launch the robot" and the film (launch.js calls it).
// Motion from the Gundam SEED boot screen (big initials, each word lights up in turn, the full name lands last).
// Look from Barbatos' start-up (round emblem, type, name, number, then lines load in under it).
// Drawn on the same screen as the start screen (launch-screen.js), which adds the glow and the scan lines.

window.launchOS = (screen, robot, film, end, start) => {
  const { g, W, H } = screen;

  const WHT = '#e6eefb', BLU = '#a9c3ea', DIM = '#7f93b5', AMB = '#dba45c';
  const ROWS = [['J', 'OINT', '//ARMS AND LEGS LINKED'], ['O', 'PERATING', '//COCKPIT CONTROLS READY'],
    ['S', 'YSTEM', '//MAIN POWER STEADY'], ['H', 'UMANOIDS', '//PILOT CONFIRMED']];
  // seconds: screen opens, emblem and name, name moves up, words light up one by one, letters join
  const T = { name: .3, head: 1.75, rows: 2.2, word: .46, join: 4.25, out: 5.7 };
  // what you hear, on the same clock. under it all runs 'boot' (launch.js starts it at the press): a machine waking up
  const CUES = [[T.name, 'plate', { vol: .5 }], [T.head + .1, 'type', { vol: .3 }],
    ...ROWS.map((_, i) => [T.rows + i * T.word, 'load' + (i + 1), { vol: .85 }]),      // each word brings its own low note, and they stay
    [T.join, 'lock', { vol: .9 }], [T.join + .5, 'type', { vol: .3 }]];                // the letters land .42 s in, all four notes at once
  const hear = t => { while (CUES.length && CUES[0][0] <= t) { const [at, name, o] = CUES.shift(); if (t - at < .15 && window.launchSound) launchSound.play(name, o); } };
  const CX = 990, CY = 350, R = 262;

  const clamp = x => Math.min(1, Math.max(0, x));
  const ramp = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const wide = z => `${z * 1.15}px Achron, monospace`, term = z => `${z * .78}px Achron, monospace`;      // one font: big words, small lines
  const text = (s, x, y, font, color, a = 1) => {
    if (a <= 0 || !s) return;
    g.globalAlpha = a; g.font = font; g.fillStyle = color; g.fillText(s, x, y); g.globalAlpha = 1;
  };
  const typed = (s, t, at, speed = 45) => s.slice(0, Math.max(0, Math.floor((t - at) * speed)));
  const width = (s, font) => { g.font = font; return g.measureText(s).width; };

  function emblem(t) {
    const on = ramp(.3, 1, t), lit = i => ramp(T.rows + i * T.word, T.rows + i * T.word + .25, t);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .72 * ramp(.3, .55, t);
    if (robot.readyState > 1) g.drawImage(robot, CX - 172, CY - 257, 345, 515);
    g.restore();
    g.strokeStyle = BLU;
    [[R, 4], [R - 48, 3]].forEach(([r, w], i) => {
      g.lineWidth = w; g.beginPath();
      g.arc(CX, CY, r, -Math.PI / 2, -Math.PI / 2 + (i ? -1 : 1) * Math.PI * 2 * (i || !start ? on : 1), !!i); g.stroke();   // the outer ring came over from the start screen
    });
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
      text(c, 0, 2, wide(40), lit(i) > .5 ? WHT : BLU, mix(.45, 1, lit(i)) * ramp(.5, .9, t));
      g.restore();
    });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }

  function draw(t) {
    screen.clear();
    if ('wordSpacing' in g) g.wordSpacing = '0px';      // the start screen pulls its spaces in
    const big = ramp(T.name, .7, t) * (1 - ramp(T.head - .15, T.head + .2, t)), join = ramp(T.join, T.join + .45, t);
    const heat = .34 + .5 * Math.max(big, join * (1 - .4 * ramp(T.join + .5, T.out, t)));

    emblem(t);

    // who it is: big first, then small at the top
    text('HUMANOID TYPE', 72, 292, wide(32), BLU, big);
    text('UNIT-J', 64, 408, wide(128), WHT, big);
    text('WK-01', 72, 462, wide(34), BLU, big);
    const h = T.head + .1;
    text(typed('HUMANOID TYPE', t, h, 60), 72, 84, wide(22), BLU);
    text(typed('UNIT-J', t, h + .12, 40), 70, 134, wide(50), WHT);
    text(typed('WK-01', t, h + .25, 40), 70 + width('UNIT-J', wide(50)) + 22, 134, wide(24), BLU);

    // J / O / S / H: the words are there but faint, then each one loads
    if (t > T.head + .2) {
      const inn = ramp(T.head + .2, T.rows, t), out = 1 - ramp(T.join - .1, T.join + .15, t);
      const jf = wide(146), gap = 10; let jx = 64;
      ROWS.forEach(([c, rest, note], i) => {
        const at = T.rows + i * T.word, lit = ramp(at, at + .1, t), y = 236 + i * 92;
        const tx = jx; jx += width(c + '.', jf) + gap;
        text(rest, 146, y, wide(50), DIM, .38 * inn * out * (t < at + .03 ? 1 : 0));
        text(typed(rest, t, at, 34), 146, y, wide(50), WHT, out);
        if (i === 2) text('FOR', 146 + width(rest, wide(50)) + 20, y, wide(22), BLU, mix(.38, 1, lit) * inn * out);
        text(typed(note, t, at + .1, 70), 148, y + 28, term(25), BLU, .9 * out);
        // the letter itself never leaves: it flies from the column into the name
        const e = ramp(T.join + i * .04, T.join + .4 + i * .04, t), z = mix(72, 146, e);
        text(c, mix(72, tx, e), mix(y, 400, e), wide(z), lit > .5 || e ? WHT : BLU, mix(.7, 1, lit) * inn);
        text('.', tx + width(c, jf), 400, jf, WHT, ramp(T.join + .4, T.join + .55, t));
      });
      text(typed('OPERATING SYSTEM LOADED', t, T.join + .5, 60), 72, 462, term(44), AMB);
    }

    const blink = Math.floor(t * 4) % 2 === 0;
    if (t > T.head && t < T.join + .5) { text('LOADING', 540, 664, wide(26), WHT); if (blink) { g.fillStyle = BLU; g.fillRect(552 + width('LOADING', wide(26)), 646, 14, 18); } }
    text('CLICK TO SKIP', 72, 664, term(28), DIM, ramp(.5, .8, t));

    // the cut to the film: a slanted white line. launch-screen.js opens the picture on both sides of it
    if (cut) { g.strokeStyle = WHT; g.lineWidth = 8; g.beginPath(); g.moveTo(780, 0); g.lineTo(780 - .394 * H, H); g.stroke(); }
    screen.show({ heat, cut });
  }

  const before = start ? start.OPEN : 0;
  let raf = 0, t0 = performance.now(), t = 0, leaving = 0, cut = 0;
  const MENU = .25, CUT = .17;     // the film's first quarter second still shows the menu: keep it covered
  const leave = () => { if (!leaving) { leaving = performance.now(); film.hidden = false; film.play().catch(() => end(false)); } };
  const tick = now => {
    raf = requestAnimationFrame(tick);
    t = Math.max(0, (now - t0) / 1000 - before);
    if (!cut) { const early = (now - t0) / 1000; early < before ? start.open(early, { x: CX, y: CY, r: R }) : draw(t); }
    if (!leaving) hear(t);
    if (!leaving && t >= T.out) leave();
    if (leaving && film.currentTime >= MENU) {
      cut = (film.currentTime - MENU) / CUT;
      if (cut >= 1) { stop(); end(true); } else draw(t);
    } else if (leaving && now - leaving > 8000) { stop(); end(false); }   // slow internet: don't keep anyone waiting
  };
  const stop = () => cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
  // a double-click on "launch" should not skip it by accident
  return { skip: () => { if (performance.now() - t0 > 450) leave(); }, stop };
};
