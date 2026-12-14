/* ============================================================
   TEMPORARY asset picker  ~  try frames, textures, icons live.
   Remove by deleting the <script src="picker.js"> line on each page.

   How it works:
   - each SLOT is a list of options + an apply() that puts one on the page
   - picks are saved in localStorage, so they follow you page to page
   - CSS reads variables like --bg; we just change the variable
   ============================================================ */

const A = 'assets/';
const list = (folder, names) => names.map(n => A + folder + '/' + n);

const ICONS = list('icons', [
  'star-glint-01.gif', 'star-tiny-02.gif', 'sparkle-white-burst-04.gif', 'sparkle-yellow-05.gif',
  'sparkle-purple-4point-06.gif', 'star-cream-small-07.gif', 'star-glint-small-08.gif',
  'music-note-08.gif', 'music-cd-09.gif', 'star-yellow-09.gif', 'sparkle-green-10.gif', 'music-note-red-11.gif',
]).concat([A + 'img/star-bullet.png', A + 'img/sparkle.png']);

const root = document.documentElement.style;
const setImgs = (selector, src) => document.querySelectorAll(selector).forEach(img => {
  img.src = src;
  img.style.display = src ? '' : 'none';
});

/* ---------- moon helpers ---------- */
// moon phase from the date: days since a known new moon, mod the
// 29.53-day lunar cycle. 0 = new, 0.5 = full.
function moonPhase(date = new Date()) {
  const LUNAR = 29.530588853;
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);   // a new moon in Jan 2000
  const age = (((date - knownNew) / 86400000) % LUNAR + LUNAR) % LUNAR;
  const lit = Math.round((1 - Math.cos(2 * Math.PI * age / LUNAR)) / 2 * 100);
  const names = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous',
                 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
  return { name: names[Math.round(age / LUNAR * 8) % 8], lit };
}

function placeMoon(spot) {
  const moon = document.querySelector('.moon');
  document.querySelector('.moon-box')?.remove();
  moon.classList.remove('perch', 'inbox', 'tonight', 'bottom');
  if (spot === 'corner') document.body.prepend(moon);
  if (spot === 'perch')  { document.querySelector('.frame').prepend(moon); moon.classList.add('perch'); }
  if (spot === 'inbox')  { document.querySelector('.main .inner').prepend(moon); moon.classList.add('inbox'); }
  if (spot === 'bottom') { document.querySelector('.frame').after(moon); moon.classList.add('bottom'); }
  if (spot === 'tonight') {
    const { name, lit } = moonPhase();
    const box = document.createElement('div');
    box.className = 'box moon-box';
    box.innerHTML = `<div class="bar">☾ Tonight's moon</div><div class="inner small"></div>`;
    box.querySelector('.inner').append(moon, `${name} · ${lit}% lit`);
    moon.classList.add('tonight');
    document.querySelector('.side').prepend(box);
  }
}

/* ---------- cat helpers ---------- */
let catPic = A + 'cat/cat-now-tint.png';

function placeCat(spot) {
  // clear whatever the last spot added
  document.querySelectorAll('.cat-corner, .cat-side, .cat-perch').forEach(el => el.remove());
  const aboutBox = document.querySelector('.cat-box');   // the about section on the home page
  if (aboutBox) aboutBox.style.display = spot.includes('about') ? '' : 'none';

  const img = () => Object.assign(document.createElement('img'), { className: 'cat-img', src: catPic, alt: 'my cat' });
  if (spot === 'corner' || spot === 'about+corner') {
    const el = img(); el.classList.add('cat-corner'); document.body.append(el);
  }
  if (spot === 'perch') {
    const el = img(); el.classList.add('cat-perch'); document.querySelector('.frame').prepend(el);
  }
  if (spot === 'sidebar') {
    const box = document.createElement('div');
    box.className = 'box cat-side';
    box.innerHTML = `<div class="bar">✧ My cat</div><div class="inner"></div>`;
    box.querySelector('.inner').append(img(), 'say hi ~');
    document.querySelector('.cols aside').append(box);   // bottom of the left column
  }
}

/* ---------- the slots ----------
   default = what the HTML/CSS already has baked in (your current picks).
   locked for now (not in the picker): background = hubble starfield */
