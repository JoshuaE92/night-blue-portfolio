/* TEMPORARY: flip the projects page between the two menus while I decide.
   Remove by deleting the <script src="projects-picker.js"> line in projects.html.
   The pick is saved in localStorage, so it is still there after a refresh or a trip to another page.
   Has to load BEFORE projects-select.js, which reads data-view once and builds that menu. */
(function () {
  var KEY = 'proj-view', views = { list: 'song list', flow: 'cover flow' };
  var grid = document.querySelector('.proj-grid[data-view]');
  if (!grid || !matchMedia('(min-width: 761px)').matches) return;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* blocked: just use the default */ }
  if (views[saved]) grid.dataset.view = saved;

  var box = document.createElement('div');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'try a projects menu');
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;display:flex;gap:4px;padding:5px;background:#0b0b0d;border:1px solid #6e7885;font:14px/1 VT323,monospace';
  Object.keys(views).forEach(function (v) {
    var on = v === grid.dataset.view, b = document.createElement('button');
    b.type = 'button';
    b.textContent = views[v];
    b.setAttribute('aria-pressed', on);
    b.style.cssText = 'padding:6px 9px;border:0;font:inherit;cursor:pointer;text-shadow:none;' + (on ? 'background:#c9d0d8;color:#0b0b0d' : 'background:#242933;color:#c9d0d8');
    b.addEventListener('click', function () {
      if (on) return;
      try { localStorage.setItem(KEY, v); } catch (e) { return; }
      location.reload();               /* build the page again with the other menu */
    });
    box.appendChild(b);
  });
  /* each menu has its own two looks. no reload needed, the css does it */
  var looks = {
    list: [{ key: 'proj-way', data: 'way', label: 'opens like:', of: { record: '1 record', zoom: '2 zoom' } }],
    flow: [{ key: 'proj-room', data: 'room', label: 'room:', of: { world: '1 its own world', blue: '2 select game', white: '3 light', psp: '4 psp' } },
      { key: 'proj-case', data: 'case', label: 'made of:', of: { cd: 'cd cases', box: 'game boxes' } }]
  }[grid.dataset.view];
  looks.forEach(function (look) {
    var was = null;
    try { was = localStorage.getItem(look.key); } catch (e) { /* default */ }
    if (look.of[was]) grid.dataset[look.data] = was;
    var label = document.createElement('span');
    label.textContent = look.label; label.style.cssText = 'align-self:center;margin:0 2px 0 8px;color:#c9d0d8;text-shadow:none';
    box.appendChild(label);
    var paint = function (b, on) { b.setAttribute('aria-pressed', on); b.style.background = on ? '#c9d0d8' : '#242933'; b.style.color = on ? '#0b0b0d' : '#c9d0d8'; };
    var btns = Object.keys(look.of).map(function (v) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = look.of[v]; b.style.cssText = 'padding:6px 9px;border:0;font:inherit;cursor:pointer;text-shadow:none';
      paint(b, v === grid.dataset[look.data]);
      b.addEventListener('click', function () {
        document.querySelector('.sel').dataset[look.data] = v;
        try { localStorage.setItem(look.key, v); } catch (e) { /* just this visit */ }
        btns.forEach(function (x) { paint(x, x === b); });
      });
      box.appendChild(b);
      return b;
    });
  });
  document.body.appendChild(box);
})();
