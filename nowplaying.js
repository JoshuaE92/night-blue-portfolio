/* ============================================================
   "now_playing.exe"  ~  music player widget

   Look borrowed from papiermachelover's player (cover art, track
   info, ◀◀ ▶ ▶▶ buttons, sliders, a little window title bar).

   Where everything comes from (all free, no keys, all allow other
   websites to call them = "access-control-allow-origin: *"):
   1. ListenBrainz: WHAT I listened to (it logs my Spotify plays).
   2. Spotify oEmbed: the album cover for each song. oEmbed is a
      public "give me a preview card for this link" endpoint; we
      only use the thumbnail_url from it.
   3. Apple's iTunes Search API: a legal 30-second preview clip.
      Apple publishes these for sites to promote music, as long as
      we play them as-is (no editing, no downloading into our site)
      and link back to Apple Music. Full songs = Spotify link.

   Why not upload mp3s like some Neocities sites? That's
   redistributing copyrighted music. Official previews aren't.

   Why not Spotify's API directly? It needs a client SECRET, which
   can't live in public JavaScript (anyone can View Source).
   ============================================================ */

const LB_USER    = 'JoshuaEEE';        // your listenbrainz username
const API        = 'https://api.listenbrainz.org/1/user/';
const REFRESH_MS = 3 * 60 * 1000;      // check every 3 min (be gentle: their API rate-limits)
const LIST_SIZE  = 10;                 // how many recent songs the player holds

// last resort for a brand-new visitor whose first request gets blocked:
// the last song we knew about. update it by hand now and then.
const FALLBACK = [{ track: 'Nostalgia', artist: 'Joe Hisaishi, Orchestra Città di Ferrara',
                    url: 'https://open.spotify.com/track/6thjKtlVjr9KgBXkjm3EGe', ms: 213960 }];

// localStorage = a small storage box each browser keeps per website.
// a static site has no server to remember things, so each visitor's
// browser remembers for us:
const CACHE_KEY = 'nightblue-playlist';   // the last list of songs that loaded
const EXTRA_KEY = 'nightblue-song-extras';  // covers + previews we already looked up (so we ask Apple/Spotify once per song)

/* Dec 2026 gotcha: ListenBrainz added an anti-scraper "Verifying your
   browser" page in front of their API. When it triggers, we get HTML
   instead of JSON (and no CORS header, so the browser blocks it).
   So: always check what came back, and fall back to the saved list. */

const $ = id => document.getElementById(id);
let songs = [];        // the playlist: [{track, artist, url, ms, cover, at, live}]
let pos = 0;           // which song is showing
let playing = false;   // is ▶ on?
let skips = 0;         // songs skipped in a row for having no preview (stops endless skipping)
let skipTimer = null;

const audio = new Audio();   // one invisible <audio> element plays every preview
audio.preload = 'none';
audio.volume = 0.5;

// saved data can be broken, blocked or full (private windows), so reading and saving must never stop the page.
// `good` checks that what came back has the right shape; if not, you get `other` instead. (widgets.js uses these two as well)
function readSaved(key, good, other) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v && good(v) ? v : other; } catch { return other; }
}
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* just this visit then */ } }

const extras = readSaved(EXTRA_KEY, v => typeof v === 'object' && !Array.isArray(v), {});
const lookups = {};          // lookups already in flight, so we never ask twice at once
const keyOf = s => s.track + '|' + s.artist;

/* ---------- 1. ListenBrainz: what I listened to ---------- */

async function listens(path) {
  const res = await fetch(API + encodeURIComponent(LB_USER) + path);
  if (!res.ok) throw new Error('listenbrainz said ' + res.status);
  // the bot-check page is HTML with status 200, so check the type too
  if (!(res.headers.get('content-type') || '').includes('json')) throw new Error('got a bot check, not data');
  return (await res.json()).payload.listens;
}

