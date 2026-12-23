"""Builds the "Wackintosh" console from two real monitor photos.
   python3 tools/mac_shell.py <folder with m3.jpg m3mask.png m4.jpg m4mask.png ebg.ttf>
   -> assets/mac/shell.webp (the monitor) + assets/mac/stand.webp (the swivel foot)
   m3 = Apple colour monitor, m4 = office CRT (both Tekniska museet, CC BY 4.0).
   1. turn the front to face us; the vented side stays visible, that's the depth
   2. widen the plain middle, keep corners / bezels at real size
   3. mirror it (side on the right), turn the cream grey, pineapple badge, green power light """
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1] + '/'
DX = 260                                      # room on the left for the side panel
a = cv2.imread(D+'m3.jpg'); m = cv2.imread(D+'m3mask.png', 0)
q = np.float32([[1439, 734], [3038, 598], [3075, 1837], [1513, 2024]])   # screen opening in the photo
x0, y0, w, h = 560+DX, 330, 1600, 1230
P = cv2.getPerspectiveTransform(q, np.float32([[x0, y0], [x0+w, y0], [x0+w, y0+h], [x0, y0+h]]))
S = (2400+DX, 1850)
im = cv2.warpPerspective(a, P, S, flags=cv2.INTER_CUBIC); k = cv2.warpPerspective(m, P, S)

# outline: drop the dark shadow bits under the case, smooth the stair-steps
lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); solid = ((k > 128) & (lum > 105)).astype(np.uint8)*255
n, lab, st, _ = cv2.connectedComponentsWithStats(solid); solid = (lab == 1+st[1:, 4].argmax()).astype(np.uint8)*255
c, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
solid[:] = 0; cv2.drawContours(solid, c, -1, 255, -1)
solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((41, 41), np.uint8))
solid = cv2.erode(cv2.GaussianBlur(solid, (0, 0), 13), np.ones((9, 9), np.uint8))
mask = np.clip((solid.astype(np.float32)-118)*10, 0, 255)

# logo and old power light off
def clean(x1, y1, x2, y2):
    r = np.zeros(im.shape[:2], np.uint8); r[y1:y2, x1:x2] = 255
    out = cv2.inpaint(im, r, 9, cv2.INPAINT_TELEA); return out
im = clean(545+DX, 1635, 620+DX, 1720)
im = clean(2105+DX, 1665, 2165+DX, 1695)

# source position for every output pixel: steps of `sc` outside, stretched in the middle
def ramp(parts):                              # (from, to, output px)
    return np.concatenate([np.linspace(p, r, n, endpoint=False) for p, r, n in parts]).astype(np.float32)
