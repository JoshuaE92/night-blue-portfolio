// The loading screen: start screen, the robot's operating system, launch into space, playable cockpit asteroid dodge, then crash landing on the homepage.
// index.html's head decides who sees it.
(() => {
  const root = document.documentElement, box = document.getElementById('launch');
  if (!box || !root.classList.contains('launching')) return;
  window.launchReady = true;
  const A = 'assets/launch/';
  const W = 1280, H = 720;
  const DODGE_AT = 8.28;      // right after "COAST CLEAR" appears, right before the video's rock spawns
  const FORCED_AT = 6.8;      // seconds of dodging before the unavoidable mega-asteroid arrives
  const qs = new URLSearchParams(location.search);
  const playTest = qs.get('launch') === 'play' || qs.has('play');
  const initSpeed = Math.min(2, Math.max(0.1, parseFloat(qs.get('speed')) || 1));

  // the start screen: launch-start.js draws it. these are the real buttons, on top of the drawn ones. their words only show if the drawing can't
  box.innerHTML = `<div class="ls-stage">
    <video class="ls-spin" src="${A}spin.mp4" muted loop playsinline preload="auto" hidden></video>
    <video class="ls-film" muted playsinline preload="none" hidden></video>
    <video class="ls-impact" muted playsinline preload="none" hidden></video>
    <canvas class="ls-game" width="${W}" height="${H}" hidden></canvas>
    <canvas class="ls-os" aria-hidden="true"></canvas>
    <button type="button" class="ls-next" aria-label="The robot's operating system is loading. Skip to the launch" hidden></button>
    <button type="button" class="ls-go">Start</button>
    <button type="button" class="ls-skip">Skip to the site</button></div>`;

  const $ = s => box.querySelector(s);
  const stage = $('.ls-stage'), go = $('.ls-go'), skip = $('.ls-skip');
  const film = $('.ls-film'), impact = $('.ls-impact'), spin = $('.ls-spin'), game = $('.ls-game');
  const osc = $('.ls-os'), next = $('.ls-next');
  const ctx = game.getContext('2d');
  // sound is extra: without launch-sound.js everything below still works, silently
  const snd = window.launchSound || { load() {}, ready() {}, start() {}, play() {}, loop() {}, follow() {}, stop() {} };
  const quiet = v => v.play().catch(() => {});
  let state = 'menu', wait, raf = 0, os = null, devBar = null;
  let timeScale = playTest ? initSpeed : 1, paused = false, endless = playTest;

  const screen = window.launchScreen && window.launchStart && !playTest ? launchScreen(osc) : null;
  const first = screen && launchStart(screen, stage);
  if (first) stage.classList.add('drawn');
  osc.addEventListener('webglcontextlost', () => stage.classList.remove('drawn'));
  let lit = 0;
  const show = n => {
    if (n && n !== lit) snd.play('whoosh', { vol: .6, rate: n === 1 ? 1 : .92, pan: n === 1 ? -.3 : .3, one: 'wing' });      // each wing from its own side
    lit = n;
    [go, skip].forEach((b, i) => b.classList.toggle('lit', i + 1 === n)); if (first) first.look(n);
  };
  quiet(spin);      // the robot in the J.O.S.H. emblem

  // nothing behind the loading screen can be clicked, tabbed to or read out until it is gone
  const rest = on => [...document.body.children].forEach(el => { if (el !== box) el.inert = on; });
  const block = () => state !== 'gone' && rest(true);
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', block) : block();
  box.focus();

  // preload images needed for the playable cockpit dodge
  const imgs = {};
  const loadImg = (k, src) => {
    if (imgs[k]) return;
    const i = new Image();
    i.src = src;
    imgs[k] = i;
  };
  const load = () => {
    if (!film.src) { film.preload = 'auto'; film.src = A + 'launch.mp4?v=2'; }
    if (!impact.src) { impact.preload = 'auto'; impact.src = A + 'impact.mp4?v=2'; }
    snd.load();
    loadImg('fg', A + 'cockpit-fg.webp?v=2');
    if (document.fonts) document.fonts.load('20px Achron').catch(() => {});
    loadImg('bg', 'assets/bg/picture-hubble-starfield.webp');
  };
  addEventListener('load', () => state === 'menu' && load());

  // ---------- low-poly 3D asteroid mesh (matches launch.mp4's faceted rock) ----------
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function makeRockMesh(seed) {
    let s = seed | 0 || 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const t = (1 + Math.sqrt(5)) / 2;
    const baseV = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ].map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
    const baseF = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
    ];
    // split twice: 162 corners, 320 flat faces, enough for craters to read when a rock fills the glass
    const verts = baseV.map(v => v.slice());
    const midCache = new Map();
    const mid = (a, b) => {
      const k = a < b ? a + ',' + b : b + ',' + a;
      if (midCache.has(k)) return midCache.get(k);
      const va = verts[a], vb = verts[b];
      const x = va[0] + vb[0], y = va[1] + vb[1], z = va[2] + vb[2];
      const l = Math.hypot(x, y, z);
      const idx = verts.length;
      verts.push([x / l, y / l, z / l]);
      midCache.set(k, idx);
      return idx;
    };
    let faces = baseF;
    for (let n = 0; n < 2; n++) faces = faces.flatMap(([a, b, c]) => {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
    const pits = Array.from({ length: 6 }, () => {
      const z = rnd() * 2 - 1, a = rnd() * 6.283, q = Math.sqrt(1 - z * z);
      return [q * Math.cos(a), q * Math.sin(a), z, .3 + rnd() * .28];      // a direction, and how wide
    });
    const p1 = rnd() * 6, p2 = rnd() * 6, p3 = rnd() * 6;
    const sx = 1.08 + rnd() * 0.25, sy = 0.85 + rnd() * 0.22, sz = 0.85 + rnd() * 0.22;
    for (const v of verts) {
      const [x, y, z] = v;
      const n = 0.16 * Math.sin(x * 3.2 + p1) * Math.sin(y * 2.9 + p2)
              + 0.10 * Math.sin(y * 5.8 + z * 5.1 + p3)
              + 0.05 * Math.cos(x * 9.5 + z * 8.2);
      let q = 1 + n + (rnd() - .5) * .05;
      for (const [a, b, c, wide] of pits) {
        const far = Math.acos(clamp(x * a + y * b + z * c, -1, 1)) / wide;
        if (far < 1) q -= wide * .42 * (1 - far * far);      // a bowl
        else if (far < 1.35) q += .03;                       // and its rim
      }
      v[0] = x * q * sx;
      v[1] = y * q * sy;
      v[2] = z * q * sz;
    }
    return { verts, faces };
  }
  const ROCK_MESHES = [101, 217, 389, 523, 733].map(makeRockMesh);

  // Mech OS palette (matched directly to docs/loading/v12/src/inside.html)
  const PAL = {
    bg: '#070c16',
    trough: '#24344f',
    line: '#8fa6c9',
    hi: '#a9c3ea',
    wht: '#e6eefb',
    dim: '#a9b8cf',
    amb: '#d89b48',
    red: '#a32c29',
    redTx: '#e0665c',
    redBg: '#120506'
  };

  // Achron like the rest of the loading screen. sizes are the film's, which were set in a narrower font, so they come out at two thirds
  const type = z => { ctx.font = `${z * .66}px Achron, monospace`; if ('wordSpacing' in ctx) ctx.wordSpacing = -.16 * .66 * z + 'px'; };
  const fitType = (text, z, room) => { do type(z--); while (z > 12 && ctx.measureText(text).width > room); };

  // the start screen's shape: a thin line, two cut corners, two small notches
  function plate(x, y, w, h, c = 14) {
    ctx.beginPath();
    [[c, 0], [w * .56, 0], [w * .56 + 4, 4], [w, 4], [w, h - c], [w - c, h], [w * .46, h], [w * .46 - 4, h - 4], [0, h - 4], [0, c]].forEach(([a, b]) => ctx.lineTo(x + a, y + b));
    ctx.closePath();
  }

  // ---------- his window: the one-eyed robot flies alone, so everything said in here is him ----------
  const SAY = {
    HEAD: 'OW. MY HEAD.', CHEST: 'OW. MY CHEST.', 'L-ARM': 'I NEED THAT ARM.', 'R-ARM': 'I NEED THAT ARM.', LEGS: 'I NEED THOSE LEGS.'
  };
  const newFace = () => ({ text: 'COAST CLEAR', at: -9, x: 0, y: 0, lid: 1, blink: 1.6, spin: .1, buzz: 0, cut: 1, said: {} });
  function say(d, text, once) {
    const f = d.face;
    if (once) { if (f.said[once]) return; f.said[once] = true; }
    f.text = text; f.at = d.t;
  }
  function moveFace(d, dt) {
    const f = d.face;
    let near = null;
    for (const k of d.rocks) if (k.z > .8 && k.z < 20 && (!near || k.z < near.z)) near = k;
    if (near && near.z < 13 && !near.forced) say(d, 'MOSTLY CLEAR', 'first');
    // he watches the nearest rock. his window hangs on the right, so a rock in the middle is to his left
    const p = near && rockScreenPos(near, d.playerX, d.bank);
    let tx = p ? clamp((p.x - 1020) / 620, -.85, .85) : Math.sin(d.t * 1.3) * .5, ty = p ? clamp((p.y - 170) / 420, -.5, .5) : 0;
    const k = 1 - Math.exp(-9 * dt);
    f.x += (tx - f.x) * k; f.y += (ty - f.y) * k;
    f.spin += dt * .22; f.buzz = Math.max(0, f.buzz - dt * 1.6);
    f.blink -= dt;
    if (f.blink < -.16) f.blink = 1.8 + Math.random() * 2.6;
    f.lid = f.blink < 0 ? Math.abs(f.blink + .08) / .08 : 1;
  }
  function drawFace(d) {
    const x = 889, y = 60, w = 262, h = 274, ih = 222, f = d.face, hurt = d.hitFlash > 0 || d.forcedSpawned;
    const line = hurt ? '#d9a3a0' : PAL.dim;
    ctx.save();
    plate(x, y, w, h, 22); ctx.fillStyle = PAL.bg; ctx.fill();
    ctx.save(); ctx.clip();
    const q = ctx.createRadialGradient(x + w / 2, y + ih / 2 + 7, 10, x + w / 2, y + ih / 2 + 7, w * .7);
    q.addColorStop(0, hurt ? '#3a1a1e' : '#1c2a41'); q.addColorStop(1, PAL.bg);
    ctx.fillStyle = q; ctx.fillRect(x, y, w, ih);
    if (window.launchEye) for (let i = 0; i < 2; i++) launchEye.draw(ctx, x + w / 2, y + ih / 2 + 7, 116, { lookX: f.x, lookY: f.y, lid: f.lid, pupil: hurt ? 1.35 : 1, spin: f.spin, t: d.t, buzz: f.buzz, seed: Math.floor(d.t / .05), scratch: f.cut });      // twice: his lines are thin, and this is small
    ctx.fillStyle = 'rgba(3, 6, 14, .28)';
    for (let i = 0; i < ih; i += 4) ctx.fillRect(x, y + i, w, 1.5);
    ctx.fillStyle = line;
    ctx.beginPath(); ctx.moveTo(x + w - 50, y); ctx.lineTo(x + w - 22, y); ctx.lineTo(x + w - 40, y + 30); ctx.lineTo(x + w - 68, y + 30); ctx.fill();
    ctx.globalAlpha = .55; ctx.fillRect(x, y + ih, w, 2);
    ctx.restore();
    ctx.textAlign = 'start'; ctx.fillStyle = PAL.wht;
    fitType(f.text, 32, w - 36);
    ctx.fillText(f.text.slice(0, Math.ceil(clamp((d.t - f.at) / .3, 0, 1) * f.text.length)), x + 18, y + ih + 32);
    plate(x, y, w, h, 22); ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawHazardBar(x, y, w, h, offset) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = PAL.redBg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PAL.red;
    for (let i = -2; i < w / 22 + 2; i++) {
      const a = x + i * 22 + (offset % 22);
      ctx.beginPath();
      ctx.moveTo(a, y + h);
      ctx.lineTo(a + h, y);
      ctx.lineTo(a + h + 11, y);
      ctx.lineTo(a + 11, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMiniHex(x, y, r, label) {
    ctx.save();
    const hex = rad => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = x + rad * Math.cos(a), py = y + rad * Math.sin(a);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    ctx.fillStyle = PAL.redBg;
    hex(r); ctx.fill();
    ctx.fillStyle = PAL.red;
    hex(r - 3); ctx.fill();
    ctx.strokeStyle = PAL.redBg;
    ctx.lineWidth = 2;
    hex(r - 8); ctx.stroke();
    ctx.fillStyle = PAL.redBg;
    ctx.fillRect(x - r * 0.72, y - 11, r * 1.44, 22);
    type(20);
    ctx.fillStyle = PAL.redTx;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 6);
    ctx.restore();
  }

  // ---------- playable cockpit dodge minigame ----------
  const MAX_X = 1.85;
  const FOCAL = 620;
  let dodge = null;

  function onPointer(e) {
    if (state !== 'dodge' || !dodge) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    dodge.mouseX = nx * W;
    dodge.mouseY = ny * H;
    dodge.targetX = clamp((nx * 2 - 1) * 1.5, -1, 1) * MAX_X;
    dodge.moved = true;
  }

  function rockScreenPos(rock, playerX, bank) {
    const rxOff = rock.x - playerX;
    const invZ = FOCAL / Math.max(0.35, rock.z);
    const wx = rxOff * invZ;
    const wy = (rock.y * invZ) - H * 0.035; // relative to center (W/2, H/2)
    const cb = Math.cos(bank), sb = Math.sin(bank);
    return {
      x: W * 0.5 + wx * cb - wy * sb,
      y: H * 0.5 + wx * sb + wy * cb,
      r: rock.r * invZ
    };
  }

  function findLockedRock(d) {
    let best = null, bestDist = Infinity;
    for (const rock of d.rocks) {
      if (rock.z <= 0.4 || rock.z > 30) continue;
      const p = rockScreenPos(rock, d.playerX, d.bank);
      const dist = Math.hypot(p.x - d.mouseX, p.y - d.mouseY);
      const lockR = Math.max(p.r * 1.5, 62);
      if (dist <= lockR && dist < bestDist) {
        best = { rock, p };
        bestDist = dist;
      }
    }
    return best;
  }

  function fireBlaster() {
    if (state !== 'dodge' || !dodge) return;
    const d = dodge;
    if (d.fireCd > 0) return;
    d.fireCd = 0.14;
    d.shake = Math.max(d.shake, 3.2);

    const lock = findLockedRock(d);
    const tx = lock ? lock.p.x : d.mouseX;
    const ty = lock ? lock.p.y : d.mouseY;
    const pan = Math.max(-.7, Math.min(.7, tx / W * 2 - 1));
    snd.play('shot', { vol: .3, pan, rate: .94 + Math.random() * .12 });
    d.beams.push({ tx, ty, life: 0.16, maxLife: 0.16, deflected: !!(lock && lock.rock.forced) });

    if (lock) {
      const { rock, p } = lock;
      if (rock.forced) {
        // Mega-asteroid shrugs off shots with amber-red sparks!
        d.deflectFlash = 0.35;
        snd.play('click', { vol: .4, pan, rate: 1.5 });
        d.bursts.push({ x: tx, y: ty, r: 14, maxR: 68, life: 0.24, maxLife: 0.24, color: PAL.amb });
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 240;
          d.shards.push({
            x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            size: 3 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
            life: 0.3, maxLife: 0.3, color: i % 2 ? PAL.amb : PAL.redTx
          });
        }
      } else {
        // Shatter the asteroid into flying chunks!
        const idx = d.rocks.indexOf(rock);
        if (idx !== -1) d.rocks.splice(idx, 1);
        d.blasted++;
        say(d, 'GOOD SHOT.', 'shot');
        snd.play(Math.random() < .5 ? 'rock' : 'rock2', { vol: Math.min(.8, .35 + p.r / 160), pan, rate: 1.15 - Math.min(.4, p.r / 300) });      // bigger on screen: louder and lower
        d.shake = Math.max(d.shake, 6.5);
        d.bursts.push({ x: p.x, y: p.y, r: Math.max(12, p.r * 0.4), maxR: Math.max(54, p.r * 1.7), life: 0.55, maxLife: 0.55, color: PAL.amb,
          puffs: Array.from({ length: 7 }, (_, i) => ({ a: i * .9 + Math.random() * .6, far: .25 + Math.random() * .6, size: .26 + Math.random() * .2, wait: Math.random() * .16 })) });
        const count = 10;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
          const sp = 110 + Math.random() * 240;
          d.shards.push({
            x: p.x + (Math.random() - 0.5) * p.r * 0.5,
            y: p.y + (Math.random() - 0.5) * p.r * 0.5,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            size: Math.max(5, Math.min(20, p.r * (0.18 + Math.random() * 0.22))),
            rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
            life: 0.46 + Math.random() * 0.16, maxLife: 0.62,
            color: tone(i % 3 === 0 ? 1 : i % 3 === 1 ? .6 : .4)
          });
        }
      }
    }
  }

  function onPointerDown(e) {
    if (state !== 'dodge' || !dodge) return;
    if (devBar && devBar.contains(e.target)) return;
    if (e.button !== undefined && e.button !== 0) return;
    onPointer(e);
    fireBlaster();
  }

  // UNIT-J body-part regions on cockpit-fg.webp (1280x270 at y=450) — tinted per-pixel on the 3D model only (no boxes)
  const BODY_PARTS = [
    { id: 'HEAD',  label: 'HEAD HIT',  x: 547, y: 505, w: 24, h: 29 },
    { id: 'CHEST', label: 'CHEST HIT', x: 546, y: 534, w: 26, h: 57 },
    { id: 'L-ARM', label: 'L-ARM HIT', x: 522, y: 524, w: 24, h: 78 },
    { id: 'R-ARM', label: 'R-ARM HIT', x: 572, y: 524, w: 22, h: 78 },
    { id: 'LEGS',  label: 'LEGS HIT',  x: 524, y: 591, w: 66, h: 76 }
  ];
  let redPartsCache = null;

  function buildRedParts(fgImg) {
    if (redPartsCache) return redPartsCache;
    if (!fgImg || !fgImg.complete || !fgImg.naturalWidth) return null;
    const out = {};
    for (const p of BODY_PARTS) {
      const c = document.createElement('canvas');
      c.width = p.w; c.height = p.h;
      const g = c.getContext('2d');
      g.drawImage(fgImg, p.x, p.y - 450, p.w, p.h, 0, 0, p.w, p.h);
      const id = g.getImageData(0, 0, p.w, p.h);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const luma = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        if (luma < 24 || d[i + 3] < 20) {
          d[i + 3] = 0;
        } else {
          // Recolor only the 3D robot armor pixels into shaded EVA crimson, keeping full 3D lighting detail
          const k = clamp((luma - 20) / 170, 0, 1);
          d[i]     = Math.round(clamp(78 + k * 172, 0, 255));
          d[i + 1] = Math.round(clamp(16 + k * 46, 0, 255));
          d[i + 2] = Math.round(clamp(16 + k * 42, 0, 255));
          d[i + 3] = Math.round(clamp((luma - 20) * 14, 0, 255));
        }
      }
      g.putImageData(id, 0, 0);
      out[p.id] = c;
    }
    redPartsCache = out;
    return out;
  }

  function pickHitPart(d, rock) {
    const avail = BODY_PARTS.filter(p => !d.damagedParts.includes(p.id));
    if (!avail.length) return BODY_PARTS[0];
    if (rock) {
      const dx = rock.x - d.playerX;
      const prefer = rock.y < -0.18 ? 'HEAD' : rock.y > 0.22 ? 'LEGS' : dx < -0.25 ? 'L-ARM' : dx > 0.25 ? 'R-ARM' : 'CHEST';
      const match = avail.find(p => p.id === prefer);
      if (match) return match;
    }
    return avail[Math.floor(Math.random() * avail.length)];
  }

  function applyHullHit(d, rock = null) {
    d.hp = Math.max(0, d.hp - 1);
    d.targetSync = d.hp === 2 ? 67 : d.hp === 1 ? 33 : 0;
    const part = pickHitPart(d, rock);
    if (!d.damagedParts.includes(part.id)) d.damagedParts.push(part.id);
    d.lastHitPart = part.label;
    d.hitFlash = 0.48;
    d.face.buzz = .8; d.face.cut++;
    say(d, SAY[part.id]);
    d.invuln = 0.35;
    d.shake = 18;
    if (d.hp > 0) { snd.play('hull', { vol: .9 }); snd.play('thud', { vol: .8 }); snd.play('alarm', { vol: .1, len: .5 }); }      // the last one is the film's
    return d.hp <= 0;
  }

  function drawConsoleLive(d) {
    // Only redraw the SYNC console screen once damaged (at 100% the baked cockpit-fg.webp is pixel-exact)
    if (d.hp === d.maxHp && d.damagedParts.length === 0) return;

    // Cockpit fg is drawn with slight horizontal stretch (W+112)/W = 1.0875, (278/270) = 1.0296
    const sx = (W + 112) / W, sy = 278 / 270;
    const cx = x => -W * 0.5 - 56 + x * sx;
    const cy = y => -270 + (y - 450) * sy;
    const cw = w => w * sx;
    const ch = h => h * sy;

    // 1. Recolor ONLY the damaged 3D robot model pixels red (zero boxes or borders)
    const parts = buildRedParts(imgs.fg);
    if (parts) {
      const pulse = 0.78 + 0.22 * Math.sin(d.t * 14);
      ctx.save();
      ctx.globalAlpha = pulse;
      for (const pid of d.damagedParts) {
        const p = BODY_PARTS.find(b => b.id === pid);
        const sprite = parts[pid];
        if (!p || !sprite) continue;
        ctx.drawImage(sprite, cx(p.x), cy(p.y), cw(p.w), ch(p.h));
      }
      ctx.restore();
    }

    // 2. Overwrite the right half of the console with live SYNC % + damaged status
    const px = cx(612), py = cy(492), pw = cw(166), ph = ch(166);
    ctx.save();
    ctx.fillStyle = '#04070c';
    ctx.fillRect(px, py, pw, ph);

    const pct = Math.max(0, Math.round(d.syncPct));
    const critical = d.hp <= 1;
    const numColor = (d.hitFlash > 0 || critical) ? PAL.redTx : PAL.amb;
    const barColor = critical ? PAL.red : PAL.amb;

    ctx.textAlign = 'start';
    type(32);
    ctx.fillStyle = PAL.dim;
    ctx.fillText('SYNC', cx(620), cy(525));

    type(74);
    ctx.fillStyle = numColor;
    ctx.fillText(pct + '%', cx(618), cy(584));

    // SYNC bar matching inside.html's exact bar geometry
    const bx = cx(620), by = cy(595), bw = cw(146), bh = ch(15);
    ctx.fillStyle = PAL.trough;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = barColor;
    ctx.fillRect(bx + 2, by + 2, Math.max(0, (bw - 4) * (pct / 100)), bh - 4);
    ctx.strokeStyle = critical ? PAL.red : PAL.line;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, bh);

    // Status line showing which body part took the hit
    type(28);
    ctx.fillStyle = (d.hitFlash > 0 || critical) ? PAL.redTx : PAL.amb;
    const statusTxt = critical && d.hitFlash <= 0 ? 'SYNC CRITICAL' : (d.lastHitPart || 'DAMAGED');
    ctx.fillText(statusTxt, cx(620), cy(642));

    // Subtle console CRT scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let sy2 = py; sy2 < py + ph; sy2 += 4) {
      ctx.fillRect(px, sy2, pw, 1.5);
    }
    ctx.restore();
  }

  function mountDevBar() {
    if (!playTest || devBar) return;
    devBar = document.createElement('div');
    devBar.className = 'ls-dev';
    devBar.innerHTML = `
      <button type="button" data-spd="0.25">0.25x</button>
      <button type="button" data-spd="0.5">0.5x</button>
      <button type="button" data-spd="1">1x</button>
      <button type="button" data-act="pause">PAUSE</button>
      <button type="button" data-act="endless">ENDLESS</button>
      <button type="button" data-act="hit" class="warn">TEST HIT</button>
      <button type="button" data-act="mega" class="warn">MEGA ROCK</button>
      <button type="button" data-act="reset">RESET</button>`;
    const syncUI = () => {
      devBar.querySelectorAll('[data-spd]').forEach(b => b.classList.toggle('on', !paused && Math.abs(parseFloat(b.dataset.spd) - timeScale) < 0.01));
      devBar.querySelector('[data-act="pause"]').classList.toggle('on', paused);
      devBar.querySelector('[data-act="endless"]').classList.toggle('on', endless);
    };
    devBar.addEventListener('pointerdown', e => e.stopPropagation());
    devBar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !dodge) return;
      if (b.dataset.spd) { timeScale = parseFloat(b.dataset.spd); paused = false; }
      else if (b.dataset.act === 'pause') { paused = !paused; }
      else if (b.dataset.act === 'endless') { endless = !endless; }
      else if (b.dataset.act === 'hit') { if (applyHullHit(dodge)) triggerImpact(); }
      else if (b.dataset.act === 'mega') {
        endless = false;
        if (!dodge.forcedSpawned) { dodge.forcedSpawned = true; spawnRock(dodge, true); }
      } else if (b.dataset.act === 'reset') {
        paused = false;
        dodge.t = 0; dodge.hp = dodge.maxHp; dodge.syncPct = 100; dodge.targetSync = 100;
        dodge.damagedParts.length = 0; dodge.lastHitPart = '';
        dodge.dodged = 0; dodge.blasted = 0;
        dodge.hitFlash = 0; dodge.invuln = 0; dodge.deflectFlash = 0;
        dodge.forcedSpawned = false; dodge.wave = 0; dodge.nextSpawn = 0.22;
        dodge.rocks.length = 0; dodge.beams.length = 0; dodge.bursts.length = 0; dodge.shards.length = 0;
      }
      syncUI();
    });
    syncUI();
    stage.appendChild(devBar);
    devBar._sync = syncUI;
  }

  function startDodge(direct = false) {
    if (!direct && state !== 'film-pre') return;
    state = 'dodge';
    snd.loop('cockpit', .2);
    clearTimeout(wait);

    // Grab current video frame so frame 0 of the canvas matches launch.mp4 seamlessly
    let snap = null;
    if (!direct) {
      try {
        snap = document.createElement('canvas');
        snap.width = W; snap.height = H;
        snap.getContext('2d').drawImage(film, 0, 0, W, H);
      } catch (e) { snap = null; }
      film.pause();
    }

    game.classList.remove('fade');
    game.hidden = false;
    mountDevBar();

    // 84 animated 3D warp star streaks (fast space cruise)
    const stars = Array.from({ length: 84 }, () => ({
      x: (Math.random() - 0.5) * 9,
      y: (Math.random() - 0.5) * 5.2,
      z: 1 + Math.random() * 22,
      s: 18 + Math.random() * 26
    }));

    dodge = {
      t: 0,
      last: performance.now(),
      playerX: 0,
      targetX: 0,
      mouseX: W * 0.5,
      mouseY: H * 0.465,
      vx: 0,
      bank: 0,
      shake: 0,
      hp: 3,
      maxHp: 3,
      syncPct: 100,
      targetSync: 100,
      damagedParts: [],
      lastHitPart: '',
      hitFlash: 0,
      invuln: 0,
      fireCd: 0,
      deflectFlash: 0,
      moved: false,
      dodged: 0,
      blasted: 0,
      nextSpawn: 0.22,
      wave: 0,
      forcedSpawned: false,
      snap,
      stars,
      rocks: [],
      beams: [],
      bursts: [],
      shards: [],
      keys: { l: false, r: false },
      face: newFace()
    };

    addEventListener('pointermove', onPointer);
    addEventListener('mousemove', onPointer);
    addEventListener('pointerdown', onPointerDown);
    raf = requestAnimationFrame(tickDodge);
  }

  function spawnRock(d, forced = false) {
    if (forced) {
      // Unavoidable mega-asteroid + two flanking rocks that close off the entire cockpit view
      d.rocks.push({
        x: d.playerX * 0.65,
        y: 0.08,
        z: 29,
        vz: 21.5,
        r: 3.85,
        rx: 0.3, ry: 0.7, rz: 0.2,
        vrx: 0.85, vry: 1.3, vrz: 0.5,
        mesh: ROCK_MESHES[0],
        forced: true,
        passed: false
      });
      [-2.8, 2.8].forEach((ox, idx) => {
        d.rocks.push({
          x: d.playerX + ox,
          y: (idx ? -0.35 : 0.35),
          z: 31 + idx * 1.5,
          vz: 20.5,
          r: 1.4,
          rx: idx, ry: idx * 2, rz: 0,
          vrx: 1.4, vry: 1.8, vrz: 0.9,
          mesh: ROCK_MESHES[(idx + 2) % ROCK_MESHES.length],
          forced: false,
          passed: false
        });
      });
      return;
    }

    const w = d.wave++;
    // Wave 0 aims directly at center so passive viewers (and automated tests) hit quickly;
    // later waves alternate between tracking the player's lane and flanking lanes with clear dodge gaps.
    let x;
    if (w === 0) {
      x = 0.05;
    } else if (w % 2 === 1) {
      x = clamp(d.playerX + (Math.random() - 0.5) * 0.55, -MAX_X, MAX_X);
    } else {
      const side = d.playerX > 0 ? -1 : 1;
      x = clamp(side * (0.45 + Math.random() * 0.95), -MAX_X * 1.1, MAX_X * 1.1);
    }
    const r = 0.52 + Math.random() * 0.28;
    d.rocks.push({
      x,
      y: (Math.random() - 0.5) * 0.55,
      z: 28 + Math.random() * 4,
      vz: 16.2 + Math.min(d.t * 0.95, 6.2) + Math.random() * 2.0,
      r,
      rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      vrx: (Math.random() - 0.5) * 3.0,
      vry: (Math.random() - 0.5) * 3.0,
      vrz: (Math.random() - 0.5) * 2.4,
      mesh: ROCK_MESHES[w % ROCK_MESHES.length],
      forced: false,
      passed: false
    });

    // Occasionally add a second flanking rock on later waves (keeping plenty of room to dodge)
    if (w >= 4 && Math.random() < 0.3) {
      const dir = x >= 0 ? -1 : 1;
      const fx = clamp(x + dir * (1.6 + Math.random() * 0.65), -MAX_X * 1.35, MAX_X * 1.35);
      d.rocks.push({
        x: fx,
        y: (Math.random() - 0.5) * 0.85,
        z: 31 + Math.random() * 4,
        vz: 15.8 + Math.min(d.t * 0.9, 5.5),
        r: 0.45 + Math.random() * 0.22,
        rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
        vrx: (Math.random() - 0.5) * 2.5,
        vry: (Math.random() - 0.5) * 2.5,
        vrz: (Math.random() - 0.5) * 2,
        mesh: ROCK_MESHES[(w + 2) % ROCK_MESHES.length],
        forced: false,
        passed: false
      });
    }
  }

  // five flat steps, navy in the shadow to off-white in the light: the robot's own paint
  const TONES = [[24, 33, 52], [51, 65, 90], [92, 106, 130], [150, 161, 180], [214, 219, 228]], HAZE = [38, 54, 84];
  const tone = (shade, far = 0) => {
    const c = TONES[shade < .3 ? 0 : shade < .48 ? 1 : shade < .68 ? 2 : shade < .9 ? 3 : 4];
    return `rgb(${c.map((v, i) => Math.round(v + (HAZE[i] - v) * far)).join()})`;
  };

  function drawRock(rock, playerX) {
    const { verts, faces } = rock.mesh;
    const cx = Math.cos(rock.rx), sx = Math.sin(rock.rx);
    const cy = Math.cos(rock.ry), sy = Math.sin(rock.ry);
    const cz = Math.cos(rock.rz), sz = Math.sin(rock.rz);
    const rxOff = rock.x - playerX;
    const ryOff = rock.y;
    const rzOff = rock.z;
    const r = rock.r;

    // Transform vertices
    const tv = new Array(verts.length);
    for (let i = 0; i < verts.length; i++) {
      let [x, y, z] = verts[i];
      // rot X
      let y1 = y * cx - z * sx, z1 = y * sx + z * cx;
      // rot Y
      let x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
      // rot Z
      let x3 = x2 * cz - y1 * sz, y3 = x2 * sz + y1 * cz;
      const wx = rxOff + x3 * r;
      const wy = ryOff + y3 * r;
      const wz = rzOff + z2 * r;
      const invZ = FOCAL / Math.max(0.25, wz);
      tv[i] = [wx, wy, wz, W * 0.5 + wx * invZ, H * 0.465 + wy * invZ];
    }

    // Painter-sort visible faces back-to-front
    const tris = [];
    for (let i = 0; i < faces.length; i++) {
      const [ia, ib, ic] = faces[i];
      const a = tv[ia], b = tv[ib], c = tv[ic];
      // Back-face cull in screen space
      const cross = (b[3] - a[3]) * (c[4] - a[4]) - (b[4] - a[4]) * (c[3] - a[3]);
      if (cross >= 0) continue;
      // World-space face normal for flat lighting
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      // Light from upper-left-front (matching launch.mp4's lit top-left facet tone)
      const diff = clamp(-(nx * 0.42 + ny * 0.58 + nz * 0.7), 0, 1);
      const rim = clamp(nx * 0.3 - ny * 0.25, 0, 1) * 0.18;
      const shade = 0.24 + diff * 0.76 + rim;
      tris.push({ a, b, c, z: (a[2] + b[2] + c[2]) / 3, shade });
    }
    tris.sort((p, q) => q.z - p.z);

    // drawn like a cel: a dark ink line around the whole rock, then flat steps of light. far away it fades into the blue
    const far = clamp((rzOff - 9) / 22, 0, .75);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#05080f';
    ctx.lineWidth = clamp(r * FOCAL / Math.max(.5, rzOff) * .07, 1.5, 9);
    ctx.beginPath();
    for (const { a, b, c } of tris) { ctx.moveTo(a[3], a[4]); ctx.lineTo(b[3], b[4]); ctx.lineTo(c[3], c[4]); ctx.closePath(); }
    ctx.stroke();

    for (let i = 0; i < tris.length; i++) {
      const { a, b, c, shade } = tris[i];
      ctx.fillStyle = ctx.strokeStyle = tone(shade, far);
      ctx.beginPath();
      ctx.moveTo(a[3], a[4]);
      ctx.lineTo(b[3], b[4]);
      ctx.lineTo(c[3], c[4]);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = .8; ctx.stroke();      // closes the hairline gaps between faces
    }

    // Threat reticle around asteroids on a collision trajectory
    const screenX = W * 0.5 + (rxOff / Math.max(0.5, rzOff)) * FOCAL;
    const screenY = H * 0.465 + (ryOff / Math.max(0.5, rzOff)) * FOCAL;
    const screenR = (r / Math.max(0.5, rzOff)) * FOCAL;
    const threat = rock.forced || (Math.abs(rxOff) < r * 0.85 + 0.45 && rzOff < 16 && rzOff > 1.3);
    if (threat && screenR > 10 && screenR < 420) {
      const pad = Math.max(10, screenR * 1.15);
      const tk = Math.max(8, Math.min(22, pad * 0.35));
      ctx.strokeStyle = rock.forced ? 'rgba(224, 102, 92, 0.92)' : (rzOff < 6.5 ? 'rgba(224, 102, 92, 0.82)' : 'rgba(216, 155, 72, 0.6)');
      ctx.lineWidth = rock.forced ? 3 : 2;
      const x0 = screenX - pad, x1 = screenX + pad, y0 = screenY - pad, y1 = screenY + pad;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + tk); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tk, y0);
      ctx.moveTo(x1 - tk, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + tk);
      ctx.moveTo(x0, y1 - tk); ctx.lineTo(x0, y1); ctx.lineTo(x0 + tk, y1);
      ctx.moveTo(x1 - tk, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - tk);
      ctx.stroke();
    }
  }

  function drawCockpitGrid() {
    ctx.strokeStyle = 'rgba(185, 208, 238, 0.14)';
    ctx.lineWidth = 1.2;
    // Curved panoramic dome meridian lines
    for (let i = -5; i <= 5; i++) {
      const xTop = W * 0.5 + i * 135;
      const xMid = W * 0.5 + i * 155;
      ctx.beginPath();
      ctx.moveTo(xTop, 0);
      ctx.quadraticCurveTo(xMid, H * 0.5, xTop, H);
      ctx.stroke();
    }
    // Curved latitude lines
    for (let j = 1; j <= 4; j++) {
      const y = j * 140;
      const bend = (j - 2.5) * 26;
      ctx.beginPath();
      ctx.moveTo(0, y + bend);
      ctx.quadraticCurveTo(W * 0.5, y - bend * 0.6, W, y + bend);
      ctx.stroke();
    }
  }

  function tickDodge(now) {
    if (state !== 'dodge' || !dodge) return;
    const d = dodge;
    const rawDt = Math.min(0.05, Math.max(0.001, (now - d.last) / 1000));
    d.last = now;
    const dt = paused ? 0 : rawDt * timeScale;
    d.t += dt;

    // Keyboard steering support alongside mouse/pointer
    if (d.keys.l) { d.targetX = clamp(d.targetX - 4.6 * dt, -MAX_X, MAX_X); d.moved = true; }
    if (d.keys.r) { d.targetX = clamp(d.targetX + 4.6 * dt, -MAX_X, MAX_X); d.moved = true; }

    // Smooth lateral steering + cockpit roll/banking
    const prevX = d.playerX;
    if (dt > 0) {
      d.playerX += (d.targetX - d.playerX) * (1 - Math.exp(-22 * rawDt));
      d.vx = (d.playerX - prevX) / rawDt;
      const targetBank = clamp(-d.vx * 0.085, -0.24, 0.24);
      d.bank += (targetBank - d.bank) * (1 - Math.exp(-15 * rawDt));
    }
    d.shake = Math.max(0, d.shake - dt * 18);
    d.hitFlash = Math.max(0, d.hitFlash - dt);
    d.invuln = Math.max(0, d.invuln - dt);
    d.fireCd = Math.max(0, d.fireCd - rawDt);
    d.deflectFlash = Math.max(0, d.deflectFlash - dt);
    d.syncPct += (d.targetSync - d.syncPct) * (1 - Math.exp(-10 * rawDt));

    // Update laser beams, explosion rings, and shattered rock shards
    for (let i = d.beams.length - 1; i >= 0; i--) {
      d.beams[i].life -= dt;
      if (d.beams[i].life <= 0) d.beams.splice(i, 1);
    }
    for (let i = d.bursts.length - 1; i >= 0; i--) {
      d.bursts[i].life -= dt;
      if (d.bursts[i].life <= 0) d.bursts.splice(i, 1);
    }
    for (let i = d.shards.length - 1; i >= 0; i--) {
      const sh = d.shards[i];
      sh.life -= dt;
      if (sh.life <= 0) { d.shards.splice(i, 1); continue; }
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vr * dt;
    }

    // Spawn asteroids
    if (!endless && !d.forcedSpawned && d.t >= FORCED_AT) {
      d.forcedSpawned = true;
      snd.play('alarm', { vol: .12, len: 1 });
      spawnRock(d, true);
      say(d, d.blasted ? `${d.blasted} DOWN. NOW THIS?` : 'OK. THAT ONE IS BIG.');
    } else if (!d.forcedSpawned && d.t >= d.nextSpawn) {
      spawnRock(d, false);
      const gap = Math.max(0.56, 0.96 - d.t * 0.05);
      d.nextSpawn = d.t + gap;
    }

    // Update stars
    for (const st of d.stars) {
      st.z -= st.s * dt;
      if (st.z <= 0.35) {
        st.x = (Math.random() - 0.5) * 9;
        st.y = (Math.random() - 0.5) * 5.2;
        st.z = 18 + Math.random() * 6;
      }
    }

    // Update rocks & check collision
    let fatalHit = false;
    for (let i = d.rocks.length - 1; i >= 0; i--) {
      const rock = d.rocks[i];
      const prevZ = rock.z;
      rock.z -= rock.vz * dt;
      rock.rx += rock.vrx * dt;
      rock.ry += rock.vry * dt;
      rock.rz += rock.vrz * dt;

      if (rock.forced) {
        // Inevitably tracks the player and grows to fill the cockpit glass
        rock.x += (d.playerX - rock.x) * (1 - Math.exp(-7.5 * dt));
        if (rock.z <= 2.75) { d.hp = 0; fatalHit = true; break; }
      } else {
        if (prevZ > 1.25 && rock.z <= 1.25) {
          const dx = Math.abs(rock.x - d.playerX);
          const dy = Math.abs(rock.y);
          if (dx < rock.r * 0.78 + 0.34 && dy < rock.r * 0.78 + 0.52) {
            d.rocks.splice(i, 1);
            if (d.invuln <= 0 && applyHullHit(d, rock)) {
              fatalHit = true; break;
            }
            continue;
          } else if (!rock.passed) {
            rock.passed = true;
            d.dodged++;
            if (dx < rock.r + 0.95) { d.shake = Math.max(d.shake, 5.5); snd.play('dash', { vol: .22, rate: 1.7, pan: rock.x < d.playerX ? -.7 : .7 }); }      // only the near ones make a sound
          }
        }
        if (rock.z < 0.2) d.rocks.splice(i, 1);
      }
    }

    moveFace(d, dt);

    // ---------- render ----------
    ctx.save();
    ctx.fillStyle = '#03060c';
    ctx.fillRect(0, 0, W, H);

    const sxShake = d.shake ? (Math.random() - 0.5) * d.shake * 2 : 0;
    const syShake = d.shake ? (Math.random() - 0.5) * d.shake * 2 : 0;

    // World space layer (starfield + warp streaks + panoramic dome + 3D asteroids)
    ctx.save();
    ctx.translate(W * 0.5 + sxShake, H * 0.5 + syShake);
    ctx.rotate(d.bank);
    ctx.translate(-W * 0.5, -H * 0.5);

    const bg = imgs.bg;
    if (bg && bg.complete && bg.naturalWidth) {
      const panX = -d.playerX * 105;
      ctx.drawImage(bg, -320 + panX, -180, W + 640, H + 360);
      ctx.fillStyle = 'rgba(3, 6, 14, 0.44)';
      ctx.fillRect(-200, -200, W + 400, H + 400);
    }

    // Warp speed streaks
    ctx.strokeStyle = 'rgba(226, 238, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const st of d.stars) {
      const x1 = W * 0.5 + ((st.x - d.playerX * 0.85) / st.z) * FOCAL;
      const y1 = H * 0.465 + (st.y / st.z) * FOCAL;
      const z2 = st.z + 1.15;
      const x2 = W * 0.5 + ((st.x - d.playerX * 0.85) / z2) * FOCAL;
      const y2 = H * 0.465 + (st.y / z2) * FOCAL;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    drawCockpitGrid();

    // Draw asteroids far-to-near
    d.rocks.sort((a, b) => b.z - a.z);
    for (const rock of d.rocks) {
      if (rock.z > 0.35) drawRock(rock, d.playerX);
    }
    ctx.restore();

    // Seamless cross-fade from the exact launch.mp4 frame over the first 0.22s
    if (d.snap && d.t < 0.22) {
      ctx.save();
      ctx.globalAlpha = 1 - d.t / 0.22;
      ctx.drawImage(d.snap, 0, 0, W, H);
      ctx.restore();
    }

    // Shattered rock shards + anime octagonal shockwave & 4-point cross flash
    for (const b of d.bursts) {
      const k = 1 - b.life / b.maxLife, out = 1 - Math.pow(1 - k, 3), rad = b.r + (b.maxR - b.r) * out;
      const blob = (x, y, r, turn) => {
        ctx.beginPath();
        for (let i = 0; i < 9; i++) { const a = turn + i * Math.PI * 2 / 9, q = r * (i % 2 ? .84 : 1); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        ctx.closePath(); ctx.fill();
      };
      ctx.save();
      // smoke that grows, then burns away from the inside: three flat colors, no blur
      if (b.puffs) for (const [layer, scale] of [['#18212f', 1.12], ['#46546c', 1], ['#a3b0c4', .62]]) {
        ctx.fillStyle = layer;
        for (const u of b.puffs) {
          const q = clamp((k - u.wait) / (1 - u.wait), 0, 1);
          const size = b.maxR * u.size * scale * Math.min(1, q * 5) * (1 - Math.pow(q, 2.2));
          if (size > 1) blob(b.x + Math.cos(u.a) * rad * u.far - (scale < 1 ? size * .25 : 0), b.y + Math.sin(u.a) * rad * u.far - (scale < 1 ? size * .3 : 0), size, u.a + k);
        }
      }
      // the first beats: a white-hot core and a thin four-point flare
      if (k < .32) {
        const fk = 1 - k / .32, fl = b.maxR * 1.25 * (.5 + .5 * fk);
        ctx.fillStyle = b.color; blob(b.x, b.y, b.maxR * .62 * fk, k * 3);
        ctx.fillStyle = PAL.wht; blob(b.x, b.y, b.maxR * .42 * fk, 1 - k * 3);
        ctx.beginPath();
        for (const [x, y] of [[fl, 0], [4, 4], [0, fl * .6], [-4, 4], [-fl, 0], [-4, -4], [0, -fl * .6], [4, -4]]) ctx.lineTo(b.x + x * (Math.abs(x) === 4 ? fk : 1), b.y + y * (Math.abs(y) === 4 ? fk : 1));
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = (1 - k) * .7;
      ctx.strokeStyle = b.color; ctx.lineWidth = 3 * (1 - k) + .5;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, rad * 1.35, rad * .5, -.3, 0, Math.PI * 2); ctx.stroke();      // one flat shock ring, tilted
      ctx.restore();
    }
    for (const sh of d.shards) {
      ctx.save();
      ctx.globalAlpha = clamp(sh.life / sh.maxLife, 0, 1);
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillStyle = sh.color;
      ctx.beginPath();
      ctx.moveTo(-sh.size, -sh.size * 0.5);
      ctx.lineTo(sh.size * 0.8, -sh.size * 0.8);
      ctx.lineTo(sh.size, sh.size * 0.6);
      ctx.lineTo(-sh.size * 0.5, sh.size * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Twin tapered 3D Gundam/EVA mech beams (steel-white core + #a9c6f2 bloom, stepped anime pulse)
    for (const bm of d.beams) {
      const raw = clamp(bm.life / bm.maxLife, 0, 1);
      // Stepped 3-beat anime intensity rather than soft linear fade
      const step = raw > 0.62 ? 1 : raw > 0.28 ? 0.68 : 0.34;
      const origins = [[196 - d.playerX * 26, 616], [1084 - d.playerX * 26, 616]];
      for (const [ox, oy] of origins) {
        const dx = bm.tx - ox, dy = bm.ty - oy;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const drawTaper = (w0, w1, fill) => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(ox + nx * w0, oy + ny * w0);
          ctx.lineTo(bm.tx + nx * w1, bm.ty + ny * w1);
          ctx.lineTo(bm.tx - nx * w1, bm.ty - ny * w1);
          ctx.lineTo(ox - nx * w0, oy - ny * w0);
          ctx.closePath();
          ctx.fill();
        };
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        // Outer mech bloom (#a9c6f2 matching inside.html's head/slash glow, or amber on deflected armor)
        drawTaper(18 * step, 3.5 * step, bm.deflected ? `rgba(216, 155, 72, ${(0.45 * step).toFixed(2)})` : `rgba(169, 198, 242, ${(0.48 * step).toFixed(2)})`);
        // Mid beam body
        drawTaper(9.5 * step, 2.0 * step, bm.deflected ? `rgba(240, 196, 118, ${(0.75 * step).toFixed(2)})` : `rgba(205, 225, 255, ${(0.78 * step).toFixed(2)})`);
        // Hot crisp white core
        drawTaper(4.2 * step, 0.9 * step, `rgba(255, 255, 255, ${step.toFixed(2)})`);
        // Sharp muzzle flash cross at cannon origin on beat 1
        if (raw > 0.55) {
          ctx.fillStyle = 'rgba(223, 233, 248, 0.85)';
          ctx.fillRect(ox - 26, oy - 2, 52, 4);
          ctx.fillRect(ox - 2, oy - 18, 4, 36);
        }
        ctx.restore();
      }
    }

    // Cockpit foreground (SYNC console + left/right robot arms) + live SYNC/body-damage overlay
    const fg = imgs.fg;
    if (fg && fg.complete && fg.naturalWidth) {
      ctx.save();
      ctx.translate(W * 0.5 + sxShake * 0.6 - d.playerX * 26, H + syShake * 0.6);
      ctx.rotate(d.bank * 0.32);
      ctx.drawImage(fg, -W * 0.5 - 56, -270, W + 112, 278);
      drawConsoleLive(d);
      ctx.restore();
    }

    // Cockpit HUD overlays (matching launch.mp4 typography)
    ctx.save();
    ctx.translate(sxShake * 0.4, syShake * 0.4);

    // Top-left: NEXT STOP / THE MOON
    type(26);
    ctx.fillStyle = '#a9b8cf';
    ctx.fillText('NEXT STOP', 90, 96);
    type(56);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('THE MOON', 90, 146);

    // Top-right: him
    drawFace(d);

    // Non-fatal hit feedback: EVA crimson wash + snapping edge WARNING hexagons (foreshadows EMERGENCY)
    if (d.hitFlash > 0) {
      const a = (d.hitFlash / 0.42) * 0.28;
      ctx.fillStyle = `rgba(163, 44, 41, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      if (Math.floor(d.hitFlash * 16) % 2 === 0 || d.hitFlash > 0.24) {
        drawMiniHex(92, 270, 52, 'WARNING');
        drawMiniHex(162, 355, 48, 'HIT');
        drawMiniHex(1185, 435, 52, 'WARNING');
      }
    }

    // Top-center: sleek UNIT-J flight HUD (steering ruler only — SYNC + body damage live on the cockpit console!)
    const hudW = 420, hudH = 66, hudX = (W - hudW) * 0.5, hudY = 34;
    const hdrH = 30;
    const danger = d.forcedSpawned || d.hitFlash > 0 || d.hp === 1;
    const barW = hudW - 28, barX = hudX + 14;
    const normX = clamp(d.playerX / MAX_X, -1, 1);
    const pipX = barX + barW * 0.5 + normX * (barW * 0.45);

    // Solid black-navy backing + outer margin frame (exact catW style)
    ctx.fillStyle = PAL.bg;
    plate(hudX, hudY, hudW, hudH); ctx.fill();
    ctx.save(); plate(hudX, hudY, hudW, hudH); ctx.clip();

    // Inverted header strip (hazard stripes when in danger/impact, solid #a9c3ea in normal flight)
    if (d.forcedSpawned || d.hitFlash > 0) {
      drawHazardBar(hudX, hudY, hudW, hdrH, d.t * 48);
      ctx.fillStyle = PAL.redBg;
      ctx.fillRect(hudX + 34, hudY + 2, hudW - 68, hdrH - 4);
      type(22);
      ctx.textAlign = 'center';
      ctx.fillStyle = PAL.redTx;
      ctx.fillText(d.forcedSpawned ? 'IMPACT IMMINENT' : `${d.lastHitPart || 'HIT'} // SYNC ${d.targetSync}%`, W * 0.5, hudY + 21);
    } else {
      // one thick slash on the right, like every window in the film
      ctx.fillStyle = d.hp === 1 ? PAL.redTx : PAL.dim;
      const ex = hudX + hudW - 22;
      ctx.beginPath(); ctx.moveTo(ex, hudY); ctx.lineTo(ex - 26, hudY); ctx.lineTo(ex - 42, hudY + hdrH); ctx.lineTo(ex - 16, hudY + hdrH); ctx.fill();
      ctx.globalAlpha = .55; ctx.fillRect(hudX, hudY + hdrH, hudW, 1.5); ctx.globalAlpha = 1;
      type(22);
      ctx.textAlign = 'start';
      ctx.fillStyle = PAL.wht;
      const hdrText = d.deflectFlash > 0
        ? 'ARMOR TOO THICK'
        : (!d.moved || d.t < 2.6)
          ? 'MOVE TO DODGE / CLICK TO BLAST'
          : `DODGED ${String(d.dodged).padStart(2, '0')}   HIT ${String(d.blasted).padStart(2, '0')}`;
      fitType(hdrText, 30, hudW - 98);
      ctx.fillText(hdrText, hudX + 18, hudY + 22);
    }

    // Steering ruler track with crisp vector ticks
    const trackY = hudY + 47;
    ctx.strokeStyle = PAL.trough;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(barX, trackY);
    ctx.lineTo(barX + barW, trackY);
    ctx.stroke();
    ctx.strokeStyle = PAL.line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let t = -4; t <= 4; t++) {
      const tx = W * 0.5 + t * (barW * 0.1125);
      const th = t === 0 ? 7 : 4;
      ctx.moveTo(tx, trackY - th);
      ctx.lineTo(tx, trackY + th);
    }
    ctx.stroke();
    // Crisp square-diamond position marker
    ctx.fillStyle = danger ? PAL.redTx : PAL.amb;
    ctx.beginPath();
    ctx.moveTo(pipX, trackY - 7);
    ctx.lineTo(pipX + 6, trackY);
    ctx.lineTo(pipX, trackY + 7);
    ctx.lineTo(pipX - 6, trackY);
    ctx.closePath();
    ctx.fill();

    // Subtle CRT scanlines over HUD panel (matching inside.html lines8)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let sy = hudY; sy < hudY + hudH; sy += 4) {
      ctx.fillRect(hudX, sy, hudW, 1.5);
    }
    ctx.restore();
    plate(hudX, hudY, hudW, hudH);
    ctx.strokeStyle = danger ? PAL.redTx : PAL.dim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // EVA / Gundam vector-plotter targeting reticle + snapping lock-on brackets
    const lock = findLockedRock(d);
    ctx.save();
    if (lock) {
      const lx = lock.p.x, ly = lock.p.y;
      const lr = clamp(lock.p.r * 1.15, 20, 150);
      const tk = clamp(lr * 0.34, 8, 22);
      const lc = lock.rock.forced ? PAL.redTx : PAL.amb;
      ctx.strokeStyle = lc;
      ctx.lineWidth = 2;
      // Sharp 0px corner L-brackets snapped around target
      ctx.beginPath();
      ctx.moveTo(lx - lr, ly - lr + tk); ctx.lineTo(lx - lr, ly - lr); ctx.lineTo(lx - lr + tk, ly - lr);
      ctx.moveTo(lx + lr - tk, ly - lr); ctx.lineTo(lx + lr, ly - lr); ctx.lineTo(lx + lr, ly - lr + tk);
      ctx.moveTo(lx - lr, ly + lr - tk); ctx.lineTo(lx - lr, ly + lr); ctx.lineTo(lx - lr + tk, ly + lr);
      ctx.moveTo(lx + lr - tk, ly + lr); ctx.lineTo(lx + lr, ly + lr); ctx.lineTo(lx + lr, ly + lr - tk);
      ctx.stroke();
      // Target telemetry tag
      const distM = Math.max(10, Math.round(lock.rock.z * 12));
      type(25);
      ctx.fillStyle = lc;
      ctx.textAlign = 'center';
      ctx.fillText(lock.rock.forced ? `ARMOR // ${distM}M` : `LOCK // ${distM}M`, lx, ly - lr - 7);
    }
    // Sharp square vector-plotter cursor crosshair (no rounded circle)
    const mx = d.mouseX, my = d.mouseY, s0 = lock ? 10 : 13;
    ctx.strokeStyle = lock ? PAL.amb : PAL.hi;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(mx - s0, my - s0, s0 * 2, s0 * 2);
    ctx.beginPath();
    ctx.moveTo(mx - s0 - 7, my); ctx.lineTo(mx - s0 + 2, my);
    ctx.moveTo(mx + s0 - 2, my); ctx.lineTo(mx + s0 + 7, my);
    ctx.moveTo(mx, my - s0 - 7); ctx.lineTo(mx, my - s0 + 2);
    ctx.moveTo(mx, my + s0 - 2); ctx.lineTo(mx, my + s0 + 7);
    ctx.stroke();
    ctx.fillStyle = lock ? PAL.wht : PAL.hi;
    ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    ctx.restore();

    ctx.restore();
    ctx.restore();

    if (fatalHit) {
      triggerImpact();
      return;
    }
    raf = requestAnimationFrame(tickDodge);
  }

  function stopDodgeListeners() {
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', onPointer);
    removeEventListener('mousemove', onPointer);
    removeEventListener('pointerdown', onPointerDown);
  }

  function triggerImpact() {
    if (state !== 'dodge') return;
    state = 'film-post';
    stopDodgeListeners();
    if (devBar) devBar.hidden = true;

    // White-blue impact flash matching impact.mp4 frame 0
    ctx.fillStyle = 'rgba(232, 238, 250, 0.85)';
    ctx.fillRect(0, 0, W, H);

    film.hidden = true;
    impact.hidden = false;
    impact.onended = impact.onerror = done;
    wait = setTimeout(done, 10000);
    impact.onplaying = () => {
      clearTimeout(wait);
      snd.follow(impact, 'impact');
      game.classList.add('fade');
      setTimeout(() => { game.hidden = true; }, 160);
    };
    impact.play().catch(done);
  }

  function watchPreFilm() {
    if (state !== 'film-pre') return;
    if (film.currentTime >= DODGE_AT) {
      startDodge();
      return;
    }
    raf = requestAnimationFrame(watchPreFilm);
  }

  function done() {
    if (state === 'gone') return;
    state = 'gone';
    snd.stop();
    if (os) os.stop();
    if (first) first.stop();
    clearTimeout(wait);
    stopDodgeListeners();
    try { localStorage.setItem('launched', '1'); } catch (e) {}
    rest(false);
    removeEventListener('keydown', keys);
    removeEventListener('keyup', keyup);
    box.classList.add('off');
    setTimeout(() => {
      root.classList.remove('launching');
      film.removeAttribute('src'); film.load();
      impact.removeAttribute('src'); impact.load();
      box.remove();
    }, 400);
  }

  function launch() {
    if (state !== 'menu') return;
    state = 'os';
    snd.start(stage);
    if (window.launchOS && first) snd.loop('boot', .6);
    go.hidden = skip.hidden = true;
    go.disabled = skip.disabled = true;
    load();
    if (!window.launchOS || !first) { playFilm(); return; }        // launch-os.js never came: straight to the film
    first.stop();
    next.hidden = false;
    next.focus({ preventScroll: true });
    film.onerror = done;
    os = launchOS(screen, spin, film, ok => {
      osc.hidden = next.hidden = true;
      if (state !== 'os') return;
      if (!ok) { done(); return; }
      state = 'film-pre';
      snd.loop(null);
      snd.follow(film, 'launch');
      box.focus();
      film.onended = done;
      raf = requestAnimationFrame(watchPreFilm);
    }, first);
    next.onclick = os.skip;
  }

  function playFilm() {
    state = 'film-pre';
    box.focus();
    film.onplaying = () => {
      clearTimeout(wait);
      // the film's first quarter second still shows the old black menu: keep the start screen up until then
      const reveal = () => {
        if (state !== 'film-pre') return;
        if (film.currentTime < .25) { raf = requestAnimationFrame(reveal); return; }
        film.hidden = false;
        osc.hidden = true;
        if (first) first.stop();
        snd.loop(null);
        snd.follow(film, 'launch');
        raf = requestAnimationFrame(watchPreFilm);
      };
      raf = requestAnimationFrame(reveal);
    };
    film.onended = film.onerror = done;
    wait = setTimeout(done, 8000);                       // slow internet: don't keep anyone waiting
    load();
    film.play().catch(done);
  }

  function keys(e) {
    if (e.key === 'Escape') { done(); return; }
    if (state === 'os' && e.repeat) { e.preventDefault(); return; }       // still holding the key that started it
    // "press any key": letters, numbers, space, enter. not shortcuts, and not when a button already has the key
    const plain = (e.key.length === 1 || e.key === 'Enter') && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (state === 'menu' && plain && !(/^( |Enter)$/.test(e.key) && [go, skip].includes(document.activeElement))) { e.preventDefault(); launch(); return; }
    if (state === 'menu' && /^Arrow/.test(e.key)) {
      e.preventDefault();
      (/Up|Left/.test(e.key) ? go : skip).focus();
    } else if (state === 'dodge' && dodge) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); dodge.keys.l = true; }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); dodge.keys.r = true; }
      if (e.key === ' ') { e.preventDefault(); fireBlaster(); }
      if (playTest) {
        if (e.key === 'p' || e.key === 'P') { paused = !paused; devBar && devBar._sync(); }
        if (e.key === '1') { timeScale = 0.25; paused = false; devBar && devBar._sync(); }
        if (e.key === '2') { timeScale = 0.5; paused = false; devBar && devBar._sync(); }
        if (e.key === '3') { timeScale = 1; paused = false; devBar && devBar._sync(); }
      }
    }
  }
  function keyup(e) {
    if (!dodge) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dodge.keys.l = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dodge.keys.r = false;
  }

  [[go, 1], [skip, 2]].forEach(([b, n]) => {
    b.onmouseenter = b.onfocus = () => { if (state === 'menu') show(n); };
    b.onmouseleave = b.onblur = () => { if (state === 'menu') show(0); };
  });
  go.onclick = launch;
  stage.addEventListener('click', e => { if (e.target === stage || e.target === osc) launch(); });      // clicking anywhere on the dark counts too
  skip.onclick = done;
  addEventListener('keydown', keys);
  addEventListener('keyup', keyup);

  if (!playTest) snd.ready(stage);

  if (playTest) {
    osc.hidden = go.hidden = skip.hidden = true;
    go.disabled = skip.disabled = true;
    load();
    addEventListener('pointerdown', () => snd.start(stage), { once: true, capture: true });
    addEventListener('keydown', () => snd.start(stage), { once: true, capture: true });
    startDodge(true);
  }
})();
