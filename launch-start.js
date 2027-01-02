// The start screen: a small one-eyed robot cat in the dark, one glowing line, two choices. launch.js runs it, launch-screen.js makes it look like a screen.
// From Barbatos' start-up: the single line, and the lines and circle that open after you press. From Signalis: the wire shape, and the
// tenth-of-a-second breaks with long calm gaps. From NieR: the thin line under the words, and letters that come apart.
// The cat is ours: only its eye moves. It follows the mouse, blinks, looks around when nothing happens, and its ring becomes the J.O.S.H. emblem's ring.

window.launchStart = (screen, box) => {
  const { g, W, H } = screen;
  const WHT = '#e6eefb', BLU = '#a9c3ea', DIM = '#7f93b5';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;      // /?launch can still bring someone here: no glitch, no moving around
  const EX = 640, EY = 222, ER = 112;                                       // the eye
  const LINE = 'Press any key to start', LX0 = 372, LX1 = 908, LY = 462;
  // launch.css puts the real buttons on the same spots
  const PICKS = [['Start', 372, 548, 252, 56], ['Skip to the site', 656, 548, 252, 56]];
  const ON_PICK = ['', 'Ready when you are. It takes about 30 seconds.', "That's okay. I'll be here."];
  const IDLE = ['No rush.', 'Any key works. Even that one.', "Let's see who blinks first.", 'I lost.', 'Still here. You too, I see.'];
  const SLIPS = ['It is dark in here', 'Is someone there?', 'Please press a key'];      // what it says when it breaks for a moment

  const clamp = x => Math.min(1, Math.max(0, x));
  const ramp = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const any = (a, b) => a + Math.random() * (b - a);
  const term = z => `${z}px VT323, monospace`;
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

  // the wire shape in the eye: an icosahedron with its twin (a dodecahedron) around it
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
  const SHAPE = [...wires(dod, 1), ...wires(ico, .74)];

  // ---------- what it is doing right now ----------
  let pick = 0, raf = 0, last = performance.now();
  const born = last;
  const eye = { x: 0, y: 0, tx: 0, ty: 0, lid: calm ? 1 : 0, pupil: 1, open: 1, mouse: -9, wander: 3, blink: 4, twice: false };
  const light = { x: EX, y: 330 };
  const pulse = { at: 0, every: 2.6 };
  const voice = { text: '', from: 0, next: 8, n: 0 };
  const glitch = { at: 6.5, until: 0, slip: '', again: false };
  let seed = 1, seedAt = 0;

  const clock = () => (performance.now() - born) / 1000;
  const aim = (x, y) => { const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 380); eye.tx = dx / d * far; eye.ty = dy / d * far; };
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
    if (pick) { const [, x, y, w, h] = PICKS[pick - 1]; aim(x + w / 2, y + h / 2); }
    else if (t - eye.mouse > 3.5 && t > eye.wander) {
      Math.random() < .35 ? aim(EX, EY) : aim(EX + any(-420, 420), EY + any(-160, 330));
      eye.wander = t + any(.7, 2.6);
    }
    eye.x = ease(eye.x, eye.tx, 11); eye.y = ease(eye.y, eye.ty, 11);
    eye.pupil = ease(eye.pupil, pick === 1 ? 1.5 : pick === 2 ? .75 : 1, 7);
    // blinking: down and up in about a sixth of a second, sometimes twice
    if (t > eye.blink + .17) { eye.twice = !eye.twice && Math.random() < .25; eye.blink = t + (eye.twice ? .08 : any(2.2, 6.5)); }
    const shut = t > eye.blink ? Math.sin(clamp((t - eye.blink) / .17) * Math.PI) : 0;
    eye.open = ease(eye.open, pick === 2 ? .72 : 1, 9);
    eye.lid = ramp(.35, .95, t) * eye.open * (1 - shut);

    light.x = ease(light.x, light.tx || EX, 2.5); light.y = ease(light.y, light.ty || 330, 2.5);
    pulse.every = ease(pulse.every, pick === 1 ? 1.15 : pick === 2 ? 3.6 : 2.6, 3);
    pulse.at = (pulse.at + dt / pulse.every) % 1;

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

  // the wire shape never moves, so it only has to be worked out once
  const BODY = (() => {
    const ct = Math.cos(.35), st = Math.sin(.35), put = ([x, y, z]) => [x * 84, (y * ct - z * st) * 84, y * st + z * ct];
    return SHAPE.map(([p, q]) => { const A = put(p), B = put(q); return [A, B, clamp((A[2] + B[2]) / 4 + .5)]; });
  })();

  // cat ears: they stand on the ring. up: 1 is standing, 0 is folded into the ring
  function ears(a, up) {
    if (up <= 0) return;
    const on = (q, r) => [Math.cos(q) * r, Math.sin(q) * r];
    g.lineJoin = 'round';
    [-1, 1].forEach(s => {
      const ear = (from, to, foot, tip) => {
        const q = d => -Math.PI / 2 + s * d, [x1, y1] = on(q(from), foot), [x2, y2] = on(q(to), foot), [x3, y3] = on(q(.63), mix(foot, tip, up));
        const [c1, d1] = on(q(mix(from, .63, .42)), mix(foot, tip, up * .62)), [c2, d2] = on(q(mix(to, .63, .3)), mix(foot, tip, up * .62));
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(c1, d1, x3, y3); g.quadraticCurveTo(c2, d2, x2, y2);
      };
      ear(.3, .98, ER, 170); g.globalAlpha = a * .95; g.strokeStyle = BLU; g.lineWidth = 2.2; g.stroke();
      ear(.44, .86, ER + 5, 154); g.globalAlpha = a * .13; g.fillStyle = BLU; g.fill(); g.globalAlpha = a * .45; g.lineWidth = 1.3; g.stroke();
    });
  }

  // the tail: starts at the lower right, curls up, sways slowly. out: 1 is all of it, 0 is pulled in
  function tail(t, a, out) {
    if (out <= 0) return;
    const sway = calm ? 0 : Math.sin(t * 1.1) * .8 + Math.sin(t * .47) * .4, N = 30, mid = [];
    let [x, y] = [Math.cos(.82) * ER, Math.sin(.82) * ER], q = .5;
    for (let n = 0; n <= N; n++) {
      const u = n / N;
      mid.push([x, y, q, mix(8.5, 4.5, u)]);
      // right, then up, then the tip curls over. the sway grows toward the tip
      q -= (u < .62 ? .098 : -.135) + sway * .03 * u;
      x += Math.cos(q) * 6.6; y += Math.sin(q) * 6.6;
    }
    const len = Math.max(1, Math.round(N * out)), side = (n, s) => { const [x, y, q, w] = mid[n]; return [x - Math.sin(q) * w * s, y + Math.cos(q) * w * s]; };
    g.beginPath(); g.moveTo(...side(0, 1));
    for (let n = 1; n <= len; n++) g.lineTo(...side(n, 1));
    const [tx, ty, tq, tw] = mid[len]; g.arc(tx, ty, tw, tq + Math.PI / 2, tq - Math.PI / 2, true);
    for (let n = len; n >= 0; n--) g.lineTo(...side(n, -1));
    g.lineJoin = 'round'; g.strokeStyle = BLU; g.globalAlpha = a * .95; g.lineWidth = 2.2; g.stroke();
    g.globalAlpha = a * .4; g.lineWidth = 1.3;
    for (let n = 5; n < len; n += 5) seg(...side(n, 1), ...side(n, -1));       // stripes
  }

  // One eye in a body that holds still. From WALL-E's AUTO: a round shell with a dark round socket in the middle. From HAL 9000: the glass
  // ring and the soft light around a small bright center. From Portal's Wheatley: the eye slides in its socket, and lids close over it.
  // grow: 1 is normal, bigger while it opens into the emblem. cat: 1 is ears and tail out, 0 is tucked into the ring
  function drawEye(t, a = 1, grow = 1, cat = 1) {
    if (a <= 0) return;
    const lid = clamp(eye.lid), here = a * (calm ? 1 : ramp(.1, .7, t)), EYE = 47;
    g.save(); g.translate(EX, EY); g.scale(grow, grow);
    // the body: ears, tail, shell, marks, wire shape
    tail(t, here, cat); ears(here, cat);
    g.globalAlpha = here * .6 * cat; g.strokeStyle = BLU; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, ER, 0, 7); g.stroke();
    g.strokeStyle = DIM;
    for (let n = 0; n < 60; n++) {
      const q = n * Math.PI / 30, big = n % 15 === 0;
      g.globalAlpha = here * (big ? .9 : .4); g.lineWidth = big ? 2.4 : 1.3;
      seg(Math.cos(q) * (ER - 7), Math.sin(q) * (ER - 7), Math.cos(q) * (ER - (big ? 19 : 13)), Math.sin(q) * (ER - (big ? 19 : 13)));
    }
    g.strokeStyle = BLU;
    BODY.forEach(([A, B, near]) => { g.globalAlpha = here * mix(.08, .7, near); g.lineWidth = mix(1, 1.8, near); seg(A[0], A[1], B[0], B[1]); });
    // the socket: a dark hole in the body with a ring around it
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, EYE + 5, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = here * .9; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, EYE + 5, 0, 7); g.stroke();

    // the lids: only what is between them shows. the eye behind them keeps its shape
    const gap = Math.max(.01, lid) * EYE, px = eye.x * 25, py = eye.y * 25 * mix(.1, 1, eye.open), r = 15 * eye.pupil * (1 + .04 * Math.sin(t * 1.9));
    g.save(); g.beginPath(); g.ellipse(0, 0, EYE, gap, 0, 0, 7); g.clip();
    const shine = g.createRadialGradient(px, py, 0, px, py, 50);
    shine.addColorStop(0, 'rgba(169,195,234,.5)'); shine.addColorStop(.55, 'rgba(110,145,200,.2)'); shine.addColorStop(1, 'rgba(110,145,200,.03)');
    g.globalAlpha = a; g.fillStyle = shine; g.fillRect(-EYE, -EYE, EYE * 2, EYE * 2);
    g.strokeStyle = BLU; g.lineWidth = 1.6; g.globalAlpha = a * .75; const R = Math.max(31, r + 8); g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke();
    g.globalAlpha = a * .4; g.lineWidth = 1.2;
    for (let n = 0; n < 28; n++) { const q = n * Math.PI / 14; seg(px + Math.cos(q) * (r + 5), py + Math.sin(q) * (r + 5), px + Math.cos(q) * (R - 3), py + Math.sin(q) * (R - 3)); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = a; g.strokeStyle = WHT; g.lineWidth = 2.8; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke();
    g.fillStyle = WHT; g.beginPath(); g.arc(px - r * .3, py - r * .34, 3.8, 0, 7); g.fill();
    g.restore();
    // the edge of the lids. shut, it is a line of light across the socket
    const shut = 1 - clamp(lid / .25);
    if (lid < .98) {
      g.globalAlpha = here * .16; g.fillStyle = BLU; g.beginPath(); g.arc(0, 0, EYE + 5, 0, 7); g.ellipse(0, 0, EYE, gap, 0, 0, 7); g.fill('evenodd');
      const half = EYE * (calm ? 1 : ramp(0, .35, t));
      g.globalAlpha = a * mix(.7, 1, shut); g.strokeStyle = shut > 0 ? WHT : BLU; g.lineWidth = mix(1.8, 2.8, shut);
      g.beginPath(); g.ellipse(0, 0, half, gap, 0, 0, 7); g.stroke();
    }
    g.restore(); g.globalAlpha = 1;
  }

  function prompt(t, a, slip) {
    const s = slip || typedLine(t);
    g.globalAlpha = a; g.font = term(47); g.fillStyle = WHT; spaced(3);
    const x = EX - g.measureText(slip || LINE).width / 2;
    g.fillText(s, x, 432);
    if (calm || t % 1.06 < .6 || (t > 1 && t < typing[typing.length - 1][0])) g.fillRect(x + g.measureText(s).width + 5, 426, 20, 5);
    spaced(0); g.globalAlpha = 1;
  }

  // the thin line, with a heartbeat running along it. it speeds up when you point at Start
  function heartbeat(t, a) {
    const open = calm ? 1 : ramp(.5, 1.2, t), mid = (LX0 + LX1) / 2, half = (LX1 - LX0) / 2 * open, head = mix(LX0 - 40, LX1 + 150, pulse.at);
    const beat = u => u < -1 || u > 1 ? 0 : -Math.sin(u * Math.PI * 2.5) * Math.pow(1 - Math.abs(u), 1.3);
    g.strokeStyle = BLU; g.lineWidth = 1.8; g.lineJoin = 'round';
    let px = mid - half, py = LY;
    for (let x = px + 3; x <= mid + half; x += 3) {
      const edge = clamp((half - Math.abs(x - mid)) / 60), y = LY + (calm ? 0 : beat((x - head) / 26) * 15 * edge), behind = head - x;
      g.globalAlpha = a * edge * (calm ? .5 : .3 + .7 * (behind > -26 ? Math.exp(-Math.max(0, behind) / 90) : 0));
      seg(px, py, x, y); px = x; py = y;
    }
    g.globalAlpha = 1;
  }

  // leave: 0 to 1, the two boxes slide apart
  function picks(t, a, leave = 0) {
    PICKS.forEach(([label, x, y, w, h], i) => {
      const lit = pick === i + 1, dx = (i ? 1 : -1) * leave * 150;
      g.globalAlpha = a * (calm ? 1 : ramp(.25 + i * .12, .6 + i * .12, t));
      g.font = term(32); g.textAlign = 'center';
      // the one you point at lights up from inside, with a mark on each side
      const A = g.globalAlpha;
      if (lit) {
        g.globalAlpha = A * .2; g.fillStyle = BLU; g.fillRect(x + dx, y, w, h); g.globalAlpha = A;
        g.fillRect(x + dx + 12, y + h / 2 - 5, 5, 10); g.fillRect(x + dx + w - 17, y + h / 2 - 5, 5, 10);
      }
      g.strokeStyle = lit ? WHT : i ? '#4a6490' : '#7f9cc9'; g.lineWidth = lit ? 2.4 : 1.8; g.strokeRect(x + dx, y, w, h);
      g.fillStyle = lit || !i ? WHT : BLU; g.fillText(label, x + dx + w / 2, y + 38);
      g.textAlign = 'left';
    });
    g.globalAlpha = 1;
  }

  function speak(t, a) {
    if (!voice.text) return;
    const n = Math.floor((t - voice.from) * 38);
    g.font = term(25); g.fillStyle = BLU;
    g.globalAlpha = a * (pick ? .9 : .9 * (1 - ramp(3.7, 4.2, t - voice.from)));
    g.fillText(calm ? voice.text : voice.text.slice(0, n), EX - g.measureText(voice.text).width / 2, 656);
    g.globalAlpha = 1;
  }

  // a new way of being broken about every 50 thousandths of a second
  const shake = t => { if (t - seedAt > .05 || t < seedAt) { seed = 1 + Math.floor(Math.random() * 97); seedAt = t; } return seed; };

  function draw(t, dt) {
    live(t, dt);
    if (calm) say(ON_PICK[pick], t);
    const broken = t < glitch.until;
    screen.clear();
    drawEye(t); prompt(t, 1, broken && t > 4 ? glitch.slip : ''); heartbeat(t, 1); picks(t, 1); speak(t, 1);
    screen.show({ heat: .2 + .012 * Math.sin(t * 1.3), gx: light.x, gy: light.y, hit: broken ? .85 : 0, seed: shake(t) });
  }

  const tick = now => {
    raf = requestAnimationFrame(tick);
    draw((now - born) / 1000, Math.min(.1, Math.max(0, (now - last) / 1000))); last = now;
  };
  raf = requestAnimationFrame(tick);

  // ---------- after you press start: no glitch from here on. the ears and tail tuck into the ring, lines and the circle open from the middle, the circle goes to where J.O.S.H. needs it ----------
  const OPEN = 1.75;
  function open(t, to) {
    const now = clock(), e = ramp(.2, .7, t), go = ramp(1.1, 1.7, t), gone = 1 - ramp(.18, .42, t), out = ramp(.28, .8, t), fade = 1 - ramp(1, 1.4, t);
    if (!calm) { eye.lid = mix(eye.lid, 1.06, .3); eye.x *= .85; eye.y *= .85; eye.pupil = mix(eye.pupil, 2.1, .12); }
    screen.clear();
    drawEye(now, 1 - ramp(.25, .62, t), 1 + e * .9, 1 - ramp(0, .28, t));
    prompt(99, gone); heartbeat(99, gone); picks(99, gone, ramp(.15, .42, t));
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
      g.globalAlpha = fade; g.font = term(44); g.fillStyle = WHT; spaced(3);
      g.fillText('Oh, hi.'.slice(0, Math.max(0, Math.floor((t - .42) * 28))), EX - g.measureText('Oh, hi.').width / 2, 373);
      spaced(0); g.globalAlpha = 1;
    }
    const k = ramp(.3, 1.6, t);
    screen.show({ heat: mix(.2, .34, k), gx: mix(light.x, 580, k), gy: mix(light.y, 360, k) });
  }

  const stop = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  return { look: n => { pick = n; }, open, OPEN, stop };
};
