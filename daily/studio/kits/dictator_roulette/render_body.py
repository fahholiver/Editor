#!/usr/bin/env python3
"""Dictator Roulette body scenes (after the 9.3 s intro): one scene per narration line, hard cuts, header,
word-synced captions with red keywords, animated counters. Own flat art (Pillow), 1080x1920 @30 fps.

    python3 render_body.py <scenes.py> <voice_dir> <body_text> <out.mp4> [--hold 1.1]

<scenes.py> defines SCENES = [dict(bg=..., sub=..., red=[...], props=[(fn_name, kwargs), ...]), ...] — one per line
of <body_text>; <voice_dir> = voiceover.py output for <body_text> (words.json + narration.wav).
"""
import argparse, importlib.util, json, math, os, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_kit as K  # noqa: E402  (bean figures, CAST, colours)

W, H, FPS = 1080, 1920, 30
FONT = os.path.join(HERE, '..', '..', 'fonts', 'ArchivoBlack-Regular.ttf')
RED, GOLD, WHITE, INK = (232, 32, 40), (255, 190, 40), (255, 255, 255), (15, 12, 14)
_f = {}


def font(sz):
    if sz not in _f: _f[sz] = ImageFont.truetype(FONT, sz)
    return _f[sz]


def who(kind, rnd=None):
    rnd = rnd or random.Random(0)
    base = dict(skin=K.SKIN, hair='short', hc=(40, 30, 25), suit=(90, 90, 100), x='none')
    if kind == 'you': return K.YOU
    if kind == 'dad': return K.CAST[DICTATOR]
    if kind == 'soldier': return dict(base, hair='cap', hc=(60, 80, 60), suit=(70, 90, 70))
    if kind == 'police': return dict(base, hair='cap', hc=(40, 60, 120), suit=(45, 65, 125))
    if kind == 'doctor': return dict(base, suit=(240, 240, 240), hair='short', hc=(90, 70, 50), x='glasses')
    if kind == 'woman': return dict(base, hair='short', hc=rnd.choice([(60, 35, 20), (30, 25, 25), (120, 80, 40)]), suit=rnd.choice([(150, 70, 90), (90, 110, 150), (120, 100, 80)]))
    if kind == 'kid': return dict(base, hair='short', hc=rnd.choice([(60, 35, 20), (30, 25, 25)]), suit=(245, 245, 245), x='scarf')
    return dict(base, hc=rnd.choice([(60, 35, 20), (30, 25, 25), (150, 150, 150)]), suit=rnd.choice([(80, 85, 95), (100, 90, 75), (70, 80, 70), (110, 80, 70)]))


# ------------------------------------------------------------------ backgrounds
def grad(d, top, bot, y0=0, y1=H):
    for y in range(y0, y1, 4):
        u = (y - y0) / max(1, y1 - y0); c = tuple(int(top[i] + (bot[i] - top[i]) * u) for i in range(3))
        d.rectangle([0, y, W, y + 4], fill=c)


def blocks(d, rnd, lit=.5, y=1250):
    x = -40
    while x < W:
        bw, bh = rnd.randint(170, 260), rnd.randint(420, 760)
        d.rectangle([x, y - bh, x + bw, y], fill=(52, 58, 72), outline=(30, 34, 44), width=4)
        for wy in range(y - bh + 40, y - 40, 70):
            for wx in range(x + 22, x + bw - 40, 56):
                d.rectangle([wx, wy, wx + 30, wy + 38], fill=(255, 214, 110) if rnd.random() < lit else (28, 32, 44))
        x += bw + rnd.randint(6, 30)