// turn one ListenBrainz "listen" into the small object the player uses
function toSong(listen, live) {
  const t = listen.track_metadata, extra = t.additional_info || {}, map = t.mbid_mapping || {};
  return {
    track: t.track_name,
    artist: t.artist_name,
    url: extra.origin_url || '',
    ms: extra.duration_ms || 0,
    // backup cover from the Cover Art Archive (MusicBrainz's free image library)
    cover: map.caa_release_mbid && map.caa_id
      ? `https://coverartarchive.org/release/${map.caa_release_mbid}/${map.caa_id}-250.jpg` : '',
    at: live ? Date.now() / 1000 : listen.listened_at,
    live,
  };
}

/* ---------- 2 + 3. Spotify cover + Apple preview, looked up once per song ---------- */

// "Return of the Mack - C&J X-Tended Radio Edit" -> "return of the mack"
const plain = str => str.toLowerCase().split(' - ')[0].replace(/\(.*?\)|\[.*?\]/g, '').replace(/[^\p{L}\p{N} ]/gu, '').trim();
// "Joe Hisaishi, Orchestra Città di Ferrara" -> "Joe Hisaishi"
const firstArtist = str => str.split(/,| & | feat\.? | ft\.? | x /i)[0].trim();

async function spotifyCover(url) {
  if (!url.includes('open.spotify.com')) return '';
  const res = await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url));
  if (!res.ok) return '';
  return (await res.json()).thumbnail_url || '';
}

async function applePreview(s) {
  const artist = firstArtist(s.artist), title = plain(s.track);
  const res = await fetch('https://itunes.apple.com/search?entity=song&limit=10&term=' + encodeURIComponent(title + ' ' + artist));
  if (!res.ok) return {};
  const { results } = await res.json();
  // search finds lots of near-misses (covers, karaoke, remixes), so only
  // accept a result whose title AND artist really match ours
  const hit = results.find(r => r.previewUrl
    && plain(r.trackName).startsWith(title)
    && (plain(r.artistName).includes(plain(artist)) || plain(artist).includes(plain(r.artistName))));
  return hit ? { preview: hit.previewUrl, apple: hit.trackViewUrl, art: hit.artworkUrl100.replace('100x100', '300x300') } : {};
}

// look up cover + preview for a song (or reuse what we found before)
function enrich(s) {
  const k = keyOf(s);
  if (extras[k]) return Promise.resolve(extras[k]);
  return lookups[k] ??= Promise.allSettled([spotifyCover(s.url), applePreview(s)]).then(([cov, pre]) => {
    const found = { cover: cov.value || '', ...(pre.value || {}) };
    // only remember it if both lookups actually answered (a network blip shouldn't stick forever)
    if (cov.status === 'fulfilled' && pre.status === 'fulfilled') {
      extras[k] = found;
      save(EXTRA_KEY, extras);
    }
    delete lookups[k];
    return found;
  });
}

/* ---------- drawing ---------- */

// "3 min ago" / "2 h ago" / "4 d ago" from a unix timestamp (seconds)
function ago(unixSeconds) {
  const mins = Math.round((Date.now() / 1000 - unixSeconds) / 60);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + ' min ago';
  if (mins < 60 * 24) return Math.round(mins / 60) + ' h ago';
  return Math.round(mins / 60 / 24) + ' d ago';
}

// 213960 ms -> "3:33"
const clock = ms => ms ? Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') : '-:--';

function setLabel(text) { $('np-label').textContent = text; }

function showCover(src) {
  const img = $('np-cover');
  img.hidden = !src;
  $('np-cd').hidden = !!src;        // no cover anywhere -> little spinning CD
  if (src && img.src !== src) img.src = src;
}

// draw song number `i` into the player
function render(i) {
  if (!songs.length) return;
  pos = (i + songs.length) % songs.length;     // wrap around at both ends
  const s = songs[pos];

  // textContent (not innerHTML) so a weird song title can't inject HTML
  setLabel(s.live ? '♫ listening now' : s.at ? '♫ played ' + ago(s.at) : '♫ last played');
  $('np-track').textContent = s.track;
  $('np-artist').textContent = s.artist;
  $('np-time').textContent = clock(s.ms);
  $('np-count').textContent = `${pos + 1}/${songs.length}`;
  if (s.url) $('np-track').href = s.url; else $('np-track').removeAttribute('href');

  // stop whatever was playing; the new song starts from 0
  clearTimeout(skipTimer);
  audio.pause();
  if (audio.src) audio.currentTime = 0;
  $('np-seek').value = 0;
  $('np-seek').disabled = true;
  $('np-credit').hidden = true;

  const ex = extras[keyOf(s)] || {};
  showCover(ex.cover || s.cover || ex.art || '');
  showCredit(ex);

  enrich(s).then(found => {
    if (songs[pos] !== s) return;              // they already moved on to another song
    showCover(found.cover || s.cover || found.art || '');
    showCredit(found);
    if (playing) playCurrent(found);
  });
}

