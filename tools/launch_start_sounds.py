#!/usr/bin/env python3
"""Makes the start screen's and the J.O.S.H. loading screen's sounds from nothing (no samples): assets/launch/sound/.
Measured on real robot start-ups (Barbatos, Strike Freedom, a Gundam OS remake): most of the energy is under 200 Hz, almost nothing
sits at 1-4 kHz, and nothing beeps. A machine wakes up, a hum climbs, text makes soft dry ticks.
Laptop speakers can't play the deepest part, so every low sound also carries quiet overtones at 200-800 Hz.
Usage: tools/launch_start_sounds.py [out folder]      needs numpy, scipy, ffmpeg"""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal

SR = 44100
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent.parent / 'assets/launch/sound'
rng = np.random.default_rng(7)

T = lambda d: np.arange(int(d * SR)) / SR
curve = lambda t, *pts: np.interp(t, *zip(*pts))                       # straight lines between (second, value)
def smooth(t, *pts):                                                    # the same, with soft corners
    k = np.hanning(int(.05 * SR)); return np.convolve(np.pad(curve(t, *pts), len(k) // 2, 'edge'), k / k.sum(), 'valid')[:len(t)]
filt = lambda x, f, kind, n=2: signal.sosfilt(signal.butter(n, f, kind, fs=SR, output='sos'), x)
def add(a, b, at=0, v=1):
    i = int(at * SR); b = b[:max(0, len(a) - i)]; a[i:i + len(b)] += b * v
def unit(x): return x / (np.abs(x).max() + 1e-9)

def air(t, hz, wide=.5):
    """noise that slides: hz(t) is the middle, wide is in octaves"""
    f, tt, Z = signal.stft(rng.standard_normal(len(t)), SR, nperseg=1024)
    mid = np.interp(tt, t, hz)
    Z *= np.exp(-.5 * (np.log2((f[:, None] + 1) / mid) / wide) ** 2) / np.sqrt(mid)
    x = signal.istft(Z, SR, nperseg=1024)[1]
    return unit(np.pad(x, (0, max(0, len(t) - len(x))))[:len(t)])

def hum(t, hz, top, n=16, slope=.9):
    """a motor: a low note and its overtones, two of them slightly apart so they beat. top(t): where the overtones fade out"""
    x = np.zeros(len(t))
    for apart in (1, 1.006):
        ph = 2 * np.pi * np.cumsum(np.broadcast_to(hz, len(t)) * apart) / SR
        for k in range(1, n + 1):
            x += np.sin(k * ph + rng.uniform(0, 6.3)) * k ** -slope / (1 + (k * hz / top) ** 4)
    return unit(x)

def thump(d=.5, a=95, b=46, soft=.004):
    t = T(d); ph = 2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t / .035)) / SR
    return np.tanh(1.8 * np.sin(ph)) * np.exp(-t / (d * .24)) * np.minimum(1, t / soft)

def ticks(d, per, v=1):
    """text appearing: dry little taps, never two the same"""
    x = np.zeros(int((d + .05) * SR)); at = 0
    while at < d:
        n = T(.014); tap = filt(rng.standard_normal(len(n)), [rng.uniform(500, 800), rng.uniform(1800, 3200)], 'band') * np.exp(-n / .003)
        add(x, tap, at, rng.uniform(.35, 1)); at += rng.uniform(.7, 1.3) / per
    return unit(x) * v

def relay(size=1.):
    """a metal switch snapping over: a few unrelated tones that are gone before they can ring, so it never beeps"""
    t = T(.16); x = np.zeros(len(t))
    for hz, v, d in ((740, .8, .022), (1310, 1, .016), (2270, .8, .011), (3460, .6, .008), (4700, .35, .005)):
        x += v * np.sin(2 * np.pi * hz / size * t + rng.uniform(0, 6)) * np.exp(-t / d / size)
    x += .7 * filt(rng.standard_normal(len(t)), [1500, 5000], 'band') * np.exp(-t / .006)
    y = unit(x * np.minimum(1, t / .0015)); z = y.copy(); add(z, y, .038, .45)                # it bounces once
    return unit(z)

def note(hz, d, rise=.05):
    t = T(d); return hum(t, np.full(len(t), float(hz)), 1100, 8, 1.1) * np.minimum(1, t / rise) * np.exp(-t / (d * .33))

