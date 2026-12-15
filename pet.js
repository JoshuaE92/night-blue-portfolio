/* ============================================================
   VIVI, the commit pet
   A 1996-style keychain pet: a 32x16 one-bit LCD drawn on a
   <canvas>, fed by my GitHub contributions (assets/pet.json,
   written once a day by a GitHub Action).

   How the screen works: every sprite PNG is turned into a grid
   of on/off dots. Each tick we clear a 32x16 "frame buffer",
   stamp the cat + props into it, then paint every dot as a
   little square (lit = dark, unlit = faint), like a real LCD.
   ============================================================ */

const PET = {
  // mood thresholds, on contributions over the last 3 days
  mood: { hungry: 1, ok: 3, happy: 6 },     // 0 = asleep
  // age on the status page = days since this date.
  // PLACEHOLDER: change it to the day the site actually goes live.
  launch: '2026-12-15',
  // happy meter (per browser): pet/snack = +1 heart, one heart drains every N minutes without one
  happyDrainMin: 5,
  happyMax: 4,
  // the first N visits per browser, A blinks when the status opens ("press me"), C on the last page
  hintVisits: 3,
  tickMs: 500,                              // one step / frame swap
  W: 32, H: 16, scale: 3,              // x3 = 96x48, fits the photo shell's screen
  name: 'Vivi',
  github: 'https://github.com/JoshuaE92',
};

