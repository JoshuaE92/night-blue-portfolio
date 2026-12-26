"""Makes the old iPhone that the site turns into on a phone, out of a real photo.
photo: "IPhone & iPhone 3G fronts" by Dan Taylor, CC BY 2.0, commons.wikimedia.org
  python3 tools/iphone.py path/to/photo.jpg
1. straighten: the photo was taken from an angle, so the 4 corners get pulled back into a rectangle
2. shell.webp = only chrome and black glass, ear.webp = the speaker, home.webp = the home button"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = 'assets/iphone/'
photo = Image.open(sys.argv[1]).convert('RGB')
W, H = 1000, 1885                                             # 61 x 115 mm
k = 1500 / 2200
at = lambda x, y: (200 + x / k, 80 + y / k)
quad = [at(167.6, 41), at(681, 41), at(695, 1092), at(19.4, 1092)]
flat = [(0, 0), (W, 0), (W, H), (0, H)]
rows = []
for (x, y), (u, v) in zip(flat, quad):
    rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
co = np.linalg.solve(np.array(rows, float), np.array([c for q in quad for c in q], float))
front = photo.transform((W, H), Image.PERSPECTIVE, co, Image.BICUBIC)
front.save(sys.argv[2] if len(sys.argv) > 2 else OUT + 'front.png')

# --- cut it up ---
def soft(size, box, blur, round_=0):                          # a mask with soft edges
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle(box, round_ or min(size) // 3, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))
def piece(box, inner, name, round_):
    p = front.crop(box); p.putalpha(soft(p.size, inner, 5, round_)); p.save(OUT + name, quality=90)
piece((370, 1631, 610, 1851), (10, 10, 230, 210), 'home.webp', 105)
piece((372, 110, 628, 200), (12, 10, 244, 80), 'ear.webp', 36)
shell = front.copy()
for box, dx in (((360, 95, 640, 215), 290), ((350, 1622, 620, 1862), 270)):      # cover them with the glass next to them
    x0, y0, x1, y1 = box
    glass = shell.crop((x0 + dx, y0, x1 + dx, y1)).filter(ImageFilter.MedianFilter(9))
    grain = np.asarray(front.crop((420, 230, 420 + x1 - x0, 230 + y1 - y0)).convert('L').resize(glass.size), float); grain -= np.asarray(Image.fromarray(grain.astype('uint8')).filter(ImageFilter.GaussianBlur(6)), float)
    glass = Image.fromarray(np.clip(np.asarray(glass, float) + grain[..., None], 0, 255).astype('uint8'))
    shell.paste(glass, (x0, y0), soft(glass.size, (14, 14, glass.width - 14, glass.height - 14), 6, 20))
big = Image.new('L', (W * 2, H * 2), 0); ImageDraw.Draw(big).rounded_rectangle((8, 8, W * 2 - 8, H * 2 - 12), 286, fill=255)
shell.putalpha(big.resize((W, H), Image.LANCZOS))
shell.save(OUT + 'shell.webp', quality=88)
