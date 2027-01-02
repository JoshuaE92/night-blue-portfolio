// The start screen: the robot's camera eye in the dark, one glowing line, two choices. launch.js runs it, launch-screen.js makes it look like a screen.
// From Barbatos' start-up: the single line, and the lines and circle that open after you press. From Signalis: the wire shape, and the
// tenth-of-a-second breaks with long calm gaps. From NieR: the thin line under the words, and letters that come apart.
// The eye is ours: a cage that turns by itself, and an orb inside that follows the mouse, blinks, looks around when nothing happens, and turns into the J.O.S.H. emblem's ring.

window.launchStart = (screen, box) => {
  const { g, W, H } = screen;
  const WHT = '#e6eefb', BLU = '#a9c3ea', DIM = '#7f93b5';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;      // /?launch can still bring someone here: no glitch, no moving around
  const EX = 640, EY = 222, ER = 112;                                       // the eye
  const LINE = 'Press any key to start', LX0 = 372, LX1 = 908, LY = 462;
  // the two choices are a pair of wings: Start is the left one, Skip the right one. WY is the top of the big feather, MID how far its words
  // sit from the middle of the screen. launch.css cuts the real buttons to the same shape
  const PICKS = [['Start', -1], ['Skip to the site', 1]], WY = 540, MID = 141, lift = [0, 0];
  const ON_PICK = ['', 'Ready when you are. It takes about 30 seconds.', "That's okay. I'll be here."];
  const IDLE = ['No rush.', 'Any key works. Even that one.', "Let's see who blinks first.", 'I lost.', 'Still here. You too, I see.'];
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

  // ---------- what it is doing right now ----------
  let pick = 0, raf = 0, last = performance.now();
  const born = last;
  const eye = { x: 0, y: 0, tx: 0, ty: 0, lid: calm ? 1 : 0, pupil: 1, open: 1, spin: 0, mouse: -9, wander: 3, blink: 4, twice: false };
  const light = { x: EX, y: 330 };
  const voice = { text: '', from: 0, next: 8, n: 0 };
  const glitch = { at: 6.5, until: 0, slip: '', again: false };
  let seed = 1, seedAt = 0;

  const clock = () => (performance.now() - born) / 1000;
  const aim = (x, y) => { const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 320); eye.tx = dx / d * far; eye.ty = dy / d * far; };
  const say = (text, t) => { if (voice.text !== text) { voice.text = text; voice.from = t; } };
  const move = e => {
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    eye.mouse = clock(); aim(x, y); light.tx = mix(EX, x, .45); light.ty = mix(330, y, .45);
  };
  if (!calm) addEventListener('pointermove', move);

  function live(t, dt) {
    const ease = (from, to, speed) => mix(from, to, 1 - Math.exp(-dt * speed));
    if (calm) return;
    // where it looks: the choice you are on, then the mouse, then around the room
    if (pick) { aim(EX + PICKS[pick - 1][1] * MID, WY + 22); }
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

    // talking to itself when nothing happens
    if (pick) { say(ON_PICK[pick], t); voice.next = t + 7; }
    else if (ON_PICK.includes(voice.text)) say('', t);
    else if (t > voice.next) {
      const line = IDLE[voice.n++ % IDLE.length]; say(line, t);
      if (line === 'I lost.') eye.blink = t - .01;
      voice.next = t + (line.startsWith("Let's") ? 4.6 : any(10, 15));
    } else if (voice.text && t - voice.from > 4.2) say('', t);

    // the whole screen breaks: a tenth of a second, then calm for a while. now and then a second one right after
    if (t > glitch.at) {
      glitch.until = t + any(.09, .15);
      glitch.slip = Math.random() < .4 ? SLIPS[Math.floor(Math.random() * SLIPS.length)] : '';
      glitch.again = !glitch.again && Math.random() < .3;
      glitch.at = t + (glitch.again ? any(.55, .9) : any(4, 9));
    }
  }

  // ---------- drawing ----------
  function seg(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

  function ring(x, y, r, width, a = 1) {
    g.globalAlpha = a; g.strokeStyle = BLU; g.lineWidth = width;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }

  // Two parts. The cage outside turns at its own pace and never reacts to you. The orb inside is the eye's body: it turns toward what it
  // looks at, with the eye fixed to its front, so the eye gets narrower to the side like a real one. Blinking closes the eye, not the orb.
  // grow: 1 is normal, bigger while it opens into the emblem
  function drawEye(t, a = 1, grow = 1) {
    if (a <= 0) return;
    const here = a * (calm ? 1 : ramp(.1, .7, t)), IRIS = 26, LID = 29;
    g.save(); g.translate(EX, EY); g.scale(grow, grow);
    // the small marks around it turn slowly, like a lens finding focus
    g.strokeStyle = DIM;
    for (let n = 0; n < 60; n++) {
      const q = n * Math.PI / 30 + eye.spin * .35, big = n % 15 === 0;
      g.globalAlpha = here * (big ? .9 : .4); g.lineWidth = big ? 2.4 : 1.3;
      seg(Math.cos(q) * (ER - 7), Math.sin(q) * (ER - 7), Math.cos(q) * (ER - (big ? 19 : 13)), Math.sin(q) * (ER - (big ? 19 : 13)));
    }
    const far = Math.min(1, Math.hypot(eye.x, eye.y)), turn = far * .95, way = Math.atan2(eye.y, eye.x), ux = Math.cos(way), uy = Math.sin(way), c = Math.cos(turn), d = Math.sin(turn);
    const ox = ux * far * 9, oy = uy * far * 9;                             // it also leans a little that way
    const lines = (list, size, put, from, to, front) => list.forEach(([p, q]) => {
      const A = put(p), B = put(q), z = (A[2] + B[2]) / 2 / size;
      if (front !== undefined && front !== z > 0) return;
      const near = clamp(z * .55 + .5); g.globalAlpha = here * mix(from, to, near); g.lineWidth = mix(1, 2, near);
      seg(A[0], A[1], B[0], B[1]);
    });
    const cy = Math.cos(eye.spin), sy = Math.sin(eye.spin), ct = Math.cos(.35), st = Math.sin(.35);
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
    const lid = clamp(eye.lid), gap = Math.max(.01, lid) * LID;
    const px = ox + ux * d * 46, py = oy + uy * d * 46, r = 13 * eye.pupil * (1 + .04 * Math.sin(t * 1.9)), R = Math.max(IRIS, r + 8);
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
      lids((R + 1) * (calm ? 1 : ramp(0, .35, t)), gap); g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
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
    if (calm) say(ON_PICK[pick], t);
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

  const stop = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  return { look: n => { pick = n; }, open, OPEN, stop };
};
