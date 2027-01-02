// The loading screen's sound. Browsers only allow sound after a click or a key, so nothing plays before the visitor's first one.
// launch.js says what happens (play, loop, follow); this file knows how it sounds. If it never loads, the film just stays silent.
//
//   launchSound.ready(stage)          the start screen is up: show the sound button, and wake up at the first click or key
//   launchSound.start(stage)          the show starts: get everything, and M turns the sound on and off
//   launchSound.play(name, { vol, rate, pan })
//                                     one: 'word' = a new sound with the same word fades the old one out
//   launchSound.loop(name, vol)       one at a time; loop(null) fades it out. 'boot' is a long rise that plays once
//   launchSound.follow(video, 'launch' | 'impact')      plays that film's sounds at their moments
//   launchSound.stop()                everything fades out
window.launchSound = (() => {
  const A = 'assets/launch/sound/';
  const FILES = ['servo', 'clamp', 'click', 'hull', 'thud', 'boom', 'crash', 'rock', 'rock2', 'shot', 'door', 'thruster', 'field', 'blip', 'blip2', 'notice', 'dash', 'cockpit', 'computer'];
  // the start screen and the J.O.S.H. loading (tools/launch_start_sounds.py makes these)
  const FIRST = ['whoosh', 'glitch1', 'glitch2', 'glitch3', 'poke1', 'poke2', 'boot', 'plate', 'type', 'load1', 'load2', 'load3', 'load4', 'lock'];
  const LOOP_A = .5, LOOP_B = 3.5;      // the loop files hold the same 3 seconds twice

  // [second in the film, sound, settings]. the film has to be quiet in places, or nothing feels big
  const CUES = {
    launch: [
      [.09, 'servo', { vol: .5, pan: .4 }], [.42, 'clamp', { vol: .9 }], [.42, 'thud', { vol: .8 }],                       // legs lock
      [.79, 'servo', { vol: .5, rate: 1.1, pan: .4 }], [1.12, 'clamp', { vol: .85, rate: 1.12 }], [1.12, 'thud', { vol: .6 }],      // chest shuts
      [1.49, 'servo', { vol: .4, rate: 1.3, pan: .4 }], [1.72, 'click', { vol: .35, rate: 1.5 }], [1.82, 'click', { vol: .4, rate: 1.35 }], [1.92, 'click', { vol: .5, rate: 1.2 }], [2.04, 'clamp', { vol: .7, rate: 1.4 }],      // the fist closes
      [2.6, 'servo', { vol: .35, rate: .7, pan: .4 }], [3.91, 'eyes', { vol: .5 }], [3.91, 'field', { vol: .4 }],            // head up, a breath of nothing, then the eyes
      [4.39, 'loop', { name: 'computer', vol: .22 }], [4.45, 'blip', { vol: .35 }], [4.74, 'blip2', { vol: .3, pan: -.5 }], [4.89, 'blip2', { vol: .3, rate: 1.15, pan: .5 }], [5.09, 'blip', { vol: .25, rate: .9 }],      // the walls light up
      [5.79, 'door', { vol: .75 }], [5.79, 'thud', { vol: .5 }], [6.39, 'thruster', { vol: .8 }],                          // doors, go
      [7.29, 'loop', { name: 'cockpit', vol: .2 }], [7.84, 'notice', { vol: .35, pan: .5 }]],                             // space is almost silent. "coast clear"
    impact: [
      [0, 'loop', { name: null, fade: .03 }], [0, 'crash', { vol: 1 }], [0, 'boom', { vol: 1 }], [.06, 'hull', { vol: .7 }],
      [.5, 'alarm', { vol: .16, len: 2.05 }],
      [.55, 'blip', { vol: .5 }], [1.45, 'blip2', { vol: .45 }],                                       // he says: never mind. then: the plan
      [2.6, 'notice', { vol: .4, rate: .85 }], [2.65, 'loop', { name: 'cockpit', vol: .14 }],                              // new stop
      [3.7, 'dash', { vol: .6 }], [3.7, 'thruster', { vol: .6, rate: 1.25 }],
      [4.4, 'loop', { name: null, fade: .05 }], [4.4, 'thud', { vol: 1 }], [4.42, 'clamp', { vol: .5, rate: .8 }], [5.5, 'tube', { vol: .2 }]],       // lands as the homepage, the old screen turns on
  };

  let ac = null, out = null, bed = null, watching = 0, button = null, face = null, late = false, menu = false, started = false, woke = 0;
  let muted = false;
  try { muted = localStorage.getItem('launch-sound') === 'off'; } catch (e) {}
  const buf = {}, raw = {}, last = {};

  // the files are fetched early and unpacked once there is something to play them with
  const load = (names = FILES) => names.map(n => [n, raw[n] ||= fetch(`${A}${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);

  function wire(ctx) {      // everything goes through one volume and a limiter, so stacked sounds can't clip
    const g = ctx.createGain(), c = ctx.createDynamicsCompressor();
    c.threshold.value = -10; c.ratio.value = 12; c.attack.value = .002; c.release.value = .15;
    g.gain.value = .6; g.connect(c); c.connect(ctx.destination);
    return g;
  }

  // three sounds are made here instead of played from a file
  const MADE = {
    eyes(ctx, to, t) {      // a mono-eye coming on: two tones that slide up and ring
      for (const [f, v] of [[520, .5], [1044, .25]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(f * .5, t); o.frequency.exponentialRampToValueAtTime(f, t + .09);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
        o.connect(g); g.connect(to); o.start(t); o.stop(t + 1);
      }
    },
    alarm(ctx, to, t, { len = 2 }) {      // an old two-tone cockpit buzzer
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1500;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + .03); g.gain.setValueAtTime(1, t + len - .08); g.gain.linearRampToValueAtTime(.0001, t + len);
      for (let k = 0; k * .25 < len; k++) o.frequency.setValueAtTime(k % 2 ? 466 : 622, t + k * .25);
      o.connect(f); f.connect(g); g.connect(to); o.start(t); o.stop(t + len);
    },
    tube(ctx, to, t) {      // an old screen turning on: a thump and a thin whine
      for (const [a, b, v, d] of [[140, 45, 1, .18], [5200, 7400, .12, .7]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .05);
      }
    },
  };

  function sound(ctx, to, name, o = {}, t = 0) {
    const g = ctx.createGain(), p = ctx.createStereoPanner();
    g.gain.value = o.vol ?? 1; p.pan.value = o.pan || 0; g.connect(p); p.connect(to);
    if (MADE[name]) { MADE[name](ctx, g, t, o); return; }
    if (!buf[name]) return;
    const s = ctx.createBufferSource();
    s.buffer = buf[name]; s.playbackRate.value = o.rate || 1; s.connect(g); s.start(t);
    if (o.one) { if (last[o.one]) last[o.one].gain.setTargetAtTime(0, t, .05); last[o.one] = g; }
  }

  function bedOn(ctx, to, name, vol, t) {
    if (!buf[name]) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    const once = name === 'boot';
    s.buffer = buf[name]; s.loop = !once; s.loopStart = LOOP_A; s.loopEnd = LOOP_B;
    g.gain.setValueAtTime(once ? vol : 0, t); g.gain.linearRampToValueAtTime(vol, t + .35);
    s.connect(g); g.connect(to); s.start(t, once ? 0 : LOOP_A);
    return { s, g, vol };
  }
  function bedOff(b, t, fade) {
    b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, fade / 3); b.s.stop(t + fade * 2 + .05);
  }

  let want = null, held = null;
  function play(name, o) {
    if (!ac) return;
    if (ac.state === 'running' && (buf[name] || MADE[name])) sound(ac, out, name, o, ac.currentTime);
    else held = { name, o, at: performance.now() };      // the first click: still unpacking. it may play if it is ready soon enough
  }
  const release = () => { if (!held || !ac || ac.state !== 'running' || !(buf[held.name] || MADE[held.name])) return; if (performance.now() - held.at < 350) play(held.name, held.o); held = null; };
  function loop(name, vol = .2, fade = .4) {
    want = name && { name, vol };
    if (!ac) return;
    if (bed) bedOff(bed, ac.currentTime, fade);
    bed = name ? bedOn(ac, out, name, vol, ac.currentTime) : null;
  }
  const fire = (name, o) => name === 'loop' ? loop(o.name, o.vol, o.fade) : play(name, o);

  function follow(video, film) {
    cancelAnimationFrame(watching);
    const cues = CUES[film];
    let i = 0;
    const tick = () => {
      const t = video.currentTime;
      // a cue that is more than .3 s late (a slow tab, a skip) is dropped, except loops, which have to end up right
      while (i < cues.length && cues[i][0] <= t) { const [at, name, o] = cues[i++]; if (t - at < .3 || name === 'loop') fire(name, o); }
      if (i < cues.length && !video.ended) watching = requestAnimationFrame(tick);
    };
    tick();
  }

  const awake = () => ac && ac.state === 'running';
  function label() { face.textContent = muted ? 'Sound off' : menu && !awake() ? 'Click for sound' : 'Sound on'; button.setAttribute('aria-pressed', String(!muted)); }
  function toggle() {
    muted = !muted;
    try { localStorage.setItem('launch-sound', muted ? 'off' : 'on'); } catch (e) {}
    if (ac) out.gain.setTargetAtTime(muted ? 0 : .6, ac.currentTime, .03);
    label();
  }
  function onKey(e) { if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); e.stopPropagation(); toggle(); } }

  function unpack(names) {
    load(names).forEach(([n, p]) => p.then(b => b && ac && !buf[n] && ac.decodeAudioData(b.slice(0))).then(d => {
      if (!d) return;
      buf[n] = d; release();
      if (want && want.name === n && !bed) loop(want.name, want.vol);      // asked for before it was unpacked
    }).catch(() => {}));
  }

  // the browser lets the sound out at a click or a key. some browsers allow it right away
  function wake() { if (ac && ac.state !== 'running') { woke = performance.now(); ac.resume().catch(() => {}); } }

  function ready(stage) {
    if (ac || late) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    late = true;
    ac = new AC(); out = wire(ac); if (muted) out.gain.value = 0;
    ac.onstatechange = () => { if (!ac) return; release(); label(); };
    unpack(FIRST);
    addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    button = document.createElement('button');
    button.type = 'button'; button.className = 'ls-sound'; button.title = 'Press M';
    // the button is bigger than what you see, out to the corner: a click that just misses must not start the show
    button.style.cssText = 'position:absolute;right:0;bottom:0;z-index:6;padding:2.4% 1.6% 1.35% 5%;border:0;background:none;cursor:pointer;font:max(10px,.95vw)/1.2 Achron,monospace';
    face = document.createElement('span');
    face.style.cssText = 'display:block;padding:.5em 1.5em .5em 1em;background:#1b2a45;color:#c3d2e8;word-spacing:-.16em;text-transform:uppercase;clip-path:polygon(0 0,100% 0,calc(100% - .9em) 100%,0 100%)';
    button.append(face);
    menu = true; label();
    button.addEventListener('pointerdown', e => e.stopPropagation());      // not a shot in the game
    button.addEventListener('click', e => { e.stopPropagation(); if (muted || performance.now() - woke > 600) toggle(); button.blur(); });      // the click that woke it up doesn't also turn it off
    button.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
    stage.append(button);
  }

  function start(stage) {
    ready(stage);
    if (!ac || started) return;
    started = true; menu = false; label();
    wake(); unpack(FILES);
    addEventListener('keydown', onKey, true);      // not on the start screen: there M is "any key" too
  }

  function stop() {
    cancelAnimationFrame(watching);
    removeEventListener('keydown', onKey, true); removeEventListener('pointerdown', wake, true); removeEventListener('keydown', wake, true);
    if (!ac) return;
    const a = ac;
    out.gain.setTargetAtTime(0, a.currentTime, .12);
    setTimeout(() => a.close().catch(() => {}), 800);
    ac = null; bed = null; want = null;
  }

  // one film's sound as a finished buffer: for checking levels and making preview files (tools only)
  async function render(film, len) {
    const ctx = new OfflineAudioContext(2, Math.ceil(len * 44100), 44100), to = wire(ctx);
    await Promise.all(load().map(async ([n, p]) => { const b = await p; if (b) buf[n] = await ctx.decodeAudioData(b.slice(0)); }));
    let b = null;
    for (const [at, name, o] of CUES[film]) {
      if (name !== 'loop') { sound(ctx, to, name, o, at); continue; }
      if (b) bedOff(b, at, o.fade || .4);
      b = o.name ? bedOn(ctx, to, o.name, o.vol, at) : null;
    }
    return ctx.startRendering();
  }

  return { load, ready, start, play, loop, follow, stop, render };
})();
