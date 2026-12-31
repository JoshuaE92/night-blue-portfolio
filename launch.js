// The loading screen: robot boot menu, launch into space, playable cockpit asteroid dodge, then crash landing on the homepage.
// index.html's head decides who sees it.
(() => {
  const root = document.documentElement, box = document.getElementById('launch');
  if (!box || !root.classList.contains('launching')) return;
  window.launchReady = true;
  const A = 'assets/launch/';
  const W = 1280, H = 720;
  const DODGE_AT = 8.28;      // right after "COAST CLEAR" appears, right before the video's rock spawns
  const FORCED_AT = 6.8;      // seconds of dodging before the unavoidable mega-asteroid arrives

  box.innerHTML = `<div class="ls-stage">
    <img class="ls-m0" src="${A}menu0.jpg" alt=""><img class="ls-m1" src="${A}menu1.jpg" alt="" hidden><img class="ls-m2" src="${A}menu2.jpg" alt="" hidden>
    <video class="ls-spin" src="${A}spin.mp4" muted loop playsinline preload="auto"></video>
    <video class="ls-film" muted playsinline preload="none" hidden></video>
    <video class="ls-impact" muted playsinline preload="none" hidden></video>
    <video class="ls-start" src="${A}start.mp4" muted playsinline autoplay></video>
    <canvas class="ls-game" width="${W}" height="${H}" hidden></canvas>
    <button type="button" class="ls-go" aria-label="Launch the robot. Full intro, interactive asteroid dodge"></button>
    <button type="button" class="ls-skip" aria-label="Go to the site. No intro, opens right away"></button></div>`;

  const $ = s => box.querySelector(s);
  const stage = $('.ls-stage'), go = $('.ls-go'), skip = $('.ls-skip');
  const film = $('.ls-film'), impact = $('.ls-impact'), start = $('.ls-start'), spin = $('.ls-spin'), game = $('.ls-game');
  const ctx = game.getContext('2d');
  const quiet = v => v.play().catch(() => {});
  let state = 'menu', wait, raf = 0;

  const show = n => [0, 1, 2].forEach(i => { $('.ls-m' + i).hidden = i !== n; });
  const menu = () => { if (start.hidden) return; start.hidden = true; quiet(spin); };
  start.onended = start.onerror = menu;
  start.play().catch(menu);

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
    if (!film.src) { film.preload = 'auto'; film.src = A + 'launch.mp4'; }
    if (!impact.src) { impact.preload = 'auto'; impact.src = A + 'impact.mp4'; }
    loadImg('fg', A + 'cockpit-fg.webp');
    loadImg('cat', A + 'lookout-clear.webp');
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
    // 1x subdivision -> 42 verts, 80 crisp low-poly faces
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
    const faces = [];
    for (const [a, b, c] of baseF) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      faces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    const p1 = rnd() * 6, p2 = rnd() * 6, p3 = rnd() * 6;
    const sx = 1.08 + rnd() * 0.25, sy = 0.85 + rnd() * 0.22, sz = 0.85 + rnd() * 0.22;
    for (const v of verts) {
      const [x, y, z] = v;
      const n = 0.16 * Math.sin(x * 3.2 + p1) * Math.sin(y * 2.9 + p2)
              + 0.10 * Math.sin(y * 5.8 + z * 5.1 + p3)
              + 0.05 * Math.cos(x * 9.5 + z * 8.2);
      const q = 1 + n;
      v[0] = x * q * sx;
      v[1] = y * q * sy;
      v[2] = z * q * sz;
    }
    return { verts, faces };
  }
  const ROCK_MESHES = [101, 217, 389, 523, 733].map(makeRockMesh);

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
    d.beams.push({ tx, ty, life: 0.16, maxLife: 0.16, deflected: !!(lock && lock.rock.forced) });

    if (lock) {
      const { rock, p } = lock;
      if (rock.forced) {
        // Mega-asteroid shrugs off shots with sparks!
        d.deflectFlash = 0.35;
        d.bursts.push({ x: tx, y: ty, r: 16, maxR: 75, life: 0.25, maxLife: 0.25, color: '#ff8a4c' });
        for (let i = 0; i < 10; i++) {
          const a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 240;
          d.shards.push({
            x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            size: 3 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
            life: 0.32, maxLife: 0.32, color: '#ffbe6b'
          });
        }
      } else {
        // Shatter the asteroid into flying chunks!
        const idx = d.rocks.indexOf(rock);
        if (idx !== -1) d.rocks.splice(idx, 1);
        d.blasted++;
        d.shake = Math.max(d.shake, 6.5);
        d.bursts.push({ x: p.x, y: p.y, r: Math.max(12, p.r * 0.4), maxR: Math.max(58, p.r * 2.1), life: 0.34, maxLife: 0.34, color: '#8fd8ff' });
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
            life: 0.48 + Math.random() * 0.16, maxLife: 0.64,
            color: i % 3 === 0 ? '#b7c7dc' : '#738094'
          });
        }
      }
    }
  }

  function onPointerDown(e) {
    if (state !== 'dodge' || !dodge) return;
    if (e.button !== undefined && e.button !== 0) return;
    onPointer(e);
    fireBlaster();
  }

  function startDodge() {
    if (state !== 'film-pre') return;
    state = 'dodge';
    clearTimeout(wait);

    // Grab current video frame so frame 0 of the canvas matches launch.mp4 seamlessly
    let snap = null;
    try {
      snap = document.createElement('canvas');
      snap.width = W; snap.height = H;
      snap.getContext('2d').drawImage(film, 0, 0, W, H);
    } catch (e) { snap = null; }

    // Pause launch.mp4 while the playable cockpit canvas takes over
    film.pause();

    game.classList.remove('fade');
    game.hidden = false;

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
      keys: { l: false, r: false }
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

    for (let i = 0; i < tris.length; i++) {
      const { a, b, c, shade } = tris[i];
      const cr = Math.round(clamp(108 * shade + 14, 24, 205));
      const cg = Math.round(clamp(118 * shade + 16, 28, 215));
      const cb = Math.round(clamp(134 * shade + 20, 36, 232));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.beginPath();
      ctx.moveTo(a[3], a[4]);
      ctx.lineTo(b[3], b[4]);
      ctx.lineTo(c[3], c[4]);
      ctx.closePath();
      ctx.fill();
    }

    // Threat reticle around asteroids on a collision trajectory
    const screenX = W * 0.5 + (rxOff / Math.max(0.5, rzOff)) * FOCAL;
    const screenY = H * 0.465 + (ryOff / Math.max(0.5, rzOff)) * FOCAL;
    const screenR = (r / Math.max(0.5, rzOff)) * FOCAL;
    const threat = rock.forced || (Math.abs(rxOff) < r * 0.85 + 0.45 && rzOff < 16 && rzOff > 1.3);
    if (threat && screenR > 10 && screenR < 420) {
      const pad = Math.max(10, screenR * 1.15);
      const tk = Math.max(8, Math.min(22, pad * 0.35));
      ctx.strokeStyle = rock.forced ? 'rgba(255, 72, 58, 0.92)' : (rzOff < 6.5 ? 'rgba(255, 92, 74, 0.82)' : 'rgba(240, 178, 86, 0.65)');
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
    const dt = Math.min(0.05, Math.max(0.001, (now - d.last) / 1000));
    d.last = now;
    d.t += dt;

    // Keyboard steering support alongside mouse/pointer
    if (d.keys.l) { d.targetX = clamp(d.targetX - 4.6 * dt, -MAX_X, MAX_X); d.moved = true; }
    if (d.keys.r) { d.targetX = clamp(d.targetX + 4.6 * dt, -MAX_X, MAX_X); d.moved = true; }

    // Smooth lateral steering + cockpit roll/banking
    const prevX = d.playerX;
    d.playerX += (d.targetX - d.playerX) * (1 - Math.exp(-22 * dt));
    d.vx = (d.playerX - prevX) / dt;
    const targetBank = clamp(-d.vx * 0.085, -0.24, 0.24);
    d.bank += (targetBank - d.bank) * (1 - Math.exp(-15 * dt));
    d.shake = Math.max(0, d.shake - dt * 18);
    d.hitFlash = Math.max(0, d.hitFlash - dt);
    d.invuln = Math.max(0, d.invuln - dt);
    d.fireCd = Math.max(0, d.fireCd - dt);
    d.deflectFlash = Math.max(0, d.deflectFlash - dt);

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
    if (!d.forcedSpawned && d.t >= FORCED_AT) {
      d.forcedSpawned = true;
      spawnRock(d, true);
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
            if (d.invuln <= 0) {
              d.hp = Math.max(0, d.hp - 1);
              d.hitFlash = 0.42;
              d.invuln = 0.35;
              d.shake = 18;
              if (d.hp <= 0) { fatalHit = true; break; }
            }
            continue;
          } else if (!rock.passed) {
            rock.passed = true;
            d.dodged++;
            if (dx < rock.r + 0.95) d.shake = Math.max(d.shake, 5.5);
          }
        }
        if (rock.z < 0.2) d.rocks.splice(i, 1);
      }
    }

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

    // Shattered rock shards + explosion rings (drawn in screen space before cockpit foreground)
    for (const b of d.bursts) {
      const k = 1 - b.life / b.maxLife;
      const rad = b.r + (b.maxR - b.r) * (1 - Math.pow(1 - k, 2));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = Math.max(0, (1 - k * 2) * 0.6);
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad * 0.45, 0, Math.PI * 2);
      ctx.fill();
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

    // Twin cockpit blaster beams converging on target
    for (const bm of d.beams) {
      const a = clamp(bm.life / bm.maxLife, 0, 1);
      const origins = [[205 - d.playerX * 22, 610], [1075 - d.playerX * 22, 610]];
      for (const [ox, oy] of origins) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = bm.deflected ? `rgba(255, 146, 76, ${(a * 0.7).toFixed(3)})` : `rgba(88, 186, 255, ${(a * 0.75).toFixed(3)})`;
        ctx.lineWidth = 10 * a;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(bm.tx, bm.ty);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
        ctx.lineWidth = 3.2 * a;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(bm.tx, bm.ty);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Cockpit foreground (SYNC 100% console + left/right robot arms) with subtle steering inertia
    const fg = imgs.fg;
    if (fg && fg.complete && fg.naturalWidth) {
      ctx.save();
      ctx.translate(W * 0.5 + sxShake * 0.6 - d.playerX * 26, H + syShake * 0.6);
      ctx.rotate(d.bank * 0.32);
      ctx.drawImage(fg, -W * 0.5 - 56, -270, W + 112, 278);
      ctx.restore();
    }

    // Cockpit HUD overlays (matching launch.mp4 typography)
    ctx.save();
    ctx.translate(sxShake * 0.4, syShake * 0.4);

    // Top-left: NEXT STOP / THE MOON
    ctx.font = '26px VT323, monospace';
    ctx.fillStyle = '#a9b8cf';
    ctx.fillText('NEXT STOP', 90, 96);
    ctx.font = '56px VT323, monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('THE MOON', 90, 146);

    // Top-right: LOOKOUT: COAST CLEAR (ironically staying up while you dodge!)
    const cat = imgs.cat;
    if (cat && cat.complete && cat.naturalWidth) {
      ctx.drawImage(cat, 884, 54, 270, 308);
    }

    // Non-fatal hit flash overlay (red cockpit impact pulse)
    if (d.hitFlash > 0) {
      const a = (d.hitFlash / 0.42) * 0.38;
      ctx.fillStyle = `rgba(255, 62, 48, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Top-center: steering reticle / lateral thruster bar + 3-hit hull health bar
    const barW = 300, barX = (W - barW) * 0.5, barY = 58;
    const normX = clamp(d.playerX / MAX_X, -1, 1);
    const pipX = barX + barW * 0.5 + normX * (barW * 0.44);

    ctx.fillStyle = 'rgba(6, 12, 24, 0.64)';
    ctx.fillRect(barX - 18, barY - 22, barW + 36, 86);
    ctx.strokeStyle = (d.forcedSpawned || d.hitFlash > 0 || d.hp === 1) ? 'rgba(255, 76, 60, 0.85)' : 'rgba(143, 192, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX - 18, barY - 22, barW + 36, 86);

    // Track line + center tick + ship chevron
    ctx.strokeStyle = 'rgba(169, 195, 234, 0.4)';
    ctx.beginPath();
    ctx.moveTo(barX, barY + 14);
    ctx.lineTo(barX + barW, barY + 14);
    ctx.moveTo(W * 0.5, barY + 8);
    ctx.lineTo(W * 0.5, barY + 20);
    ctx.stroke();

    ctx.fillStyle = (d.forcedSpawned || d.hitFlash > 0) ? '#ff4c3c' : '#a9c3ea';
    ctx.beginPath();
    ctx.moveTo(pipX, barY + 5);
    ctx.lineTo(pipX + 8, barY + 14);
    ctx.lineTo(pipX, barY + 23);
    ctx.lineTo(pipX - 8, barY + 14);
    ctx.closePath();
    ctx.fill();

    // 3-segment HULL health bar
    ctx.textAlign = 'start';
    ctx.font = '22px VT323, monospace';
    ctx.fillStyle = d.hp === 1 ? '#ff6454' : '#a9b8cf';
    ctx.fillText('HULL', barX, barY + 51);
    const segStart = barX + 52, segGap = 8, segW = (barW - 52 - segGap * 2) / 3, segH = 14, segY = barY + 37;
    const hpColor = d.hp === 3 ? '#8fd0ff' : d.hp === 2 ? '#f2b94b' : (Math.floor(d.t * 8) % 2 ? '#ff4c3c' : '#ff8a7a');
    for (let i = 0; i < d.maxHp; i++) {
      const sx = segStart + i * (segW + segGap);
      if (i < d.hp) {
        ctx.fillStyle = hpColor;
        ctx.fillRect(sx, segY, segW, segH);
      } else {
        ctx.fillStyle = 'rgba(255, 76, 60, 0.16)';
        ctx.fillRect(sx, segY, segW, segH);
      }
      ctx.strokeStyle = i < d.hp ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 76, 60, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx, segY, segW, segH);
    }

    ctx.textAlign = 'center';
    ctx.font = '24px VT323, monospace';
    if (d.deflectFlash > 0) {
      ctx.fillStyle = '#ffae54';
      ctx.fillText('NO EFFECT // TOO MASSIVE!', W * 0.5, barY - 2);
    } else if (d.forcedSpawned) {
      const blink = Math.floor(d.t * 10) % 2 === 0;
      ctx.fillStyle = blink ? '#ff5444' : '#ffd26a';
      ctx.fillText('!! IMPACT IMMINENT !!', W * 0.5, barY - 2);
    } else if (d.hitFlash > 0) {
      ctx.fillStyle = '#ff5c4c';
      ctx.fillText(`HULL HIT! (${d.hp}/${d.maxHp})`, W * 0.5, barY - 2);
    } else if (!d.moved || d.t < 2.6) {
      ctx.fillStyle = '#e8f1ff';
      ctx.fillText('MOVE TO DODGE  •  CLICK TO BLAST', W * 0.5, barY - 2);
    } else {
      ctx.fillStyle = '#a9c3ea';
      ctx.fillText(`DODGED: ${String(d.dodged).padStart(2, '0')}   BLASTED: ${String(d.blasted).padStart(2, '0')}`, W * 0.5, barY - 2);
    }
    ctx.textAlign = 'start';

    // Cockpit targeting crosshair + lock-on indicator
    const lock = findLockedRock(d);
    const cx = lock ? lock.p.x : d.mouseX;
    const cy = lock ? lock.p.y : d.mouseY;
    ctx.save();
    if (lock) {
      const lr = clamp(lock.p.r * 1.12, 22, 160);
      ctx.strokeStyle = lock.rock.forced ? 'rgba(255, 92, 64, 0.9)' : 'rgba(110, 220, 255, 0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - lr); ctx.lineTo(cx + lr, cy);
      ctx.lineTo(cx, cy + lr); ctx.lineTo(cx - lr, cy);
      ctx.closePath();
      ctx.stroke();
      ctx.font = '18px VT323, monospace';
      ctx.fillStyle = lock.rock.forced ? '#ff8a6b' : '#8fe6ff';
      ctx.textAlign = 'center';
      ctx.fillText(lock.rock.forced ? 'ARMOR' : 'LOCK', cx, cy - lr - 6);
    }
    // Crisp aiming reticle at cursor
    const mx = d.mouseX, my = d.mouseY, r0 = lock ? 11 : 14;
    ctx.strokeStyle = lock ? '#8fe6ff' : 'rgba(216, 234, 255, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mx, my, r0, 0, Math.PI * 2);
    ctx.moveTo(mx - r0 - 6, my); ctx.lineTo(mx - r0 + 3, my);
    ctx.moveTo(mx + r0 - 3, my); ctx.lineTo(mx + r0 + 6, my);
    ctx.moveTo(mx, my - r0 - 6); ctx.lineTo(mx, my - r0 + 3);
    ctx.moveTo(mx, my + r0 - 3); ctx.lineTo(mx, my + r0 + 6);
    ctx.stroke();
    ctx.fillStyle = lock ? '#ffffff' : '#8fd0ff';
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

    // White-blue impact flash matching impact.mp4 frame 0
    ctx.fillStyle = 'rgba(232, 238, 250, 0.85)';
    ctx.fillRect(0, 0, W, H);

    film.hidden = true;
    impact.hidden = false;
    impact.onended = impact.onerror = done;
    wait = setTimeout(done, 10000);
    impact.onplaying = () => {
      clearTimeout(wait);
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
    state = 'film-pre';
    menu(); show(1);
    go.hidden = skip.hidden = true;
    go.disabled = skip.disabled = true;
    box.focus();
    film.onplaying = () => {
      clearTimeout(wait);
      film.hidden = false;
      spin.hidden = true;
      raf = requestAnimationFrame(watchPreFilm);
    };
    film.onended = film.onerror = done;
    wait = setTimeout(done, 8000);                       // slow internet: don't keep anyone waiting
    load();
    film.play().catch(done);
  }

  function keys(e) {
    if (e.key === 'Escape') { done(); return; }
    if (state === 'menu' && /^Arrow/.test(e.key)) {
      e.preventDefault();
      (/Up|Left/.test(e.key) ? go : skip).focus();
    } else if (state === 'dodge' && dodge) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); dodge.keys.l = true; }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); dodge.keys.r = true; }
      if (e.key === ' ') { e.preventDefault(); fireBlaster(); }
    }
  }
  function keyup(e) {
    if (!dodge) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dodge.keys.l = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dodge.keys.r = false;
  }

  [[go, 1], [skip, 2]].forEach(([b, n]) => {
    b.onmouseenter = b.onfocus = () => { if (state === 'menu') { menu(); show(n); } };
    b.onmouseleave = b.onblur = () => { if (state === 'menu') show(0); };
  });
  go.onclick = launch;
  skip.onclick = done;
  addEventListener('keydown', keys);
  addEventListener('keyup', keyup);
})();
