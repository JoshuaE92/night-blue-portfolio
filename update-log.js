/* Update log: the newest "log:" commits (assets/updates.json, built from git history by tools/update_log.py)
   go above the hand-written lines in the box. then the box becomes a road work sign that floats in space:
   a real photo (tools/sign.py) with a board of little lights on it, drawn here.
   the plain list stays in the page for screen readers, and it is what you see if this script does not run. */
(() => {
  const log = document.querySelector('.inner.log');
  if (!log) return;

  /* ---------- the letters: 5 lights wide, 7 high, the same as on real signs ----------
     every letter is 5 columns. one column = one number, and its bits say which of the 7 lights are on (lowest bit = top) */
  const FONT = {};
  ('! 00005F0000|" 0007000700|# 147F147F14|$ 242A7F2A12|% 2313086462|& 3649552250|\' 0005030000|( 001C224100|) 0041221C00|* 14083E0814|+ 08083E0808|, 0050300000|- 0808080808|. 0060600000|/ 2010080402|' +
   '0 3E4141413E|1 00427F4000|2 4261514946|3 2141454B31|4 1814127F10|5 2745454539|6 3C4A494930|7 0171090503|8 3649494936|9 064949291E|: 0036360000|; 0056360000|= 1414141414|> 0041221408|< 0814224100|? 0201510906|@ 324979413E|' +
   'A 7E1111117E|B 7F49494936|C 3E41414122|D 7F4141221C|E 7F49494941|F 7F09090901|G 3E4149497A|H 7F0808087F|I 00417F4100|J 2040413F01|K 7F08142241|L 7F40404040|M 7F020C027F|N 7F0408107F|O 3E4141413E|P 7F09090906|Q 3E4151215E|R 7F09192946|S 4649494931|T 01017F0101|U 3F4040403F|V 1F2040201F|W 3F4038403F|X 6314081463|Y 0708700807|Z 6151494543')
    .split('|').forEach(g => { FONT[g[0]] = g.slice(2).match(/../g).map(h => parseInt(h, 16)); });
  const PER_LINE = 13, LINES = 5, WIDE = PER_LINE * 6 + 3, HIGH = LINES * 9;   // 81 x 45 lights

  /* ---------- the messages, cut into boards of 5 short lines ---------- */
  function boards() {
    const all = [[['JESTIME.DEV', 1], [''], ['UPDATE LOG'], ['AHEAD'], [matchMedia('(hover: hover)').matches ? 'CLICK TO SKIP' : 'TAP TO SKIP', 1]]];
    for (const row of log.children) {
      const [, date, text] = row.textContent.match(/^\s*(\S+) ~ (.*)$/s) || [, '', row.textContent];
      const lines = [''];
      for (let word of text.toUpperCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').trim().split(/\s+/)) {
        while (word.length > PER_LINE) { lines.push(word.slice(0, PER_LINE - 1) + '-'); word = word.slice(PER_LINE - 1); }
        const last = lines.length - 1, joined = (lines[last] + ' ' + word).trim();
        if (joined.length <= PER_LINE) lines[last] = joined; else lines.push(word);
      }
      const words = lines.filter(Boolean), pages = Math.ceil(words.length / (LINES - 1));
      for (let p = 0; p < pages; p++) {
        const part = words.slice(p * (LINES - 1), (p + 1) * (LINES - 1)).map(w => [w]);
        const count = pages > 1 ? `${p + 1}/${pages}` : '';
        all.push([[date.padEnd(PER_LINE - count.length) + count, 1], ...part]);   // the 1 = softer light
      }
    }
    return all;
  }

  /* ---------- the sign itself ---------- */
  function build() {
    const box = log.closest('.box'), sign = document.createElement('div');
    sign.className = 'road-sign';
    sign.innerHTML = '<img src="assets/sign/board.webp" alt="" width="900" height="592"><button type="button" class="sign-board" aria-label="update log sign: show the next message"><canvas aria-hidden="true"></canvas></button>';
    log.removeAttribute('tabindex');                          // nothing to scroll any more
    box.classList.add('has-sign'); box.append(sign);
    const board = sign.querySelector('button'), canvas = sign.querySelector('canvas'), ink = canvas.getContext('2d');
    const pages = boards();
    let at = 0, timer, held = false;

    function draw(blank) {
      const w = board.clientWidth, h = board.clientHeight;
      if (!w) return;                                         // the sign is not on screen right now (phones: another app is open)
      const sharp = Math.max(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * sharp) || canvas.height !== Math.round(h * sharp)) { canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp); }
      ink.clearRect(0, 0, canvas.width, canvas.height);
      const gap = Math.min(canvas.width / WIDE, canvas.height / HIGH), left = (canvas.width - gap * WIDE) / 2, top = (canvas.height - gap * HIGH) / 2;
      const lit = new Map();
      if (!blank) pages[at].forEach(([text, soft], row) => {
        const start = soft && text.length === PER_LINE ? 2 : Math.floor((WIDE - text.length * 6 + 1) / 2);   // in the middle, like the real ones
        [...text].forEach((letter, n) => (FONT[letter] || []).forEach((bits, x) => {
          for (let y = 0; y < 7; y++) if (bits >> y & 1) lit.set((row * 9 + 1 + y) * WIDE + start + n * 6 + x, soft);
        }));
      });
      const dots = (want, color, size) => {
        ink.fillStyle = color; ink.beginPath();
        for (let i = 0; i < WIDE * HIGH; i++) {
          if ((lit.has(i) ? (lit.get(i) ? 'soft' : 'on') : 'off') !== want) continue;
          const x = left + (i % WIDE + .5) * gap, y = top + (Math.floor(i / WIDE) + .5) * gap;
          ink.moveTo(x + size * gap, y); ink.arc(x, y, size * gap, 0, 7);
        }
        ink.fill();
      };
      dots('off', '#1c2338', .24);
      ink.shadowColor = '#9db8ee'; ink.shadowBlur = gap * .9;
      dots('soft', '#93a9d6', .46);
      dots('on', '#f3f7ff', .5);
      ink.shadowBlur = 0;
      canvas.dataset.says = pages[at].map(l => l[0]).join(' ').trim();
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    function next() {
      at = (at + 1) % pages.length;
      if (calm.matches) draw(); else { draw(true); setTimeout(draw, 130); }   // real signs go dark for a blink between two messages
      wait();
    }
    function wait() {
      clearTimeout(timer);
      if (calm.matches) return;                               // no moving things wanted: it only changes when you click
      timer = setTimeout(() => (held || document.hidden || !board.clientWidth ? wait() : next()), at ? 4200 : 3000);
    }
    board.addEventListener('click', next);
    board.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') held = true; });   // reading it = it waits for you
    board.addEventListener('pointerleave', () => { held = false; });
    new ResizeObserver(() => draw()).observe(board);
    draw(); wait();
  }

  fetch('assets/updates.json')
    .then(r => (r.ok ? r.json() : []))
    .then(list => {
      const first = log.firstElementChild;
      list.forEach(e => {
        const row = document.createElement('div');
        row.textContent = `${e.date} ~ ${e.text}`;            // textContent, never innerHTML: commit text is data
        log.insertBefore(row, first);
      });
      while (log.children.length > 8) log.lastElementChild.remove();   // keep the box from growing forever
    })
    .catch(() => {})                                          // no file / offline: the static lines stay
    .then(build);
})();
