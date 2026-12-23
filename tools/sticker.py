"""Bakes the worn "do not tap the glass" vinyl sticker for the fish tank -> skills/realistic/img/sticker.webp
Everything is generated here: print, then worn ink, then creases/bubbles lit from the top left, then a curled corner."""
import os, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt as dist

W, H, M = 1500, 430, 40                       # sticker size, margin around it
rng = np.random.default_rng(11)
F = '/System/Library/Fonts/Supplemental/'
RED, INK, PAPER = (196, 26, 32), (26, 24, 26), (240, 233, 212)

def noise(s, shape=(H, W)):
    n = blur(rng.standard_normal(shape), s); return (n - n.mean()) / n.std()

# ---- the print
art = Image.new('RGB', (W, H), PAPER); d = ImageDraw.Draw(art)
d.rounded_rectangle((16, 16, W - 17, H - 17), 26, outline=RED, width=9)
cx, cy, R = 212, 215, 150                     # no-tapping symbol
hand = [(cx - 21, cy - 96, cx + 21, cy + 40, 21), (cx + 14, cy - 22, cx + 50, cy + 50, 18), (cx + 42, cy - 12, cx + 76, cy + 56, 17), (cx - 24, cy + 2, cx + 76, cy + 100, 26)]
for grow, col in ((7, INK), (0, PAPER)):
    for x0, y0, x1, y1, r in hand: d.rounded_rectangle((x0 - grow, y0 - grow, x1 + grow, y1 + grow), r + grow, fill=col)
    d.line([(cx - 52, cy + 14), (cx - 12, cy + 74)], fill=col, width=36 + grow * 2)
    for p in ((cx - 52, cy + 14),): d.ellipse((p[0] - 18 - grow, p[1] - 18 - grow, p[0] + 18 + grow, p[1] + 18 + grow), fill=col)
for x in (cx + 18, cx + 46): d.line([(x, cy - 2), (x, cy + 34)], fill=INK, width=6)
for r in (42, 60): d.arc((cx - r, cy - 78 - r, cx + r, cy - 78 + r), 205, 335, fill=INK, width=8)
d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=RED, width=27)
a = R * .70; d.line([(cx - a, cy - a), (cx + a, cy + a)], fill=RED, width=27)

def fit(text, font, box, fill):               # stretch a line of type to fill its box, like cheap sign printing
    f = ImageFont.truetype(F + font, 300); b = f.getbbox(text); t = Image.new('L', (b[2] - b[0], b[3] - b[1])); ImageDraw.Draw(t).text((-b[0], -b[1]), text, 255, f)
    t = t.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS); art.paste(Image.new('RGB', t.size, fill), box[:2], t)
fit('PLEASE DO NOT', 'Arial Bold.ttf', (412, 52, 1440, 158), RED)
fit('TAP THE GLASS', 'Arial Black.ttf', (412, 182, 1440, 312), INK)
d.rectangle((412, 338, 1440, 392), fill=RED); fit('TAPPING SCARES THE FISH', 'Arial Bold.ttf', (560, 350, 1292, 380), PAPER)
p = np.asarray(art).astype(float)
p = np.stack([blur(p[..., c], .9) for c in range(3)], -1)      # ink never prints razor sharp

# ---- wear
yy, xx = np.mgrid[0:H, 0:W].astype(float)
edge = np.minimum.reduce([xx, yy, W - 1 - xx, H - 1 - yy])
paper = np.array(PAPER, float)
fade = np.clip(.20 + .16 * noise(170) + .10 * (xx / W), .04, .5)[..., None]          # sun fade, uneven
p = p * (1 - fade) + np.array([226, 196, 168.]) * fade
speck = noise(1.3) * .55 + noise(5) * .6 + noise(28) * .75 + np.clip(1 - edge / 34, 0, 1) * 1.3
lost = np.clip((speck - 1.75) * 2.2, 0, 1)
sc = Image.new('L', (W, H)); s = ImageDraw.Draw(sc)
for _ in range(46):
    x, y, L, t = rng.uniform(0, W), rng.uniform(0, H), rng.exponential(120) + 20, rng.normal(-.35, .5); pts = [(x + L * k * np.cos(t), y + L * k * np.sin(t) + rng.normal(0, 1.2)) for k in np.linspace(0, 1, 7)]
    s.line(pts, fill=int(rng.uniform(70, 230)), width=int(rng.choice([1, 1, 2, 3])))
lost = np.clip(lost + blur(np.asarray(sc) / 255., .7) * np.clip(.7 + .4 * noise(9), 0, 1), 0, 1)[..., None]
p = p * (1 - lost) + (paper * .97) * lost
stain = np.clip(noise(75) * .5 + np.clip(1 - edge / 70, 0, 1) * 1.1 - .25, 0, 1)[..., None]
p = p * (1 - stain * np.array([.10, .19, .38]))
grime = np.clip(noise(2.2) * .4 + np.clip(1 - edge / 12, 0, 1) * 1.2 - .75, 0, 1)[..., None]; p = p * (1 - grime * .5)

# ---- surface: slow waves, creases, trapped air. then light it
h = noise(120) * 9 + noise(38) * 1.5 + noise(1.6) * .05
def crease(x0, y0, x1, y1, a, w):
    n = np.hypot(x1 - x0, y1 - y0); u = ((xx - x0) * (x1 - x0) + (yy - y0) * (y1 - y0)) / n; v = ((xx - x0) * (y1 - y0) - (yy - y0) * (x1 - x0)) / n + 7 * noise(60) * .5
    on = 1 / (1 + np.exp(-(u) / 14)) * 1 / (1 + np.exp((u - n) / 14)); return a * np.exp(-np.abs(v) / w) * on, on * np.exp(-(v / 1.5) ** 2)