s = .4                                        # .2 css px per unit, x2 for sharp screens
xs = ramp([(0, 300+DX, 188), (300+DX, 640+DX, int(340*s)), (640+DX, 2060+DX, 1440), (2060+DX, 2400+DX, int(340*s))])
ys = ramp([(0, 500, int(500*s)), (500, 1400, 820), (1400, 1850, int(450*s))])
BACK = False                                  # True = show the vented back part again (mac.css borders change too)
DROP = 56                                     # 28px on the page
def remap(i):
    i = cv2.GaussianBlur(i, (0, 0), .8)
    X, Y = np.meshgrid(xs, ys)
    # the vented back part is its own piece: it starts DROP px lower than the front and ends
    # near the bottom of the case, so it reads as sitting behind it. it also scales evenly,
    # or its slots would bend. row 1849 of the photo is empty = see-through.
    side = xs < 176+DX; t, b = np.searchsorted(ys, [15, 1590]); t += DROP
    Y[:, side] = 1849
    if BACK: Y[t:b, side] = np.linspace(15, 1455, b-t)[:, None]
    return cv2.remap(i, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
im, mask = remap(im).astype(np.float32), remap(mask)
fx = lambda u: int(np.searchsorted(xs, u+DX)); fy = lambda u: int(np.searchsorted(ys, u))

# straight left and right edges: cuts off the cable poking out behind and the cutout's wobble
rows = np.arange(mask.shape[0]); on = mask > 128
def edge(find, r0, r1, pct):
    r = np.arange(fy(r0), fy(r1)); e = np.array([find(on[i]) for i in r])
    t = np.polyfit(r, e, 1); return np.polyval(t, rows) + np.percentile(e-np.polyval(t, r), pct)
cols = np.arange(mask.shape[1])[None]
left = np.full(len(rows), np.median([on[i].argmax() for i in range(fy(420), fy(900))]) + 2.)
right = edge(lambda r: len(r)-1-r[::-1].argmax(), 150, 1650, 6)
mask = np.minimum(mask, np.clip((cols-left[:, None])*255, 0, 255))
mask = np.minimum(mask, np.clip((right[:, None]-cols)*255, 0, 255)).astype(np.uint8)

# mirror: the vented side moves to the right. mx() = where a photo x ends up now
im, mask = im[:, ::-1], mask[:, ::-1]
mx = lambda u: len(xs)-1-fx(u)

# tone: less white, and squeeze the bright side
v = im/255; g = v.mean(2, keepdims=True)
v = v * np.where(g > .6, (.6 + (g-.6)*.62)/np.maximum(g, .01), 1)
v = (g*np.where(g > .6, (.6 + (g-.6)*.62)/np.maximum(g, .01), 1))*.88 + v*.12     # 88% grey, a hint of the old plastic left
v = v * np.float32([.975, .965, .955])
# face us straight on: (1) one even grey, the tone the right side had. measure how the light fades
# along the plain top bezel and down the plain side bezel, then divide that fade out
lum = v.mean(2); tone_right = float(np.median(lum[fy(500):fy(1300), mx(480):mx(380)]))
def fade(line, a, b, sig=41):
    line = line.copy(); line[:a] = line[a]; line[b:] = line[b-1]          # ignore the rounded ends
    return cv2.GaussianBlur(line.reshape(1, -1).astype(np.float32), (0, 0), sig)[0]
across = fade(np.median(lum[fy(130):fy(270)], axis=0), mx(2320), mx(340))
down = fade(np.median(lum[:, mx(2310):mx(2210)], axis=1), fy(140), fy(1690))
light = across[None]*down[:, None]/down[fy(200)]
v = v*(tone_right/light)[..., None]
# (2) both sides the same: keep the clean half and mirror it, so no side edge shows
c = (mx(2118)+mx(572))//2
v, mask = [np.concatenate([q[:, :c], q[:, :c][:, ::-1]], axis=1) for q in (v, mask)]
im = v; W = v.shape[1]; GL = mx(2118)                                     # GL = where the glass starts on both sides
print('grey', round(tone_right*255))

grain = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, im.shape[:2]).astype(np.float32), (0, 0), .9)
im = np.clip(v*255 + grain[..., None]*7, 0, 255)      # the enlarging softened the plastic's grain
glass = (slice(fy(352), fy(1522)), slice(GL, W-GL)); im[glass] = 0

rgba = np.dstack([im[..., ::-1], mask]).astype(np.uint8)
pic = Image.fromarray(rgba)

