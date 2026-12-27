"""Pictures for the guest book window (guestbook.css). Shapes after MSN Messenger 6 (2003) and the first iPhone's Messages, in my own blues.
Drawn 8x too big and made small so the round corners are smooth. Most are cut into 9 pieces by border-image, so one picture fits any size."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
Q, OUT = 8, 'assets/guestbook/'

def shade(w, h, stops):                                     # stops = [(how far down 0-1, colour), ...]
    y = np.linspace(0, 1, h * Q); at = [s[0] for s in stops]
    a = np.stack([np.interp(y, at, [s[1][c] for s in stops]) for c in range(3)], 1)[:, None, :]
    return Image.fromarray(np.broadcast_to(a, (h * Q, w * Q, 3)).astype('uint8')).convert('RGBA')
def cut(img, box, r):                                       # keep only a rounded box of it
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).rounded_rectangle([v * Q for v in box[:2]] + [v * Q - 1 for v in box[2:]], r * Q, fill=255)
    out = Image.new('RGBA', img.size); out.paste(img, (0, 0), m); return out
def flat(w, h, c): return Image.new('RGBA', (w * Q, h * Q), c)
def stack(w, h, *layers):                                   # layers = (picture, how far in, corner)
    base = Image.new('RGBA', (w * Q, h * Q))
    for img, i, r in layers: base.alpha_composite(cut(img, (i, i, w - i, h - i), r))
    return base
def save(img, name):
    w, h = img.width // Q, img.height // Q
    img.resize((w * 2, h * 2), Image.LANCZOS).save(OUT + name + '.png', optimize=True)      # 2x, for sharp screens

# ---- the window on the computer
save(stack(48, 48, (flat(48, 48, '#26397c'), 0, 9), (shade(48, 48, [(0, (238, 243, 255)), (1, (150, 170, 220))]), 1, 8), (shade(48, 48, [(0, (190, 204, 238)), (1, (166, 184, 228))]), 2, 7)), 'window')
save(shade(4, 28, [(0, (150, 172, 228)), (.1, (108, 134, 204)), (.48, (78, 104, 180)), (.5, (64, 90, 168)), (.92, (84, 112, 190)), (1, (44, 64, 132))]), 'title')
save(stack(32, 32, (flat(32, 32, '#7388c4'), 0, 6), (flat(32, 32, '#f8faff'), 1, 5)), 'panel')
save(stack(32, 32, (flat(32, 32, '#33509f'), 0, 6), (flat(32, 32, '#f8faff'), 2, 4)), 'panel-on')          # you are typing in it
save(stack(40, 40, (flat(40, 40, '#5f76b8'), 0, 8), (shade(40, 40, [(0, (250, 252, 255)), (.5, (214, 224, 246)), (1, (184, 200, 234))]), 1, 7)), 'glass')
save(shade(4, 24, [(0, (240, 244, 254)), (1, (206, 217, 243))]), 'strip')
for name, a, b, c in (('send', (252, 253, 255), (216, 225, 246), (178, 195, 232)), ('send-over', (255, 255, 255), (228, 236, 252), (196, 211, 243)), ('send-down', (170, 187, 226), (190, 205, 238), (214, 224, 246))):
    save(stack(32, 32, (flat(32, 32, '#5a70b2'), 0, 6), (flat(32, 32, '#ffffff'), 1, 5), (shade(32, 32, [(0, a), (.55, b), (1, c)]), 2, 4)), name)
for name, a, b in (('close', (150, 172, 224), (74, 98, 172)), ('close-over', (186, 204, 244), (98, 124, 198))):
    i = stack(19, 19, (flat(19, 19, '#e4ebfd'), 0, 4), (shade(19, 19, [(0, a), (1, b)]), 1, 3)); d = ImageDraw.Draw(i)
    for p in ((6, 6, 13, 13), (13, 6, 6, 13)): d.line([v * Q for v in p], fill='white', width=2 * Q)
    save(i, name)

# ---- the phone
save(shade(4, 44, [(0, (205, 214, 225)), (.03, (176, 189, 206)), (.49, (136, 154, 180)), (.51, (120, 140, 169)), (.97, (109, 131, 161)), (1, (45, 54, 66))]), 'phone-head')
save(shade(4, 44, [(0, (90, 100, 116)), (.03, (205, 212, 222)), (1, (143, 155, 173))]), 'phone-foot')
def bubble(name, line, stops, right):
    w, h, t = 56, 40, 6; img = Image.new('RGBA', (w * Q, h * Q))
    def shape(i):                                           # a round bubble with a small tail at the bottom corner
        m = Image.new('L', img.size, 0); d = ImageDraw.Draw(m); b = lambda *v: [x * Q for x in v]
        d.rounded_rectangle(b(t + i, i, w - i, h - 1 - i), (17 - i) * Q, fill=255)
        d.pieslice(b(t - 10 + i, h - 21 + i, t + 14 - i, h - 1 - i), 0, 90, fill=255)
        d.polygon(b(1 + i * 2, h - 1 - i, t + 3 + i, h - 12, t + 12, h - 6, t + 10, h - 1 - i), fill=255)
        d.ellipse(b(-6, h - 17, t + .6 + i, h - 2.6 - i), fill=0) ; d.rounded_rectangle(b(t + i, i, w - i, h - 1 - i), (17 - i) * Q, fill=255)
        return m
    img.paste(flat(w, h, line), (0, 0), shape(0)); img.paste(shade(w, h, stops), (0, 0), shape(0).filter(ImageFilter.MinFilter(2 * Q + 1)))
    save(img.transpose(Image.FLIP_LEFT_RIGHT) if right else img, name)
bubble('bubble', '#9aa5b6', [(0, (255, 255, 255)), (.4, (236, 239, 244)), (1, (212, 218, 227))], False)
bubble('bubble-me', '#6f89b6', [(0, (214, 226, 246)), (.4, (172, 193, 227)), (1, (146, 172, 215))], True)
save(stack(32, 32, (flat(32, 32, '#69758a'), 0, 13), (shade(32, 32, [(0, (222, 226, 233)), (.2, (255, 255, 255)), (1, (255, 255, 255))]), 1, 12)), 'phone-field')
save(stack(32, 32, (flat(32, 32, '#3f5580'), 0, 13), (shade(32, 32, [(0, (164, 184, 217)), (.49, (110, 139, 187)), (.51, (92, 122, 174)), (1, (104, 134, 184))]), 1, 12)), 'phone-send')
