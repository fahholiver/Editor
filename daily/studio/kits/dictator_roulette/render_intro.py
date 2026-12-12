#!/usr/bin/env python3
"""Render the 9.3 s Dictator Roulette intro from the kit (timeline = intro_timeline.json, measured on the references).

    python3 render_intro.py <dictator slug> <voice_dir> <out.mp4> [--verdict "Bruv, you're beyond fucked."] [--from-slug newin]

<voice_dir> = voiceover.py output of the 4 lines (hook / "Let's see who it is." / "<Name> from <Country>." / verdict).
The voice is re-cut to the reference rhythm; ticks/impact/drone are synthesised. Needs ffmpeg + Pillow + numpy.
"""
import argparse, json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, 'assets')
sys.path.insert(0, HERE)
FPS, W, H = 30, 1080, 1920
DUR, BLACK = 9.0, 0.3
RING = ['newin', 'mobutu', 'pinochet', 'trujillo', 'kim', 'stalin', 'mao', 'saddam', 'franco', 'ceausescu']
CAP_FONT = os.path.join(HERE, '..', '..', 'fonts', 'ArchivoBlack-Regular.ttf')
_cache = {}


def L(n):
    if n not in _cache: _cache[n] = Image.open(os.path.join(A, n)).convert('RGBA')
    return _cache[n]


def ease_out(u): u = min(max(u, 0), 1); return 1 - (1 - u) ** 3
def clamp(x, a=0., b=1.): return max(a, min(b, x))


def hblur(im, px):
    if px < 1.5: return im
    n = 5; acc = None
    for i in range(n):
        o = int((i / (n - 1) - .5) * px)
        sh = ImageChops.offset(im, o, 0)
        acc = sh if acc is None else Image.blend(acc, sh, 1 / (i + 1))
    return acc