function showCredit(ex) {
  // Apple's terms: link back to Apple Music wherever we play their preview
  $('np-credit').hidden = !ex.preview;
  if (ex.apple) $('np-apple').href = ex.apple;
}

/* ---------- playback ---------- */

function playCurrent(ex) {
  if (!ex.preview) {
    // no legal preview for this one: say so, then move on
    if (++skips >= songs.length) return setPlaying(false);   // nothing in the list has one
    setLabel('♫ no preview · skipping');
    skipTimer = setTimeout(() => render(pos + 1), 2000);
    return;
  }
  skips = 0;
  if (audio.src !== ex.preview) audio.src = ex.preview;
  // browsers only allow sound after a click; play() rejects otherwise
  audio.play().catch(() => setPlaying(false));
}

function setPlaying(on) {
  playing = on;
  skips = 0;
  $('np-play').textContent = on ? '▮▮' : '▶';
  $('np-play').setAttribute('aria-pressed', on);
  $('now-playing').classList.toggle('playing', on);
  if (!on) { audio.pause(); clearTimeout(skipTimer); return; }   // pause keeps your spot; ▶ resumes from there
  const s = songs[pos];
  enrich(s).then(ex => { if (playing && songs[pos] === s) playCurrent(ex); });   // you may have pressed next while this was loading
}

// keep the position slider + time in step with the audio
audio.addEventListener('timeupdate', () => {
  const seek = $('np-seek');
  seek.disabled = false;
  seek.max = audio.duration || 30;
  seek.value = audio.currentTime;
  $('np-time').textContent = clock(audio.currentTime * 1000) + '/' + clock((audio.duration || 30) * 1000);
});
audio.addEventListener('ended', () => render(pos + 1));   // preview over -> next song (keeps playing)

/* ---------- getting the list ---------- */

function showSaved() {
  songs = readSaved(CACHE_KEY, v => Array.isArray(v) && v.length && v.every(s => s && s.track && s.artist), FALLBACK);
  render(0);
}

async function update() {
  try {
    const [now, recent] = await Promise.all([listens('/playing-now'), listens('/listens?count=' + LIST_SIZE)]);
    const list = [...now.map(l => toSong(l, true)), ...recent.map(l => toSong(l, false))]
      // drop a song that repeats the one right before it (replays, or "now playing" = last scrobble)
      .filter((s, i, all) => i === 0 || s.track !== all[i - 1].track)
      .slice(0, LIST_SIZE);
    if (!list.length) return showSaved();
    save(CACHE_KEY, list);
    if (playing) return;                 // don't yank the song away mid-preview; new list loads next time
    // stay on the song you were looking at, if you had moved off the first one
    const at = pos ? list.findIndex(s => keyOf(s) === keyOf(songs[pos])) : 0;
    songs = list;
    render(Math.max(0, at));
  } catch (err) {
    console.warn('now playing:', err);
    if (!songs.length) showSaved();
  }
}

// wire up the controls
document.querySelectorAll('#now-playing [data-step]').forEach(b =>
  b.addEventListener('click', () => render(pos + Number(b.dataset.step))));
$('np-play').addEventListener('click', () => setPlaying(!playing));
$('np-seek').addEventListener('input', e => { audio.currentTime = e.target.value; });
$('np-vol').addEventListener('input', e => { audio.volume = e.target.value; });

showSaved();          // show something instantly from the saved list...
update();             // ...then swap in fresh data when it arrives
setInterval(update, REFRESH_MS);