(async function () {
  const box = document.getElementById('pet');
  if (!box) return;
  const cv = box.querySelector('.pet-lcd');
  const ctx = cv.getContext('2d');
  const icons = [...box.querySelectorAll('.pet-icon')];
  const polaroid = box.querySelector('.pet-polaroid');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- sprites: PNG -> array of rows of 0/1 ----------
  const names = ['idle-1', 'idle-2', 'eat-1', 'eat-2', 'happy-1', 'happy-2',
    'hungry-1', 'hungry-2', 'sad-1', 'sad-2', 'asleep-1', 'asleep-2', 'petted-1',
    'food-1', 'food-2', 'food-3', 'heart', 'heart-full', 'sparkle', 'z',
    'label-hungry', 'label-happy', 'icon-age', 'icon-weight', 'unit-d', 'unit-lb'];
  const S = {};
  await Promise.all(names.map(n => new Promise(ok => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      S[n] = { w: img.width, h: img.height,
               bits: Array.from({ length: img.height }, (_, y) =>
                 Array.from({ length: img.width }, (_, x) => d[(y * img.width + x) * 4 + 3] > 0)) };
      ok();
    };
    img.onerror = ok;
    img.src = `assets/pet/${n}.png`;
  })));

  // ---------- data ----------
  let days = [];
  try { days = (await (await fetch('assets/pet.json', { cache: 'no-store' })).json()).days || []; }
  catch (e) { /* no data: Vivi just sleeps */ }
  // dates are GitHub's UTC days, so use the last 3 entries as they are
  const last3 = days.slice(-3).reduce((s, d) => s + d.count, 0);
  // food dot hops from the most recent day that had commits (not the last entry: that one is a
  // UTC day, which is already "tomorrow" and empty every evening in Orlando)
  // heat map shows GitHub-style weeks: 7 full weeks + the current one, first column starts on a Sunday
  const lastDay = days.length ? new Date(days[days.length - 1].date + 'T00:00Z').getUTCDay() : 6;
  const shown = days.slice(-(49 + lastDay + 1));
  const fedIdx = shown.map(d => d.count > 0).lastIndexOf(true);
  const total = days.reduce((s, d) => s + d.count, 0);              // "weight", in lb
  const age = Math.max(0, Math.floor((Date.now() - new Date(PET.launch + 'T00:00')) / 864e5));
  // hunger hearts (0-4) from the same thresholds as the moods:
  // 0 = none, 1-2 = 1 heart, 3-4 = 2, 5 = 3 (past halfway to "happy"), 6+ = full
  const hunger = last3 >= PET.mood.happy ? 4
               : last3 >= PET.mood.ok ? (last3 >= (PET.mood.ok + PET.mood.happy) / 2 ? 3 : 2)
               : last3 >= PET.mood.hungry ? 1 : 0;
  // the mood the commits alone give her
  const fedMood = last3 >= PET.mood.happy ? 'happy'
                : last3 >= PET.mood.ok ? 'ok'
                : last3 >= PET.mood.hungry ? 'hungry' : 'asleep';

  // ---------- happy meter: kept per browser in localStorage ----------
  // We save { hearts, t }: t = when the drain clock last started. We never run a timer that
  // subtracts hearts; instead, whenever we need the value we work out how many full
  // drain periods have passed since t. That way it's right even after the tab was closed
  // for a day, or the laptop slept (setInterval pauses then, the clock doesn't).
  const KEY = 'vivi-happy', DRAIN = PET.happyDrainMin * 60e3;
  function readHappy() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* blocked or junk */ }
    if (!st || typeof st.hearts !== 'number') st = { hearts: PET.happyMax, t: Date.now() };  // first visit: happy to meet you
    const gone = Math.floor((Date.now() - st.t) / DRAIN);
    if (gone > 0) {
      st.hearts = Math.max(0, st.hearts - gone);
      st.t += gone * DRAIN;               // keep the leftover minutes, so a half-drained period still counts
      if (st.hearts === 0) st.t = Date.now();
    }
    return st;
  }
  function saveHappy(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode: just this visit */ } }
  function cheer() {                       // pet or snack: +1 heart and the drain clock restarts
    const st = readHappy();
    saveHappy({ hearts: Math.min(PET.happyMax, st.hearts + 1), t: Date.now() });
    updateMood();
  }
  // ?happy=0-4 in the URL sets the meter, for testing
  const forcedHappy = new URLSearchParams(location.search).get('happy');
  if (forcedHappy !== null) saveHappy({ hearts: Math.max(0, Math.min(PET.happyMax, +forcedHappy | 0)), t: Date.now() });

  // her face shows the LOWER meter. Both meters map to the same 3 steps
  // (low / ok / happy); if happiness is the low one, she looks sad instead of hungry.
  // ?mood=asleep|hungry|sad|ok|happy in the URL forces a face, for testing
  const forced = new URLSearchParams(location.search).get('mood');
  const RANK = { hungry: 1, ok: 2, happy: 3 };
  let happy = readHappy().hearts, mood;
  function updateMood() {
    const st = readHappy();
    saveHappy(st);                         // store the drained value, so every tab agrees
    happy = st.hearts;
    const hr = happy <= 1 ? 1 : happy < PET.happyMax ? 2 : 3;
    mood = ['asleep', 'hungry', 'sad', 'ok', 'happy'].includes(forced) ? forced
         : fedMood === 'asleep' ? 'asleep'                   // no commits: asleep until the next one
         : hr < RANK[fedMood] ? (hr === 1 ? 'sad' : 'ok')
         : fedMood;
    box.dataset.mood = mood;
  }
  updateMood();
  box.querySelector('.pet-status').innerHTML =
    `fed by<br>commits<br><b>${last3}</b> in 3 days`;
  drawHeatmap();

  // ---------- frame buffer ----------
  let fb;
  const clear = () => { fb = Array.from({ length: PET.H }, () => new Array(PET.W).fill(false)); };
  function stamp(sp, x, y, flip = false) {
    if (!sp) return;
    for (let r = 0; r < sp.h; r++) for (let c = 0; c < sp.w; c++) {
      if (!sp.bits[r][flip ? sp.w - 1 - c : c]) continue;
      const X = x + c, Y = y + r;
      if (X >= 0 && X < PET.W && Y >= 0 && Y < PET.H) fb[Y][X] = true;
    }
  }
  // tiny 3x5 digits for the status pages
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
               '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  function number(n, x, y) {
    String(n).split('').forEach((ch, i) => {
      const g = DIG[+ch];
      for (let k = 0; k < 15; k++) if (g[k] === '1') { const X = x + i * 4 + k % 3, Y = y + (k / 3 | 0); if (X < PET.W) fb[Y][X] = true; }
    });
  }

  // paint the dots (canvas is sized in real device pixels so dots stay crisp)
  const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
  cv.width = PET.W * PET.scale * dpr; cv.height = PET.H * PET.scale * dpr;
  function paint() {
    const s = PET.scale * dpr, dot = s - dpr;          // 1 device px gap between dots
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < PET.H; y++) for (let x = 0; x < PET.W; x++) {
      ctx.fillStyle = fb[y][x] ? '#22281e' : 'rgba(34,40,30,.07)';
      ctx.fillRect(x * s, y * s, dot, dot);
    }
  }

  // ---------- state ----------
  let x = 9, dir = 1, frame = 0, t = 0;
  let action = null, actionT = 0;   // 'eat' | 'petted' | 'hi'
  let view = 'pet';                 // 'pet' | 'status'
  let page = 0;                     // status page: 0 age+weight, 1 hunger, 2 happy (A flips)
  let sel = -1;                     // selected icon (A cycles), -1 = none
  let lightsOff = false;
  // cursor-follow: which way the eyes look (-1/0/1 each) and when the mouse last moved
  let look = null, lastMove = -1e9;

  function startAction(a) {
    if (mood === 'asleep' && a !== 'eat') a = 'hi';   // a poke still gets a wiggle
    action = a; actionT = 0; view = 'pet';
  }

  function render() {
    clear();
    box.classList.toggle('status', view === 'status');
    if (view === 'status') {
      // layout copied from the 1996 health meter
      if (page === 0) {
        // icon on the left, number + unit right-aligned: age (days) on top, weight (lb) below
        const row = (icon, n, unit, y) => {
          stamp(S[icon], 1, y);
          const u = S[unit], ux = PET.W - 1 - u.w;
          stamp(u, ux, y + 1);
          number(n, ux - 2 - String(n).length * 4 + 1, y + 1);
        };
        row('icon-age', age, 'unit-d', 0);
        row('icon-weight', Math.min(total, 9999), 'unit-lb', 9);
      } else {
        // the word on top, 4 hearts below: filled = full
        const label = S[page === 1 ? 'label-hungry' : 'label-happy'];
        const n = page === 1 ? hunger : happy;
        stamp(label, (PET.W - label.w) >> 1, 0);
        for (let i = 0; i < 4; i++) stamp(S[i < n ? 'heart-full' : 'heart'], 1 + i * 8, 9);
      }
      return paint();
    }
    const f = frame ? '2' : '1';
    if (action === 'eat') {
      stamp(S['eat-' + f], 6, 0);
      const stage = Math.min(3, 1 + (actionT / 2 | 0));
      if (actionT < 7) stamp(S['food-' + stage], 23, 11);
    } else if (action === 'petted') {
      stamp(S['petted-1'], 8, 0);
      if (frame) stamp(S.heart, 25, 1 + (actionT % 2));
    } else if (action === 'hi') {
      stamp(S['happy-' + f], 8, frame ? 0 : 1);       // little hop
    } else if (mood === 'asleep' || lightsOff) {
      stamp(S['asleep-' + f], 4, 0);
      const zy = 9 - (t % 4) * 3;                      // Z drifts up, then restarts
      stamp(S.z, 22 + (t % 4), zy);
      if (t % 4 > 1) stamp(S.z, 27, zy + 6);
    } else {
      const sp = S[(mood === 'ok' ? 'idle' : mood) + '-' + f];
      // the sprite isn't symmetric (tail on one side), so mirrored it's drawn 3 dots left:
      // that keeps her HEAD in the same spot when she turns, instead of jumping sideways
      const sx0 = dir < 0 ? x - 3 : x;
      stamp(sp, sx0, 0, dir < 0);
      if (look) moveEyes(sp, sx0, 0, dir < 0, look[0], look[1]);
      if (mood === 'happy') {                          // sparkles on whichever side has room
        const sx = x > 8 ? x - 6 : x + 17;
        stamp(S.sparkle, sx, frame ? 2 : 8);
      }
    }
    paint();
  }

  function tick() {
    t++; frame ^= 1;
    if (action) {
      if (++actionT > (action === 'eat' ? 8 : 5)) action = null;
    } else if (!(mood === 'asleep' || lightsOff) && view === 'pet') {
      // hungry or sad Vivi is sluggish: only steps every other tick
      // while the mouse is moving (last ~2s) she stops to watch it instead of walking
      if (performance.now() - lastMove < 2000) { /* stand still, facing the cursor */ }
      else if ((mood !== 'hungry' && mood !== 'sad') || t % 2) {
        x += dir;
        if (x >= PET.W - 16 || x <= 3) dir = -dir;     // turn at the edges (3 = room for the mirrored tail)
      }
    }
    box.classList.toggle('dim', (mood === 'asleep' || lightsOff) && !action && view === 'pet');
    render();
  }

  // ---------- eyes follow the mouse ----------
  // The eyes are single dots in sprite columns 4 and 8 (row differs per mood). Her face
  // is only ~7 dots wide, so a moved eye can land next to the nose or mouth and smudge
  // into them. So the eye moves 1 dot toward the cursor ONLY if it then touches nothing
  // else; if the diagonal is blocked it tries just sideways, then just up/down.
  function moveEyes(sp, x, y, flip, dx, dy) {
    const eyes = [];
    for (const c of [4, 8])
      for (let r = 3; r <= 9; r++)   // an eye dot is lit with both side-neighbours dark (not the outline)
        if (sp.bits[r][c] && !sp.bits[r][c - 1] && !sp.bits[r][c + 1]) { eyes.push({ X: x + (flip ? sp.w - 1 - c : c), Y: y + r }); break; }
    for (const e of eyes) fb[e.Y][e.X] = false;                               // wipe the eyes
    const lit = (X, Y) => Y >= 0 && Y < PET.H && X >= 0 && X < PET.W && fb[Y][X];
    const touches = (X, Y) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => (a || b) && lit(X + a, Y + b)));
    for (const e of eyes) {
      const tries = [[dx, dy], [dx, 0], [0, dy], [0, 0]];
      const [mx, my] = tries.find(([a, b]) => !(a || b) || !touches(e.X + a, e.Y + b));
      fb[e.Y + my][e.X + mx] = true;
    }
  }
  if (!still) {
    let mx = 0, my = 0, queued = false, overModule = false;
    // mousemove fires 100+ times a second: just remember the spot, and do the
    // real work at most once per screen refresh (requestAnimationFrame)
    addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      overModule = !!(e.target.closest && e.target.closest('.pet-module'));
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (mood === 'asleep' || lightsOff || action || view !== 'pet') { look = null; return; }  // eyes closed / busy
        lastMove = performance.now();
        // pointing at her GitHub module = she just looks straight at you
        if (overModule) { look = [0, 0]; render(); return; }
        const r = cv.getBoundingClientRect(), dot = r.width / PET.W;
        const hx = r.left + (x + 6.5) * dot, hy = r.top + 6 * dot;            // middle of her face
        const sx = mx - hx, sy = my - hy, dead = 3 * dot;                      // small dead zone = look straight
        look = [Math.abs(sx) < dead ? 0 : Math.sign(sx), Math.abs(sy) < dead ? 0 : Math.sign(sy)];
        if (look[0]) dir = look[0];                                            // turn to face it (sprite is mirrored)
        render();
      });
    });
    // mouse left the window: eyes go back to normal
    document.addEventListener('mouseleave', () => { look = null; render(); });
  }

  // ---------- buttons ----------
  // icon order: status, snack, pet, light | commits, call
  const DO = [
    () => { if (view !== 'status') { view = 'status'; page = 0; hint('a'); } },
    () => { cheer(); startAction('eat'); },
    () => { cheer(); startAction('petted'); },   // the cat-photo polaroid stays in the HTML but no longer pops up (12-15)
    () => { lightsOff = !lightsOff; },
    () => window.open(PET.github, '_blank', 'noopener'),
    () => startAction('hi'),
  ];
  function select(i) {
    sel = i;
    icons.forEach((el, k) => el.classList.toggle('on', k === sel));
  }
  // status pages: flip with wrap-around (3 pages, so -1 becomes 2)
  function goPage(p) {
    page = (p + 3) % 3;
    render();
    if (page === 2) hint('c');               // last page: C blinks = "you can close"
  }
  // A = next icon; on the status screen it flips to the next page instead
  box.querySelector('.pet-a').onclick = () => {
    if (view === 'status') goPage(page + 1);
    else select((sel + 1) % icons.length);
  };
  // on the status screen, tapping the LCD's right half = next page, left half = back (for phones)
  cv.addEventListener('click', (e) => {
    if (view !== 'status') return;
    const r = cv.getBoundingClientRect();
    goPage(page + (e.clientX - r.left < r.width / 2 ? -1 : 1));
  });

  // ---------- blinking hints (first few visits only) ----------
  // A visit counts once per page load, the first time the status view opens. The count
  // lives in localStorage, so after PET.hintVisits visits this browser never blinks again.
  let hints = null;                          // null = not decided yet this page load
  function hint(btn) {
    if (still) return;
    if (hints === null) {
      let n = 0;
      try { n = +localStorage.getItem('vivi-hints') || 0; localStorage.setItem('vivi-hints', n + 1); } catch (e) { /* blocked: always hint */ }
      hints = n < PET.hintVisits;
    }
    if (!hints) return;
    const el = box.querySelector('.pet-' + btn);
    // restarting a CSS animation: take the class off, force a layout (reading offsetWidth), put it back
    el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint');
  }
  box.querySelector('.pet-b').onclick = () => { if (sel < 0) select(0); else DO[sel](); render(); };
  box.querySelector('.pet-c').onclick = () => { view = 'pet'; action = null; polaroid.hidden = true; select(-1); render(); };
  // clicking an icon = select it + do it, for people who don't know the A/B/C dance
  icons.forEach((el, k) => el.onclick = () => { select(k); DO[k](); render(); });

  render();
  if (!still) setInterval(tick, PET.tickMs);
  // re-check the happy meter every 10s (it drains while the tab sits open) and when
  // another tab changes it; repaint only if her face or the hearts changed
  const recheck = () => { const m = mood, h = happy; updateMood(); if (m !== mood || h !== happy) render(); };
  setInterval(recheck, 10e3);
  addEventListener('storage', (e) => { if (e.key === KEY) recheck(); });

  // food dot hops from the last fed day's square into the screen (only if fed in the last 3 days)
  if (fedIdx >= 0 && last3 > 0 && !still) setTimeout(() => {
    const sq = box.querySelectorAll('.pet-heat i')[fedIdx], lcd = cv.getBoundingClientRect();
    if (!sq) return;
    const a = sq.getBoundingClientRect(), dot = document.createElement('i');
    dot.className = 'pet-food';
    document.body.appendChild(dot);
    const dx = lcd.left + lcd.width * 0.75 - a.left, dy = lcd.top + lcd.height * 0.8 - a.top;
    dot.style.left = a.left + 'px'; dot.style.top = a.top + 'px';
    dot.animate([
      { transform: 'translate(0,0)' },
      { transform: `translate(${dx / 2}px, ${dy - 40}px)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px)` },
    ], { duration: 900, easing: 'steps(12)' }).onfinish = () => { dot.remove(); startAction('eat'); };
  }, 1200);

  // ---------- keychain: lay real chain balls along a curve, ring -> module ----------
  // A cubic Bezier: start at the egg's metal ring, bow out past the egg's left side,
  // end at the module's top-left corner. Each ball is placed every `step` px along
  // the curve and rotated to face along it, so the links line up like a real chain.
  // (More charms later = more curves from the same ring.)
  const chain = box.querySelector('.pet-chain');
  function drawChain() {
    if (!chain) return;
    const body = chain.parentElement.getBoundingClientRect();
    const egg = box.querySelector('.pet-shell').getBoundingClientRect();
    const mod = box.querySelector('.pet-module').getBoundingClientRect();
    const P = [
      [egg.left + egg.width * 0.27 - body.left, egg.top + egg.height * 0.075 - body.top],  // the ring
      [5, egg.top + egg.height * 0.25 - body.top],
      [3, mod.top - 30 - body.top],
      [mod.left + 20 - body.left, mod.top + 8 - body.top],                                // module corner
    ];
    const at = (t) => [0, 1].map(k => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k]
                                     + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k]);
    // walk the curve in tiny steps and drop a ball every `step` px of length
    const step = 10;
    let html = '', prev = at(0), run = step;
    for (let t = 0.002; t <= 1; t += 0.002) {
      const p = at(t);
      run += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      if (run >= step) {
        const deg = Math.atan2(p[1] - prev[1], p[0] - prev[0]) * 180 / Math.PI - 90;
        html += `<i style="left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px;transform:rotate(${deg.toFixed(0)}deg)"></i>`;
        run = 0;
      }
      prev = p;
    }
    chain.innerHTML = html;
  }
  const shellImg = box.querySelector('.pet-shell');
  if (shellImg.complete) drawChain(); else shellImg.onload = drawChain;
  new ResizeObserver(drawChain).observe(chain ? chain.parentElement : box);

  // ---------- heat map: weeks as columns, Sun..Sat as rows, like GitHub's ----------
  // GitHub's 4 green levels are quarters of the busiest day in range (0 = the empty square)
  function drawHeatmap() {
    const grid = box.querySelector('.pet-heat');
    const max = Math.max(1, ...shown.map(d => d.count));
    shown.forEach((d, i) => {
      const c = document.createElement('i');
      c.dataset.l = d.count ? Math.min(4, Math.ceil(d.count / max * 4)) : 0;
      c.title = `${d.date}: ${d.count} contribution${d.count === 1 ? '' : 's'}`;
      if (i === shown.length - 1) c.className = 'latest';
      grid.appendChild(c);
    });
  }
})();