# badge: pressed-in dark serif letters, squeezed like the 80s ones, with a rainbow sparkle
Z = 4; f = ImageFont.truetype(D+'ebg.ttf', 40*Z)
t = Image.new('L', (int(f.getlength('Wackintosh'))+20, 60*Z)); ImageDraw.Draw(t).text((4, 0), 'Wackintosh', font=f, fill=255)
t = t.crop(t.getbbox()); t = t.resize((int(t.width*.8/Z), t.height//Z), Image.LANCZOS)
def paste(col, mk, x, y): pic.paste(Image.new('RGBA', mk.size, col), (x, y), mk)

def pineapple(h, Z=8):
    """striped like the 80s logo, with a bite out of the right side"""
    w = int(h*.66); W, H = w*Z, h*Z
    shape = Image.new('L', (W, H)); d = ImageDraw.Draw(shape)
    cx, top = W*.47, H*.36                                    # the crown meets the body here
    for dx, tip, half in [(-.44, .17, .10), (.44, .17, .10), (-.27, .05, .11), (.27, .05, .11), (0, 0, .11)]:
        d.polygon([(cx+dx*W, tip*H), (cx+(dx*.35-half)*W, top-.025*H), (cx+(dx*.35+half)*W, top-.025*H)], fill=255)
    d.ellipse((cx-W*.39, top, cx+W*.39, H-1), fill=255)
    col = Image.new('RGB', (W, H), '#4f9e3c'); c = ImageDraw.Draw(col)
    body = H-top
    for n, k in enumerate(['#f2b92c', '#ea7a22', '#d6393c', '#8d3a92', '#2a8fcb']):
        c.rectangle((0, top+body*n/5, W, H), fill=k)
    hatch = Image.new('L', (W, H)); q = ImageDraw.Draw(hatch); step = W*.27
    for n in range(-8, 14):
        q.line((n*step, top, n*step+body, H), fill=95, width=int(Z*.9)); q.line((n*step, top, n*step-body, H), fill=95, width=int(Z*.9))
    q.rectangle((0, 0, W, top), fill=0)
    col = Image.composite(Image.new('RGB', (W, H), '#3a2418'), col, hatch)
    d.ellipse((cx+W*.19, top+body*.24, cx+W*.69, top+body*.24+W*.5), fill=0)      # the bite
    return col.resize((w, h), Image.LANCZOS), shape.resize((w, h), Image.LANCZOS)

PH = 58; pa, pm = pineapple(PH); mid = fy(1668)
px = mx(2118)+6; py = mid-PH//2-1
paste((255, 255, 255, 255), pm.point(lambda p: int(p*.5)), px+1, py+2); pic.paste(pa, (px, py), pm)
bx, by = px+pa.width+10, mid-t.height//2+4
paste((255, 255, 255, 255), t.point(lambda p: int(p*.5)), bx+1, by+2); paste((46, 46, 48, 255), t, bx, by)
ImageDraw.Draw(pic).rounded_rectangle((W-GL-8, mid+2, W-GL+10, mid+9), 2, fill=(110, 230, 120, 255))
pineapple(400, 3)[0].save(D+'pine.png'); pp = Image.new('RGB', (264, 400), '#b5b4b2'); A, B = pineapple(400, 3); pp.paste(A, (0, 0), B); pp.save(D+'pine.png')

bb = pic.getchannel('A').getbbox(); pic = pic.crop(bb)
pic.save('assets/mac/shell.webp', quality=88, method=5)
print('shell', pic.size, 'slices T R B L', fy(352)-bb[1], bb[2]-(W-GL), bb[3]-fy(1522), mx(2118)-bb[0])

# the swivel foot, recoloured to match
b = cv2.imread(D+'m4.jpg').astype(np.float32); u = 3240/692
box = [int(z*u) for z in (150, 550, 545, 644)]
f4 = b[box[1]:box[3], box[0]:box[2]]; k4 = cv2.imread(D+'m4mask.png', 0)[box[1]:box[3], box[0]:box[2]]
gr = f4.mean(2, keepdims=True)/255; ok = (k4 > 128)
tone = np.clip(gr/np.percentile(gr[ok], 85), 0, 1.08)
f4 = tone*np.float32([184, 183, 182])
o = np.dstack([np.clip(f4, 0, 255)[..., ::-1], cv2.GaussianBlur(cv2.erode(k4, np.ones((7, 7))), (0, 0), 3)]).astype(np.uint8)
st = Image.fromarray(o).resize((760, int(760*o.shape[0]/o.shape[1])), Image.LANCZOS); st.save('assets/mac/stand.webp', quality=86)
print('stand', st.size)
prev = Image.new('RGBA', (pic.width+40, pic.height+170), (12, 14, 60, 255)); prev.alpha_composite(st, (pic.width//2-300, pic.height-20)); prev.alpha_composite(pic, (20, 10)); prev.convert('RGB').save(D+'prev.jpg', quality=90)
