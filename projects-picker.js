/* TEMPORARY: a corner switch for the last choices on the projects page (cover flow: which room, which case).
   Remove by deleting the <script src="projects-picker.js"> line in projects.html.
   The pick is saved in localStorage, so it is still there after a refresh or a trip to another page.
   Has to load BEFORE projects-select.js, which builds the menu from the data-* on .proj-grid.
   Out of the running, but still working: data-view="list" (song list), data-room="blue" and "white". */
(function () {
  var grid = document.querySelector('.proj-grid[data-view]');
  if (!grid || !matchMedia('(min-width: 761px)').matches) return;

  var box = document.createElement('div');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'try a projects look');
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;display:flex;gap:4px;padding:5px;background:#0b0b0d;border:1px solid #6e7885;font:14px/1 VT323,monospace';
  var looks = [
    { key: 'proj-room', data: 'room', label: 'room:', of: { world: 'its own world', psp: 'psp' } },
    { key: 'proj-floor', data: 'floor', label: 'floor:', of: { none: 'none', calm: 'calm', shiny: 'shiny' } },
    { key: 'proj-case', data: 'case', label: 'made of:', of: { cd: 'cd cases', box: 'game boxes' } }
  ];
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
