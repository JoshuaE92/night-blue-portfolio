/* The experience page: my room. */
/* The experience wall: a small point and click game.
   It is one big wall and this file is the camera. Far away you see all 5 jobs. Click one = glide to that part of the wall
   (data-at on .wall says which). Up close: arrows glide to the next job or step back, a click on a paper lifts it up to read. */
(() => {
  const wall = document.querySelector('.wall');
  if (!wall) return;
  const stage = wall.querySelector('.stage'), say = wall.querySelector('.say');
  const spots = [...wall.querySelectorAll('.spot')];
  const at = () => spots.findIndex(s => s.dataset.org === wall.dataset.at);   // -1 = far away

  /* ---- the camera: pick the part of the wall to show, scale it to fit the glass, slide its middle to the middle.
     the bar is see-through: far away the room goes on behind it, up close the papers stay above it ---- */
  const BAR = 50;

  /* ---- the board hangs at an angle: its left side is further away, so it is shorter there (581) than on the right (665).
     Things pinned to it have to do the same. `onBoard` takes a point on a flat board (990 x 623) and says where it lands in the photo,
     found from the board's 4 corners in the picture. matrix3d gives the browser the same maths for a whole job at once ---- */
  const FLAT = [990, 623], CORNERS = [[60, 62.7], [1050, 12], [1046.5, 676.7], [70.5, 643.4]];        // corners: top left, then clockwise
  const PINNED = { metil: [52, 50, .8], bny: [530, 50, .8], ucf: [52, 334, .8], asa: [530, 334, .8], blackrock: [812, 342, .8] };   // x, y, size on the flat board
  const M = (() => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = CORNERS, [w, h] = FLAT;
    const ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, cx = x0 - x1 + x2 - x3, cy = y0 - y1 + y2 - y3, d = ax * by - bx * ay;
    const g = (cx * by - bx * cy) / d, k = (ax * cy - cx * ay) / d;
    return [(x1 - x0 + g * x1) / w, (x3 - x0 + k * x3) / h, x0, (y1 - y0 + g * y1) / w, (y3 - y0 + k * y3) / h, y0, g / w, k / h];
  })();
  const onBoard = (x, y) => { const far = M[6] * x + M[7] * y + 1; return [(M[0] * x + M[1] * y + M[2]) / far, (M[3] * x + M[4] * y + M[5]) / far]; };
  const pinned = () => !wall.classList.contains('bare');
  function pin() {
    for (const s of spots) {
      const [x, y, k] = PINNED[s.dataset.org], far = M[6] * x + M[7] * y + 1, [px, py] = onBoard(x, y);
      s.style.transform = pinned() ? `matrix3d(${[M[0] * k, M[3] * k, 0, M[6] * k, M[1] * k, M[4] * k, 0, M[7] * k, 0, 0, 1, 0, px * far, py * far, 0, far]})` : '';
    }
  }
  const VIEW = { blackrock: [-125, -20, 420, 306] };        // this one also needs room for the flipped paper: x, y, width, height inside its spot
  function framed(s, [l0, t0, w, h]) {                       // the box around a slanted job, for the camera
    const [x, y, k] = PINNED[s.dataset.org], p = [[l0, t0], [l0 + w, t0], [l0 + w, t0 + h], [l0, t0 + h]].map(([a, b]) => onBoard(x + a * k, y + b * k));
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), l = Math.min(...xs), t = Math.min(...ys);
    return [l - 8, t - 8, Math.max(...xs) - l + 16, Math.max(...ys) - t + 16];
  }

  function aim(glide) {
    const s = spots[at()], num = k => +s.style.getPropertyValue(k);
    const v = s && (VIEW[s.dataset.org] || [0, 0, num('--sw'), num('--sh')]), k = s && num('--k');
    const tall = wall.clientHeight > wall.clientWidth;        // a phone: the middle of the room is what fits, the board with the bed and the cat under it
    const part = !s ? (tall ? [50, -30, 1010, Math.min(1630, 1010 * wall.clientHeight / wall.clientWidth)] : [-620, -30, 2900, 1630]) : pinned() ? framed(s, v) : [num('--sx') + v[0] * k - 8, num('--sy') + v[1] * k - 8, v[2] * k + 16, v[3] * k + 16];      // x, y, width, height on the wall
    const w = wall.clientWidth, h = wall.clientHeight - (s ? BAR : 0);
    const size = (s ? Math.min : Math.max)(w / part[2], h / part[3]);   // far = the room fills the glass
    const x = w / 2 - (part[0] + part[2] / 2) * size, y = h / 2 - (part[1] + part[3] / 2) * size;
    stage.classList.toggle('glide', !!glide);
    stage.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
  }
  new ResizeObserver(() => aim()).observe(wall);
  aim();

  /* ---- talking: a black bar with white words, like a boss fight in Dark Souls, typed out one letter at a time.
     The letters that are not typed yet are there but see-through, so the line stays centered and never jumps. Two places need one: the room, and the paper you are holding ---- */
  const LINES = window.ROOM_LINES || {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function talker(el) {
    el.classList.add('talk');
    el.innerHTML = '<span class="words" aria-hidden="true"><span></span><span class="later"></span></span><span class="all" role="status"></span>';
    const [words, all] = el.children, [now, later] = words.children;
    let timer, line = '';
    const show = n => { now.textContent = line.slice(0, n); later.textContent = line.slice(n); };
    el.addEventListener('click', e => { e.stopPropagation(); clearInterval(timer); show(line.length); });      // impatient? click the bar
    return text => {
      clearInterval(timer);
      el.hidden = !text;
      if (!text) { line = ''; show(0); all.textContent = ''; return; }
      line = text;
      all.textContent = text;                                                    // screen readers get the whole line at once
      if (calm) return show(line.length);
      let n = 0; show(0);
      timer = setInterval(() => { show(++n); if (n >= line.length) clearInterval(timer); }, 32);
    };
  }
  const talk = talker(say);
  const been = new Set();                                    // jobs you already walked up to

  /* ---- the paper with something under it. Paper bends, so it is cut into 8 strips and each one hangs off the strip above it:
     turn every strip a little and the whole sheet curls. How much = --wind and --lift in room.css. The bottom 2 strips are the corner you can click ---- */
  const cover = wall.querySelector('.topsheet'), secret = spots.findIndex(s => s.dataset.org === cover.dataset.under);
  let hold = cover.appendChild(document.createElement('span'));
  hold.className = 'flap';
  for (let i = 0; i < 8; i++) {
    const strip = document.createElement('span');
    strip.className = "bend"; strip.style.setProperty('--i', i);
    strip.innerHTML = `<span class="leaf${i > 5 ? ' hot' : ''}"></span><span class="leaf under"></span>`;
    hold = hold.appendChild(strip);
  }

  /* ---- moving around ---- */
  let start;                                                 // the opening's timer, see the end of this file
  function go(i, opening) {
    clearTimeout(start);                                     // you moved first: the opening is off
    wall.classList.toggle('opening', !!opening);             // slower glide + the arrows pulse (style.css)
    const from = at();
    spots.forEach((s, n) => {
      s.classList.toggle('here', n === i);
      s.querySelector('.bslot').classList.remove('flipped');
      const b = s.querySelector('.badge');
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', s.dataset.name + ' badge: ' + (n === i ? 'turn it over' : 'look closer'));
    });
    if (i < 0) delete wall.dataset.at; else wall.dataset.at = spots[i].dataset.org;
    wall.classList.toggle('lifted', i === secret);            // standing at the hidden one = the paper is up
    aim(true);
    wall.querySelector('.cat').inert = i >= 0;                // up close he is out of the picture
    if (!opening) spots[i < 0 ? Math.max(from, 0) : i].querySelector('.badge').focus({ preventScroll: true, focusVisible: false });
    tell();
    clearTimeout(nudge); wall.classList.add('knows');         // you got it: the hint light can stop
    const org = i < 0 ? 'room' : spots[i].dataset.org, l = LINES[org] || {};
    talk(i < 0 ? (been.size === spots.length ? l.done : l.back) : i === secret ? (been.has(org) ? l.again : l.go) : '');
    if (i >= 0) been.add(org);
  }
  const step = d => go((at() + d + spots.length) % spots.length);
  wall.querySelector('.go.prev').addEventListener('click', () => step(-1));
  wall.querySelector('.go.next').addEventListener('click', () => step(1));
  wall.querySelector('.go.back').addEventListener('click', () => go(-1));

  /* ---- the name of the thing under the magnifying glass, on a small tag above the bar (only from far away) ---- */
  const what = document.createElement('p');
  what.className = 'what'; what.setAttribute('aria-hidden', 'true');
  wall.append(what);
  function tell(el) {
    if (at() >= 0) { what.textContent = ''; return; }
    if (el && el.closest('.cat')) { what.textContent = 'The cat'; return; }
    const spot = el && el.closest('.spot');
    what.textContent =
      el && (el.closest('.hot') || spot === spots[secret]) ? 'Is something under there?' :
      spot ? spot.dataset.name : '';
  }
  wall.addEventListener('pointerover', e => tell(e.target));
  wall.addEventListener('focusin', e => tell(e.target));
  wall.addEventListener('pointerleave', () => tell());
  stage.addEventListener('transitionend', e => { if (e.target === stage) tell([...wall.querySelectorAll(':hover')].pop()); });   // the wall moved under the mouse: look again

  /* ---- reading: a copy of the paper with a bigger --u, so the writing stays sharp instead of stretching ---- */
  const look = document.createElement('dialog');
  look.className = 'look';
  look.innerHTML = '<button type="button" class="shut" aria-label="put it back">x</button><div class="held"></div><div class="say"></div>';
  document.body.append(look);
  const held = look.querySelector('.held'), talkHeld = talker(look.querySelector('.say'));
  const key = el => ((el.querySelector('img') || {}).src || '').match(/-(\w+)\.webp/)?.[1];   // ucf-paper.webp = paper

  // the dark part covers only the computer's screen. On smaller windows the side columns are inside the screen too, so then it is .cols
  function coverScreen() {
    const cols = wall.closest('.cols'), machine = wall.closest('.machine');
    const inside = innerWidth > 760 && cols && machine && cols.offsetWidth < machine.offsetWidth;
    const box = (inside ? cols : wall).getBoundingClientRect();
    for (const k of ['left', 'top', 'width', 'height']) look.style[k] = box[k] + 'px';
    return box;
  }
  let resize = () => {};
  addEventListener('resize', () => { if (look.open) resize(); });
  addEventListener('scroll', () => { if (look.open) coverScreen(); }, { passive: true });
  function open(paper) {
    const copy = document.createElement('div');
    const w = +paper.style.getPropertyValue('--w'), h = w * paper.offsetHeight / paper.offsetWidth;   // size in units
    copy.className = paper.className;
    copy.style.cssText = paper.style.cssText;
    copy.innerHTML = paper.innerHTML;
    const size = () => {
      const box = coverScreen(), img = paper.querySelector('img'), pad = 56 / (img && img.naturalWidth || 1e9) * w;   // the pictures have 56px of empty edge for the shadow
      const tall = h / w > 1.3 && box.width > box.height;                    // a tall paper gets the words next to it, so it can use the whole height
      look.classList.toggle('tall', tall);
      const u = Math.min(box.width * (tall ? .5 : .9) / (w - 2 * pad), (tall ? box.height * .93 : box.height - 130) / (h - 2 * pad), 3.8);
      copy.style.setProperty('--u', u + 'px'); copy.style.margin = -pad * u + 'px';
    };
    size(); resize = size;
    held.replaceChildren(copy);
    look.setAttribute('aria-label', paper.dataset.cap || paper.textContent.trim());
    look.showModal();
    const org = paper.closest('.spot').dataset.org, line = (LINES[org] || {})[key(paper)];
    talkHeld(line); talk(line);
  }
  look.addEventListener('click', e => { if (!e.target.closest('.pap')) look.close(); });   // click anywhere else = put it back

  // from far away the whole board is clickable: a click between the jobs walks to the closest one
  function nearest(e) {
    if (at() >= 0 || e.target.closest('.cat, .say, button')) return null;
    const open = spots.filter(s => s !== spots[secret]).map(s => [s, s.getBoundingClientRect()]);   // the hidden one stays a secret
    const side = (k, f) => Math[f](...open.map(([, r]) => r[k]));
    if (e.clientX < side('left', 'min') || e.clientX > side('right', 'max') || e.clientY < side('top', 'min') || e.clientY > side('bottom', 'max')) return null;
    const far = ([, r]) => Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2);
    return open.sort((a, b) => far(a) - far(b))[0][0];
  }

  function flipped(spot) {
    const l = LINES[spot.dataset.org] || {};
    talk(spot.querySelector('.bslot').classList.contains('flipped') ? l.back : l.badge);
  }
  wall.addEventListener('click', e => {
    const spot = e.target.closest('.spot') || nearest(e), paper = e.target.closest('.pap:not(.deco)');
    if (!spot) return;
    if (e.target.closest('.hot') && at() !== secret) return go(secret);   // the loose corner: flip it up
    if (spots.indexOf(spot) !== at()) go(spots.indexOf(spot));   // not there yet: walk over
    else if (paper && e.detail > 1) return;                       // the second half of a double click: you are still walking
    else if (paper) open(paper);
    else if (e.target.closest('.badge')) flipped(spot);          // badges.js turned it over just before this
  });
  wall.addEventListener('keydown', e => {
    const badge = e.target.closest('.badge');
    if (!badge || (e.key !== 'Enter' && e.key !== ' ')) return;
    const spot = badge.closest('.spot');
    if (spots[at()] !== spot) go(spots.indexOf(spot)); else flipped(spot);
  });
  addEventListener('keydown', e => {
    if (!wall.isConnected || look.open || at() < 0) return;   // not on this page right now
    if (e.key === 'Escape') go(-1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  tell();
  talk((LINES.room || {}).start);
  let nudge = setTimeout(function hint() {
    if (been.size) return;
    if (Date.now() - lastPet < 7000) nudge = setTimeout(hint, 7000);   // busy with the cat: don't talk over him
    else talk((LINES.room || {}).nudge);
  }, 12000);   // still standing there? say it plainly

  /* ---- the cat: like a flip book. Each move is a list of [frame, how long it stays up]. The frames change slowly on purpose, so it looks choppy.
     When a move is over he sleeps, and now and then he moves his tail or gets up ---- */
  const cat = wall.querySelector('.cat'), SAYS = LINES.cat || {};
  const MOVES = {
    sleep: [[0, 900], [1, 260], [2, 700], [1, 260]],           // breathing
    sway: [[3, 140], [4, 260], [3, 140], [0, 140], [5, 260], [0, 140]],
    up: [[6, 1100], [7, 240], [8, 1100], [9, 180], [8, 180], [9, 180], [8, 1400], [7, 240], [6, 900]],
    ears: [[13, 130], [0, 110], [15, 130], [0, 110], [14, 130], [0, 260], [13, 130], [0, 300]],
    tail: [[4, 90], [11, 90], [12, 260], [11, 80], [4, 80], [0, 200], [4, 90], [11, 90], [12, 260], [11, 80], [4, 80], [0, 300]],   // up, then down on the bed, twice
    stare: [[3, 120], [4, 120], [6, 420], [16, 100], [17, 130], [18, 130], [19, 120], [10, 3200],      // tail, ears up, then only the head: back, side (17), three quarters (18), a bit too far (19), the face
            [18, 130], [17, 130], [16, 110], [6, 420], [4, 120], [3, 120]]                               // and back the same way
  };
  const PETS = SAYS.pets || [SAYS.ears, SAYS.tail].filter(Boolean);
  const TOO_MANY = PETS.length + 1, FORGETS = 5000;          // one click per line, then he has had enough
  let catTimer, stareTalk, doing, breaths = 0, pets = 0, lastPet = 0;
  const frame = f => { cat.style.backgroundPosition = `${f % 4 / 3 * 100}% ${(f >> 2) / 4 * 100}%`; cat.dataset.f = f; };
  function play(name, i = 0) {
    clearTimeout(catTimer);
    doing = name;
    const move = MOVES[name];
    if (i < move.length) { frame(move[i][0]); catTimer = setTimeout(() => play(name, i + 1), move[i][1]); return; }
    if (name === 'sleep') breaths++;
    if (calm) { doing = ''; return frame(0); }                // less motion: he only moves when you click him
    play(name !== 'sleep' ? 'sleep' : breaths % 12 === 0 ? 'up' : breaths % 3 === 0 ? 'sway' : 'sleep');
  }
  cat.firstElementChild.addEventListener('click', () => {
    if (doing === 'stare') return;                            // no rushing him
    clearTimeout(stareTalk);
    const now = Date.now();
    pets = now - lastPet < FORGETS ? pets + 1 : 1;
    lastPet = now;
    const does = pets >= TOO_MANY ? 'stare' : pets === PETS.length ? 'tail' : 'ears';
    const line = does === 'stare' ? SAYS.stare : PETS[pets - 1];
    if (does === 'stare') pets = 0;
    play(does);
    if (does === 'stare') { talk(''); stareTalk = setTimeout(() => { if (at() < 0) talk(line); }, 1140); }
    else talk(line);
  });
  if (calm) frame(0); else play('sleep');

  /* ---- the jobs hang on the board. /experience?hang=wall still shows the wall without it ---- */
  wall.classList.toggle('bare', new URLSearchParams(location.search).get('hang') === 'wall');
  pin(); aim();
})();