const SLOTS = {
  frame: {
    targets: '.frame',
    options: ['clear', 'steel', 'graphite', 'silver', 'scanline', 'win98'],
    name: v => ({ clear: 'clear glass (current)', steel: 'dark steel', graphite: 'graphite + double border',
                  silver: 'silver plate', scanline: 'silver + scanlines', win98: 'win98 grey bevel' })[v],
    apply(v) { if (v === 'clear') delete document.body.dataset.frame; else document.body.dataset.frame = v; },
  },
  'bg dimmer': {
    targets: 'body',
    default: '0.4',
    options: ['0', '0.25', '0.4', '0.55', '0.7'],
    name: v => v === '0' ? 'off (full bright)' : 'dim ' + Math.round(v * 100) + '%',
    apply(v) { root.setProperty('--bg-dim', v); },
  },
  'blue see-thru': {
    targets: '.logo, .bar',
    default: '0.2',
    options: ['1', '0.8', '0.6', '0.4', '0.2'],
    name: v => v === '1' ? 'solid' : Math.round(v * 100) + '% blue',
    apply(v) { root.setProperty('--blue-a', v); },
  },
  'box see-thru': {
    targets: '.box, .strip, .buttons, .foot',
    default: '0.7|4',
    // value = "opacity|blur"
    options: ['1|0', '0.85|0', '0.7|0', '0.55|0', '0.7|4', '0.5|6'],
    name: v => { const [a, b] = v.split('|'); return (a === '1' ? 'solid' : Math.round(a * 100) + '% black') + (b !== '0' ? ' + frosted' : ''); },
    apply(v) {
      const [a, b] = v.split('|');
      root.setProperty('--panel-a', a);
      root.setProperty('--panel-blur', b + 'px');
    },
  },
  'title bars': {
    targets: '.bar',
    options: [''].concat(list('bars', [
      'sparkle-strip-white-05.gif', 'stars-white-on-navy-04.gif', 'star-grid-white-01.gif',
      'star-grid-sparkle-03.gif', 'star-grid-redblue-02.gif', 'stars-colored-strip-06.gif',
    ])),
    apply(src) { root.setProperty('--bar-tex', src ? `url(${src})` : 'none'); },
  },
  font: {
    targets: 'body',
    options: ['Pixelify Sans', 'Silkscreen', 'Press Start 2P', 'VT323'],
    apply(name) { root.setProperty('--font', `'${name}'`); },
  },
  'moon spot': {
    targets: '.moon',
    options: ['corner', 'perch', 'inbox', 'tonight', 'bottom'],
    name: v => ({ corner: 'screen corner (current)', perch: 'perched on frame edge', inbox: 'inside welcome box',
                  tonight: "tonight's moon box", bottom: 'bottom (scroll down)' })[v],
    apply: placeMoon,
  },
  'moon image': {
    targets: '.moon',
    options: list('decor', [
      'crescent-moon-face-silver.gif', 'moon-full-photo.gif', 'moon-pixel-full.png', 'moon-phases-cycle.gif',
      'moon-phases-02.gif', 'crescent-moon-face-gold.gif', 'crescent-moon-cat.gif',
    ]).concat([A + 'img/moon.png']),
    apply(src) { setImgs('.moon', src); },
  },
  cd: {
    targets: '.cd',
    options: list('cd', ['cd-silver-rainbow-01.png', 'cd-grayscale-flat-03.png']),
    apply(src) { setImgs('.cd', src); },
  },
  'cat pic': {
    targets: '.cat-img',
    options: list('cat', ['cat-now-tint.png', 'cat-kitten-tint.png', 'cat2-closeup-tint.png', 'cat-now.jpg', 'cat-kitten.jpg', 'cat2-closeup.jpg']),
    name: v => ({ 'cat-now': 'cat 1 face', 'cat-kitten': 'cat 1 kitten', 'cat2-closeup': 'cat 2 close-up' })[label(v).replace(/-tint\.png|\.jpg/, '')] + (v.includes('tint') ? ' (blue)' : ' (real color)'),
    apply(src) { catPic = src; document.querySelectorAll('.cat-img').forEach(i => i.src = src); },
  },
  'cat spot': {
    targets: '.cat-box, .cat-img, .cat-side',
    options: ['about', 'corner', 'sidebar', 'perch', 'about+corner'],
    name: v => ({ about: 'about page box (current)', corner: 'little pic, screen corner', sidebar: 'sidebar box, every page',
                  perch: 'perched on frame corner', 'about+corner': 'about box + corner pic' })[v],
    apply: placeCat,
  },
  'list bullets': { targets: '.ico-bullet', default: A + 'img/star-bullet.png', options: ICONS, apply(src) { setImgs('.ico-bullet', src); } },
  'heading icon': { targets: '.ico-head', default: A + 'icons/sparkle-white-burst-04.gif', options: ICONS, apply(src) { setImgs('.ico-head', src); } },
  'music icon':   { targets: '.ico-music', default: A + 'icons/music-note-08.gif', options: ICONS, apply(src) { setImgs('.ico-music', src); } },
};

