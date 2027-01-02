// The start screen: the robot's camera eye in the dark, one glowing line, two choices. launch.js runs it, launch-screen.js makes it look like a screen.
// From Barbatos' start-up: the single line, and the lines and circle that open after you press. From Signalis: the wire shape, and the
// tenth-of-a-second breaks with long calm gaps. From NieR: the thin line under the words, and letters that come apart.
// The eye is ours (launch-eye.js draws it): it follows the mouse, blinks, looks around when nothing happens, hurries you up, and turns into the J.O.S.H. emblem's ring.

window.launchStart = (screen, box) => {
  if (!window.launchEye) return null;                                       // no eye, no show: launch.js uses the plain buttons
  const { g, W, H } = screen;
  const WHT = '#e6eefb', BLU = '#a9c3ea';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;      // /?launch can still bring someone here: no glitch, no moving around
  const EX = 640, EY = 222, ER = 112;                                       // the eye
  const LINE = 'Press any key to start', LX0 = 372, LX1 = 908, LY = 462;
  // the two choices are a pair of wings: Start is the left one, Skip the right one. WY is the top of the big feather, MID how far its words
  // sit from the middle of the screen. launch.css cuts the real buttons to the same shape
  const PICKS = [['Start', -1], ['Skip to the site', 1]], WY = 540, MID = 141, lift = [0, 0];
  // He is the pilot's partner: tough, in a hurry, on your side. He pushes you to choose, he never makes fun of you.
  const ON_PICK = [[], ['Now we\'re talking. 30 seconds. Strap in.', 'Good. That one takes 30 seconds.', 'Yes. Press it. 30 seconds, tops.'],
    ['Skip it? I already warmed up the robot.', 'The quiet way in. Fine. I\'ll allow it.', 'Go on, then. I\'ll fly it myself.']];
  const TORN = 'Left. Right. Left. Commit, pilot.';                         // when you keep going back and forth
  const IDLE = ['Pilot. We\'re on a schedule.', 'Any key works. Even that one.', 'No rush. That was a lie. Rush.', 'Left wing or right wing. Your call.',
    'The moon won\'t wait. Neither will I.', "Let's see who blinks first.", 'I lost. Now press something.', 'I\'ve crossed galaxies faster than this.',
    'Fine. Take your time. I\'ll just float here.', 'Still here? Good. So am I.'];
  const BACK = ['I\'m fine. Keep moving.', 'You saw nothing.', 'That was the wiring. Not me.', 'And I\'m back. Did you choose?'];      // after he buzzes out
  const POKED = ['Yo. Hands off the lens.', 'Can we get to actual work?', 'I\'m a pilot\'s partner, not a doorbell.', 'Touch the wings. Not me.', 'You done? We got a launch.',
    'Bro. That\'s my eye.', 'Do I poke you at work?', 'Okay. Now I\'m a little mad.'];      // when you touch him
  const SLIPS = ['It is dark in here', 'Is someone there?', 'Please press a key'];      // what it says when it breaks for a moment

  const clamp = x => Math.min(1, Math.max(0, x));
  const ramp = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const any = (a, b) => a + Math.random() * (b - a);
  // Achron, always in capitals. its spaces are very wide, so they are pulled in a little
  const type = z => { g.font = `${z}px Achron, monospace`; if ('wordSpacing' in g) g.wordSpacing = -.16 * z + 'px'; };
  const caps = s => s.toUpperCase();
  let inked = false;                                                        // no words until the lettering is here (or 3 seconds have passed)
  document.fonts.load('20px Achron').catch(() => {}).then(() => { inked = true; });
  const spaced = n => { if ('letterSpacing' in g) g.letterSpacing = n + 'px'; };

  // the line is typed the way a person types: uneven, with one slip that gets fixed
  const typing = [];
  (() => {
    let at = 1.05, s = '';
    const put = (str, pause = 0) => { s = str; at += pause || any(.035, .1); typing.push([at, s]); };
    for (const c of 'Press any kye') put(s + c);
    put('Press any ky', .34); put('Press any k', .09);
    for (const c of 'ey to start') put(s + c, c === 'e' ? .16 : 0);
  })();
  const typedLine = t => { if (calm) return LINE; let s = ''; for (const [at, str] of typing) if (t >= at) s = str; return s; };

  // ---------- what it is doing right now ----------
  let pick = 0, raf = 0, last = performance.now();
  const born = last;
  const eye = { x: 0, y: 0, tx: 0, ty: 0, lid: calm ? 1 : 0, pupil: 1, open: 1, spin: 0, mouse: -9, wander: 3, blink: 4, twice: false };
  const light = { x: EX, y: 330 };
  const voice = { text: '', from: 0, next: 5, n: 0, picked: 0, count: [0, 0, 0], swaps: [], roll: -9 };
  const glitch = { at: 9, from: -9, until: 0, slip: '', back: 0, scratch: 1 };
  // he goes with the glitch, for longer than the screen does: he breaks into squares along a scratch, holds a moment, and comes back together
  const OUT = .4, HOLD = .8, IN = 1.3, buzz = t => { const q = t - glitch.from; return q < 0 || q > IN ? 0 : q < HOLD ? ramp(0, OUT, q) : 1 - ramp(HOLD, IN, q); };
  // touching him: a smaller, quicker glitch that is only his, and he complains
  const poke = { from: -9, n: 0 }, jolt = t => { const q = t - poke.from; return q < 0 || q > .6 ? 0 : .6 * (q < .2 ? ramp(0, .06, q) : 1 - ramp(.2, .6, q)); };
  let seed = 1, seedAt = 0;

  const hear = (name, o) => window.launchSound && launchSound.play(name, o);
  const clock = () => (performance.now() - born) / 1000;
  const aim = (x, y) => { const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 320); eye.tx = dx / d * far; eye.ty = dy / d * far; };
  const say = (text, t) => { if (voice.text !== text) { voice.text = text; voice.from = t; } };
  const move = e => {
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    eye.mouse = clock(); aim(x, y); light.tx = mix(EX, x, .45); light.ty = mix(330, y, .45);
  };
  if (!calm) addEventListener('pointermove', move);
  const onHim = e => { const r = box.getBoundingClientRect(); return Math.hypot((e.clientX - r.left) / r.width * W - EX, (e.clientY - r.top) / r.height * H - EY) < ER; };
  const touch = e => {
    if (!onHim(e) || opened) return;
    const t = clock();
    if (!buzz(t)) glitch.scratch = 1 + Math.floor(Math.random() * 97);
    if (!calm) hear('poke' + (1 + poke.n % 2), { vol: .55, one: 'glitch' });
    poke.from = t; eye.pupil = .6; eye.blink = t + .25; eye.twice = false;
    voice.text = ''; say(POKED[poke.n++ % POKED.length], t); voice.next = t + 6;
  };
  let opened = false;
  addEventListener('pointerdown', touch);
  const keep = e => { if (!opened && e.detail && onHim(e)) e.stopPropagation(); };      // a click on the dark starts the show (launch.js). a click on him must not
  addEventListener('click', keep, true);

  function live(t, dt) {
    const ease = (from, to, speed) => mix(from, to, 1 - Math.exp(-dt * speed));
    if (calm) return;
    // where it looks: the choice you are on, then the mouse, then around the room
    if (pick) { aim(EX + PICKS[pick - 1][1] * MID, WY + 22); }
    else if (t - voice.roll < 1) { const q = Math.PI * (1 + (t - voice.roll) * 1.9); eye.tx = Math.cos(q) * .85; eye.ty = Math.sin(q) * .85; }      // rolls his eye
    else if (t - eye.mouse > 3.5 && t > eye.wander) {
      Math.random() < .35 ? aim(EX, EY) : aim(EX + any(-420, 420), EY + any(-160, 330));
      eye.wander = t + any(.7, 2.6);
    }
    eye.x = ease(eye.x, eye.tx, 16); eye.y = ease(eye.y, eye.ty, 16);      // quick, so it locks on
    eye.pupil = ease(eye.pupil, pick === 1 ? 1.5 : pick === 2 ? .75 : 1, 7);
    lift.forEach((v, i) => { lift[i] = ease(v, pick === i + 1 ? 1 : 0, 13); });
    eye.spin += dt * (pick === 1 ? .55 : .22);      // the cage. nothing to do with where the eye looks
    // blinking: down and up in about a sixth of a second, sometimes twice
    if (t > eye.blink + .17) { eye.twice = !eye.twice && Math.random() < .25; eye.blink = t + (eye.twice ? .08 : any(2.2, 6.5)); }
    const shut = t > eye.blink ? Math.sin(clamp((t - eye.blink) / .17) * Math.PI) : 0;
    eye.open = ease(eye.open, pick === 2 ? .72 : 1, 9);
    eye.lid = ramp(.35, .95, t) * eye.open * (1 - shut);

    light.x = ease(light.x, light.tx || EX, 2.5); light.y = ease(light.y, light.ty || 330, 2.5);

    // pointing at a wing gets an answer. going back and forth gets a different one
    if (pick !== voice.picked) {
      voice.picked = pick;
      if (pick) {
        voice.swaps = [...voice.swaps, t].filter(at => t - at < 5);
        const torn = voice.swaps.length > 3; if (torn) voice.swaps = [];
        say(torn ? TORN : ON_PICK[pick][voice.count[pick]++ % 3], t);
      } else say('', t);
      voice.next = t + 5;
    }
    // waiting: he hurries you up
    else if (!pick && t > voice.next && !buzz(t)) {
      const line = IDLE[voice.n++ % IDLE.length]; say(line, t);
      if (line.startsWith('I lost')) eye.blink = t - .01;
      if (line.startsWith('Fine')) voice.roll = t + .5;
      voice.next = t + (line.startsWith("Let's") ? 4.6 : any(7, 10));
    } else if (!pick && voice.text && t - voice.from > 4.2) say('', t);

    // the whole screen breaks for a tenth of a second, and he gets scratched with it. a smaller break when he comes back
    if (t > glitch.at) {
      glitch.from = t; glitch.until = t + any(.1, .16); glitch.back = t + HOLD; glitch.scratch = 1 + Math.floor(Math.random() * 97);
      glitch.slip = Math.random() < .4 ? SLIPS[Math.floor(Math.random() * SLIPS.length)] : '';
      glitch.at = t + IN + any(5, 10);
      hear('glitch' + (1 + Math.floor(Math.random() * 3)), { vol: .35, one: 'glitch' });      // quieter than touching him: nobody asked for this one
    }
    if (glitch.back && t > glitch.back) { glitch.back = 0; glitch.until = t + .08; glitch.slip = ''; }
    if (glitch.from > 0 && t > glitch.from + IN) {
      glitch.from = -9; eye.blink = t; eye.twice = false; eye.pupil = 1.5;      // shakes it off: a blink, and a wide eye that settles
      if (!pick && Math.random() < .6) { say(BACK[glitch.n = ((glitch.n ?? -1) + 1) % BACK.length], t); voice.next = t + any(6, 8); }
    }
  }

  // ---------- drawing ----------
  function seg(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  function ring(x, y, r, width, a = 1) {
    g.globalAlpha = a; g.strokeStyle = BLU; g.lineWidth = width;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }

  // launch-eye.js draws him. grow: 1 is normal, bigger while he opens into the emblem
  function drawEye(t, a = 1, grow = 1) {
    launchEye.draw(g, EX, EY, ER * grow, { lookX: eye.x, lookY: eye.y, lid: eye.lid, pupil: eye.pupil, spin: eye.spin, t, alpha: a,
      here: calm ? 1 : ramp(.1, .7, t), shutWide: calm ? 1 : ramp(0, .35, t), buzz: Math.max(buzz(t), calm ? 0 : jolt(t)), seed: shake(t), scratch: glitch.scratch });
  }

  function prompt(t, a, slip) {
    const s = caps(slip || typedLine(t));
    g.globalAlpha = a; type(34); g.fillStyle = WHT; spaced(1.5);
    const x = EX - g.measureText(caps(slip || LINE)).width / 2;
    g.fillText(s, x, 432);
    if (calm || t % 1.06 < .6 || (t > 1 && t < typing[typing.length - 1][0])) g.fillRect(x + g.measureText(s).width + 5, 426, 20, 5);
    spaced(0); g.globalAlpha = 1;
  }

  // the thin line under the words, drawn outward from the middle. it fades at both ends
  function underline(t, a) {
    const mid = (LX0 + LX1) / 2, half = (LX1 - LX0) / 2 * (calm ? 1 : ramp(.5, 1.2, t));
    if (half < 1) return;
    const fade = g.createLinearGradient(mid - half, 0, mid + half, 0);
    [[0, 0], [.12, .5], [.88, .5], [1, 0]].forEach(([at, v]) => fade.addColorStop(at, `rgba(169,195,234,${v})`));
    g.globalAlpha = a; g.strokeStyle = fade; g.lineWidth = 1.8; seg(mid - half, LY, mid + half, LY); g.globalAlpha = 1;
  }

  // Shapes are [how far from the middle, how far down]; the right wing is the same thing mirrored. From the Extreme Vs. menu: the slanted ends,
  // the notches, the thick slash at the tip, and the chosen one sliding out. From a wing: a long front edge that kicks up, feathers that get shorter.
  const BLADE = [[24, 44], [60, 4], [112, 4], [117, 0], [286, 0], [246, 44], [150, 44], [146, 40], [98, 40], [94, 44]];
  const SLASH = [[286, 0], [258, 0], [218, 44], [246, 44]];
  const EDGE = [[128, -8], [284, -8], [322, -50], [297, -13], [286, -4], [132, -4]];             // the front edge, up to the wing tip
  const TIPS = [[[300, -2], [306, -9], [264, 37], [258, 37]], [[316, -10], [321, -16], [288, 21], [283, 21]]];
  const FEATHERS = [[[66, 51], [236, 51], [226, 62], [112, 62], [107, 57], [61, 57]], [[126, 69], [214, 69], [207, 77], [158, 77], [154, 74], [122, 74]]];
  const shape = (pts, x = 0, y = 0) => { g.beginPath(); pts.forEach(([u, v]) => g.lineTo(u + x, v + y)); g.closePath(); };

  // leave: 0 to 1, the wings beat once and slide apart
  function picks(t, a, leave = 0) {
    PICKS.forEach(([label, side], i) => {
      const up = calm ? +(pick === i + 1) : lift[i], from = .25 + i * .12;
      const grow = n => calm ? 1 : ramp(from + n * .1, from + .4 + n * .1, t);                  // it unfolds from the middle, feather by feather
      const out = up * 9 + leave * 150, rise = -leave * 46, fan = up * 4 + leave * 14;
      const on = (v, n = 0) => { g.globalAlpha = a * v * grow(n); };
      g.save(); g.translate(EX + side * out, WY + rise); g.scale(side, 1); g.lineJoin = 'miter';
      const back = n => -26 * (1 - grow(n));

      // the big feather: dark glass, and light that fills it from the middle outward when you point at it
      shape(BLADE, back(0)); on(.1); g.fillStyle = BLU; g.fill();
      if (up > .01) {
        const sweep = g.createLinearGradient(24, 0, 286, 0), edge = clamp(up * 1.15);
        sweep.addColorStop(0, 'rgba(169,195,234,.5)'); sweep.addColorStop(Math.max(.01, edge - .15), 'rgba(169,195,234,.26)'); sweep.addColorStop(edge, 'rgba(169,195,234,0)');
        on(1); g.fillStyle = up > .985 ? 'rgba(169,195,234,.3)' : sweep; g.fill();
      }
      on(mix(i ? .6 : .85, 1, up)); g.strokeStyle = up > .5 ? WHT : BLU; g.lineWidth = mix(1.5, 2, up); g.stroke();
      shape(SLASH, back(0)); on(mix(i ? .38 : .6, 1, up)); g.fillStyle = up > .5 ? WHT : BLU; g.fill();

      // the front edge and the tips spread a little when it is picked, and so do the small feathers under it
      g.fillStyle = BLU;
      shape(EDGE, back(1) + fan * .6, -fan * .8); on(mix(i ? .5 : .7, 1, up), 1); g.fill();
      TIPS.forEach((f, n) => { shape(f, back(2) + fan * (n + 1), -fan * .5 * (n + 1)); on(mix(.5 - n * .15, .95, up), 2); g.fill(); });
      g.lineWidth = 1.3;
      FEATHERS.forEach((f, n) => {
        shape(f, back(n + 1) + fan * .5 * (n + 1), fan * .6 * (n + 1));
        on(mix(.1, .34, up), n + 1); g.fill(); on(mix(.55 - n * .12, .95, up), n + 1); g.stroke();
      });
      g.restore();

      on(1); type(18); g.textAlign = 'center'; g.fillStyle = up > .5 || !i ? WHT : BLU;
      g.fillText(caps(label), EX + side * (MID + out), WY + rise + 27.5); g.textAlign = 'left';
    });
    g.globalAlpha = 1;
  }

  function speak(t, a) {
    if (!voice.text) return;
    const n = Math.floor((t - voice.from) * 38);
    type(19); g.fillStyle = BLU;
    g.globalAlpha = a * (pick ? .9 : .9 * (1 - ramp(3.7, 4.2, t - voice.from)));
    const all = caps(voice.text);
    g.fillText(calm ? all : all.slice(0, n), EX - g.measureText(all).width / 2, 656);
    g.globalAlpha = 1;
  }

  // a new way of being broken about every 50 thousandths of a second
  const shake = t => { if (t - seedAt > .05 || t < seedAt) { seed = 1 + Math.floor(Math.random() * 97); seedAt = t; } return seed; };

  function draw(t, dt) {
    live(t, dt);
    if (calm && (pick || t - poke.from > 4)) say(pick ? ON_PICK[pick][0] : '', t);
    const broken = t < glitch.until;
    screen.clear();
    const ink = inked || t > 3 ? 1 : 0;
    drawEye(t); prompt(t, ink, broken && t > 4 ? glitch.slip : ''); underline(t, 1); picks(t, ink); speak(t, ink);
    screen.show({ heat: .2 + .012 * Math.sin(t * 1.3), gx: light.x, gy: light.y, hit: broken ? .85 : 0, seed: shake(t) });
  }

  const tick = now => {
    raf = requestAnimationFrame(tick);
    draw((now - born) / 1000, Math.min(.1, Math.max(0, (now - last) / 1000))); last = now;
  };
  raf = requestAnimationFrame(tick);

  // ---------- after you press start: no glitch from here on. lines and the circle open from the middle, the circle goes to where J.O.S.H. needs it ----------
  const OPEN = 1.75;
  function open(t, to) {
    const now = clock(), e = ramp(.2, .7, t), go = ramp(1.1, 1.7, t), gone = 1 - ramp(.18, .42, t), out = ramp(.28, .8, t), fade = 1 - ramp(1, 1.4, t);
    opened = true; glitch.from = poke.from = -9;
    if (!calm) { eye.lid = mix(eye.lid, 1.06, .3); eye.x *= .85; eye.y *= .85; eye.pupil = mix(eye.pupil, 2.1, .12); eye.spin += .03; }
    screen.clear();
    drawEye(now, 1 - ramp(.25, .62, t), 1 + e * .9);
    prompt(99, gone); underline(99, gone); picks(99, gone, ramp(.15, .42, t));
    const cx = mix(EX, to.x, go), cy = mix(mix(EY, 360, e), to.y, go), r = mix(mix(ER, 196, e), to.r, go);
    if (t > .15) ring(cx, cy, r, mix(2, 4, go), ramp(.15, .3, t));
    if (out > 0 && fade > 0) {
      g.strokeStyle = BLU; g.lineWidth = 2; g.globalAlpha = fade * .85;
      // from the circle to the four corners
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => seg(EX, 360 + b * 214, EX + a * 640 * out, 360 + b * mix(214, 360, out)));
      // a frame on each side, drawn outward
      g.globalAlpha = fade * .5; g.lineWidth = 1.5;
      [-1, 1].forEach(a => {
        const x1 = EX + a * 150, x2 = EX + a * mix(150, 560, out);
        [230, 490].forEach(y => seg(x1, y, x2, y)); seg(x2, mix(360, 230, out), x2, mix(360, 490, out));
        seg(EX + a * 205, 360, EX + a * mix(205, 640, out), 360); seg(EX + a * 395, mix(360, 230, out), EX + a * 395, mix(360, 490, out));
      });
      g.globalAlpha = fade; type(36); g.fillStyle = WHT; spaced(1.5);
      g.fillText('OH, HI.'.slice(0, Math.max(0, Math.floor((t - .42) * 28))), EX - g.measureText('OH, HI.').width / 2, 373);
      spaced(0); g.globalAlpha = 1;
    }
    const k = ramp(.3, 1.6, t);
    screen.show({ heat: mix(.2, .34, k), gx: mix(light.x, 580, k), gy: mix(light.y, 360, k) });
  }

  const stop = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', touch); removeEventListener('click', keep, true); };
  return { look: n => { pick = n; }, open, OPEN, stop };
};