def bg(d, kind, rnd):
    if kind in ('night', 'blackout', 'snow'):
        grad(d, (8, 14, 34), (30, 44, 78)); d.ellipse([800, 230, 920, 350], fill=(235, 235, 215))
        blocks(d, rnd, .0 if kind == 'blackout' else .45); d.rectangle([0, 1250, W, H], fill=(16, 18, 26))
        if kind == 'snow':
            for _ in range(160):
                x, y = rnd.randint(0, W), rnd.randint(0, H); d.ellipse([x, y, x + 7, y + 7], fill=(240, 240, 250))
    elif kind in ('interior', 'cold'):
        top, bot = ((70, 46, 32), (40, 26, 18)) if kind == 'interior' else ((46, 62, 86), (24, 32, 48))
        grad(d, top, bot, 0, 1330); d.rectangle([0, 1330, W, H], fill=(34, 22, 16) if kind == 'interior' else (22, 28, 40))
        d.rectangle([0, 1320, W, 1340], fill=(20, 14, 10))
        d.rectangle([110, 330, 330, 610], fill=(150, 110, 40)); d.rectangle([126, 346, 314, 594], fill=(60, 30, 30))
        K.bean(d, 220, 380, 120, K.CAST[DICTATOR], 1, body=False)
    elif kind == 'shop':
        grad(d, (78, 86, 74), (48, 54, 46), 0, 1330); d.rectangle([0, 1330, W, H], fill=(40, 40, 36))
        for y in (520, 760, 1000, 1240):
            d.rectangle([60, y, W - 60, y + 26], fill=(120, 95, 60)); d.rectangle([60, y + 26, W - 60, y + 36], fill=(70, 55, 35))
        for x, y in ((180, 464), (760, 944)):
            d.rectangle([x, y, x + 46, y + 56], fill=(180, 170, 140))
    elif kind == 'factory':
        grad(d, (64, 72, 84), (36, 40, 48), 0, 1330); d.rectangle([0, 1330, W, H], fill=(30, 32, 36))
        for x in (0, 360, 720):
            d.rectangle([x + 40, 200, x + 70, 1330], fill=(80, 88, 100))
        d.rectangle([0, 300, W, 330], fill=(84, 92, 104))
    elif kind == 'map':
        grad(d, (10, 16, 30), (20, 28, 48))
    elif kind == 'orange':
        grad(d, (240, 120, 40), (150, 30, 20))
        for a in range(0, 360, 15):
            r = math.radians(a); d.polygon([(W / 2, 900), (W / 2 + 2000 * math.cos(r), 900 + 2000 * math.sin(r)), (W / 2 + 2000 * math.cos(r + .12), 900 + 2000 * math.sin(r + .12))], fill=(255, 160, 60, 60))
    elif kind == 'red':
        grad(d, (110, 14, 20), (40, 4, 8))
    elif kind == 'road':
        grad(d, (240, 150, 90), (120, 70, 90), 0, 1100); d.rectangle([0, 1100, W, H], fill=(70, 90, 60))
        d.polygon([(470, 1100), (610, 1100), (980, H), (100, H)], fill=(60, 60, 64))
        for y in range(1160, H, 140): d.rectangle([532, y, 548, y + 60], fill=(240, 220, 120))
    elif kind == 'border':
        grad(d, (6, 10, 24), (18, 26, 46), 0, 1100); d.rectangle([0, 1100, W, H], fill=(14, 24, 40))
        for y in range(1130, H, 50): d.line([(rnd.randint(0, 300), y), (rnd.randint(700, W), y)], fill=(40, 70, 110), width=3)
    elif kind == 'dark':
        d.rectangle([0, 0, W, H], fill=(10, 8, 10)); d.polygon([(440, 0), (640, 0), (900, 1500), (180, 1500)], fill=(60, 50, 40, 120))
    elif kind == 'city':
        grad(d, (150, 170, 190), (200, 200, 190), 0, 1300); d.rectangle([0, 1300, W, H], fill=(110, 100, 90))


# ------------------------------------------------------------------ props
def figure(d, kind, x, y, w=220, seed=0, eyes='white', body=True):
    K.bean(d, x, y, w, who(kind, random.Random(seed)), 1, eyes=eyes, body=body)


