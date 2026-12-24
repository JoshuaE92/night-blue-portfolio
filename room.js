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
     20px at the bottom belong to the text line ---- */
  function aim(glide) {
    const s = spots[at()], num = k => +s.style.getPropertyValue(k);
    const part = s ? [num('--sx') - 8, num('--sy') - 8, num('--sw') * num('--k') + 16, num('--sh') * num('--k') + 16] : [-620, -30, 2900, 1630];      // x, y, width, height on the wall
    const w = wall.clientWidth, h = wall.clientHeight - 20;
    const size = (s ? Math.min : Math.max)(w / part[2], h / part[3]);   // far = the room fills the glass
    const x = w / 2 - (part[0] + part[2] / 2) * size, y = h / 2 - (part[1] + part[3] / 2) * size;
    stage.classList.toggle('glide', !!glide);
    stage.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
  }
  new ResizeObserver(() => aim()).observe(wall);
  aim();

  /* ---- whose turn it is when the light passes (room.css: lure) ---- */
  spots.forEach((s, n) => {
    s.style.setProperty('--n', n);
    s.querySelectorAll('.badge, .pap').forEach((e, m) => e.style.setProperty('--n', m));
  });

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
  }
  const step = d => go((at() + d + spots.length) % spots.length);
  wall.querySelector('.go.prev').addEventListener('click', () => step(-1));
  wall.querySelector('.go.next').addEventListener('click', () => step(1));
  wall.querySelector('.go.back').addEventListener('click', () => go(-1));

  /* ---- the text line: says what the mouse is on ---- */
  function tell(el) {
    const badge = el && el.closest('.badge'), paper = el && el.closest('.pap'), arrow = el && el.closest('.go');
    const here = spots[at()], spot = el && el.closest('.spot');
    say.textContent =
      arrow ? arrow.getAttribute('aria-label') :
      spot && spot !== here ? 'go to: ' + spot.dataset.name :
      paper ? 'look at: ' + (paper.dataset.cap || 'a note') :
      badge ? 'turn over the badge' :
      here ? `${here.dataset.name} (${at() + 1} of ${spots.length}): click anything to look at it, arrows for the next job` : 'click anything to look closer';
  }
  wall.addEventListener('pointerover', e => tell(e.target));
  wall.addEventListener('focusin', e => tell(e.target));
  wall.addEventListener('pointerleave', () => tell());
  stage.addEventListener('transitionend', e => { if (e.target === stage) tell([...wall.querySelectorAll(':hover')].pop()); });   // the wall moved under the mouse: look again

  /* ---- reading: a copy of the paper with a bigger --u, so the writing stays sharp instead of stretching ---- */
  const look = document.createElement('dialog');
  look.className = 'look';
  look.innerHTML = '<button type="button" class="shut" aria-label="put it back">x</button><div class="held"></div><p></p>';
  document.body.append(look);
  const held = look.querySelector('.held'), cap = look.querySelector('p');

  function open(paper) {
    const copy = document.createElement('div');
    const w = +paper.style.getPropertyValue('--w'), h = w * paper.offsetHeight / paper.offsetWidth;   // size in units
    copy.className = paper.className;
    copy.style.cssText = paper.style.cssText;
    copy.innerHTML = paper.innerHTML;
    copy.style.setProperty('--u', Math.min(innerWidth * .86 / w, innerHeight * .74 / h, 3.8) + 'px');
    held.replaceChildren(copy);
    cap.textContent = paper.dataset.cap || '';
    look.setAttribute('aria-label', paper.dataset.cap || paper.textContent.trim());
    look.showModal();
  }
  look.addEventListener('click', e => { if (!e.target.closest('.pap')) look.close(); });   // click anywhere else = put it back

  wall.addEventListener('click', e => {
    const spot = e.target.closest('.spot'), paper = e.target.closest('.pap');
    if (!spot) return;
    if (spots.indexOf(spot) !== at()) go(spots.indexOf(spot));   // not there yet: walk over
    else if (paper) open(paper);                                 // the badge itself: badges.js turns it over
  });
  wall.addEventListener('keydown', e => {
    const badge = e.target.closest('.badge');
    if (badge && spots[at()] !== badge.closest('.spot') && (e.key === 'Enter' || e.key === ' ')) go(spots.indexOf(badge.closest('.spot')));
  });
  addEventListener('keydown', e => {
    if (look.open || at() < 0) return;
    if (e.key === 'Escape') go(-1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  tell();


  /* ---- TEST switch: corkboard or straight on the wall ---- */
  const hang = document.createElement('button');
  hang.type = 'button'; hang.className = 'hang';
  const show = bare => { wall.classList.toggle('bare', bare); hang.textContent = bare ? 'try: small board' : 'try: no board'; };
  hang.addEventListener('click', () => show(!wall.classList.contains('bare')));
  show(new URLSearchParams(location.search).get('hang') !== 'board');
  wall.append(hang);
})();
