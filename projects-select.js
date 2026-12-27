/* projects as a select screen
   The facts stay in the normal project cards in the HTML. This script reads them and
   builds the menu, so adding a project = adding one more card, nothing here changes.

   Both menus are the same idea: a loop with one item picked. Every item gets
     --d = how far it is from the picked one (-2 -1 0 1 2)
     --a = the same without the minus sign
   and the css decides what that looks like: projects-machine.css = the music game
   machine and everything both menus share, projects-cases.css = cover flow with cd cases or game boxes. */
(function () {
  var grid = document.querySelector('.proj-grid[data-view]');
  if (!grid) return;
  var flow = grid.dataset.view === 'flow';
  var cards = Array.from(grid.querySelectorAll('.proj-card'));
  var n = cards.length, now = 0;

  function two(x) { return (x < 10 ? '0' : '') + x; }
  function make(tag, cls, html) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html) el.innerHTML = html;
    return el;
  }

  /* ---- build: one window with the ring of items and the facts of the picked one ---- */
  var box = make('section', 'sel sel-list' + (flow ? ' sel-cases' : ''));
  box.setAttribute('aria-label', 'pick a project');
  if (!flow) box.appendChild(make('div', 'm-head', '<span class="sel-count"></span><span class="m-all">' + two(n) + '</span>'));
  var stage = make('div', 'sel-stage');
  var ring = make('div', 'sel-ring');
  var items = cards.map(function (card, i) {
    var name = card.querySelector('.proj-name').textContent;
    var win = card.querySelector('.proj-win:not(.wip)');
    var item = make('button', 'sel-item');
    item.type = 'button';
    if (flow) {
      item.setAttribute('aria-label', name);
      art(item, card);
      /* a real box: front, spine and open side are three pictures folded around it. the second set is the reflection */
      var sides = '<i class="c-front"></i><i class="c-spine"></i><i class="c-edge"></i>';
      item.innerHTML = '<span class="c-case">' + sides + '</span><span class="c-case c-floor">' + sides + '</span>';
    } else {
      item.innerHTML = '<span class="sel-no" aria-hidden="true">' + two(i + 1) + '</span><span class="sel-name"></span>';      /* number and name: everything else waits behind the click */
      item.lastChild.textContent = name;
      if (win) item.lastChild.appendChild(make('i', 'sel-star'));
    }
    item.addEventListener('click', function () { if (i !== now) go(i); else openInfo(true); });
    ring.appendChild(item);
    return item;
  });
  /* covers only: tells the css which pictures belong to a card. no case drawn yet? then its plain cover shows */
  function art(el, card) {
    var cover = card.dataset.cover || card.querySelector('.proj-media img').getAttribute('src');
    var key = cover.split('/').pop().split('.')[0], base = 'assets/select/cases/';
    ['cd', 'box'].forEach(function (k) {
      el.style.setProperty('--' + k + '-front', 'url(' + base + k + '-' + key + '.webp), url(' + cover + ')');
      el.style.setProperty('--' + k + '-spine', 'url(' + base + k + '-' + key + '-spine.webp)');
    });
    el.style.setProperty('--full', 'url(' + base + 'full-' + key + '.webp)');
    el.style.setProperty('--world', 'url(' + base + 'world-' + key + '.webp)');
    el.style.setProperty('--disc', 'url(' + base + 'disc-' + key + '.webp)');
  }

  var sleeve, info, plate, inside;
  info = make('div', 'm-info', '<button type="button" class="i-back" aria-label="back to all projects"></button><h3 class="i-name" tabindex="-1"></h3><p class="i-meta"></p>' +
    '<div class="i-tabs" role="tablist"></div><div class="i-page" role="tabpanel" tabindex="0"></div><a class="i-go" target="_blank" rel="noopener"></a>');
  info.inert = true;
  info.querySelector('.i-back').addEventListener('click', function () { openInfo(false); });
  function arrow(to, cls, by, label) {
    var b = make('button', cls);
    b.type = 'button'; b.setAttribute('aria-label', label);
    b.addEventListener('click', function () { go(now + by); });
    to.appendChild(b);
  }
  if (flow) {
    box.dataset.case = grid.dataset.case || 'cd';
    box.dataset.room = grid.dataset.room || 'world';
    /* under the cases: two lines of text and a thin scroll bar, nothing else. then the opened case: lid (its inside is the booklet you read) + tray with the disc */
    plate = make('div', 'c-under', '<p class="u-name" aria-live="polite"></p><p class="u-meta"></p><div class="c-bar"><input type="range" min="0" step="1" aria-label="project"></div>');
    var bar = plate.lastChild, scrub = bar.firstChild;
    scrub.max = n - 1;
    scrub.addEventListener('input', function () { go(+scrub.value); });
    arrow(bar, 'c-prev', -1, 'previous project'); arrow(bar, 'c-next', 1, 'next project');
    inside = make('div', 'c-open', '<div class="c-tray"><i class="c-disc"></i></div><div class="c-lid"><i class="c-out"></i><i class="c-in"></i></div>');
    /* behind the cases: one scene per project (only the css of the "world" room shows them), the floor or strip in front of it, and a sign on top */
    var scenes = cards.map(function (card) { var s = make('i', 'c-scene'); art(s, card); return s; });
    stage.append.apply(stage, scenes);
    /* the frame that makes it its own app: a bar on top (what this is, where you are) and one below (what you can press) */
    var top = make('div', 'c-top', '<p class="t-name">Projects</p><p class="u-count"></p>');
    var low = make('div', 'c-low', '<p class="h-pick h-side"><i>←</i><i>→</i> browse</p><p class="h-pick h-up"><i>↑</i><i>↓</i> browse</p><p class="h-pick"><i class="wide">enter</i> open</p><p class="h-read"><button type="button" class="k-prev" aria-label="previous section"></button><button type="button" class="k-next">next section</button></p><p class="h-read"><button type="button" class="k-back">back</button></p>');
    low.querySelectorAll('.h-pick').forEach(function (p) { p.setAttribute('aria-hidden', 'true'); });      /* only hints. the other three are real buttons */
    low.querySelector('.k-prev').addEventListener('click', function () { info.step(-1); });
    low.querySelector('.k-next').addEventListener('click', function () { info.step(1); });
    low.querySelector('.k-back').addEventListener('click', function () { openInfo(false); });
    stage.append(make('i', 'c-ground'), make('i', 'c-sign'), make('i', 'c-point'), ring, inside, info, low, plate, top);
  } else {
    box.dataset.way = grid.dataset.way || 'record';
    ring.prepend(make('div', 'm-plinth'), make('div', 'm-disc'), make('div', 'm-light'), make('div', 'm-mount'), make('div', 'm-mount low'));
    arrow(ring, 'm-up', -1, 'previous project'); arrow(ring, 'm-down', 1, 'next project');
    /* the album cover of the picked project, with its record behind it */
    sleeve = make('button', 'm-sleeve', '<span class="m-lp"></span><img alt="">');
    sleeve.type = 'button';
    sleeve.addEventListener('click', function () { openInfo(!box.classList.contains('open')); });
    /* the stereo under the cover. only a look */
    var stereo = make('div', 'm-stereo');
    stage.append(stereo, sleeve, make('div', 'm-scrim'), info, ring);
  }
  box.appendChild(stage);
  grid.replaceWith(box);

  /* ---- pick one ---- */
  function far(i) {                       /* shortest way around the loop */
    var d = ((i - now) % n + n) % n;
    return d > n / 2 ? d - n : d;
  }
  if (!flow) cards.forEach(function (c) { new Image().src = c.dataset.cover || ''; });   /* have every cover ready */
  var turn = 0;
  function go(i) {
    i = (i % n + n) % n;
    turn -= far(i) * 360 / n;             /* the record turns with the names */
    ring.style.setProperty('--turn', turn + 'deg');
    now = i;
    items.forEach(function (el, k) {
      var d = far(k), was = el.style.getPropertyValue('--d');
      el.classList.toggle('jump', was !== '' && Math.abs(d - was) > 2);   /* went around the back: fade, don't fly across */
      el.style.setProperty('--d', d);
      el.style.setProperty('--a', Math.abs(d));
      el.style.setProperty('--s', Math.sign(d));
      el.classList.toggle('on', d === 0);
      if (d === 0) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
    if (!flow) box.querySelector('.sel-count').textContent = two(now + 1);
    if (sleeve) showCover();
    if (flow) {
      var win = cards[now].querySelector('.proj-win');
      plate.querySelector('.u-name').textContent = cards[now].querySelector('.proj-name').textContent;
      plate.querySelector('.u-meta').textContent = cards[now].querySelector('.proj-meta').textContent + (win ? ' · ' + clean(win.textContent.trim()) : '');
      top.querySelector('.u-count').textContent = (now + 1) + ' of ' + n;
      scenes.forEach(function (s, k) { s.classList.toggle('on', k === now); });
      scrub.value = now;
      art(inside, cards[now]);
    }
  }

  /* ---- from the cover into the info ---------------------------------
     select screen = a picture and a name. a click opens the project, and even then it shows
     one section at a time. the sections are cut out of the card's own details (its <template>),
     so nothing is written twice. how it opens is up to the css: data-way = record | zoom */
  function clean(t) { return t.replace(/^[^\w]+/, ''); }          /* drops the typed ◆ and » in front */
  function showCover() {
    var img = sleeve.querySelector('img'), card = cards[now];
    img.src = card.dataset.cover || card.querySelector('.proj-media img').src;
    sleeve.setAttribute('aria-label', 'open ' + card.querySelector('.proj-name').textContent);
    img.classList.remove('in'); void img.offsetWidth; img.classList.add('in');       /* start the little slide again */
  }
  function sections(card) {
    var more = card.querySelector('template.proj-more').content.cloneNode(true), out = [];
    function after(word) {                  /* what follows the heading that contains this word */
      var h = Array.from(more.querySelectorAll('h4')).find(function (x) { return x.textContent.indexOf(word) > -1; });
      var got = [];
      for (var e = h && h.nextElementSibling; e && e.tagName !== 'H4'; e = e.nextElementSibling) got.push(e);
      return got;
    }
    function add(label, nodes) { if (nodes.length) out.push({ label: label, nodes: nodes }); }
    var main = card.querySelector('a.pbtn'), links = after('links'), shots = more.querySelector('.shot-row'), cap = more.querySelector('.pd-cap');
    links.forEach(function (p) { p.querySelectorAll('a').forEach(function (a) { a.textContent = clean(a.textContent); if (main && a.href === main.href) a.remove(); }); });   /* the main link already has the big button */
    links = links.filter(function (p) { return p.querySelector('a'); });
    var lead = make('p', 'i-lead'); lead.textContent = card.querySelector('.proj-blurb').textContent;
    add('in short', [lead]);
    add('the idea', after('summary'));
    add('features', after('features'));
    add('built with', after('tech').filter(function (e) { return e.matches('.proj-tags'); }).concat(links));
    var look = make('div', 'i-look'), big = make('div', 'i-big'), pic = card.querySelector('.proj-media img').cloneNode(), clip = card.querySelector('video.proj-clip');
    big.appendChild(pic); look.appendChild(big);
    if (clip) {
      var play = make('button', 'i-play'); play.type = 'button'; play.setAttribute('aria-label', 'play the clip');
      play.addEventListener('click', function () {
        var v = document.createElement('video');
        v.src = clip.getAttribute('src'); v.muted = v.loop = v.playsInline = true; v.controls = true;
        big.replaceChildren(v); v.play().catch(function () {});
      });
      big.appendChild(play);
    }
    if (shots) {
      var row = make('div', 'i-thumbs');
      [pic].concat(Array.from(shots.querySelectorAll('img'))).forEach(function (im) {
        var b = make('button'); b.type = 'button'; b.setAttribute('aria-label', 'show: ' + im.alt); b.appendChild(im.cloneNode());
        b.addEventListener('click', function () { big.replaceChildren(im.cloneNode()); });
        row.appendChild(b);
      });
      look.appendChild(row);
    }
    if (cap) look.appendChild(cap);
    add('see it', [look]);
    return out;
  }
  function fillInfo() {
    var card = cards[now], tabs = info.querySelector('.i-tabs'), page = info.querySelector('.i-page'), list = sections(card);
    info.querySelector('.i-name').textContent = card.querySelector('.proj-name').textContent;
    var win = card.querySelector('.proj-win'), meta = info.querySelector('.i-meta');
    meta.textContent = card.querySelector('.proj-meta').textContent + (win ? ' · ' + clean(win.textContent.trim()) : '');
    var link = card.querySelector('a.pbtn'), out = info.querySelector('.i-go');
    out.hidden = !link;
    if (link) { out.href = link.href; out.textContent = clean(link.textContent); }
    function show(i, focus) {
      Array.from(tabs.children).forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      page.replaceChildren.apply(page, list[i].nodes); page.scrollTop = 0;
      page.setAttribute('aria-label', list[i].label);
      page.classList.remove('in'); void page.offsetWidth; page.classList.add('in');
      info.dataset.at = i;
      if (focus) tabs.children[i].focus({ preventScroll: true });
    }
    tabs.replaceChildren.apply(tabs, list.map(function (sec, i) {
      var t = make('button'); t.type = 'button'; t.setAttribute('role', 'tab'); t.textContent = sec.label;
      t.addEventListener('click', function () { show(i); });
      return t;
    }));
    info.step = function (by) { show((+info.dataset.at + by + list.length) % list.length, true); };
    show(0);
  }
  function openInfo(open) {
    if (open) fillInfo();
    else info.querySelector('.i-page').replaceChildren();      /* also stops a clip that is playing */
    box.classList.toggle('open', open);
    info.inert = !open; ring.inert = open;
    if (sleeve) sleeve.tabIndex = open ? -1 : 0;
    if (plate) plate.inert = open;
    if (open) focusName(); else items[now].focus({ preventScroll: true });
  }
  /* a hidden thing can't take the focus, and the panel stays hidden until the case has opened. so try now, and again when it shows */
  function focusName() {
    var name = info.querySelector('.i-name');
    name.focus({ preventScroll: true });
    if (document.activeElement === name) return;
    info.addEventListener('transitionend', function again(e) {
      if (e.target !== info) return;
      info.removeEventListener('transitionend', again);
      if (box.classList.contains('open') && document.activeElement === document.body) name.focus({ preventScroll: true });
    });
  }
  /* ---- keys and scrolling ---- */
  document.addEventListener('keydown', function (e) {
    if (!box.isConnected) return;          /* another page is on right now */
    var at = document.activeElement;
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (at !== document.body && !box.contains(at)) return;
    if (box.classList.contains('open')) {
      if (e.key === 'Escape') openInfo(false);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); info.step(e.key === 'ArrowLeft' ? -1 : 1); }
      return;
    }
    if (e.key === 'Enter' && at === document.body) { openInfo(true); return; }
    if (at.type === 'range') return;      /* the scroll bar moves itself */
    var step = flow && box.dataset.room !== 'psp' ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(now + step);
    if (ring.contains(at)) items[now].focus({ preventScroll: true });
  });
  /* covers: swipe sideways. names: scroll up and down. one step per push, not one per pixel */
  var sum = 0, rest = 0;
  ring.addEventListener('wheel', function (e) {
    var side = flow && box.dataset.room !== 'psp';      /* the psp room is a column, so it scrolls like the names */
    var push = side ? e.deltaX : e.deltaY;
    if (side && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   /* up/down still scrolls the page */
    e.preventDefault();
    if (e.timeStamp < rest) return;
    sum += push;
    if (Math.abs(sum) > 30) { go(now + Math.sign(sum)); sum = 0; rest = e.timeStamp + 220; }
  }, { passive: false });

  /* a finger: swipe sideways to flip. a long swipe goes further than a short one */
  if (flow) {
    var from = null, swiped = false;
    ring.addEventListener('touchstart', function (e) { from = e.touches.length === 1 ? [e.touches[0].clientX, now] : null; swiped = false; }, { passive: true });
    ring.addEventListener('touchmove', function (e) {
      if (!from) return;
      var by = Math.round((from[0] - e.touches[0].clientX) / 75);
      if (Math.abs(from[0] - e.touches[0].clientX) > 12) swiped = true;
      by = Math.max(-from[1], Math.min(n - 1 - from[1], by)) || by;          /* only wrap around on a new swipe */
      if ((from[1] + by + n) % n !== now) go(from[1] + by);
    }, { passive: true });
    ring.addEventListener('click', function (e) { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);      /* the end of a swipe is not a tap */
  }

  go(0);
})();