def crowd(d, y, n=7, rows=3, w=120, kind='people', seed=1):
    rnd = random.Random(seed)
    for r in range(rows):
        for i in range(n):
            x = int((i + .5 + (r % 2) * .5) * W / n); figure(d, kind, x, y + r * 110, w, seed=rnd.randint(0, 999))


def label(d, text, x, y, size=44, fill=WHITE, bgc=(12, 10, 12), border=(200, 190, 190), center=True):
    f = font(size); tw = d.textlength(text, font=f)
    x0 = x - tw / 2 - 24 if center else x
    d.rounded_rectangle([x0, y, x0 + tw + 48, y + size + 30], 10, fill=bgc, outline=border, width=3)
    d.text((x0 + 24, y + 12), text, font=f, fill=fill)


def stamp(img, text, x, y, size=84, angle=-10, col=(210, 30, 36)):
    f = font(size); tmp = Image.new('RGBA', (int(len(text) * size * .9) + 80, size + 70)); dd = ImageDraw.Draw(tmp)
    tw = dd.textlength(text, font=f); dd.rounded_rectangle([6, 6, tw + 60, size + 60], 10, outline=col, width=10)
    dd.text((33, 22), text, font=f, fill=col); tmp = tmp.rotate(angle, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(tmp, (int(x - tmp.width / 2), int(y - tmp.height / 2)))


def document(img, d, title, x=540, y=520, w=640, h=820, stamp_txt=None):
    d.rectangle([x - w / 2, y, x + w / 2, y + h], fill=(236, 222, 190), outline=(90, 70, 50), width=5)
    f = font(56); tw = d.textlength(title, font=f); d.text((x - tw / 2, y + 50), title, font=f, fill=(150, 25, 25))
    for i, yy in enumerate(range(int(y) + 170, int(y + h) - 80, 56)):
        d.line([x - w / 2 + 60, yy, x + w / 2 - 60 - (i % 3) * 70, yy], fill=(80, 70, 60), width=10)
    if stamp_txt: stamp(img, stamp_txt, x + 60, y + h - 160)


def romania(d, x=540, y=760, s=820, fill=(214, 190, 150)):
    pts = [(.05, .45), (.15, .25), (.35, .12), (.55, .08), (.72, .05), (.85, .2), (.88, .45), (.97, .62), (.93, .8), (.75, .78), (.55, .88), (.35, .85), (.2, .75), (.1, .62)]
    d.polygon([(x - s / 2 + px * s, y - s * .35 + py * s * .7) for px, py in pts], fill=fill, outline=(60, 50, 40), width=6)
    d.ellipse([x - s * .02, y - s * .02, x + s * .06, y + s * .06], fill=RED)  # ~Bucharest


def thermo(d, x, y):
    d.rounded_rectangle([x - 40, y, x + 40, y + 520], 40, fill=(240, 240, 240), outline=INK, width=6)
    d.ellipse([x - 70, y + 470, x + 70, y + 610], fill=(70, 140, 230), outline=INK, width=6)


def tv(d, x, y, w=620, h=480):
    d.rounded_rectangle([x - w / 2, y, x + w / 2, y + h], 30, fill=(120, 80, 50), outline=INK, width=6)
    d.rounded_rectangle([x - w / 2 + 40, y + 40, x + w / 2 - 140, y + h - 40], 30, fill=(30, 40, 46))
    for k in range(2): d.ellipse([x + w / 2 - 110, y + 90 + k * 140, x + w / 2 - 40, y + 160 + k * 140], fill=(40, 30, 20))
    d.line([x - 80, y, x - 160, y - 140], fill=INK, width=6); d.line([x + 20, y, x + 100, y - 140], fill=INK, width=6)


def typewriter(d, x, y):
    d.rounded_rectangle([x - 300, y + 120, x + 300, y + 380], 40, fill=(40, 44, 48), outline=INK, width=6)
    d.rectangle([x - 180, y - 140, x + 180, y + 150], fill=(250, 250, 245), outline=(120, 120, 120), width=4)
    for r in range(3):
        for c in range(9): d.ellipse([x - 250 + c * 58 + r * 14, y + 200 + r * 54, x - 214 + c * 58 + r * 14, y + 236 + r * 54], fill=(220, 220, 210))
    d.rectangle([x - 320, y + 100, x + 320, y + 130], fill=(25, 25, 28))


def R(x0, y0, x1, y1): return [min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)]