def room(x, wet=.2, size=.35):
    t = T(size * 3); ir = filt(rng.standard_normal(len(t)) * np.exp(-t / (size * .45)), [180, 1800], 'band'); ir /= np.sqrt((ir ** 2).sum())
    return x + wet * signal.fftconvolve(x, ir)[:len(x)]

def save(name, x, top, peak=.7, rate='64k'):
    """top: nothing gets through much above this, so nothing can hurt"""
    x = np.atleast_2d(x); n = int(.03 * SR)
    x = np.array([filt(filt(c, 32, 'high'), top, 'low') for c in x]); x[:, -n:] *= np.linspace(1, 0, n); x[:, :44] *= np.linspace(0, 1, 44)
    x *= peak / np.abs(x).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(len(x)), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate, str(OUT / f'{name}.mp3')],
                   input=x.T.astype(np.float32).tobytes(), check=True)

def whoosh(low=29, bright=140):
    # low: its note in Hz. bright: how far up the overtones reach, which is what makes it sound high or deep
    # a blade of light swung past you, low and short: the hum bends up as it comes and down as it leaves (lightsaber: a projector motor plus a TV's buzz)
    global rng
    main, rng = rng, np.random.default_rng(3)                               # its own dice, so tuning it never changes the other sounds
    t = T(.5)
    hz = smooth(t, (0, low), (.12, low * 1.3), (.3, low * 1.06), (.5, low)); top = smooth(t, (0, bright * .5), (.12, bright), (.3, bright * .6), (.5, bright * .5))
    blade = np.tanh(1.5 * hum(t, hz, top, 12, .7))
    swing = air(t, smooth(t, (0, bright * .5), (.12, bright), (.3, bright * .6), (.5, bright * .5)), .5)
    x = blade * smooth(t, (0, 0), (.1, 1), (.26, .35), (.46, 0), (.5, 0)) + .45 * swing * smooth(t, (0, 0), (.11, 1), (.3, .08), (.42, 0), (.5, 0))
    x = room(x, .08, .15); rng = main
    return x

