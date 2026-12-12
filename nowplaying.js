/* ============================================================
   "Now playing" widget  ~  Spotify -> ListenBrainz -> this page

   Why ListenBrainz?
   - Spotify's own API needs a client SECRET (can't live in public JS)
     and, since 2026, Spotify Premium for the app owner.
   - Last.fm API keys need a paid Pro plan since Dec 2026.
   - ListenBrainz (free, open source, nonprofit) logs your Spotify
     plays, and reading anyone's listens is public: no key at all.
     It also sends "access-control-allow-origin: *", which is the
     header that lets JavaScript on OUR site call THEIR server (CORS).

   Setup: make an account at listenbrainz.org, go to
   Settings > Connect services > Spotify, then put your
   username below.
   ============================================================ */

const LB_USER    = 'JoshuaEEE';        // your listenbrainz username
const API        = 'https://api.listenbrainz.org/1/user/';
const REFRESH_MS = 3 * 60 * 1000;      // check every 3 min (be gentle: their API rate-limits)

// last resort for a brand-new visitor whose first request gets blocked:
// the last song we knew about. update it by hand now and then.
const FALLBACK = { track: 'Nostalgia', artist: 'Joe Hisaishi, Orchestra Città di Ferrara' };

// every song that loads is saved in the visitor's browser (localStorage),
// so if a later request is blocked we show that instead. a static site has
// no server to remember things, so each visitor's browser remembers for us.
const CACHE_KEY = 'nightblue-last-song';

/* Dec 2026 gotcha: ListenBrainz added an anti-scraper "Verifying your
   browser" page in front of their API. When it triggers, we get HTML
   instead of JSON (and no CORS header, so the browser blocks it).
   So: always check what came back, and fall back to the last song. */

// ask ListenBrainz for one thing; returns the first listen or null
async function firstListen(path) {
  const res = await fetch(API + encodeURIComponent(LB_USER) + path);
  if (!res.ok) throw new Error('listenbrainz said ' + res.status);
  // the bot-check page is HTML with status 200, so check the type too
  if (!(res.headers.get('content-type') || '').includes('json')) throw new Error('got a bot check, not data');
  const data = await res.json();
  return data.payload.listens[0] || null;
}

// put a song in the widget
function show(labelText, track, artist) {
  // textContent (not innerHTML) so a weird song title can't inject HTML
  document.querySelector('#now-playing .np-label').textContent = labelText;
  document.getElementById('np-track').textContent = track;
  document.getElementById('np-artist').textContent = artist;
}

// live data failed: show the last song this browser saw, else FALLBACK
function showFallback() {
  const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
  if (saved) show('♫ last played · ' + ago(saved.at), saved.track, saved.artist);
  else if (FALLBACK.track) show('♫ last played', FALLBACK.track, FALLBACK.artist);
}

// a song loaded fine: show it and remember it
function showAndSave(labelText, t, at) {
  show(labelText, t.track_name, t.artist_name);
  localStorage.setItem(CACHE_KEY, JSON.stringify({ track: t.track_name, artist: t.artist_name, at }));
}

// "3 min ago" / "2 h ago" / "4 d ago" from a unix timestamp (seconds)
function ago(unixSeconds) {
  const mins = Math.round((Date.now() / 1000 - unixSeconds) / 60);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + ' min ago';
  if (mins < 60 * 24) return Math.round(mins / 60) + ' h ago';
  return Math.round(mins / 60 / 24) + ' d ago';
}

async function updateNowPlaying() {
  if (!LB_USER) return showFallback();

  try {
    // 1) is something playing right now?
    let listen = await firstListen('/playing-now');
    let labelText = '♫ listening now';
    let at = Date.now() / 1000;   // playing now = "now"

    // 2) if not, fall back to the most recent finished song
    if (!listen) {
      listen = await firstListen('/listens?count=1');
      if (!listen) return showFallback();
      labelText = '♫ last played · ' + ago(listen.listened_at);
      at = listen.listened_at;
    }

    showAndSave(labelText, listen.track_metadata, at);
  } catch (err) {
    console.warn('now playing:', err);
    showFallback();
  }
}

updateNowPlaying();
setInterval(updateNowPlaying, REFRESH_MS);