def truck(d, x, y, flip=False):
    sx = -1 if flip else 1
    d.rectangle(R(x, y, x + sx * 260, y + 150), fill=(90, 110, 70), outline=INK, width=5)
    d.rectangle(R(x + sx * 260, y + 50, x + sx * 340, y + 150), fill=(120, 140, 90), outline=INK, width=5)
    for wx in (40, 220, 300): d.ellipse([x + sx * wx - 28, y + 130, x + sx * wx + 28, y + 186], fill=(20, 20, 20))
    label(d, 'EXPORT', x + sx * 130, y + 40, 30, fill=GOLD)


def palace(d, x, y, s=1.0):
    gw = 820 * s
    for i in range(5):
        lw = gw * (1 - i * .14); lh = 120 * s
        d.rectangle([x - lw / 2, y - (i + 1) * lh, x + lw / 2, y - i * lh], fill=(232, 214, 170), outline=(120, 100, 60), width=4)
        for c in range(int(lw // (50 * s))): d.rectangle([x - lw / 2 + 18 * s + c * 50 * s, y - (i + 1) * lh + 26 * s, x - lw / 2 + 36 * s + c * 50 * s, y - i * lh - 18 * s], fill=(150, 120, 70))


def houses(d, y, n=6, s=1.0, seed=2):
    rnd = random.Random(seed)
    for i in range(n):
        x = 60 + i * (W - 120) / n; w = 130 * s
        d.rectangle([x, y - 110 * s, x + w, y], fill=rnd.choice([(200, 150, 110), (180, 170, 150), (210, 190, 140)]), outline=INK, width=4)
        d.polygon([(x - 10, y - 110 * s), (x + w / 2, y - 190 * s), (x + w + 10, y - 110 * s)], fill=(150, 60, 50), outline=INK)


def bulldozer(d, x, y):
    d.rectangle([x - 200, y - 160, x + 120, y], fill=(240, 190, 40), outline=INK, width=6)
    d.rectangle([x - 120, y - 300, x + 40, y - 160], fill=(240, 190, 40), outline=INK, width=6)
    d.rectangle([x - 100, y - 280, x + 20, y - 190], fill=(150, 200, 230))
    d.polygon([(x + 120, y - 120), (x + 260, y - 200), (x + 280, y + 10), (x + 120, y)], fill=(90, 90, 90), outline=INK)
    d.rounded_rectangle([x - 230, y - 20, x + 150, y + 70], 40, fill=(30, 30, 30))


def calendar(d, x, y, top, big):
    d.rounded_rectangle([x - 280, y, x + 280, y + 520], 20, fill=(250, 248, 240), outline=INK, width=6)
    d.rounded_rectangle([x - 280, y, x + 280, y + 130], 20, fill=RED); f = font(58); tw = d.textlength(top, font=f)
    d.text((x - tw / 2, y + 30), top, font=f, fill=WHITE); f = font(220); tw = d.textlength(big, font=f); d.text((x - tw / 2, y + 170), big, font=f, fill=INK)


def balcony(d, x, y):
    d.rectangle([x - 360, y, x + 360, y + 60], fill=(220, 210, 190), outline=INK, width=5)
    for c in range(9): d.rectangle([x - 340 + c * 82, y + 60, x - 316 + c * 82, y + 200], fill=(220, 210, 190), outline=INK, width=3)
    d.rectangle([x - 380, y + 200, x + 380, y + 240], fill=(220, 210, 190), outline=INK, width=5)


def helicopter(d, x, y):
    d.ellipse([x - 220, y - 100, x + 120, y + 100], fill=(70, 80, 70), outline=INK, width=6)
    d.rectangle([x + 100, y - 20, x + 380, y + 10], fill=(70, 80, 70)); d.rectangle([x + 360, y - 70, x + 390, y + 40], fill=(70, 80, 70))
    d.line([x - 400, y - 140, x + 300, y - 140], fill=INK, width=12); d.rectangle([x - 60, y - 140, x - 30, y - 100], fill=INK)
    d.ellipse([x - 190, y - 70, x - 60, y + 30], fill=(150, 200, 230))
    d.line([x - 160, y + 100, x - 200, y + 150], fill=INK, width=8); d.line([x + 40, y + 100, x + 80, y + 150], fill=INK, width=8)
    d.line([x - 240, y + 150, x + 120, y + 150], fill=INK, width=10)


def cuffs(d, x, y):
    for dx in (-110, 110): d.ellipse([x + dx - 90, y - 90, x + dx + 90, y + 90], outline=(200, 200, 210), width=28)
    d.line([x - 30, y, x + 30, y], fill=(200, 200, 210), width=20)


def tower(d, x, y):
    d.polygon([(x - 90, y), (x + 90, y), (x + 50, y - 480), (x - 50, y - 480)], fill=(50, 50, 56), outline=INK)
    d.rectangle([x - 120, y - 600, x + 120, y - 480], fill=(64, 64, 70), outline=INK, width=5)
    d.polygon([(x - 140, y - 600), (x + 140, y - 600), (x, y - 680)], fill=(40, 40, 46))


def beam(img, x, y, ang=200, length=1300, width=.25):
    lay = Image.new('RGBA', (W, H)); dd = ImageDraw.Draw(lay); a = math.radians(ang)
    dd.polygon([(x, y), (x + length * math.cos(a - width), y + length * math.sin(a - width)), (x + length * math.cos(a + width), y + length * math.sin(a + width))], fill=(255, 250, 200, 90))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(6)))


