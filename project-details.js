/* project details pop-up (projects.html)
   each card holds its details in a <template class="proj-more">; clicking
   "view details" copies the card's picture + meta and that template into the
   one <dialog>. close: the x button, Esc (built into <dialog>), or a click on
   the dark backdrop. focus goes back to the button that opened it. */
(function () {
  var dlg = document.getElementById('proj-dialog');
  if (!dlg || !dlg.showModal) return;
  var body = dlg.querySelector('.pd-body');
  var title = document.getElementById('pd-title');
  var opener = null;

  document.querySelectorAll('.proj-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.proj-card');
      opener = btn;
      title.textContent = card.querySelector('.proj-name').textContent;
      body.textContent = '';
      var head = document.createElement('div');
      head.className = 'pd-head';
      head.appendChild(card.querySelector('.proj-media').cloneNode(true));
      var meta = document.createElement('p');
      meta.className = 'proj-meta';
      meta.textContent = card.querySelector('.proj-meta').textContent;
      head.appendChild(meta);
      body.appendChild(head);
      var more = document.createElement('div');
      more.className = 'pd-more';
      more.appendChild(card.querySelector('template.proj-more').content.cloneNode(true));
      body.appendChild(more);
      body.scrollTop = 0;
      dlg.showModal();
    });
  });

  dlg.querySelector('.pd-x').addEventListener('click', function () { dlg.close(); });
  /* the dialog has no padding, so a click that lands on the dialog itself is a backdrop click */
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
})();

/* hover clip: a card picture with a <video class="proj-clip"> plays it (muted, looping) while the mouse is over it.
   touch screens have no hover, and reduced-motion users never get it (the css hides it, this skips it). */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.proj-media.has-clip').forEach(function (box) {
    var v = box.querySelector('video.proj-clip');
    box.addEventListener('mouseenter', function () {
      var p = v.play();
      if (p && p.then) p.then(function () { v.classList.add('on'); }, function () {});
    });
    box.addEventListener('mouseleave', function () {
      v.classList.remove('on');
      setTimeout(function () { if (!v.classList.contains('on')) { v.pause(); v.currentTime = 0; } }, 300);
    });
  });
})();
