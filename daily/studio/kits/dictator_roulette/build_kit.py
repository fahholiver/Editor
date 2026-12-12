#!/usr/bin/env python3
"""Dictator Roulette image kit (own art, inspired by the *technique* of the owner's reference videos).

    python3 build_kit.py [out_dir]      # default: ./assets  (1080x1920 canvas, PNG with alpha where it overlays)

Draws everything with Pillow at 2x and downsamples (clean edges). Font: ../../fonts/ArchivoBlack-Regular.ttf (OFL).
Layers for the 9 s intro are in intro_timeline.json (frame-accurate, see daily/viral/dictator_roulette_first5s.md).
"""
import json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '..', '..', 'fonts', 'ArchivoBlack-Regular.ttf')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'assets')
W, H = 1080, 1920
RED, DRED, WHITE, GOLD = (232, 32, 40), (90, 8, 14), (255, 255, 255), (255, 190, 40)
SKIN, SKIN2 = (240, 190, 140), (150, 100, 70)

# slug: name lines, country, skin, hair, outfit colour, extras
CAST = {   # x = '+'-joined features: mustache thinstache glasses shades mole tie pockets epaulettes medals scarf
    'kim':       dict(n=('KIM', 'JONG-UN'), c='NORTH KOREA', skin=SKIN, hair='flat', hc=(25, 22, 22), suit=(28, 28, 32), x='pockets'),
    'mao':       dict(n=('MAO', 'ZEDONG'), c='CHINA', skin=SKIN, hair='receding', hc=(25, 25, 25), suit=(120, 126, 112), x='mole+pockets'),
    'stalin':    dict(n=('JOSEPH', 'STALIN'), c='THE SOVIET UNION', skin=SKIN, hair='swept', hc=(45, 40, 36), suit=(160, 148, 112), x='mustache+pockets'),
    'ceausescu': dict(n=('NICOLAE', 'CEAUȘESCU'), c='ROMANIA', skin=SKIN, hair='wavy', hc=(165, 165, 170), suit=(38, 42, 58), x='tie'),
    'saddam':    dict(n=('SADDAM', 'HUSSEIN'), c='IRAQ', skin=(214, 168, 124), hair='beret', hc=(30, 30, 30), suit=(92, 100, 70), x='mustache+epaulettes'),
    'pinochet':  dict(n=('AUGUSTO', 'PINOCHET'), c='CHILE', skin=SKIN, hair='peakcap', hc=(96, 104, 116), suit=(96, 104, 116), x='shades+thinstache+epaulettes+medals'),
    'mobutu':    dict(n=('MOBUTU', 'SESE SEKO'), c='ZAIRE', skin=(120, 80, 55), hair='leopard', hc=(170, 130, 50), suit=(80, 84, 90), x='glasses+pockets'),
    'trujillo':  dict(n=('RAFAEL', 'TRUJILLO'), c='DOMINICAN REPUBLIC', skin=(200, 150, 110), hair='peakcap', hc=(240, 240, 240), suit=(235, 235, 235), x='thinstache+epaulettes+medals'),
    'newin':     dict(n=('NE', 'WIN'), c='BURMA', skin=(222, 180, 130), hair='bald', hc=(0, 0, 0), suit=(240, 238, 230), x='glasses'),
    'franco':    dict(n=('FRANCISCO', 'FRANCO'), c='SPAIN', skin=SKIN, hair='balding', hc=(40, 35, 30), suit=(130, 118, 86), x='thinstache+epaulettes+pockets'),
}
YOU = dict(skin=SKIN, hair='short', hc=(40, 30, 25), suit=(245, 245, 245), x='scarf')   # the viewer: white shirt, red scarf


def font(sz): return ImageFont.truetype(FONT, sz)
def save(im, name):
    os.makedirs(OUT, exist_ok=True); im.save(os.path.join(OUT, name))
