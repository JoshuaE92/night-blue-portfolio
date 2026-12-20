"""Generates the wear textures for the experience badges (assets/badge/*.png). All procedural, so no third-party credit needed.
Run: python3 tools/badge_textures.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(7)
OUT = 'assets/badge/'

def scratches(name, seed, W=280, H=420, n=70):
    r = np.random.default_rng(seed)
    big = Image.new('L', (W*2, H*2), 0); d = ImageDraw.Draw(big)
    for _ in range(n):                        # fine hairline scratches, mostly short, a few long
        x, y = r.uniform(0, W*2), r.uniform(0, H*2)
        L = r.choice([r.uniform(20, 70), r.uniform(100, 300)], p=[.85, .15])
        a = r.normal(0.5, 0.5)               # radians: mostly diagonal-ish like real wear
        x2, y2 = x + L*np.cos(a), y + L*np.sin(a)
        d.line([x, y, x2, y2], fill=int(r.uniform(50, 190)), width=1)
    for _ in range(14):                       # tight swirl scuffs
        cx, cy = r.uniform(0, W*2), r.uniform(0, H*2)
        for k in range(r.integers(4, 9)):
            rad = r.uniform(30, 90); a0 = r.uniform(0, 6); 
            d.arc([cx-rad, cy-rad*.7, cx+rad, cy+rad*.7], a0*57, a0*57+r.uniform(25, 70), fill=int(r.uniform(30, 90)), width=1)
    sc = np.array(big.resize((W, H), Image.LANCZOS), float)
    # smudges (fingerprints / haze): large soft blobs
    sm = Image.new('L', (W, H), 0); ds = ImageDraw.Draw(sm)
    for _ in range(9):
        cx, cy = r.uniform(0, W), r.uniform(0, H); rx, ry = r.uniform(25, 60), r.uniform(18, 45)
        ds.ellipse([cx-rx, cy-ry, cx+rx, cy+ry], fill=int(r.uniform(14, 34)))
    sm = np.array(sm.filter(ImageFilter.GaussianBlur(14)), float)
    # dust specks
    dust = np.zeros((H, W)); 
    for _ in range(90): dust[r.integers(0, H), r.integers(0, W)] = r.uniform(80, 220)
    dust = np.array(Image.fromarray(dust.astype('uint8')).filter(ImageFilter.GaussianBlur(.6)), float) * 2.2
    a = np.clip(sc*.55 + sm + dust, 0, 255).astype('uint8')
    img = np.dstack([np.full((H, W), 255, 'uint8')]*3 + [a]); Image.fromarray(img, 'RGBA').save(OUT+name)

def weave(name, S=6):
    """ribbon twill: diagonal weave highlights, alpha overlay (white + black)"""
    y, x = np.mgrid[0:S*4, 0:S*2]
    t = ((x + y) % S) / S
    hi = (t < .35) * 34; lo = (t > .7) * 48
    a = np.zeros((S*4, S*2, 4), 'uint8'); a[..., :3] = 255; a[..., 3] = hi
    b = np.zeros_like(a); b[..., 3] = lo
    out = a.copy(); mask = lo > 0; out[mask] = b[mask]
    Image.fromarray(out, 'RGBA').save(OUT+name)

def paper(name, W=200, H=320):
    """paper wear: fibres, yellowed edges, one or two creases (alpha, multiply-ish dark)"""
    r = np.random.default_rng(11)
    n = r.normal(0, 1, (H, W)); n = np.array(Image.fromarray(((n-n.min())/(n.max()-n.min())*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)), float)
    a = (np.abs(n-128)/128*26)
    yy, xx = np.mgrid[0:H, 0:W]
    edge = np.minimum.reduce([xx, W-1-xx, yy, H-1-yy]).astype(float)
    a += np.clip(1 - edge/16, 0, 1) * 60                      # darker, yellowed rim
    img = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    d = ImageDraw.Draw(img)
    for (x1, y1, x2, y2, w, v) in [(-5, 250, 110, 232, 1, 70), (60, 330, 205, 281, 1, 50), (150, 190, 175, 200, 1, 40)]:  # creases
        d.line([x1, y1, x2, y2], fill=v, width=w)
    img = img.filter(ImageFilter.GaussianBlur(.5))
    arr = np.array(img); rgba = np.zeros((H, W, 4), 'uint8'); rgba[..., :3] = (90, 70, 30); rgba[..., 3] = arr
    Image.fromarray(rgba, 'RGBA').save(OUT+name)

def brushed(name, W=64, H=64):
    n = rng.normal(0, 1, (H, W)); n = np.repeat(n[:, :1], W, 1)*.6 + n*.4
    g = np.clip(128 + n*36, 0, 255).astype('uint8')
    Image.fromarray(np.dstack([g, g, g, np.full((H, W), 90, 'uint8')]), 'RGBA').save(OUT+name)

scratches('scratch-a.png', 1); scratches('scratch-b.png', 2); scratches('scratch-c.png', 3, n=45)
weave('weave.png'); paper('paper-wear.png'); brushed('brushed.png')


def lanyard(name, logo, base, W=78, fit=54, gap=70, edge=(0, 0, 0)):
    """ribbon strip, tiles vertically: the institution's logo turned sideways (reads top to bottom), stitched edges"""
    im = Image.open(logo).convert('RGBA')
    im = im.rotate(-90, expand=True)                          # clockwise: reads downward
    s = fit / im.width
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    H = im.height + gap
    img = Image.new('RGBA', (W, H), base)
    img.alpha_composite(im, ((W - im.width) // 2, gap // 2))
    d = ImageDraw.Draw(img)
    for x in (6, W - 7):                                       # stitched edge lines
        for y in range(0, H, 8):
            d.line([x, y, x, y + 4], fill=edge + (70,), width=1)
    img.save(OUT + name)

lanyard('lanyard-bny.png',   'assets/experience/bny-logo.png',           (233, 238, 241, 255), edge=(0, 32, 56))
lanyard('lanyard-ucf.png',   'assets/experience/ucf-knights-logo.png',   (11, 11, 11, 255),    edge=(255, 201, 4))
lanyard('lanyard-asa.png',   'assets/experience/asa-amstatucf-logo.png', (23, 41, 122, 255),   edge=(248, 216, 32))
lanyard('lanyard-metil.png', 'assets/logos/metil-seal.png',              (242, 196, 0, 255),   edge=(0, 0, 0), fit=60)
