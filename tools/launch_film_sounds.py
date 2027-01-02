#!/usr/bin/env python3
"""Layers the launch film's sounds (before the robot leaves the dock) out of real recordings, all CC0 (list: assets/CREDITS.md).
One finished file per moment: f-legs, f-chest, f-arms, f-head, f-eyes, f-screens, f-doors, and the alarm. launch-sound.js plays each at its start.
Every moment has the same three parts: something moves (motor), something lands (thump + latch), and the hangar answers (room).
The recordings are slowed down, so they sound as big as the robot. The loading bar is a low hum that fills up, with relays clacking.
Times in here are seconds after the moment's own start; the comments give the second in the film.
Usage: tools/launch_film_sounds.py <folder with the recordings> [out folder]      needs numpy, scipy, ffmpeg"""
import subprocess, sys
from pathlib import Path
import numpy as np
import launch_start_sounds as kit
from launch_start_sounds import SR, T, add, curve, filt, hum, room, smooth, thump, unit

SRC = Path(sys.argv[1]); kit.OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / 'assets/launch/sound'
NEAR, LEFT, RIGHT = 0, -.45, .35                         # the pilot is on the left half of the picture, the robot on the right

def cut(name, a, b, speed=1., top=2500, low=35):
    """seconds a to b of a recording, slowed down (which also makes it deeper), with everything above top rolled off"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', str(SRC / f'{name}.mp3'), '-ac', '1', '-af',
                          f'aresample={SR},asetrate={int(SR * speed)},aresample={SR}', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = filt(filt(np.frombuffer(raw, np.float32).astype(float), low, 'high'), top, 'low')
    n = min(len(x) // 3, int(.06 * SR)); x[-n:] *= np.linspace(1, 0, n); x[:88] *= np.linspace(0, 1, 88)
    return unit(x)

class Mix:
    def __init__(s, d): s.t = T(d); s.ch = np.zeros((2, len(s.t)))
    def put(s, x, at=0, v=1, pan=NEAR):
        for c, side in zip(s.ch, (-1, 1)): add(c, x, at, v * np.sqrt((1 + side * pan) / 2) * 1.414)
    def hit(s, x, at, v=1, pan=NEAR):
        """places a recording by its loudest moment, so the hit is on the frame and not 50 ms after"""
        e = np.convolve(np.abs(x), np.ones(220) / 220, 'same'); i = int(np.argmax(e > .5 * e.max())); k = int(at * SR) - i
        s.put(x[max(0, -k):], max(0, k) / SR, v, pan)
    def save(s, name, wet=.18, size=.45, top=4500, peak=.8):
        x = np.array([room(c, wet, size) for c in s.ch]); x = np.tanh(1.3 * x / np.abs(x).max())
        kit.save(name, x, top, peak, '96k')

def fill(m, a, b, v=.35, hz=55):
    """the loading bar: power rising while it fills from a to b, then it drops away. 55 Hz is the reactor's note in boot()"""
    d = b - a + .35; t = T(d); f = b - a
    x = np.tanh(1.6 * hum(t, smooth(t, (0, hz * .8), (f, hz * 1.5), (d, hz * 1.45)), smooth(t, (0, 200), (f, 750), (d, 300)), 14, .8))
    grit = unit(filt(np.tanh(6 * x), [250, 900], 'band')) * (.75 + .25 * np.sign(np.sin(2 * np.pi * np.cumsum(smooth(t, (0, 14), (f, 34), (d, 34))) / SR)))      # the part a laptop can play. it flutters faster as it fills
    m.put((x + .7 * grit) * smooth(t, (0, 0), (.06, .35), (f, 1), (f + .1, .3), (d, 0)), a, v)

relays = lambda: [cut('5-load-b', c - .04, c + .2, .6, 2800) for c in (13.19, 14.18, 15.54)]

def legs():                                                 # .09: the boot comes down, .42: lands
    m = Mix(1.9); motor = cut('4-head-c', 4, 5, .7, 1800)
    m.put(motor[:int(.36 * SR)] * curve(T(.36), (0, .2), (.3, 1), (.36, 0)), 0, .7, RIGHT)
    m.hit(cut('1-legs-a', .25, 2, .7, 2200), .33, 1, RIGHT); m.put(thump(.8, 85, 38), .33, .6)
    m.hit(cut('1-legs-b', 1.7, 3.2, .75, 3200), .37, .75, RIGHT); m.hit(cut('2-chest-b', 0, .7, .6, 2200), .34, .3, LEFT)
    fill(m, .1, .36); m.save('f-legs')

def chest():                                                # .79: plates slide, 1.12: shut
    m = Mix(1.8); slide = cut('8-doors-c', .3, 1.1, .7, 2200)
    m.put(slide[:int(.34 * SR)] * curve(T(.34), (0, .3), (.28, 1), (.34, 0)), 0, .7, RIGHT)
    m.hit(cut('2-chest-a', .85, 2.3, .75, 2400), .33, 1, RIGHT); m.put(thump(.55, 105, 48), .33, .4)
    m.hit(cut('2-chest-b', 0, .8, .7, 2600), .33, .5, LEFT)
    air = cut('2-chest-c', 0, 1, .6, 2400, 200); m.put(air * np.exp(-np.arange(len(air)) / SR / .3), .42, .38)
    fill(m, .1, .33, hz=62); m.save('f-chest')