def bubble(d, x, y, text, size=60):
    f = font(size); tw = d.textlength(text, font=f)
    d.rounded_rectangle([x - tw / 2 - 30, y, x + tw / 2 + 30, y + size + 40], 30, fill=WHITE, outline=INK, width=5)
    d.polygon([(x - 20, y + size + 36), (x + 20, y + size + 36), (x - 10, y + size + 80)], fill=WHITE)
    d.text((x - tw / 2, y + 16), text, font=f, fill=RED if text.isupper() else INK)


def folders(d, x, y):
    for i in range(7):
        d.rectangle([x - 300 + i * 6, y - i * 70, x + 300 + i * 6, y - i * 70 + 60], fill=(200, 170, 110) if i % 2 else (180, 150, 95), outline=(90, 70, 40), width=4)
    label(d, 'SECURITATE FILES', x, y + 90, 40, fill=GOLD)


def suitcase(d, x, y):
    d.rounded_rectangle([x - 90, y - 110, x + 90, y + 20], 16, fill=(130, 80, 40), outline=INK, width=5)
    d.rounded_rectangle([x - 34, y - 150, x + 34, y - 106], 10, outline=INK, width=8)


def sign(d, x, y, text):
    d.rectangle([x - 10, y, x + 10, y + 420], fill=(90, 70, 50))
    label(d, text, x, y - 20, 40, fill=INK, bgc=(240, 236, 220), border=INK)


def orphanage(d, x, y):
    d.rectangle([x - 380, y - 520, x + 380, y], fill=(170, 170, 160), outline=INK, width=6)
    for r in range(3):
        for c in range(6): d.rectangle([x - 340 + c * 120, y - 480 + r * 150, x - 270 + c * 120, y - 380 + r * 150], fill=(60, 70, 90))
    for c in range(-6, 7): d.rectangle([x + c * 80, y - 30, x + c * 80 + 14, y + 140], fill=(40, 40, 40))
    d.rectangle([0, y + 20, W, y + 34], fill=(40, 40, 40)); label(d, "CHILDREN'S HOME", x, y - 600, 40, fill=GOLD)


