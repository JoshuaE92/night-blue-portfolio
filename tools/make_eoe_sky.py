"""Generate a starfield in the colors of the End of Evangelion ending sky.

Colors and star density were sampled from the scene: a flat deep navy
(~rgb 11,22,61), lots of tiny faint stars, a few bright ones, and a slight
purple lift near the horizon. Generating it (instead of stretching the
1200px still) keeps it sharp on big screens.
Run:  python3 tools/make_eoe_sky.py
"""
import numpy as np
from PIL import Image, ImageFilter

W, H = 2560, 1440
rng = np.random.default_rng(1997)          # fixed seed = same sky every run

# base: navy, lifting slightly toward purple at the bottom (the horizon)
t = np.linspace(0, 1, H)[:, None]
base = np.zeros((H, W, 3))
base[..., 0] = 11 + 16 * t**3
base[..., 1] = 22 + 6 * t**3
base[..., 2] = 61 + 4 * t**3
base += rng.normal(0, 1.6, (H, W, 1))       # a little grain so it isn't a flat fill

stars = np.zeros((H, W))
def scatter(frac, lo, hi):
    n = int(W * H * frac)
    ys, xs = rng.integers(0, H, n), rng.integers(0, W, n)
    np.maximum.at(stars, (ys, xs), rng.uniform(lo, hi, n))
scatter(0.0024, 40, 120)    # faint dust (matches the sampled 0.24% star pixels)
scatter(0.0002, 150, 255)   # bright ones
img = np.clip(base + stars[..., None] * np.array([0.85, 0.9, 1.0]), 0, 255).astype(np.uint8)

# a soft glow around the brightest stars
glow = Image.fromarray((np.where(stars > 200, stars, 0)).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))
g = np.array(glow, float)[..., None] * np.array([0.5, 0.55, 0.7]) * 1.6
img = np.clip(img + g, 0, 255).astype(np.uint8)

Image.fromarray(img).save('assets/bg/eoe-sky.jpg', quality=90, subsampling=0)   # jpg: ~5x smaller than png for a photo-like image
print('saved assets/bg/eoe-sky.jpg')