def arms():                                                 # 1.49: the fingers curl one by one, 2.04: a fist
    m = Mix(1.7)
    m.put(cut('3-arms-c', .9, 1.5, .8, 2400, 90), .02, .4, LEFT)
    for k, (at, a) in enumerate(((.18, .85), (.28, 1.16), (.37, 2.25), (.45, 2.86))):
        m.hit(cut('3-arms-a', a - .04, a + .16, .55, 3400, 60), at, .75 + .1 * k, RIGHT)
    m.hit(cut('3-arms-b', .1, .9, .5, 2000), .55, .9, RIGHT); m.hit(cut('2-chest-b', 0, .8, .55, 2800), .55, .5, RIGHT); m.put(thump(.5, 100, 50), .55, .4)
    fill(m, .1, .5, hz=69); m.save('f-arms')

def head():                                                 # 2.5: both heads rise, 3.76: everything stops. the eyes need the silence
    d = 1.34; m = Mix(d); t = T(d)
    rise = lambda x, v, pan: m.put(unit(x[:len(t)]) * smooth(t, (0, 0), (.25, .5), (1.1, 1), (1.24, 0), (d, 0))[:len(x[:len(t)])], 0, v, pan)
    rise(cut('4-head-a', 3, 7, .8, 2000), .9, RIGHT); rise(cut('4-head-b', 4.5, 7.5, .6, 800), .4, NEAR)
    for k, x in enumerate(relays() + relays()[:2]): m.hit(x, .2 + .22 * k, .2 + .05 * k)
    fill(m, .1, 1.2, .42); m.ch[:, int(1.27 * SR):] *= np.linspace(1, 0, m.ch.shape[1] - int(1.27 * SR))
    m.save('f-head', .05, .15, 3500, .62)

def eyes():                                                 # 3.91: a breaker is thrown and a stadium lamp burns on
    m = Mix(2.4); m.hit(cut('6-eyes-a', 0, 2.4, .75, 3600), .02, 1); m.put(thump(1.3, 80, 34), .01, .7)
    m.hit(cut('6-eyes-b', 1.3, 3.8, .75, 3200), .02, .7, RIGHT); m.hit(cut('6-eyes-c', 7.05, 9.2, .8, 3200), .05, .6)
    t = T(2); burn = np.tanh(2 * hum(t, smooth(t, (0, 50), (.15, 82), (2, 78)), smooth(t, (0, 300), (.12, 1300), (.7, 600), (2, 200)), 18, .7))
    m.put(burn * smooth(t, (0, 0), (.08, 1), (.6, .5), (2, 0)), .01, .5, RIGHT)
    m.save('f-eyes', .28, .6, peak=.88)

def screens():                                              # 4.39: the wall screens come on in a wave, from the middle out
    m = Mix(1.7); tube = cut('7-screens-a', 12.3, 13.4, .9, 2800, 110); bank = cut('7-screens-b', .05, .5, .8, 3000)
    for k, (at, pan) in enumerate(((.06, 0), (.35, .35), (.72, -.3))): m.hit(tube, at, (.8, .5, .5)[k], pan)               # the tubes' magnets thump
    for k, (at, pan) in enumerate(((.06, 0), (.16, -.3), (.24, .3), (.35, -.5), (.43, .55), (.52, -.65), (.58, .6), (.72, 0))):
        m.hit(bank if k in (0, 3, 7) else relays()[k % 3], at, (.8, .5, .5, .65, .5, .5, .45, .7)[k], pan)             # and their switches run outward
    t = T(1.5); m.put(hum(t, np.full(len(t), 55.), np.full(len(t), 420.)) * smooth(t, (0, 0), (.4, 1), (.8, .6), (1.5, 0)), .05, .18)
    m.save('f-screens', .1, .2, 4000, .6)

def doors():                                                # 5.79: the hangar opens, 6.39: go
    m = Mix(2.4); t = T(1.9); roll = cut('8-doors-a', 6.2, 9.1, .7, 2400)[:len(t)]; deep = cut('8-doors-b', 4.6, 7.4, .7, 900)[:len(t)]
    m.hit(cut('8-doors-b', 2.95, 3.7, .6, 2000), .02, .8); m.put(thump(1, 75, 36), .01, .9)
    go = smooth(t, (0, 0), (.12, 1), (.8, .8), (1.9, 0)); m.put(roll * go, .04, .8, -.15); m.put(deep * go, .04, .6, .15)
    m.save('f-doors', .22, .6, 3800, .75)

def alarm():                                                # the asteroid hit: one blast, launch-sound.js repeats it
    # danger without a beep: a factory buzzer that rattles, with a destroyer's gun warning horn under it for weight
    m = Mix(.95); on = smooth(T(.5), (0, 0), (.01, 1), (.465, .95), (.5, 0)); n = len(on)
    m.put(cut('9-alarm-c', 0, 1, .9, 2300, 70)[:n] * on, 0, 1); m.put(cut('9-alarm-a', 0, 1.05, .9, 1600, 70)[:n] * on, 0, .3)
    m.save('alarm', .14, .4, 2600, .75)

if __name__ == '__main__':
    kit.OUT.mkdir(parents=True, exist_ok=True)
    for make in (legs, chest, arms, head, eyes, screens, doors, alarm): make()
