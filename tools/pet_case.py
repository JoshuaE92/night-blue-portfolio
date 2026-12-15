"""Build assets/pet/module.png: the GitHub module's casing, cut from the egg photo.

Why: the module hangs off Vivi's keychain, so its plastic should be the SAME
plastic as the egg (assets/pet/shell.png, Museum Rotterdam, CC BY-SA 3.0).
Instead of drawing a fake rim, we "unwrap" the egg's real rim band (outer
edge -> ~36px inward) and wrap it around a rounded rectangle:

  for every pixel of the new case:
    angle  = which direction it is from the case's center
    depth  = how far it is inside the case's edge
    -> find the egg's edge in that same direction, step `depth` inward,
       and copy that egg pixel.

So the case gets the egg's real dark outline, highlights and amber
texture. The middle is covered by the black screen in CSS anyway.
Only the right half of the egg is used (mirrored), so the metal ring
at the egg's top-left never gets copied in.

usage: python3 tools/pet_case.py
"""
import math
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
W, H, RAD = 368, 188, 44      # 2x of the 184x94 the page shows (crisp on retina)
K = 2.0                       # 1px of case rim = 2px of egg rim (egg is shown at 0.5x)

egg = Image.open(ROOT / 'assets/pet/shell.png').convert('RGBA')
ew, eh = egg.size
right = egg.crop((ew // 2, 0, ew, eh))
egg = Image.new('RGBA', (ew, eh))
egg.paste(ImageOps.mirror(right), (0, 0)); egg.paste(right, (ew // 2, 0))
px, alpha = egg.load(), egg.split()[3].load()
ecx, ecy = ew / 2, eh * 0.55    # roughly the egg's middle


def egg_edge(theta):
    """distance from the egg's middle to its outer edge, in direction theta"""
    r = 0
    while True:
        x, y = ecx + (r + 1) * math.cos(theta), ecy + (r + 1) * math.sin(theta)
        if not (0 <= x < ew and 0 <= y < eh) or alpha[int(x), int(y)] < 128:
            return r
        r += 1


def rrect_depth(x, y):
    """how far (x, y) is inside the rounded rectangle (negative = outside)"""
    qx, qy = abs(x - W / 2) - (W / 2 - RAD), abs(y - H / 2) - (H / 2 - RAD)
    outside = math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0)
    return RAD - outside


case = Image.new('RGBA', (W, H))
out = case.load()
edges = {}
for y in range(H):
    for x in range(W):
        # 4x4 samples per pixel so the rounded edge is smooth (anti-aliased)
        acc = [0, 0, 0, 0]
        for sy in range(4):
            for sx in range(4):
                fx, fy = x + (sx + .5) / 4, y + (sy + .5) / 4
                d = rrect_depth(fx, fy)
                if d <= 0:
                    continue
                # direction from the case's middle, stretched so the case's corners
                # line up with the egg's "corners" (its diagonals)
                th = math.atan2((fy - H / 2) / H * eh, (fx - W / 2) / W * ew)
                key = round(th, 2)
                if key not in edges:
                    edges[key] = egg_edge(key)
                r = max(0, edges[key] - 1 - min(d, 40) * K)
                c = px[int(ecx + r * math.cos(key)), int(ecy + r * math.sin(key))]
                for i in range(3):
                    acc[i] += c[i]
                acc[3] += 255
        n = 16
        if acc[3]:
            k = acc[3] / 255
            out[x, y] = (int(acc[0] / k), int(acc[1] / k), int(acc[2] / k), int(acc[3] / n))

case.save(ROOT / 'assets/pet/module.png', optimize=True)
print('wrote assets/pet/module.png', case.size)
