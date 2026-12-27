"""Make the update log's floating road sign (assets/sign/sign.webp) from a real photo.

photo: "Church Street closed 3 weeks 2025-09-26" by Andy Li, CC0
https://commons.wikimedia.org/wiki/File:Church_Street_closed_3_weeks_2025-09-26.jpg
what happens to it: cut out along its edges, graffiti and old message removed, pole shortened,
yellow and black turned into the site's blue-grays. the new message is drawn live by update-log.js.

usage: python3 tools/sign.py path/to/photo.jpg
"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'sign'

im = Image.open(sys.argv[1]).convert('RGB').crop((1000, 1300, 4900, 7600)).resize((1300, 2100), Image.LANCZOS)

# every part, traced by hand on the photo
TOP = [
    [(54, 149), (90, 147), (90, 143), (1221, 142), (1223, 148), (1255, 148), (1249, 839), (63, 845)],   # the board
    [(181, 61), (486, 59), (486, 82), (500, 91), (181, 93)],                                            # three solar panels
    [(500, 91), (521, 59), (819, 61), (819, 82), (812, 93)],
    [(812, 93), (850, 62), (1150, 71), (1150, 91), (1133, 101)],
    [(176, 88), (1133, 95), (1133, 104), (1104, 137), (1090, 146), (200, 146), (161, 129), (159, 116)],
]
POLE = [(613, 838), (692, 838), (692, 1552), (613, 1552)]
LOW = [
    [(289, 1493), (308, 1467), (330, 1451), (449, 1450), (449, 1553), (289, 1553)], [(376, 1437), (420, 1437), (420, 1452), (376, 1452)],
    [(715, 1491), (746, 1491), (747, 1572), (715, 1572)],
    [(197, 1587), (250, 1553), (945, 1548), (943, 1624), (932, 1626), (950, 1697), (947, 1792), (802, 1800), (802, 1841), (312, 1841), (312, 1796), (208, 1792), (209, 1629), (197, 1628)],
    [(190, 1801), (312, 1791), (312, 1869), (230, 1869), (226, 1845), (190, 1845)], [(800, 1776), (886, 1776), (926, 1801), (926, 1841), (883, 1841), (883, 1856), (800, 1853)],
    [(262, 1678), (294, 1678), (290, 1790), (285, 1870), (277, 2016), (243, 2016), (250, 1870), (255, 1790)], [(826, 1663), (858, 1663), (853, 1885), (848, 1996), (816, 1996), (819, 1885)],
    [(103, 1880), (199, 1878), (199, 2034), (188, 2043), (127, 2041), (109, 2008)], [(952, 1870), (1067, 1855), (1068, 2012), (1000, 2014), (953, 1968)],
    [(83, 1825), (84, 1800), (89, 1733), (99, 1684), (118, 1664), (143, 1656), (200, 1654), (209, 1668), (209, 1788), (191, 1800), (189, 1842), (190, 1882), (104, 1886), (69, 1874), (66, 1854), (68, 1834)],
    [(948, 1692), (955, 1676), (972, 1656), (1042, 1654), (1064, 1664), (1078, 1693), (1092, 1767), (1093, 1809), (1080, 1811), (1080, 1857), (1033, 1866), (942, 1876), (938, 1846), (945, 1800)],
    [(283, 1884), (952, 1876), (952, 1899), (283, 1909)],
]
SCREEN = [(88, 176), (1214, 176), (1211, 802), (97, 805)]
UP = 530                                       # how much pole is taken out

def mask(polys):
    m = Image.new('L', (1300 * 4, 2100 * 4)); d = ImageDraw.Draw(m)
    for p in polys: d.polygon([(x * 4, y * 4) for x, y in p], fill=255)
    return np.asarray(m.resize((1300, 2100), Image.BOX)).astype(np.float32) / 255

rgb = np.asarray(im).copy()
# the graffiti: dark marks on the yellow front. paint them over with the yellow around them
box = np.zeros(rgb.shape[:2], np.uint8); box[1688:1790, 455:688] = 1
marks = ((rgb.max(2) < 205) | (rgb[..., 0].astype(int) - rgb[..., 1] > 72)).astype(np.uint8) * box
box2 = np.zeros_like(box); box2[1690:1770, 655:680] = 1    # but not the metal bracket next to it
marks[box2 > 0] = 0
marks = cv2.dilate(marks, np.ones((7, 7), np.uint8))
rgb = cv2.inpaint(rgb, marks, 9, cv2.INPAINT_TELEA)

# color: brightness only, then the site's own blue-grays from dark to light
f = rgb.astype(np.float32) / 255
yellow = np.clip((f[..., 0] - f[..., 2]) * 1.6, 0, 1)
lum = f @ np.array([.3, .59, .11], np.float32)
lum = lum * (1 - yellow * .3)                 # the yellow parts are very bright: bring them down to steel
lum = np.clip(lum, 0, 1) ** .72                # and lift the black parts, or they vanish in front of space
stops = np.array([0, .25, .5, .75, 1]); ramp = np.array([(9, 11, 20), (50, 56, 74), (92, 100, 122), (146, 154, 174), (226, 231, 240)], np.float32)
col = np.stack([np.interp(lum, stops, ramp[:, c]) for c in range(3)], 2)

top, pole, low = mask(TOP), mask([POLE]), mask(LOW)
s = mask([SCREEN])[..., None]
col = col * (1 - s) + np.array([7, 9, 18], np.float32) * s

H = 2060 - UP
out = np.zeros((H, 1300, 4), np.float32)
def put(a, m, dy, y0=0, y1=2100):              # lay one part over what is there
    for_y = slice(max(y0, dy), min(y1, H + dy)); to = slice(for_y.start - dy, for_y.stop - dy)
    k = m[for_y][..., None]; base = out[to]
    out[to] = np.concatenate([a[for_y] * k + base[..., :3] * (1 - k), 255 * (k + base[..., 3:] / 255 * (1 - k))], 2)
put(col, pole, 0, 838, 900)
put(col, pole, UP, 900 + UP - 60, 1552)
put(col, low, UP)
put(col, top, 0)
# light from the board falls on the pole right under it: a shade there instead of a hard cut
y = np.arange(H); shade = np.clip((y - 846) / 90, 0, 1) * .55 + .45
under = (y > 845)[:, None] & (np.abs(np.arange(1300) - 652) < 42)[None]
out[..., :3] = np.where(under[..., None], out[..., :3] * np.where(y < 1010, shade, 1)[:, None, None], out[..., :3])

pic = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').crop((50, 52, 1260, H))
print('crop', pic.size, 'screen in %:', [round(v, 2) for v in ((88 - 50) / 12.10, (176 - 52) / pic.height * 100, (1214 - 88) / 12.10, (803 - 176) / pic.height * 100)])
OUT.mkdir(exist_ok=True)
pic.resize((900, round(pic.height * 900 / pic.width)), Image.LANCZOS).save(OUT / 'sign.webp', quality=88, method=6)
# the same sign without its pole and trailer: only the board and the solar panels
board = pic.crop((0, 0, 1210, 796))
board.resize((900, round(796 * 900 / 1210)), Image.LANCZOS).save(OUT / 'board.webp', quality=88, method=6)