def flag_ro(t, w=300, h=200):
    im = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(im)
    for i, c in enumerate(((0, 43, 127), (252, 209, 22), (206, 17, 38))): d.rectangle([i * w // 3, 0, (i + 1) * w // 3, h], fill=c)
    out = Image.new('RGBA', (w + 20, h + 20))
    for x in range(w):                                    # cloth wave
        y = int(8 + 7 * math.sin(x / 38 + t * 7))
        out.paste(im.crop((x, 0, x + 1, h)), (x, y))
    return out


def caption(frame, words, t):
    """lower-third, words pop in one by one; wraps to 2 lines (max 940 px wide)"""
    vis = [(s, w, r) for s, w, r in words if t >= s]
    if not vis: return
    f = ImageFont.truetype(CAP_FONT, 72)
    layer = Image.new('RGBA', (W, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    x, y = 70, 40
    for s, w, r in vis:
        for piece in w.split(' '):
            ww = d.textlength(piece + ' ', font=f)
            if x + ww > 1010: x, y = 70, y + 100
            pop = 1 + .25 * max(0, 1 - (t - s) / .12); sz = int(72 * pop); ff = ImageFont.truetype(CAP_FONT, sz)
            d.text((x, y + 36 - sz // 2), piece, font=ff, fill=(232, 32, 40) if r else (255, 255, 255), stroke_width=6, stroke_fill=(10, 0, 0))
            x += ww
    frame.alpha_composite(layer, (0, 1440))


def build(slug, vtimes, verdict_words, ring_from, out):
    ic = RING.index(slug); i0 = RING.index(ring_from)
    D = ((ic - i0) % 10) + 10
    T_SPIN0, T_STOP = .1, 3.6
    frames = int(round((DUR + BLACK) * FPS))
    proc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                             '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    rnd = random.Random(3)
    portrait, nm = L('portrait_%s.png' % slug), L('name_%s.png' % slug)
    name_part, from_part = nm.crop((0, 0, W, 252)), nm.crop((0, 252, W, 330))
    for fi in range(frames):
        t = fi / FPS
        if t >= DUR:                                           # 0.3 s hard black
            proc.stdin.write(bytes(W * H * 3)); continue
        base = L('bg_stage.png').copy()
        u = clamp((t - T_SPIN0) / (T_STOP - T_SPIN0))
        p = D * ease_out(u)
        speed = 3 * D * (1 - u) ** 2 / (T_STOP - T_SPIN0) if T_SPIN0 < t < T_STOP else 0   # cards / s
        if t < 4.2:
            layer = Image.new('RGBA', (W, 640), (0, 0, 0, 0))
            for k in range(-3, 4):
                idx = int(math.floor(p)) + k; pos = 540 + (idx - p) * 350 - 170
                s = RING[(i0 + idx) % 10]
                layer.alpha_composite(L('booth.png'), (int(pos), 40)); layer.alpha_composite(L('reel_%s.png' % s), (int(pos), 40))
                layer.alpha_composite(L('plate_%s.png' % s), (int(pos), 0))
            layer = hblur(layer, speed * 350 / FPS * .9)
            if t > T_STOP:                                     # dim neighbours once landed
                dm = Image.new('RGBA', (W, 640), (0, 0, 0, 0)); dd = ImageDraw.Draw(dm)
                dd.rectangle([0, 0, 370, 640], fill=(0, 0, 0, 150)); dd.rectangle([710, 0, W, 640], fill=(0, 0, 0, 150)); layer.alpha_composite(dm)
            title_x = 50 - (0 if t < 4.2 else 0)
            base.alpha_composite(L('title.png'), (title_x, 160))
            base.alpha_composite(layer, (0, 520))
            base.alpha_composite(L('pointer.png'), (510, 480))
            base.alpha_composite(L('pill_%d.png' % (int(math.floor(p)) % 10)), (120, 1560))
        elif t < 4.7:
            k = (t - 4.2) / .5                                 # lock-on: zoom + reticle + red eyes
            z = 1 + 2 * ease_out(k)
            tx = 50 - int(900 * clamp((t - 4.2) / .12)); base.alpha_composite(L('title.png'), (tx, 160))
            pw = int(W * (.45 + .55 * ease_out(k)))
            pr = portrait.resize((pw, int(pw * 1000 / 1080)), Image.LANCZOS)
            base.alpha_composite(pr, ((W - pw) // 2, 900 - pr.height // 2))
            rs = 1.9 - .9 * ease_out(k); rt = L('reticle.png').rotate(t * 220, resample=Image.BICUBIC)
            rt = rt.resize((int(760 * rs), int(760 * rs)), Image.LANCZOS)
            base.alpha_composite(rt, ((W - rt.width) // 2, 780 - rt.height // 2 + 150))
            base.alpha_composite(L('pointer.png'), (510, 480))
        else:
            k = (t - 4.7) / .3; sc = 1 + .12 * (1 - ease_out(k)) + .012 * math.sin(t * 3)
            pr = portrait.resize((int(W * sc), int(1000 * sc)), Image.LANCZOS)
            base.alpha_composite(pr, ((W - pr.width) // 2, 420 - (pr.height - 1000) // 2))
            ny = 1130 + int(60 * (1 - ease_out(k))); a = ease_out(k * 1.5)
            npn = name_part.copy(); npn.putalpha(npn.getchannel('A').point(lambda v: int(v * a))); base.alpha_composite(npn, (0, ny))
            if t >= 5.0:
                fp = from_part.copy(); fa = clamp((t - 5.0) / .3); fp.putalpha(fp.getchannel('A').point(lambda v: int(v * fa))); base.alpha_composite(fp, (0, 1130 + 252))
                fl = flag_ro(t); fy = int(-200 + 330 * ease_out((t - 5.0) / .5)); base.alpha_composite(fl, (390, fy - 90 + 160))
        base.alpha_composite(L('vignette.png'))
        if 4.5 <= t < 4.72:                                    # glitch: RGB split + bars + flash
            r, g, b, a = base.split(); sh = 26 if t < 4.62 else 14
            base = Image.merge('RGBA', (ImageChops.offset(r, sh, 0), g, ImageChops.offset(b, -sh, 0), a))
            base.alpha_composite(L('glitch_%02d.png' % rnd.randint(0, 3)))
            if 4.57 <= t < 4.67: fl = L('red_flash.png').copy(); fl.putalpha(fl.getchannel('A').point(lambda v: int(v * .75))); base.alpha_composite(fl)
        if 5.0 <= t:
            vw = [(vtimes[0], 'BRUV,', False), (vtimes[1], "YOU'RE BEYOND", False), (vtimes[2], 'FUCKED.', True)] if verdict_words else []
            caption(base, [w for w in vw if w[0] >= 5.0], t)
            if 8.46 <= t < 8.58:
                base.alpha_composite(L('glitch_%02d.png' % rnd.randint(0, 3)))
        proc.stdin.write(base.convert('RGB').tobytes())
    proc.stdin.close(); proc.wait()


def audio(voice_dir, out_wav, segs, gaps):
    w = wave.open(os.path.join(voice_dir, 'narration.wav')); sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    parts, t_starts, cur = [], [], 0.0
    for i, (a, b) in enumerate(segs):
        t_starts.append(cur); seg = x[int(a * sr):int(b * sr)]
        n = int(.02 * sr); seg = seg.copy(); seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
        parts.append(seg); cur += len(seg) / sr
        if i < len(gaps): parts.append(np.zeros(int(gaps[i] * sr), np.float32)); cur += gaps[i]
    voice = np.concatenate(parts); n = int((DUR + BLACK) * sr); mix = np.zeros(n, np.float32); mix[:min(n, len(voice))] += voice[:n]
    rng = np.random.default_rng(1)
    def add(at, sig, g): i = int(at * sr); sig = sig[:max(0, n - i)]; mix[i:i + len(sig)] += g * sig
    tt = np.arange(int(.05 * sr)) / sr                           # roulette ticks, one per slot passing
    tick = np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 90) + .4 * rng.standard_normal(len(tt)) * np.exp(-tt * 200)
    p_t = 0.1
    while p_t < 3.6:
        u = (p_t - .1) / 3.5; add(p_t, tick, .12)
        sp = 3 * 15 * (1 - u) ** 2 / 3.5; p_t += 1 / max(sp, 1.5)
    tb = np.arange(int(1.2 * sr)) / sr                           # impact at the glitch + sub drop
    add(4.52, (np.sin(2 * np.pi * (60 - 25 * tb) * tb) * np.exp(-tb * 3.2) + .5 * rng.standard_normal(len(tb)) * np.exp(-tb * 14)), .55)
    ts = np.arange(int(.7 * sr)) / sr                            # riser into the lock-on
    add(3.75, np.sin(2 * np.pi * (200 + 900 * ts ** 2 / .7) * ts) * (ts / .7) ** 2, .10)
    dr = np.arange(n) / sr; mix += .05 * np.sin(2 * np.pi * 55 * dr) * np.clip((dr - 3.6) / .5, 0, 1) * np.clip((9.0 - dr) / .3, 0, 1)
    mix *= 1 / max(1.0, np.abs(mix).max() / .9)
    pcm = (mix * 32767).astype(np.int16)
    wo = wave.open(out_wav, 'wb'); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr); wo.writeframes(pcm.tobytes()); wo.close()
    return t_starts


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('slug'); ap.add_argument('voice_dir'); ap.add_argument('out')
    ap.add_argument('--from-slug', default='newin'); a = ap.parse_args()
    words = json.load(open(os.path.join(a.voice_dir, 'words.json')))
    line_end = {}
    # line boundaries from the TTS word times (lines 1-4 in order)
    starts = [0.0]; prev = words[0][2]
    for w in words[1:]:
        if w[1] - prev > .35: starts.append(w[1])
        prev = w[2]
    ends = [words[[i for i, w in enumerate(words) if w[1] >= (starts[j + 1] if j + 1 < len(starts) else 1e9)][0] - 1][2] if j + 1 < len(starts) else words[-1][2] for j in range(len(starts))]
    segs = [(max(0, s - .03), e + .08) for s, e in zip(starts, ends)]
    # reference rhythm: l1 starts 0, l2 3.15, l3 4.65, l4 6.95  -> gaps computed from segment lengths
    tgt = [0.0, 3.15, 4.65, 6.95]; gaps = []
    for i in range(len(segs) - 1):
        gaps.append(max(.05, tgt[i + 1] - tgt[i] - (segs[i][1] - segs[i][0])) if i < 3 else .18)
    wav = a.out.replace('.mp4', '_voice.wav'); t_starts = audio(a.voice_dir, wav, segs, gaps)
    def mapt(x):
        j = max(i for i, sg in enumerate(segs) if sg[0] <= x + 1e-6); return t_starts[j] + x - segs[j][0]
    vw = [w for w in words if w[1] >= starts[3]]
    vt = [mapt(vw[0][1]), mapt(vw[1][1]), mapt(vw[-1][1])]
    silent = a.out.replace('.mp4', '_silent.mp4'); build(a.slug, vt, True, a.from_slug, silent)
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', a.out])
    os.remove(silent); print('ok', a.out, 'voice times', [round(x, 2) for x in t_starts], 'verdict words', [round(x, 2) for x in vt])
