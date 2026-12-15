/* Update log: put the newest "log:" commits (assets/updates.json, built from git history
   by tools/update_log.py) above the hand-written lines already in the box. */
(() => {
  const box = document.querySelector('.inner.log');
  if (!box) return;
  fetch('assets/updates.json')
    .then(r => (r.ok ? r.json() : []))
    .then(list => {
      const first = box.firstElementChild;
      list.forEach(e => {
        const row = document.createElement('div');
        row.textContent = `${e.date} ~ ${e.text}`;          // textContent, never innerHTML: commit text is data
        box.insertBefore(row, first);
      });
      while (box.children.length > 8) box.lastElementChild.remove();   // keep the box from growing forever
    })
    .catch(() => {});                                         // no file / offline: the static lines stay
})();