def babies(d, x, y, n=4):
    for i in range(n):
        bx = x + (i - (n - 1) / 2) * 170; d.ellipse([bx - 60, y - 60, bx + 60, y + 60], fill=K.SKIN, outline=INK, width=5)
        for sx in (-1, 1): d.ellipse([bx + sx * 22 - 10, y - 10, bx + sx * 22 + 10, y + 10], fill=INK)


def portrait_frame(img, d, x, y, cracked=False):
    d.rectangle([x - 230, y, x + 230, y + 560], fill=(160, 120, 40), outline=INK, width=6)
    d.rectangle([x - 200, y + 30, x + 200, y + 530], fill=(60, 30, 30))
    K.bean(d, x, y + 80, 300, K.CAST[DICTATOR], 1)
    if cracked:
        for a, b in (((x - 150, y + 60), (x + 10, y + 300)), ((x + 10, y + 300), (x + 160, y + 480)), ((x + 10, y + 300), (x - 120, y + 500))):
            d.line([a, b], fill=WHITE, width=8)


def wall(d):
    d.rectangle([0, 700, W, 1340], fill=(120, 110, 100)); [d.line([0, y, W, y], fill=(90, 80, 70), width=4) for y in range(700, 1340, 70)]


PROPS = dict(figure=figure, crowd=crowd, label=label, thermo=thermo, tv=tv, typewriter=typewriter, truck=truck,
             palace=palace, houses=houses, bulldozer=bulldozer, calendar=calendar, balcony=balcony, helicopter=helicopter,
             cuffs=cuffs, tower=tower, bubble=bubble, folders=folders, suitcase=suitcase, sign=sign, orphanage=orphanage,
             babies=babies, romania=romania, wall=wall)
NEEDS_IMG = dict(stamp=stamp, document=document, beam=beam, portrait_frame=portrait_frame)


def draw_scene(sc, rnd):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 255)); d = ImageDraw.Draw(img, 'RGBA')
    bg(d, sc['bg'], rnd)
    for name, kw in sc.get('props', []):
        if name in NEEDS_IMG: NEEDS_IMG[name](img, d, **kw) if name in ('document', 'portrait_frame') else NEEDS_IMG[name](img, **kw)
        else: PROPS[name](d, **kw)
    vg = K.Image.open(os.path.join(HERE, 'assets', 'vignette.png')).convert('RGBA'); img.alpha_composite(vg)
    return img


def header(img, sub):
    d = ImageDraw.Draw(img, 'RGBA'); label(d, 'DICTATOR ROULETTE · %s' % NAME, W / 2, 56, 30)
    if sub: label(d, sub, W / 2, 130, 24, fill=GOLD, bgc=(12, 10, 12, 200), border=(120, 100, 60))


