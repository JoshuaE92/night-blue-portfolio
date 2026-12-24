/* TEST: wall.js with the camera set up for the room photo (room-test.html), no automatic opening */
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
     the bottom belongs to the talking bar ---- */
  const BAR = 52;
  function aim(glide) {
    const s = spots[at()], num = k => +s.style.getPropertyValue(k);
    const part = s ? [num('--sx') - 8, num('--sy') - 8, num('--sw') * num('--k') + 16, num('--sh') * num('--k') + 16] : [-620, -30, 2900, 1630];      // x, y, width, height on the wall
    const w = wall.clientWidth, h = wall.clientHeight - BAR;
    const size = (s ? Math.min : Math.max)(w / part[2], h / part[3]);   // far = the room fills the glass
    const x = w / 2 - (part[0] + part[2] / 2) * size, y = h / 2 - (part[1] + part[3] / 2) * size;
    stage.classList.toggle('glide', !!glide);
    stage.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
  }
  new ResizeObserver(() => aim()).observe(wall);
  aim();

  /* ---- talking: a black bar like in the old point and click games. My face (the shirt follows the job) and the words
     typed out one letter at a time. Two places need one: the room, and the paper you are holding ---- */
  const LINES = window.ROOM_LINES || {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function talker(el) {
    el.classList.add('talk');
    el.innerHTML = '<img alt=""><span class="who">joshua</span><span class="words" aria-hidden="true"></span><span class="all" role="status"></span>';
    const [face, , words, all] = el.children;
    let timer, line = '';
    const finish = () => { clearInterval(timer); words.textContent = line; el.classList.add('done'); };
    el.addEventListener('click', e => { e.stopPropagation(); finish(); });      // impatient? click the bar
    return (text, org) => {
      if (!text) return;
      line = text; clearInterval(timer);
      face.src = `assets/room/face-${LINES[org] && !/room|blackrock/.test(org) ? org : 'room'}.png`;
      all.textContent = text;                                                    // screen readers get the whole line at once
      el.classList.remove('done');
      if (calm) return finish();
      let n = 0; words.textContent = '';
      timer = setInterval(() => { words.textContent = line.slice(0, ++n); if (n >= line.length) finish(); }, 32);
    };
  }
  const talk = talker(say);
  const been = new Set();                                    // jobs you already walked up to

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
    aim(true);
    if (!opening) spots[i < 0 ? Math.max(from, 0) : i].querySelector('.badge').focus({ preventScroll: true, focusVisible: false });
    tell();
    clearTimeout(nudge); wall.classList.add('knows');         // you got it: the hint light can stop
    const org = i < 0 ? 'room' : spots[i].dataset.org, l = LINES[org] || {};
    talk(i < 0 ? (been.size === spots.length ? l.done : l.back) : been.has(org) ? l.again : l.go, org);
    if (i >= 0) been.add(org);
  }
  const step = d => go((at() + d + spots.length) % spots.length);
  wall.querySelector('.go.prev').addEventListener('click', () => step(-1));
  wall.querySelector('.go.next').addEventListener('click', () => step(1));
  wall.querySelector('.go.back').addEventListener('click', () => go(-1));

  /* ---- the name of the thing under the magnifying glass, on a small tag above the bar ---- */
  const what = document.createElement('p');
  what.className = 'what'; what.setAttribute('aria-hidden', 'true');
  wall.append(what);
  function tell(el) {
    const badge = el && el.closest('.badge'), paper = el && el.closest('.pap'), arrow = el && el.closest('.go');
    const here = spots[at()], spot = el && el.closest('.spot');
    what.textContent =
      arrow ? arrow.getAttribute('aria-label') :
      spot && spot !== here ? spot.dataset.name :
      paper ? paper.dataset.cap || 'a note' :
      badge ? 'turn over the badge' : '';
  }
  wall.addEventListener('pointerover', e => tell(e.target));
  wall.addEventListener('focusin', e => tell(e.target));
  wall.addEventListener('pointerleave', () => tell());
  stage.addEventListener('transitionend', e => { if (e.target === stage) tell([...wall.querySelectorAll(':hover')].pop()); });   // the wall moved under the mouse: look again

  /* ---- reading: a copy of the paper with a bigger --u, so the writing stays sharp instead of stretching ---- */
  const look = document.createElement('dialog');
  look.className = 'look';
  look.innerHTML = '<button type="button" class="shut" aria-label="put it back">x</button><div class="held"></div><p class="cap"></p><div class="say"></div>';
  document.body.append(look);
  const held = look.querySelector('.held'), cap = look.querySelector('.cap'), talkHeld = talker(look.querySelector('.say'));
  const key = el => ((el.querySelector('img') || {}).src || '').match(/-(\w+)\.webp/)?.[1];   // ucf-pond.webp = pond

  function open(paper) {
    const copy = document.createElement('div');
    const w = +paper.style.getPropertyValue('--w'), h = w * paper.offsetHeight / paper.offsetWidth;   // size in units
    copy.className = paper.className;
    copy.style.cssText = paper.style.cssText;
    copy.innerHTML = paper.innerHTML;
    copy.style.setProperty('--u', Math.min(innerWidth * .86 / w, innerHeight * .7 / h, 3.8) + 'px');
    held.replaceChildren(copy);
    cap.textContent = paper.dataset.cap || '';
    look.setAttribute('aria-label', paper.dataset.cap || paper.textContent.trim());
    look.showModal();
    const org = paper.closest('.spot').dataset.org, line = (LINES[org] || {})[key(paper)];
    talkHeld(line, org); talk(line, org);
  }
  look.addEventListener('click', e => { if (!e.target.closest('.pap')) look.close(); });   // click anywhere else = put it back

  function flipped(spot) {
    const l = LINES[spot.dataset.org] || {};
    talk(spot.querySelector('.bslot').classList.contains('flipped') ? l.back : l.badge, spot.dataset.org);
  }
  wall.addEventListener('click', e => {
    const spot = e.target.closest('.spot'), paper = e.target.closest('.pap');
    if (!spot) return;
    if (spots.indexOf(spot) !== at()) go(spots.indexOf(spot));   // not there yet: walk over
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
    if (look.open || at() < 0) return;
    if (e.key === 'Escape') go(-1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  tell();
  talk((LINES.room || {}).start, 'room');
  const nudge = setTimeout(() => { if (!been.size) talk((LINES.room || {}).nudge, 'room'); }, 12000);   // still standing there? say it plainly

  /* ---- TEST switch: corkboard or straight on the wall ---- */
  const hang = document.createElement('button');
  hang.type = 'button'; hang.className = 'hang';
  const show = bare => { wall.classList.toggle('bare', bare); hang.textContent = bare ? 'try: small board' : 'try: no board'; };
  hang.addEventListener('click', () => show(!wall.classList.contains('bare')));
  show(new URLSearchParams(location.search).get('hang') !== 'board');
  wall.append(hang);
})();