def canvas(w, h, bg=(0, 0, 0, 0), s=2): return Image.new('RGBA', (w * s, h * s), bg)
def down(im, s=2): return im.resize((im.width // s, im.height // s), Image.LANCZOS)
def text_w(d, t, f): return d.textlength(t, font=f)


def bean(d, cx, top, w, who, s=2, eyes='white', grin=False, body=True, h_scale=1.0):
    """flat bean-head figure: big round head, round eyes, NO mouth (unless grin), little hands. cx/top in 1x px."""
    cx, top, w = cx * s, top * s, w * s
    hh = int(w * 0.95 * h_scale)
    skin, hair, hc, suit = who['skin'], who['hair'], who['hc'], who['suit']
    X = set(who.get('x', '').split('+'))
    if body:
        O, ow = (15, 12, 14), s * 2
        bw, bh = int(w * 0.70), int(w * 0.78)                     # torso
        ty = top + hh - w * .06
        pants = who.get('pants') or tuple(max(0, int(c * .55)) for c in suit)
        lw, ll = w * .2, w * .5                                    # legs: width, length
        for sx in (-1, 1):
            lx = cx + sx * bw * .22
            d.rounded_rectangle([lx - lw / 2, ty + bh - w * .1, lx + lw / 2, ty + bh + ll], int(lw * .4), fill=pants, outline=O, width=ow)
            d.rounded_rectangle([lx - lw * .7 + sx * lw * .25, ty + bh + ll - w * .06, lx + lw * .7 + sx * lw * .25, ty + bh + ll + w * .07], int(w * .06), fill=(28, 24, 26), outline=O, width=ow)
        aw, al = w * .17, w * .62                                  # arms hang slightly out, sleeve + hand
        for sx in (-1, 1):
            ax0, ay0 = cx + sx * bw * .48, ty + w * .1
            ax1, ay1 = ax0 + sx * w * .14, ay0 + al
            steps = 12
            for i in range(steps + 1):
                u = i / steps; x = ax0 + (ax1 - ax0) * u; y = ay0 + (ay1 - ay0) * u
                d.ellipse([x - aw / 2 - ow, y - aw / 2 - ow, x + aw / 2 + ow, y + aw / 2 + ow], fill=O)
            for i in range(steps + 1):
                u = i / steps; x = ax0 + (ax1 - ax0) * u; y = ay0 + (ay1 - ay0) * u
                d.ellipse([x - aw / 2, y - aw / 2, x + aw / 2, y + aw / 2], fill=suit)
            d.ellipse([ax1 - w * .1, ay1 - w * .04, ax1 + w * .1, ay1 + w * .16], fill=skin, outline=O, width=ow)
        d.rounded_rectangle([cx - bw // 2, ty, cx + bw // 2, ty + bh], int(w * .14), fill=suit, outline=O, width=ow)
        d.rectangle([cx - bw // 2 + ow, ty + bh * .82, cx + bw // 2 - ow, ty + bh * .9], fill=tuple(max(0, int(c * .6)) for c in suit))   # belt
        if 'scarf' in X:
            d.polygon([(cx - bw * .26, ty + w * .02), (cx + bw * .26, ty + w * .02), (cx, ty + w * .36)], fill=RED, outline=O)
        elif 'tie' not in X:
            d.polygon([(cx - bw * .18, ty + w * .01), (cx + bw * .18, ty + w * .01), (cx, ty + w * .2)], fill=tuple(min(255, int(c * 1.3) + 20) for c in suit))   # collar
        for i in range(3):
            d.ellipse([cx - w * .025, ty + w * (.28 + i * .15), cx + w * .025, ty + w * (.33 + i * .15)], fill=O)
        if 'tie' in X:
            d.polygon([(cx - bw * .2, ty + w * .01), (cx + bw * .2, ty + w * .01), (cx, ty + w * .26)], fill=(245, 245, 245))
            d.polygon([(cx - w * .04, ty + w * .04), (cx + w * .04, ty + w * .04), (cx + w * .05, ty + w * .4), (cx, ty + w * .46), (cx - w * .05, ty + w * .4)], fill=(150, 25, 30), outline=O)
        if 'pockets' in X:
            for sx in (-1, 1):
                for py in (.22, .5):
                    d.rectangle([cx + sx * bw * .28 - w * .08, ty + w * py, cx + sx * bw * .28 + w * .08, ty + w * (py + .12)], outline=O, width=s)
        if 'epaulettes' in X:
            for sx in (-1, 1):
                d.rounded_rectangle([cx + sx * bw * .5 - w * .12, ty - w * .01, cx + sx * bw * .5 + w * .12, ty + w * .06], int(w * .03), fill=(230, 190, 60), outline=O, width=s)
        if 'medals' in X:
            for i in range(3):
                d.rectangle([cx - bw * .38 + i * w * .11, ty + w * .25, cx - bw * .38 + i * w * .11 + w * .08, ty + w * .33], fill=(220, 60, 60) if i % 2 else (60, 90, 200))
    head = [cx - w // 2, top, cx + w // 2, top + hh]
    d.ellipse(head, fill=skin, outline=(15, 12, 14), width=s * 2)
    for sx in (-1, 1):  # ears
        d.ellipse([cx + sx * w * .5 - w * .07, top + hh * .45, cx + sx * w * .5 + w * .07, top + hh * .62], fill=skin, outline=(15, 12, 14), width=s * 2)
    O = (15, 12, 14)
    if hair == 'flat':          # tall flat-top, shaved sides
        d.chord([cx - w * .5, top, cx + w * .5, top + hh * .9], 200, 340, fill=(120, 105, 95))
        d.rounded_rectangle([cx - w * .34, top - hh * .2, cx + w * .34, top + hh * .2], int(w * .06), fill=hc)
    elif hair == 'receding':    # high forehead, hair pushed back on the sides
        d.chord([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 180, 215, fill=hc)
        d.chord([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 325, 360, fill=hc)
        d.arc([cx - w * .46, top - hh * .02, cx + w * .46, top + hh * .6], 200, 340, fill=hc, width=int(w * .07))
    elif hair == 'swept':       # thick swept-back hair
        d.pieslice([cx - w * .52, top - hh * .1, cx + w * .52, top + hh * .9], 180, 360, fill=hc)
        for i in range(4): d.arc([cx - w * (.4 - i * .05), top - hh * .02 + i * 6, cx + w * (.45 - i * .05), top + hh * .5], 200, 330, fill=tuple(min(255, c + 35) for c in hc), width=s * 2)
    elif hair == 'wavy':
        d.pieslice([cx - w * .5, top - hh * .03, cx + w * .5, top + hh * .95], 180, 360, fill=hc)
        for i in range(5): d.ellipse([cx - w * .45 + i * w * .2, top - hh * .08, cx - w * .3 + i * w * .2, top + hh * .1], fill=hc)
    elif hair == 'short':
        d.pieslice([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 180, 360, fill=hc)
    elif hair == 'balding':
        d.chord([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 175, 225, fill=hc)
        d.chord([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 315, 365, fill=hc)
    elif hair == 'peakcap':     # military peaked cap with badge
        d.chord([cx - w * .56, top - hh * .25, cx + w * .56, top + hh * .5], 180, 360, fill=hc, outline=O, width=s * 2)
        d.rectangle([cx - w * .5, top + hh * .1, cx + w * .5, top + hh * .25], fill=tuple(int(c * .6) for c in hc), outline=O, width=s * 2)
        d.chord([cx - w * .45, top + hh * .14, cx + w * .45, top + hh * .4], 0, 180, fill=(20, 20, 22))
        d.ellipse([cx - w * .06, top - hh * .02, cx + w * .06, top + hh * .1], fill=(230, 190, 60), outline=O, width=s)
    elif hair == 'beret':
        d.pieslice([cx - w * .5, top - hh * .02, cx + w * .5, top + hh * .95], 180, 360, fill=(20, 20, 20))
        d.ellipse([cx - w * .55, top - hh * .2, cx + w * .45, top + hh * .2], fill=hc, outline=O, width=s * 2)
        d.ellipse([cx - w * .3, top - hh * .05, cx - w * .18, top + hh * .07], fill=(220, 180, 60))
    elif hair == 'leopard':     # leopard-skin toque
        d.rounded_rectangle([cx - w * .42, top - hh * .32, cx + w * .42, top + hh * .2], int(w * .1), fill=(215, 170, 80), outline=O, width=s * 2)
        import random as _r; rr = _r.Random(5)
        for _ in range(16):
            px, py = rr.uniform(-.36, .32), rr.uniform(-.28, .12)
            d.ellipse([cx + w * px, top + hh * py, cx + w * (px + .07), top + hh * (py + .07)], fill=(60, 35, 15))
    ey = top + hh * .46
    ey = top + hh * .46
    for sx in (-1, 1):
        ex, er = cx + sx * w * .2, w * .13
        if eyes == 'red':
            for k, a in ((1.55, 55),):  # glow
                d.ellipse([ex - er * k, ey - er * k, ex + er * k, ey + er * k], fill=(255, 30, 30, a))
            d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=WHITE, outline=(20, 0, 0), width=s * 2)
            d.ellipse([ex - er * .72, ey - er * .72, ex + er * .72, ey + er * .72], outline=RED, width=int(er * .28))
            d.ellipse([ex - er * .3, ey - er * .3, ex + er * .3, ey + er * .3], fill=(120, 0, 0))
        else:
            d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=WHITE, outline=(15, 12, 14), width=s * 2)
            d.ellipse([ex - er * .35, ey - er * .35, ex + er * .35, ey + er * .35], fill=(20, 18, 20))
        d.line([ex - er * 1.3, ey - er * (1.5 if eyes == 'red' else 1.35), ex + er * 1.1 * -sx * -1 + (-er * 0 if eyes != 'red' else er * 0), ey - er * (1.1 if eyes == 'red' else 1.6)], fill=(20, 15, 15), width=int(er * .5)) if False else None
        d.line([ex - sx * er * 1.3, ey - er * 1.6, ex + sx * er * 1.0, ey - er * (1.15 if eyes == 'red' else 1.7)], fill=(20, 15, 15), width=int(er * .45))
    d.arc([cx - w * .05, top + hh * .5, cx + w * .05, top + hh * .62], 20, 160, fill=O, width=s * 2)          # nose
    if 'mustache' in X:         # thick moustache under the nose
        d.chord([cx - w * .2, top + hh * .58, cx + w * .2, top + hh * .74], 180, 360, fill=hc if hc != (0, 0, 0) else (25, 20, 20))
        d.rounded_rectangle([cx - w * .21, top + hh * .63, cx + w * .21, top + hh * .7], int(w * .03), fill=hc if hc != (0, 0, 0) else (25, 20, 20))
    if 'thinstache' in X:
        d.rounded_rectangle([cx - w * .1, top + hh * .63, cx + w * .1, top + hh * .66], int(w * .01), fill=(30, 25, 22))
    if 'glasses' in X:
        for sx in (-1, 1):
            d.ellipse([cx + sx * w * .2 - w * .17, ey - w * .17, cx + sx * w * .2 + w * .17, ey + w * .17], outline=(20, 20, 20), width=s * 3)
        d.line([cx - w * .03, ey, cx + w * .03, ey], fill=(20, 20, 20), width=s * 3)
    if 'shades' in X:
        for sx in (-1, 1):
            d.ellipse([cx + sx * w * .2 - w * .18, ey - w * .13, cx + sx * w * .2 + w * .18, ey + w * .13], fill=(8, 8, 10))
        d.line([cx - w * .05, ey - w * .04, cx + w * .05, ey - w * .04], fill=(8, 8, 10), width=s * 3)
    if grin:
        my = top + hh * .68
        d.chord([cx - w * .26, my - w * .12, cx + w * .26, my + w * .2], 0, 180, fill=(40, 0, 0), outline=(15, 0, 0), width=s * 2)
        d.rectangle([cx - w * .22, my, cx + w * .22, my + w * .045], fill=WHITE)
        for i in range(-3, 4):
            d.line([cx + i * w * .062, my, cx + i * w * .062, my + w * .045], fill=(40, 0, 0), width=s)
    if 'mole' in X:
        d.ellipse([cx + w * .17, top + hh * .66, cx + w * .21, top + hh * .70], fill=(60, 30, 20))


def stage_bg():
    s = 1
    im = Image.new('RGB', (W, H), (10, 4, 6))
    d = ImageDraw.Draw(im, 'RGBA')
    for i, x in enumerate((90, 330, 560, 800, 1000)):      # crossing red spot beams from the top
        for sgn in (-1, 1):
            d.polygon([(x, -20), (x + 60, -20), (x + 60 + sgn * 300, 760), (x + sgn * 300 - 60, 760)], fill=(200, 20, 30, 34))
    for y in range(900, H, 38):                            # floor grid
        d.line([(0, y), (W, y)], fill=(160, 20, 30, 40), width=2)
    for x in range(-600, W + 600, 120):
        d.line([(W / 2 + (x - W / 2) * .25, 900), (x, H)], fill=(160, 20, 30, 40), width=2)
    g = Image.new('L', (W, H), 0)
    ImageDraw.Draw(g).ellipse([-300, 200, W + 300, 1500], fill=110)
    glow = Image.new('RGB', (W, H), (150, 10, 20))
    im = Image.composite(glow, im, g.filter(ImageFilter.GaussianBlur(220)))
    save(im, 'bg_stage.png')
    vg = Image.new('L', (W, H), 0)
    ImageDraw.Draw(vg).ellipse([-250, -150, W + 250, H + 150], fill=255)
    vg = ImageChops.invert(vg.filter(ImageFilter.GaussianBlur(250)))
    v = Image.new('RGBA', (W, H), (0, 0, 0, 0)); v.putalpha(vg.point(lambda p: int(p * .85))); save(v, 'vignette.png')
    save(Image.new('RGBA', (W, H), (255, 30, 30, 140)), 'red_flash.png')


def title():
    s = 2
    f = font(84 * s); im = canvas(980, 160); d = ImageDraw.Draw(im)
    a, b = 'Dictator ', 'ROULETTE'
    wa, wb = text_w(d, a, f), text_w(d, b, f); x0 = (980 * s - wa - wb) / 2
    d.text((x0, 20 * s), a, font=f, fill=WHITE); d.text((x0 + wa, 20 * s), b, font=f, fill=RED)
    glow = im.filter(ImageFilter.GaussianBlur(18)); glow = ImageChops.multiply(glow, Image.new('RGBA', glow.size, (255, 60, 60, 255)))
    out = Image.alpha_composite(glow, im); save(down(out), 'title.png')


def pointer():
    im = Image.new('RGBA', (60, 760), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.line([30, 40, 30, 760], fill=GOLD, width=6); d.polygon([(8, 0), (52, 0), (30, 40)], fill=GOLD)
    save(im.filter(ImageFilter.GaussianBlur(.6)), 'pointer.png')


def booth_and_plates():
    s = 2; bw, bh = 340, 560
    im = canvas(bw, bh); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 60 * s, bw * s - 1, bh * s - 1], 8 * s, fill=(14, 8, 10, 235), outline=(110, 20, 28), width=3 * s)
    d.ellipse([bw * s * .5 - 14 * s, 14 * s, bw * s * .5 + 14 * s, 40 * s], fill=RED)           # red lamp over the booth
    d.ellipse([60 * s, (bh - 70) * s, (bw - 60) * s, (bh - 30) * s], outline=RED, width=3 * s)   # floor ring
    save(down(im), 'booth.png')
    for k, w in CAST.items():
        t = canvas(bw, 70); d = ImageDraw.Draw(t); f = font(26 * s); txt = ' '.join(w['n'])
        tw = text_w(d, txt, f) + 36 * s
        x = (bw * s - tw) / 2
        d.rounded_rectangle([x, 8 * s, x + tw, 54 * s], 6 * s, fill=(10, 8, 8, 255), outline=(200, 190, 190), width=2 * s)
        d.text((x + 18 * s, 16 * s), txt, font=f, fill=WHITE); save(down(t), 'plate_%s.png' % k)
        c = canvas(bw, bh); d = ImageDraw.Draw(c); bean(d, bw / 2, 150, 150, w, 2); save(down(c), 'reel_%s.png' % k)


def pills():
    s = 2
    for i in range(10):
        im = canvas(840, 110); d = ImageDraw.Draw(im)
        d.rounded_rectangle([0, 0, 840 * s - 1, 110 * s - 1], 16 * s, fill=(18, 8, 10, 235), outline=(90, 16, 22), width=2 * s)
        f = font(28 * s); t = 'WHO RUNS YOUR LIFE?'; d.text(((840 * s - text_w(d, t, f)) / 2, 18 * s), t, font=f, fill=(215, 205, 205))
        for j in range(10):
            x = (840 - 10 * 30) / 2 * s + j * 30 * s + 15 * s
            d.ellipse([x - 7 * s, 74 * s, x + 7 * s, 88 * s], fill=RED if j == i else (70, 40, 44))
        save(down(im), 'pill_%d.png' % i)


def reticle():
    s = 2; n = 760; im = canvas(n, n); d = ImageDraw.Draw(im); c = n * s / 2
    d.ellipse([c - 340 * s, c - 340 * s, c + 340 * s, c + 340 * s], outline=WHITE, width=8 * s)
    d.ellipse([c - 290 * s, c - 290 * s, c + 290 * s, c + 290 * s], outline=(255, 60, 60, 180), width=3 * s)
    for a in range(0, 360, 45):                         # 8 red ticks cutting the ring
        r = math.radians(a + 22.5)
        d.line([c + 200 * s * math.cos(r), c + 200 * s * math.sin(r), c + 360 * s * math.cos(r), c + 360 * s * math.sin(r)], fill=RED, width=10 * s)
    save(down(im), 'reticle.png')


def portraits_and_names():
    s = 2
    for k, w in CAST.items():
        im = canvas(1080, 1000); d = ImageDraw.Draw(im, 'RGBA'); bean(d, 540, 40, 640, w, 2, eyes='red', grin=True)
        im = im.filter(ImageFilter.GaussianBlur(0)); save(down(im), 'portrait_%s.png' % k)
        im = canvas(1080, 330); d = ImageDraw.Draw(im); f = font(150 * s); f2 = font(40 * s)
        l1, l2 = w['n']
        while text_w(d, l2, f) > 980 * s: f = font(int(f.size * .92))
        for i, (t, col) in enumerate(((l1, WHITE), (l2, RED))):
            ff = f if i else font(int(f.size)); d.text(((1080 * s - text_w(d, t, ff)) / 2, i * 120 * s), t, font=ff, fill=col, stroke_width=3 * s, stroke_fill=(30, 0, 0))
        t1, t2 = 'FROM ', w['c']; tw = text_w(d, t1, f2) + text_w(d, t2, f2)
        x = (1080 * s - tw) / 2; d.text((x, 258 * s), t1, font=f2, fill=WHITE); d.text((x + text_w(d, t1, f2), 258 * s), t2, font=f2, fill=RED)
        save(down(im), 'name_%s.png' % k)


def glitch():
    rnd = random.Random(7)
    for i in range(4):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        for _ in range(14):
            y = rnd.randint(0, H - 60); h = rnd.randint(12, 90)
            d.rectangle([0, y, W, y + h], fill=(rnd.choice([255, 220, 255]), rnd.randint(20, 120), rnd.randint(30, 120), rnd.randint(70, 170)))
        save(im, 'glitch_%02d.png' % i)


def scene_kit():
    s = 2
    for k, w in CAST.items():                                                             # every dictator, full body
        for ev in ('white', 'red'):
            im = canvas(420, 760); d = ImageDraw.Draw(im, 'RGBA'); bean(d, 210, 90, 240, w, 2, eyes=ev, grin=(ev == 'red'))
            save(down(im), 'char_%s%s.png' % (k, '' if ev == 'white' else '_red'))
    for nm, who, eyes in (('you', YOU, 'white'), ('soldier', dict(skin=SKIN, hair='cap', hc=(60, 80, 60), suit=(70, 90, 70), x='none'), 'white'),
                          ('dad_ceausescu', CAST['ceausescu'], 'white'), ('dad_kim', CAST['kim'], 'white')):
        im = canvas(420, 760); d = ImageDraw.Draw(im); bean(d, 210, 60, 260, who, 2); save(down(im), 'char_%s.png' % nm)
    im = canvas(1000, 70); d = ImageDraw.Draw(im); f = font(26 * s)                       # header pill (series · name · place/time)
    t = 'DICTATOR ROULETTE · NAME'; tw = text_w(d, t, f) + 40 * s
    d.rounded_rectangle([(1000 * s - tw) / 2, 6 * s, (1000 * s + tw) / 2, 58 * s], 8 * s, fill=(12, 10, 12, 225), outline=(200, 190, 190), width=2 * s)
    d.text(((1000 * s - tw) / 2 + 20 * s, 14 * s), t, font=f, fill=WHITE); save(down(im), 'header_template.png')
    im = canvas(520, 170); d = ImageDraw.Draw(im)                                          # counter box
    d.rounded_rectangle([0, 0, 520 * s - 1, 170 * s - 1], 12 * s, fill=(14, 10, 10, 240), outline=GOLD, width=4 * s)
    f = font(70 * s); t = '120,000'; d.text(((520 * s - text_w(d, t, f)) / 2, 50 * s), t, font=f, fill=WHITE); save(down(im), 'counter_box.png')
    im = canvas(520, 700); d = ImageDraw.Draw(im)                                          # document paper with stamp area
    d.rectangle([20 * s, 20 * s, 500 * s, 680 * s], fill=(236, 222, 190), outline=(90, 70, 50), width=3 * s)
    for y in range(120, 600, 44): d.line([60 * s, y * s, (460 - (y % 3) * 40) * s, y * s], fill=(70, 60, 50), width=8 * s)
    d.line([60 * s, 70 * s, 300 * s, 70 * s], fill=(160, 30, 30), width=14 * s); save(down(im), 'document.png')
    im = canvas(520, 150); d = ImageDraw.Draw(im); f = font(64 * s)                         # stamp
    d.rounded_rectangle([6 * s, 6 * s, 514 * s, 144 * s], 8 * s, outline=(200, 30, 36), width=8 * s); t = 'DECREE'
    d.text(((520 * s - text_w(d, t, f)) / 2, 36 * s), t, font=f, fill=(200, 30, 36)); save(down(im.rotate(-8, expand=True, resample=Image.BICUBIC)), 'stamp.png')


def preview():
    names = sorted(os.listdir(OUT)); thumbs = []
    for n in names:
        if not n.endswith('.png') or n.startswith(('pill_', 'glitch', 'plate_')) and n not in ('plate_kim.png', 'pill_3.png', 'glitch_00.png'):
            continue
        if n.startswith(('reel_', 'portrait_', 'name_')) and not n.endswith(('_kim.png', '_ceausescu.png')):
            continue
        im = Image.open(os.path.join(OUT, n)).convert('RGBA'); bg = Image.new('RGBA', im.size, (60, 60, 70, 255)); bg.alpha_composite(im)
        bg.thumbnail((260, 300)); c = Image.new('RGB', (270, 330), (30, 30, 36)); c.paste(bg, (5, 5))
        ImageDraw.Draw(c).text((5, 312), n[:34], fill=WHITE); thumbs.append(c)
    cols = 6; rows = (len(thumbs) + cols - 1) // cols; sh = Image.new('RGB', (cols * 270, rows * 330), (20, 20, 24))
    for i, t in enumerate(thumbs): sh.paste(t, ((i % cols) * 270, (i // cols) * 330))
    sh.save(os.path.join(OUT, '_preview.png'))


TIMELINE = {  # seconds @30fps; measured on the 3 references (Kim is the template). Layers bottom -> top.
    'canvas': '1080x1920', 'duration_s': 9.0, 'fps': 30,
    'phases': [
        {'t': [0.0, 0.1], 'name': 'still', 'what': 'reel frozen on a readable card (thumbnail frame); title, pointer, pill visible'},
        {'t': [0.1, 3.6], 'name': 'spin', 'what': 'cards slide right->left with motion blur, ease-out: ~10 slots/s at start -> ~3/s at 3.0 s; name plates blur too; pill dot jumps one step per slot passing', 'layers': ['bg_stage', 'title(y=185)', 'booths x3 (+reel_*, plate_*)', 'pointer', 'pill_N']},
        {'t': [3.6, 4.2], 'name': 'land', 'what': 'chosen card stops under pointer with a 2-frame tick; eyes dart left-right; neighbours dim; the wheel is hushed (0.6 s of anticipation)'},
        {'t': [4.2, 4.5], 'name': 'lock-on', 'what': 'title slides out; booth zooms to ~300 %; reticle ring closes on the face; eyes turn red; grin appears; plate grows', 'layers': ['reticle', 'portrait cross-fade']},
        {'t': [4.5, 4.7], 'name': 'glitch', 'what': '2 frames of RGB split + horizontal red bars + white-hot flash; name text jitters', 'layers': ['glitch_00..03', 'red_flash']},
        {'t': [4.7, 5.0], 'name': 'reveal', 'what': 'full-screen red portrait, name stack lands (KIM white / JONG-UN red), thin ring and spot beams behind'},
        {'t': [5.0, 5.5], 'name': 'flag+from', 'what': 'flag drops/waves at the top, "FROM <COUNTRY>" fades in under the name (matches voice: "<name> from <country>")'},
        {'t': [7.0, 8.5], 'name': 'verdict', 'what': 'lower-third caption word by word: YOU ARE / ABSOLUTELY'},
        {'t': [8.5, 8.9], 'name': 'verdict-punch', 'what': 'last word in red (COOKED.) with a small glitch flash'},
        {'t': [8.9, 9.2], 'name': 'black', 'what': '0.3 s hard cut to black, then scene 1 (header + place/time caption)'},
    ]}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    stage_bg(); title(); pointer(); booth_and_plates(); pills(); reticle(); portraits_and_names(); glitch(); scene_kit()
    json.dump(TIMELINE, open(os.path.join(HERE, 'intro_timeline.json'), 'w'), indent=1, ensure_ascii=False)
    preview(); print('kit ->', OUT, len(os.listdir(OUT)), 'files')