def counter(img, c, u):
    d = ImageDraw.Draw(img, 'RGBA'); x, y = c.get('x', 540), c.get('y', 1180)
    d.rounded_rectangle([x - 330, y, x + 330, y + 210], 16, fill=(14, 10, 10, 240), outline=GOLD, width=5)
    f = font(30); t = c['label']; d.text((x - d.textlength(t, font=f) / 2, y + 22), t, font=f, fill=GOLD)
    v = c['to']
    if isinstance(v, (int, float)):
        val = int(v * (1 - (1 - min(1, u / .8)) ** 3)); s = '{:,}'.format(val) + c.get('suffix', '')
    else:
        s = v
    sz = 96
    while d.textlength(s, font=font(sz)) > 600: sz -= 4
    f = font(sz); d.text((x - d.textlength(s, font=f) / 2, y + 70 + (96 - sz) // 2), s, font=f, fill=WHITE)


def caption(img, words, t, red):
    """chunks of <= 3 words, the chunk being spoken; keyword red; whole chunk pops in (scaled layer)"""
    chunks = [words[i:i + 3] for i in range(0, len(words), 3)]
    cur = None
    for ch in chunks:
        if t >= ch[0][1] - .05: cur = ch
    if not cur: return
    toks = [w[0].upper() for w in cur]
    size = 92; f = font(size); gap = int(size * .38)
    meas = ImageDraw.Draw(Image.new('RGBA', (8, 8)))
    widths = [meas.textlength(tk, font=f) for tk in toks]; total = sum(widths) + gap * (len(toks) - 1)
    lay = Image.new('RGBA', (int(total) + 40, size + 60)); d = ImageDraw.Draw(lay); x = 20
    for tk, wd in zip(toks, widths):
        key = tk.strip('.,?!:;').lower() in red or any(r in tk.lower() for r in red if len(r) > 3)
        d.text((x, 20), tk, font=f, fill=RED if key else WHITE, stroke_width=7, stroke_fill=(10, 0, 0)); x += wd + gap
    sc = min(1.0, 1000 / lay.width) * (1 + .15 * max(0, 1 - (t - cur[0][1]) / .1))
    if abs(sc - 1) > .01: lay = lay.resize((int(lay.width * sc), int(lay.height * sc)), Image.LANCZOS)
    img.alpha_composite(lay, (int(W / 2 - lay.width / 2), int(1520 - lay.height / 2)))


def main():
    global DICTATOR, NAME
    ap = argparse.ArgumentParser(); ap.add_argument('scenes'); ap.add_argument('voice_dir'); ap.add_argument('text'); ap.add_argument('out')
    ap.add_argument('--hold', type=float, default=1.1); a = ap.parse_args()
    spec = importlib.util.spec_from_file_location('scenes', a.scenes); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    DICTATOR, NAME, SC = m.DICTATOR, m.NAME, m.SCENES
    words = json.load(open(os.path.join(a.voice_dir, 'words.json')))
    lines = [ln for ln in open(a.text, encoding='utf-8').read().strip().split('\n') if ln.strip()]
    assert len(lines) == len(SC), '%d lines vs %d scenes' % (len(lines), len(SC))
    per, i = [], 0
    for ln in lines:
        n = len(ln.split()); per.append(words[i:i + n]); i += n
    vdur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(a.voice_dir, 'narration.wav')]))
    starts = [0.0] + [p[0][1] - .12 for p in per[1:]]
    ends = starts[1:] + [vdur + a.hold]
    total = ends[-1]; nfr = int(round(total * FPS))
    proc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                             '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', a.out], stdin=subprocess.PIPE)
    cache = {}
    for fi in range(nfr):
        t = fi / FPS; k = max(j for j in range(len(starts)) if starts[j] <= t + 1e-6); sc = SC[k]
        if k not in cache:
            cache.clear(); cache[k] = draw_scene(sc, random.Random(k))
        u = max(0.0, t - starts[k]); dur = ends[k] - starts[k]
        z = 1.07 - .07 * min(1, u / .18) ** .5 + .035 * (u / dur)          # punch-in, then slow push
        base = cache[k]
        if abs(z - 1) > .002:
            zw, zh = int(W * z), int(H * z); im = base.resize((zw, zh), Image.BILINEAR).crop(((zw - W) // 2, (zh - H) // 2, (zw - W) // 2 + W, (zh - H) // 2 + H))
        else:
            im = base.copy()
        if 'counter' in sc: counter(im, sc['counter'], u)
        header(im, sc.get('sub'))
        caption(im, per[k], t, [r.lower() for r in sc.get('red', [])])
        proc.stdin.write(im.convert('RGB').tobytes())
    proc.stdin.close(); proc.wait(); print('ok', a.out, '%.2f s' % total, len(SC), 'scenes')


if __name__ == '__main__':
    main()
