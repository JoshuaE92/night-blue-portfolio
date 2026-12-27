"""App icons for the home screen on phones: my own pictures under the round shine the old iPhone put on every icon.
171 px = 57 x 3. 57 was the size of an icon on the first iPhone."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
S, Z = 171, 4; B = S * Z; OUT = 'assets/iphone/'
def fade(top, low):
    t = np.linspace(0, 1, B)[:, None, None]; a = np.array(top, float) * (1 - t) + np.array(low, float) * t
    return Image.fromarray(np.broadcast_to(a, (B, B, 3)).astype('uint8')).convert('RGBA')
def cover(path, box=None):
    i = Image.open(path).convert('RGB'); i = i.crop(box) if box else i
    s = B / min(i.size); i = i.resize((round(i.width * s) + 1, round(i.height * s) + 1), Image.LANCZOS)
    return i.crop(((i.width - B) // 2, (i.height - B) // 2, (i.width - B) // 2 + B, (i.height - B) // 2 + B)).convert('RGBA')
def put(bg, path, size, dx=0, dy=0, turn=0, box=None, shadow=130):
    i = Image.open(path).convert('RGBA'); i = i.crop(box) if box else i
    s = size * B / max(i.size); i = i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS).rotate(turn, expand=True, resample=Image.BICUBIC)
    x, y = round(B / 2 - i.width / 2 + dx * B), round(B / 2 - i.height / 2 + dy * B)
    sh = Image.new('RGBA', bg.size); sh.paste((0, 0, 0, shadow), (x + 6, y + 16), i.getchannel('A')); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    bg.alpha_composite(i, (max(x, 0), max(y, 0)), (max(-x, 0), max(-y, 0))); return bg
def lined():
    i = cover('assets/wall/paper.webp'); d = ImageDraw.Draw(i); d.rectangle((0, 0, B, B * .2), fill='#3c5a80')
    for n in range(1, 7): d.line((0, B * (.2 + n * .125), B, B * (.2 + n * .125)), fill='#8fa5c4', width=4)
    d.line((B * .17, B * .2, B * .17, B), fill='#a07f8c', width=4); return i
def finish(i, name, shine=1):
    i = i.convert('RGBA'); g = Image.new('L', (B, B), 0)      # the shine: a big circle from above, brighter at the top
    ImageDraw.Draw(g).ellipse((-B * .45, -B * 1.05, B * 1.45, B * .52), fill=255)
    a = np.asarray(g.filter(ImageFilter.GaussianBlur(1.5)), float) / 255 * np.linspace(.52, .52 - .72, B)[:, None].clip(.13)
    white = Image.new('RGBA', (B, B), 'white'); white.putalpha(Image.fromarray((a * 255 * shine).astype('uint8'))); i.alpha_composite(white)
    rim = Image.new('RGBA', (B, B)); ImageDraw.Draw(rim).rounded_rectangle((3, 3, B - 4, B - 4), B * .175, outline=(255, 255, 255, 80), width=6); i.alpha_composite(rim)
    m = Image.new('L', (B, B), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, B - 1, B - 1), B * .175, fill=255); i.putalpha(m)
    i.resize((S, S), Image.LANCZOS).save(OUT + 'app-' + name + '.webp', quality=90)
night, steel, sea = ((52, 78, 122), (14, 22, 46)), ((178, 190, 206), (84, 99, 122)), ((58, 128, 190), (10, 38, 92))
finish(put(fade(*night), 'assets/select/cases/disc-paypals.webp', .9), 'projects')
finish(put(fade(*sea), 'skills/realistic/img/python.webp', .9), 'skills')
finish(put(fade((132, 104, 78), (74, 55, 40)), 'assets/dock/experience.webp', .92), 'experience')
finish(put(fade(*steel), 'assets/ipod/ipod-classic-silver.png', .86), 'ipod')
finish(put(fade((104, 122, 152), (38, 50, 78)), 'assets/pet/shell.png', .92), 'vivi')
finish(lined(), 'log')
def talk():                                                   # the guest book: a white speech bubble, three lines of writing in it
    i = Image.new('RGBA', (B, B)); d = ImageDraw.Draw(i); d.ellipse((B * .15, B * .19, B * .85, B * .73), fill='white'); d.polygon([(B * .25, B * .6), (B * .2, B * .87), (B * .47, B * .7)], fill='white')
    for y, w in ((.36, .2), (.46, .25), (.56, .17)): d.rounded_rectangle((B * (.5 - w), B * y - 8, B * (.5 + w), B * y + 8), 8, fill=(92, 116, 166))
    bg = fade((112, 142, 194), (38, 62, 116)); sh = Image.new('RGBA', (B, B)); sh.paste((0, 0, 0, 130), (0, 12), i.getchannel('A')); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10))); bg.alpha_composite(i); return bg
finish(talk(), 'guest')
sky = cover('assets/bg/picture-hubble-starfield.webp'); finish(put(ImageEnhance.Brightness(sky).enhance(.8), 'assets/eva/head.png', 1.9, 0, .16, shadow=0), 'eva')
import sys
if len(sys.argv) > 1: finish(put(fade(*steel), sys.argv[1] + '/resume.png', .86), 'resume')
if len(sys.argv) > 1:                                         # a folder with github.png, linkedin.png, email.png: the site's own svg icons, drawn at 171 px
    for n, bg in (('github', ((66, 72, 84), (16, 18, 24))), ('linkedin', ((62, 108, 156), (22, 58, 102))), ('email', ((98, 146, 196), (34, 74, 126)))):
        i = Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA').resize((B, B), Image.LANCZOS)
        a = np.asarray(i, float); lum = a[..., :3].min(axis=2)                     # keep only the white sign, the shine and the colour are ours
        sign = Image.new('RGBA', (B, B), 'white'); sign.putalpha(Image.fromarray((np.clip((lum - 170) / 70, 0, 1) * a[..., 3]).astype('uint8')))
        base = fade(*bg); sh = Image.new('RGBA', (B, B)); sh.paste((0, 0, 0, 120), (0, 10), sign.getchannel('A')); base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8))); base.alpha_composite(sign); finish(base, n)
# the status bar: signal, wifi and battery, drawn 8x too big and made small so the edges are smooth
def tiny(name, w, h, draw):
    i = Image.new('RGBA', (w * 24, h * 24)); draw(ImageDraw.Draw(i)); i.resize((w * 3, h * 3), Image.LANCZOS).save(OUT + name, lossless=True)
u, ink = 24, '#e4eaf2'
def left(d):
    for n in range(5): d.rounded_rectangle((n * 4 * u, (9 - 2 * n) * u, (n * 4 + 3) * u, 11 * u), 8, fill=ink)
    for r in (3, 6.2, 9.4): d.arc(((31 - r) * u, (11 - r) * u, (31 + r) * u, (11 + r) * u), 225, 315, fill=ink, width=int(1.7 * u))
def right(d):
    d.rounded_rectangle((0, u, 21 * u, 10 * u), 2 * u, outline=ink, width=int(1.1 * u)); d.rectangle((2.1 * u, 3.1 * u, 16 * u, 7.9 * u), fill='#9fb4d2'); d.rounded_rectangle((21.6 * u, 3.6 * u, 23.2 * u, 7.4 * u), 10, fill=ink)
tiny('bar-left.webp', 40, 11, left); tiny('bar-right.webp', 24, 11, right)

# ---- Safari, the way it looked in 2007: blue-grey metal bars, a white address field, and a compass for the icon ----
Q = 8                                                         # drawn 8x too big, saved at 3x
def small(i, w, h, name): i.resize((w * 3, h * 3), Image.LANCZOS).save(OUT + name, lossless=True)
def bar(h, name):                                             # two shades that meet in the middle = the glassy look. a light line on top, a dark one below
    i = Image.new('RGB', (4, h * 3)); d = ImageDraw.Draw(i); mix = lambda a, b, t: tuple(round(x + (y - x) * t) for x, y in zip(a, b))
    for y in range(h * 3):
        t = y / (h * 3 - 1); d.line((0, y, 4, y), fill=mix((176, 189, 206), (138, 156, 181), t * 2) if t < .5 else mix((128, 148, 175), (109, 132, 162), t * 2 - 1))
    d.rectangle((0, 0, 4, 2), fill=(205, 214, 225)); d.rectangle((0, h * 3 - 3, 4, h * 3), fill=(45, 54, 66)); i.save(OUT + name, lossless=True)
bar(60, 'saf-top.webp')
i = Image.new('RGBA', (30 * Q, 30 * Q)); d = ImageDraw.Draw(i)                          # the field: cut in 9 by border-image, 8 px corners
d.rounded_rectangle((0, 0, 30 * Q - 1, 30 * Q - 1), 7 * Q, fill=(203, 213, 225, 190)); d.rounded_rectangle((0, 0, 30 * Q - 1, 29 * Q - 1), 7 * Q, fill=(72, 90, 117)); d.rounded_rectangle((Q, 2 * Q, 29 * Q - 1, 28 * Q - 1), 6 * Q, fill=(198, 205, 215)); d.rounded_rectangle((Q, 3 * Q, 29 * Q - 1, 28 * Q - 1), 6 * Q, fill='white')
small(i, 30, 30, 'saf-field.webp')
def glyph(name, draw, ink='white', shade=(40, 54, 78, 200)):   # 26 x 26, with a dark edge above so it looks pressed into the metal
    m = Image.new('L', (26 * Q, 26 * Q), 0); draw(ImageDraw.Draw(m)); i = Image.new('RGBA', m.size)
    if shade: i.paste(shade, (0, -Q), m)
    top = Image.new('RGBA', m.size, ink); top.putalpha(m); i.alpha_composite(top); small(i, 26, 26, name)
p = lambda *xy: [(x * Q, y * Q) for x, y in xy]
def again(d): d.arc((6 * Q, 6 * Q, 20 * Q, 20 * Q), -20, 270, fill=255, width=int(2.4 * Q)); d.polygon(p((12.5, 2.6), (12.5, 11.4), (19, 7)), fill=255)
glyph('saf-load.webp', again)
glyph('saf-plus.webp', lambda d: [d.rectangle((11.2 * Q, 5 * Q, 14.8 * Q, 21 * Q), fill=255), d.rectangle((5 * Q, 11.2 * Q, 21 * Q, 14.8 * Q), fill=255)])

face = fade((196, 206, 220), (96, 112, 138)); d = ImageDraw.Draw(face); c = B / 2       # the icon: a steel compass
def disc(r, col): d.ellipse((c - r * B, c - r * B, c + r * B, c + r * B), fill=col)
disc(.43, (58, 70, 92)); disc(.42, (226, 232, 240)); disc(.375, (52, 76, 118))
blue = fade((110, 152, 200), (32, 62, 112)); m = Image.new('L', (B, B), 0); ImageDraw.Draw(m).ellipse((c - .365 * B, c - .365 * B, c + .365 * B, c + .365 * B), fill=255); face.paste(blue, (0, 0), m); d = ImageDraw.Draw(face)
for n in range(36):
    a = n * np.pi / 18; r = .27 if n % 9 == 0 else .305 if n % 3 == 0 else .325
    d.line((c + np.sin(a) * r * B, c - np.cos(a) * r * B, c + np.sin(a) * .345 * B, c - np.cos(a) * .345 * B), fill=(232, 238, 246), width=9 if n % 9 == 0 else 5)
a = np.radians(40); tip = lambda r, t: (c + np.sin(t) * r * B, c - np.cos(t) * r * B)
needle = Image.new('RGBA', (B, B)); nd = ImageDraw.Draw(needle); l, r = tip(.062, a - np.pi / 2), tip(.062, a + np.pi / 2)
nd.polygon([tip(.31, a), l, (c, c)], fill=(186, 84, 84)); nd.polygon([tip(.31, a), r, (c, c)], fill=(146, 56, 60)); nd.polygon([tip(.31, a + np.pi), l, (c, c)], fill=(246, 248, 251)); nd.polygon([tip(.31, a + np.pi), r, (c, c)], fill=(196, 206, 220))
sh = Image.new('RGBA', (B, B)); sh.paste((0, 0, 0, 150), (4, 14), needle.getchannel('A')); face.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8))); face.alpha_composite(needle)
finish(face, 'safari', .75)
