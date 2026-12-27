/* the guest book. this file only shows things and sends things. saving and checking messages is the server's job.
   API = the address of that server. empty = there is no server yet: it shows guestbook-sample.json, and sending only pretends.
   what the server has to answer:
     GET  API/messages  ->  { messages: [ { id, name, text, sent_at, song_id, from_josh } ] }   only approved ones, oldest first
     POST API/messages  <-  { name, text, song_id, website }                                    website = the trap for bots
   a song is only a number (Apple's id for it). the title, cover and preview are looked up here, so nobody can sneak in a link of their own.
   words from visitors always go in with textContent, never innerHTML: then code someone types is just words. */
(() => {
  const API = '';
  const gb = document.querySelector('.gb'), $ = s => gb.querySelector(s);
  const log = $('.gb-log'), form = $('.gb-write'), said = $('.gb-said'), add = $('.gb-add'), find = $('.gb-find');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const songs = new Map();                                    // id -> what Apple says about it
  let picked = null;

  /* ---- songs ---- */
  const apple = async (what, q) => {
    const r = await fetch(`https://itunes.apple.com/${what}?${new URLSearchParams(q)}`);
    if (!r.ok) throw new Error('apple ' + r.status);
    const list = (await r.json()).results.filter(s => s.trackId);
    list.forEach(s => songs.set(s.trackId, s));
    return list;
  };
  const cover = (s, size) => { const i = el('img'); i.src = s.artworkUrl100.replace('100x100', `${size}x${size}`); i.alt = ''; i.width = i.height = size / 2; return i; };

  const player = new Audio();
  let playing = null;                                         // the button of the song you hear
  function stop() { player.pause(); if (playing) { playing.textContent = '▶ play'; playing.removeAttribute('aria-pressed'); } playing = null; }
  player.onended = stop;
  function play(button, s) {
    if (playing === button) return stop();
    stop();
    if (typeof setPlaying === 'function') setPlaying(false);  // the iPod goes quiet (nowplaying.js), one song at a time
    playing = button; button.textContent = '❚❚ stop'; button.setAttribute('aria-pressed', 'true');
    player.src = s.previewUrl; player.play().catch(() => { if (playing === button) stop(); });
  }
  if (typeof audio !== 'undefined') audio.addEventListener('play', stop);   // and the other way around
  document.addEventListener('pageswap-done', () => { if (gb.isConnected) bottom(); else stop(); });

  function card(s) {
    const c = el('div', 'gb-song'), words = el('div'), row = el('div', 'gb-song-row');
    words.append(el('b', '', s.trackName), el('span', '', s.artistName), row);
    if (s.previewUrl) { const b = el('button', '', '▶ play'); b.type = 'button'; b.setAttribute('aria-label', `play 30 seconds of ${s.trackName}`); b.onclick = () => play(b, s); row.append(b); }
    const a = el('a', '', 'Apple Music'); a.href = s.trackViewUrl; a.target = '_blank'; a.rel = 'noopener'; row.append(a);
    c.append(cover(s, 120), words);
    return c;
  }

  /* ---- the messages ---- */
  const bottom = () => { log.scrollTop = log.scrollHeight; };
  const day = t => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
  function line(m, waiting) {
    const li = el('li', m.from_josh ? 'me' : waiting ? 'waiting' : ''), who = el('p', 'gb-by');
    who.append(el('b', '', m.name), el('span', 'gb-says', ' says:'), el('time', '', waiting ? 'waiting for josh' : day(m.sent_at)));
    const bubble = el('div', 'gb-bubble');
    bubble.append(el('p', '', m.text));
    if (songs.has(m.song_id)) bubble.append(card(songs.get(m.song_id)));
    li.append(who, bubble);
    return li;
  }
  async function load() {
    log.replaceChildren(el('li', 'gb-note', 'getting the messages...'));
    try {
      const r = await fetch(API ? API + '/messages' : 'guestbook-sample.json');
      if (!r.ok) throw new Error('messages ' + r.status);
      const { messages } = await r.json(), ids = [...new Set(messages.map(m => m.song_id).filter(Boolean))];
      if (ids.length) await apple('lookup', { id: ids.join(',') }).catch(() => {});      // Apple is down: the words still show
      log.replaceChildren(...(messages.length ? messages.map(m => line(m)) : [el('li', 'gb-note', 'nobody wrote yet. be the first!')]));
      const names = [...new Set(messages.filter(m => !m.from_josh).map(m => m.name).reverse())];
      $('.gb-who ul').replaceChildren(...names.slice(0, 30).map(n => el('li', '', n)));
      bottom();
    } catch {
      const li = el('li', 'gb-note', 'could not get the messages. '), again = el('button', '', 'try again');
      again.type = 'button'; again.onclick = load; li.append(again); log.replaceChildren(li);
    }
  }

  /* ---- add a song ---- */
  const box = find.querySelector('input'), list = find.querySelector('ul'), note = find.querySelector('[role=status]');
  let timer, turn = 0;
  function show(open) { find.hidden = !open; if (open) { box.value = ''; list.replaceChildren(); note.textContent = ''; turn++; box.focus(); } else { clearTimeout(timer); turn++; add.focus(); } }
  function pick(s) {
    picked = s;
    add.replaceChildren(s ? cover(s, 208) : Object.assign(el('img'), { src: 'assets/ipod/ipod-classic-silver.png', alt: '' }), el('span', '', s ? '✕ ' + s.trackName : 'add a song'));
    add.classList.toggle('has-song', !!s);
    if (s) add.setAttribute('aria-label', `take off ${s.trackName}`); else add.removeAttribute('aria-label');
  }
  async function search() {
    const term = box.value.trim(), mine = ++turn;
    if (term.length < 2) { list.replaceChildren(); note.textContent = ''; return; }
    note.textContent = 'looking...';
    try {
      const got = await apple('search', { term, entity: 'song', limit: 12 });
      if (mine !== turn) return;                              // typed more while waiting: an older answer must not win
      list.replaceChildren(...got.map(s => {
        const li = el('li'), b = el('button'), words = el('span');
        b.type = 'button'; words.append(el('b', '', s.trackName), el('i', '', s.artistName)); b.append(cover(s, 80), words);
        b.onclick = () => { pick(s); show(false); };
        li.append(b); return li;
      }));
      note.textContent = got.length ? '' : 'nothing found';
    } catch { if (mine === turn) note.textContent = 'could not reach Apple Music'; }
  }
  box.oninput = () => { clearTimeout(timer); timer = setTimeout(search, 450); };          // wait until the typing stops: Apple allows about 20 searches a minute
  box.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); search(); } };
  find.onkeydown = e => { if (e.key === 'Escape') show(false); };
  find.querySelector('.gb-find-x').onclick = () => show(false);
  add.onclick = () => picked ? pick(null) : show(true);

  /* ---- send ---- */
  const send = $('.gb-send'), text = $('.gb-text');
  text.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(min-width: 761px)').matches) { e.preventDefault(); form.requestSubmit(); } };
  text.oninput = () => { const left = 280 - text.value.length; said.textContent = left <= 40 ? `${left} left` : ''; };
  form.onsubmit = async e => {
    e.preventDefault();
    const m = { name: form.elements.name.value.trim(), text: text.value.trim(), song_id: picked?.trackId ?? null, website: form.elements.website.value };
    if (!m.name || !m.text) { said.textContent = 'needs a name and a message'; return; }
    send.disabled = true; said.textContent = 'sending...';
    try {
      if (API) {
        const r = await fetch(API + '/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) });
        if (r.status === 429) { said.textContent = 'that was a lot of messages. try again in a bit'; return; }
        if (!r.ok) throw new Error('send ' + r.status);
      }
      log.querySelector('.gb-note')?.remove();
      log.append(line(m, true)); bottom();
      text.value = ''; pick(null);
      said.textContent = API ? 'sent! it shows up once josh reads it' : 'just a test: there is no server yet';
      bottom();                                               // that line takes some room, so go down again
    } catch { said.textContent = 'did not send. your message is still here, try again'; }
    finally { send.disabled = false; }
  };

  load();
})();
