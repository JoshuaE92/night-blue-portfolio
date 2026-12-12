"""Tint images to the night-blue palette .

How it works: each pixel's brightness (0-255) is looked up on a
gradient black -> pure blue -> white. Dark parts go black, mids go
blue, highlights go white, so every photo ends up in the site palette.

usage: python3 tools/tint.py in.jpg [more.jpg ...]   -> writes in-tint.png
       add --dither for a crunchy 1-bit-ish retro look
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

STOPS = [(0, (0, 0, 0)), (140, (0, 0, 255)), (255, (255, 255, 255))]

def lut():
    table = []
    for v in range(256):
        for (a, ca), (b, cb) in zip(STOPS, STOPS[1:]):
            if a <= v <= b:
                t = (v - a) / (b - a)
                table.append(tuple(round(x + (y - x) * t) for x, y in zip(ca, cb)))
                break
    return table

def tint(path, dither=False):
    im = Image.open(path)
    alpha = im.getchannel('A') if im.mode in ('RGBA', 'LA') else None
    gray = ImageOps.autocontrast(im.convert('L'), cutoff=1)
    if dither:  # reduce to 6 grey levels with Floyd-Steinberg dithering
        pal = Image.new('P', (1, 1))
        pal.putpalette([c for i in range(6) for c in (i * 51,) * 3] + [0] * (256 - 6) * 3)
        gray = gray.convert('RGB').quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG).convert('L')
    table = lut()
    out = Image.merge('RGB', [gray.point([c[i] for c in table]) for i in range(3)])
    if alpha:
        out.putalpha(alpha)
    dest = Path(path).with_name(Path(path).stem + '-tint.png')
    out.save(dest)
    print('wrote', dest)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--dither']
    for p in args:
        tint(p, dither='--dither' in sys.argv)