def glitch(d, back):
    # the picture tears: short torn pieces of muffled static over a hum that loses its footing
    t = T(d); x = np.zeros(len(t))
    def tear(at, long, v):
        end = at + long
        while at < end:
            n = T(rng.uniform(.022, .05)); hold = int(rng.integers(8, 26))
            s = np.repeat(rng.standard_normal(len(n) // hold + 1), hold)[:len(n)]            # each piece is rough in its own way
            add(x, filt(s, [160, 1100], 'band') * signal.windows.hann(len(n)), at, v * rng.uniform(.4, 1))
            at += len(n) / SR + rng.choice([0, 0, .012, .03])
    tear(0, .17, 1)
    for at in np.sort(rng.uniform(.2, d * .7, 7)): tear(at, .012, .2)                        # loose crumbs while he is in pieces
    if back: tear(back, .08, .6)
    drop = hum(t, smooth(t, (0, 96), (.1, 58), (d * .6, 52), (d, 74)), np.full(len(t), 480.), 10)
    step = np.repeat(rng.uniform(.35, 1, int(d / .045) + 1), int(.045 * SR))[:len(t)]; step = filt(np.pad(step, (0, len(t) - len(step)), 'edge'), 60, 'low')
    add(x, drop * step * smooth(t, (0, 0), (.02, 1), (.2, .5), (d * .8, .3), (d, 0)), 0, .8)
    return room(x, .12, .2)

def boot():
    # the whole loading, 10.5 s from the press. something heavy switches over, then the reactor climbs until the name locks in (6.4 s)
    t = T(10.5); sides = []
    for side in (0, 1):
        hz = smooth(t, (0, 36), (.5, 41), (3.9, 55), (10.5, 55)) * (1 + .0015 * side)
        motor = np.tanh(1.5 * hum(t, hz, smooth(t, (0, 180), (2, 380), (6.4, 1150), (7.6, 600), (10.5, 250)), 20, .8))
        wind = air(t, smooth(t, (0, 160), (.5, 420), (1.5, 240), (6.4, 700), (8, 260), (10.5, 180)), .7)
        x = motor * smooth(t, (0, 0), (.35, .34), (2, .36), (6.4, .9), (7.6, .6), (10.5, 0))
        x += wind * smooth(t, (0, 0), (.45, .3), (1.5, .08), (6.3, .3), (7.4, .1), (10.5, 0))
        sheen = air(t, smooth(t, (0, 1300), (2, 1500), (6.4, 3000), (8, 1600), (10.5, 1200)), .3)      # the turbine's shine, climbing with it
        x += sheen * smooth(t, (0, 0), (1.8, 0), (3, .05), (6.3, .13), (7.6, .03), (10.5, 0))
        sides.append(x)
    x = np.array(sides); hit = thump(.9, 110, 42); knock = filt(rng.standard_normal(3000), [150, 700], 'band') * np.exp(-np.arange(3000) / 500)
    switch = relay(1.8)
    for c in x: add(c, hit, 0, .8); add(c, unit(knock), 0, .3); add(c, unit(knock), .11, .16); add(c, switch, 0, .45)
    return np.array([room(c, .18, .5) for c in x])

def letter(hz, chars):
    # one word loads: a soft push, its letters tick in, and its note joins the ones before it
    t = T(1.7); x = np.zeros(len(t)); long = chars / 34
    add(x, thump(.35, 105, 55), 0, .75)
    add(x, air(T(.5), curve(T(.5), (0, 260), (long, 900), (.5, 900)), .4) * curve(T(.5), (0, 0), (long * .8, 1), (.5, 0)), 0, .4)
    add(x, ticks(long, 34), .01, .8); add(x, relay(), 0, .5)
    add(x, note(hz, 1.65), .02, .5)
    return room(x, .25)

def lock():
    # J.O.S.H.: the four letters fly together (.42 s) and land, with all four notes at once
    t = T(2.6); x = np.zeros(len(t)); u = T(.5)
    add(x, air(u, curve(u, (0, 240), (.42, 900), (.5, 500)), .5) * curve(u, (0, 0), (.4, 1), (.46, 0), (.5, 0)) , 0, .4)
    add(x, thump(.9, 120, 44), .42, 1); add(x, relay(1.5), .42, .6); add(x, relay(1.1), .5, .25)
    for hz in NOTES: add(x, note(hz, 2.1, .03), .42, .26)
    return room(x, .3, .5)

def plate():
    t = T(1.3); x = np.zeros(len(t)); add(x, thump(1.1, 90, 41), 0, 1); add(x, relay(1.6), 0, .5)
    add(x, air(T(.9), curve(T(.9), (0, 600), (.9, 180)), .6) * np.exp(-T(.9) / .18), 0, .3)
    return room(x, .3, .5)

def alarm():
    # one pulse of a calm warning: a ship's horn through a steel wall. it swells instead of snapping on. launch-sound.js repeats it
    global rng
    main, rng = rng, np.random.default_rng(5)
    t = T(1.15); x = np.zeros(len(t)); top = smooth(t, (0, 250), (.16, 900), (.45, 600), (1.15, 250))
    for hz, v in ((110, 1), (164.8, .6)): x += v * np.tanh(1.4 * hum(t, np.full(len(t), hz), top, 10, .9))      # A and E, like the reactor and the first two words
    x = room(x * smooth(t, (0, 0), (.1, 1), (.38, .8), (.62, .12), (1, 0), (1.15, 0)), .25, .4); rng = main
    return x

NOTES = [110, 164.8, 220, 246.9]      # A E A B: open, not happy and not sad. the reactor's own note is A too
if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    rng.uniform(size=36); rng.standard_normal(55125); rng.standard_normal(55125); rng.standard_normal(int(.35 * 3 * SR))      # the first whoosh's dice rolls: keeps the sounds below as they are
    save('whoosh', whoosh(), 350)
    for n in (1, 2, 3): save(f'glitch{n}', glitch(1.1, .8), 2000 if n == 2 else 1400)
    for n in (1, 2): save(f'poke{n}', glitch(.6, 0), 1600)
    save('boot', boot(), 5500, .7, '96k')
    for n, (hz, chars) in enumerate(zip(NOTES, (4, 8, 5, 8)), 1): save(f'load{n}', letter(hz, chars), 6000)
    save('lock', lock(), 6000); save('plate', plate(), 5500); save('type', ticks(.4, 30), 3500, .5)
    save('alarm', alarm(), 1800)