worn = np.zeros((H, W))
for c in ((960, -10, 860, 440, 6, 9), (1500, 250, 1270, 440, 7, 8), (0, 120, 250, -10, 5, 8), (560, 440, 640, 250, 4, 7), (1130, 0, 1180, 150, 4, 7)):
    a, b = crease(*c); h += a; worn = np.maximum(worn, b)
for _ in range(15):
    x, y, r = rng.uniform(60, W - 60), rng.uniform(50, H - 50), rng.uniform(9, 27); h += r * .22 * np.exp(-(((xx - x) / r) ** 2 + ((yy - y) / (r * rng.uniform(.7, 1.2))) ** 2) ** 1.6)
worn = (worn * np.clip(.55 + .5 * noise(4), 0, 1))[..., None]; p = p * (1 - worn * .7) + np.array([250, 246, 234.]) * worn * .7
gy, gx = np.gradient(blur(h, 1)); nz = 1 / np.sqrt(1 + (gx * 1.5) ** 2 + (gy * 1.5) ** 2); nx, ny = -gx * 1.5 * nz, -gy * 1.5 * nz
light = (nx * -.45 + ny * -.55 + nz * .70) / .70
half = nx * -.24 + ny * -.32 + nz * .92; gloss = np.clip(half, 0, 1) ** 70
p = p * np.clip(.35 + .65 * light, .35, 1.3)[..., None] + (gloss * 58)[..., None]

# ---- outline: not quite straight, one nick, then the bottom right corner folds up
rr = 24; qx = np.maximum(np.abs(xx - (W - 1) / 2) - (W / 2 - rr), 0); qy = np.maximum(np.abs(yy - (H - 1) / 2) - (H / 2 - rr), 0)
sd = rr - np.hypot(qx, qy) - 2 + noise(16) * .8 - 11 * np.exp(-(((xx - 330) / 15) ** 2 + ((yy - H) / 13) ** 2))
sd = np.where((qx > 0) | (qy > 0), np.minimum(sd, edge + noise(16) * .8), np.minimum(sd, edge - 1 + noise(16) * .8 - 13 * np.exp(-(((xx - 330) / 14) ** 2 + ((yy - H) / 11) ** 2))))
alpha = np.clip(sd + .5, 0, 1)
p += (np.exp(-((sd - 1.6) / 1.2) ** 2) * 34)[..., None]                               # cut edge catches light
out = np.zeros((H + 2 * M, W + 2 * M, 4)); Y, X = np.mgrid[0:H + 2 * M, 0:W + 2 * M].astype(float)
out[M:-M, M:-M, :3] = p; out[M:-M, M:-M, 3] = alpha
C = 84                                        # the fold line: u is how far a point is past it, toward the corner
n = np.array([.80, .60]); corner = np.array([W + M, H + M], float); u = (X - corner[0]) * n[0] + (Y - corner[1]) * n[1] + C + 5 * np.sin((X - Y) / 60)
keep = np.clip(.5 - u, 0, 1); out[..., 3] *= keep
flapx, flapy = X - 2 * u * n[0], Y - 2 * u * n[1]                                      # mirror across the fold
ix, iy = np.clip(np.rint(flapx), 0, W + 2 * M - 1).astype(int), np.clip(np.rint(flapy), 0, H + 2 * M - 1).astype(int)
full = np.zeros((H + 2 * M, W + 2 * M)); full[M:-M, M:-M] = alpha
flap = full[iy, ix] * np.clip(-u + .5, 0, 1) * (u > -C * 1.05)
k = np.clip(-u / C, 0, 1); shade = .62 + .52 * np.sin(np.clip(k * 2.4, 0, np.pi)) ** 1.0 - .12 * k
back = np.array([222, 216, 200.]) * shade[..., None] + noise(3, X.shape)[..., None] * 3 + noise(22, X.shape)[..., None] * 5
cast = blur(np.roll(flap, (7, -5), (0, 1)), 9) * .62; out[..., :3] *= (1 - cast * (1 - flap))[..., None]
out[..., :3] = out[..., :3] * (1 - flap[..., None]) + back * flap[..., None]; out[..., 3] = np.maximum(out[..., 3], flap)

# ---- a tight contact shadow, wider under the lifted corner
sh = blur(np.roll(out[..., 3], (5, 3), (0, 1)), 4.5) * .5; A = out[..., 3]; T = A + sh * (1 - A)
rgb = out[..., :3] * (A / np.maximum(T, 1e-4))[..., None] + np.array([4, 10, 34.]) * ((sh * (1 - A)) / np.maximum(T, 1e-4))[..., None]
im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(T, 0, 1) * 255]).astype('uint8'), 'RGBA'); im = im.resize((im.width * 5 // 8, im.height * 5 // 8), Image.LANCZOS)
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'skills', 'realistic', 'img', 'sticker.webp')
with tempfile.TemporaryDirectory() as t:
    im.save(t + '/s.png'); subprocess.run(['cwebp', '-quiet', '-q', '88', '-metadata', 'none', t + '/s.png', '-o', here], check=True)
print(im.size, os.path.getsize(here))
