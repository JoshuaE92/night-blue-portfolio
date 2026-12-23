// The little ones: seahorses, starfish, shrimp, crabs, a hermit crab and an octopus. Each has its own way of moving.
// makeCritters(T): T hands over what they need from the tank (its size, floor, drawing context and shadow painter).
window.makeCritters = (T, IMG, pair) => {
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SIZE = { seahorse: 52, starfish: 68, shrimp: 84, crab: 86, hermit: 88, octopus: 138 };   // width in tank units
  const WALK = { shrimp: 15, crab: 20, hermit: 7, octopus: 60 };
  const ROCK = { x: .185, w: 178 }, rock = { open: false, up: 0, t: 0, wobble: 0 };
  const all = CRITTERS.map((d, i) => ({ ...d, i, img: pair[d.name][0], back: pair[d.name][1], x: 0, y: 0, vx: 0, dir: i % 2 ? 1 : -1, face: i % 2 ? 1 : -1, p: rnd(0, 6), wait: rnd(0, 4), fear: 0, run: 1, tx: null, tagY: null, step: 0 }));
  const small = () => T.W < 900, fit = () => small() ? .92 : clamp(T.H / 560, .76, 1), w = c => SIZE[c.kind] * fit(), h = c => w(c) * c.img.height / c.img.width * (c.kind === 'crab' ? .66 : 1);
  const rx = () => T.W * (small() ? .24 : ROCK.x), foot = () => T.H - 27, out = c => !c.under || rock.up > .25;
  const lane = c => T.H - (c.under ? 34 : 32 + (c.i * 17) % 34);           // each walker keeps to its own strip of gravel
  const den = c => [rx() + (c.i % 3 - 1) * 26, foot() - h(c) * .35];

  const nest = c => { const [x, y] = small() && c.phone || c.spot; return [T.W * x, y < 0 ? T.H + y : T.H * y]; };

  function place() {
    for (const c of all) {
      if (c.under) { if (!rock.open) [c.x, c.y] = den(c); }
      else if (WALK[c.kind]) { c.x = c.home = T.W * c.spot[0]; c.y = lane(c) - h(c) / 2; c.tx = null; }
      else [c.x, c.y] = nest(c);
    }
  }
  function lift() { if (rock.open) { rock.t = 99; return; } rock.open = true; rock.t = 0; for (const c of all) if (c.under) c.wait = .25 + (c.i % 3) * .3; }
  function scare(x) { for (const c of all) { c.fear = rnd(1, 1.8); c.run = c.x < x ? -1 : 1; } }

  function step(dt, now, held, calm) {
    if (rock.open) rock.t += dt;
    const leave = rock.t > 11 && !(held && held.under), home = all.every(c => !c.under || Math.hypot(c.x - den(c)[0], c.y - den(c)[1]) < 14);
    if (rock.open && leave && home) rock.open = false;
    rock.up += ((rock.open ? 1 : 0) - rock.up) * Math.min(1, dt * (calm ? 20 : rock.open ? 5 : 7));
    for (const c of all) {
      c.fear = Math.max(0, c.fear - dt); c.wait -= dt;
      if (c === held) { c.vx = 0; continue; }
      if (c.under) {                                             // out from under the rock, a look around, then back in
        if (!rock.open || (c.wait > 0 && !leave)) continue;
        const [hx, hy] = den(c), [ox, oy] = c.under, gx = leave ? hx : clamp(rx() + ox * T.W * (small() ? 1.45 : 1), w(c) / 2 + 8, T.W - w(c) / 2 - 8), gy = leave ? hy : (c.kind === 'octopus' ? foot() + oy * fit() : lane(c) + oy - h(c) / 2);
        const pulse = c.kind === 'octopus' ? .55 + .75 * Math.max(0, Math.sin(now * 3.4)) : 1, k = 1 - Math.exp(-dt * 1.9 * pulse);
        const dx = gx - c.x; c.vx = dx * 1.9; c.x += dx * k; c.y += (gy - c.y) * k;
        if (c.kind === 'octopus' && !leave && !calm) c.y += Math.sin(now * 1.5) * 5 * dt;
        if (Math.abs(dx) > 8) c.dir = Math.sign(dx);
      } else if (WALK[c.kind]) {                                 // stroll, stop, stroll back
        if (c.tx == null || Math.abs(c.tx - c.x) < 3) { if (c.wait < 0) { const r = T.W * (small() ? .1 : .075); c.tx = clamp(c.home + rnd(-r, r), w(c) / 2 + 16, T.W - w(c) / 2 - 16); c.wait = rnd(3, 9); } c.vx *= 1 - Math.min(1, dt * 6); }
        else { const go = Math.sign(c.tx - c.x) * WALK[c.kind] * (calm ? .3 : 1); c.vx += (go - c.vx) * Math.min(1, dt * 5); }
        if (c.fear > 0 && !calm) c.vx = c.run * 95;
        c.x = clamp(c.x + c.vx * dt, w(c) / 2 + 16, T.W - w(c) / 2 - 16); c.y = lane(c) - h(c) / 2 - (c.kind === 'shrimp' && c.fear > 0 ? Math.abs(Math.sin(c.fear * 7)) * 22 : 0);
        if (c.kind !== 'crab' && Math.abs(c.vx) > 3) c.dir = Math.sign(c.vx);
      } else if (c.kind === 'seahorse' && !calm) {               // hangs upright and drifts round its spot
        const gx = T.W * c.spot[0] + Math.sin(now * .17 + c.i * 2) * 26, gy = T.H * c.spot[1] + Math.sin(now * .45 + c.i) * 13 + (c.fear > 0 ? 40 : 0);
        c.vx = (gx - c.x) * .8; c.x += c.vx * dt; c.y += (gy - c.y) * dt * 1.2; if (Math.abs(c.vx) > 1.6) c.dir = Math.sign(c.vx);
      }
      c.face += clamp(c.dir - c.face, -dt * 5, dt * 5); c.step += Math.abs(c.vx) * dt;
    }
  }

  function draw(c, now, calm) {
    const g = T.ctx, W = w(c), H = h(c), im = c.kind !== 'crab' && c.face < 0 ? c.back : c.img, s = c.kind === 'crab' || c.kind === 'starfish' ? 1 : (c.face < 0 ? -1 : 1) * Math.max(.2, Math.abs(c.face));
    if (WALK[c.kind] && c.kind !== 'octopus') T.shadow(c.x, c.y + H * .46, W * .46, 7, .5);
    g.save(); g.translate(c.x, c.y);
    if (c.kind === 'starfish') { g.rotate(c.turn + (calm ? 0 : Math.sin(now * .08 + c.i) * .25)); g.shadowColor = '#04123c88'; g.shadowBlur = 5; g.shadowOffsetX = g.shadowOffsetY = 3 * T.px; g.drawImage(im, -W / 2, -H / 2, W, H); g.restore(); return; }
    g.scale(s, 1);
    const n = 18, iw = im.width, ih = im.height;
    if (c.kind === 'seahorse' || c.kind === 'octopus') {         // slices top to bottom: the tail / arms swing, the head stays steady
      const a = calm ? 0 : c.kind === 'octopus' ? 9 : 4;
      for (let i = 0; i < n; i++) { const u = (i + .5) / n; g.drawImage(im, 0, ih * i / n, iw, ih / n, -W / 2 + Math.sin(now * 2 + c.p - u * 4) * a * u * u, -H / 2 + H * i / n, W, H / n + .6); }
    } else {                                                     // slices side to side: legs ripple while it walks
      const go = calm ? 0 : clamp(Math.abs(c.vx) / 12, .12, 1);
      for (let i = 0; i < n; i++) { const u = (i + .5) / n, leg = c.kind === 'crab' ? Math.abs(u - .5) * 2 : c.kind === 'shrimp' ? 1 - u : u; g.drawImage(im, iw * i / n, 0, iw / n, ih, -W / 2 + W * i / n, -H / 2 + Math.sin(c.step * .55 + now * 1.4 + u * 9) * 2.6 * go * leg * leg, W / n + .6, H); }
    }
    g.restore();
  }
  function drawRock(now, calm) {
    const g = T.ctx, W = ROCK.w * fit(), H = W * IMG['lift-rock'].height / IMG['lift-rock'].width, u = rock.up, x = rx();
    T.shadow(x, foot() - 5, W * .52, 13 + u * 5, .65);
    const nudge = calm || rock.open ? 0 : Math.max(0, Math.sin(now * .9) - .93) * Math.sin(now * 38) * .35;    // something is moving under there
    g.save(); g.translate(x - W * .42, foot()); g.rotate(-u * .62 + nudge); g.drawImage(IMG['lift-rock'], -W * .08, -H, W, H); g.restore();
  }
  // back = behind the big fish; the ones on the glass sit in front of everything
  const away = c => c.under && Math.hypot(c.x - den(c)[0], c.y - den(c)[1]) > 75;   // clear of the rock, so it can pass in front of the fish
  const glass = c => c.kind === 'starfish' && c.spot[1] > 0;
  function paint(layer, now, calm) {
    if (layer === 'glass') { for (const c of all) if (glass(c)) draw(c, now, calm); return; }
    if (layer === 'walk') return walkers(now, calm);
    if (layer === 'swim') { for (const c of all) if (c.kind === 'seahorse') draw(c, now, calm); return; }
    for (const c of all) if (c.kind === 'starfish' && !glass(c)) draw(c, now, calm);
    for (const c of all) if (c.under && rock.up > .04 && !away(c)) draw(c, now, calm);
    drawRock(now, calm);
  }
  function walkers(now, calm) {
    for (const c of all) if (away(c)) draw(c, now, calm);
    for (const c of all.filter(c => !c.under && WALK[c.kind]).sort((a, b) => lane(a) - lane(b))) draw(c, now, calm);
  }
  const at = (x, y) => all.filter(c => out(c) && ((x - c.x) / (w(c) * .5 + 5)) ** 2 + ((y - c.y) / (h(c) * .5 + 5)) ** 2 < 1.1).pop();
  const onRock = (x, y) => Math.abs(x - rx()) < ROCK.w * .46 * fit() && y > foot() - ROCK.w * .46 * fit() - rock.up * 60 && y < foot() + 6;
  return { all, rock, w, h, out, place, lift, scare, step, paint, at, onRock };
};