/* ---------- saved picks ---------- */
const KEY = 'nightblue-picks-v2';   // v2: fresh start with the new defaults
const picks = JSON.parse(localStorage.getItem(KEY) || '{}');
const save = () => localStorage.setItem(KEY, JSON.stringify(picks));
const label = v => v ? v.split('/').pop() : '(none)';

/* ---------- build the panel ---------- */
const panel = document.createElement('div');
panel.id = 'picker';
panel.innerHTML = `
<style>
  #picker { position: fixed; left: 8px; bottom: 8px; z-index: 99; width: 300px; background: #000;
            border: 1px solid #fff; font: 11px/1.3 monospace; text-shadow: none; color: #fff; }
  #picker .ptitle { background: #0000ff; padding: 3px 6px; cursor: pointer; display: flex; justify-content: space-between; }
  #picker .pbody { padding: 6px; }
  #picker.closed .pbody { display: none; }
  #picker .row { display: grid; grid-template-columns: 78px 18px 1fr 18px; gap: 3px; align-items: center; margin-bottom: 4px; }
  #picker select, #picker button { background: #000; color: #fff; border: 1px solid #fff; font: inherit; min-width: 0; }
  #picker button:hover { color: #ff0; border-color: #ff0; }
  #picker .actions { display: flex; gap: 4px; margin-top: 6px; }
  .pk-flash { outline: 2px dashed #ff0 !important; outline-offset: 3px; animation: pk 0.6s steps(2) infinite; }
  body.pk-flash { outline-offset: -6px; }
  @keyframes pk { 50% { outline-color: transparent; } }
  #picker .row:hover > span { color: #ff0; }
  #picker .hint { color: #88f; margin-bottom: 6px; }
  #picker .out { margin-top: 6px; white-space: pre-wrap; color: #aaf; display: none; }
</style>
<div class="ptitle"><span>✧ asset picker (temporary)</span><span class="ptoggle">–</span></div>
<div class="pbody"><div class="hint">hover a row to see what it changes (blinking yellow box)</div></div>`;
document.body.appendChild(panel);
const body = panel.querySelector('.pbody');

for (const [name, slot] of Object.entries(SLOTS)) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<span>${name}</span><button title="previous">◂</button><select></select><button title="next">▸</button>`;
  const [prev, next] = row.querySelectorAll('button');
  const select = row.querySelector('select');
  const nameOf = slot.name || label;
  slot.options.forEach(v => select.add(new Option(nameOf(v), v)));

  const choose = value => {
    select.value = value;
    slot.apply(value);
    picks[name] = value;
    save();
  };
  const step = dir => {
    const i = (select.selectedIndex + dir + slot.options.length) % slot.options.length;   // wrap around
    choose(slot.options[i]);
  };
  // hover the row -> blink a yellow box around everything this slot changes
  const flash = on => document.querySelectorAll(slot.targets).forEach(el => el.classList.toggle('pk-flash', on));
  row.onmouseenter = () => flash(true);
  row.onmouseleave = () => flash(false);

  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  select.onchange = () => choose(select.value);

  // on load: re-apply whatever you picked on another page
  if (name in picks && slot.options.includes(picks[name])) choose(picks[name]);
  else select.value = slot.default ?? slot.options[0];   // show what the CSS already uses
  body.appendChild(row);
}

/* ---------- buttons: copy picks / reset / collapse ---------- */
const actions = document.createElement('div');
actions.className = 'actions';
actions.innerHTML = '<button class="copy">copy my picks</button><button class="reset">reset</button>';
const out = document.createElement('div');
out.className = 'out';
body.append(actions, out);

actions.querySelector('.copy').onclick = () => {
  const selects = body.querySelectorAll('.row select');
  const text = Object.entries(SLOTS).map(([n, slot], i) => `${n}: ${(slot.name || label)(selects[i].value)}`).join('\n');
  out.textContent = text;
  out.style.display = 'block';
  navigator.clipboard?.writeText(text);
};
actions.querySelector('.reset').onclick = () => { localStorage.removeItem(KEY); location.reload(); };

const toggle = () => {
  panel.classList.toggle('closed');
  panel.querySelector('.ptoggle').textContent = panel.classList.contains('closed') ? '+' : '–';
  localStorage.setItem(KEY + '-closed', panel.classList.contains('closed'));
};
panel.querySelector('.ptitle').onclick = toggle;
if (localStorage.getItem(KEY + '-closed') === 'true') toggle();
