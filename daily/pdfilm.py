#!/usr/bin/env python3
"""pdfilm - real public-domain film footage as the picture of a daily short (engine `pdfilm`, format redemption_drama).

No drawing: the story is told by our narrator over shots cut from ONE public-domain film (archive.org), vertical
1080x1920 (the 4:3 film in the middle over a blurred copy of itself), captions one word at a time, a title band,
a credit line, the film's own sound removed, our scene-by-scene score (studio score.py + mix.py) under the voice.
Owner's test 2026-12-01: "Le gamin qu'il a humilié" from The St. Louis Bank Robbery (1959).

    python3 pdfilm.py search "my man godfrey"            # archive.org movies, PD mark, risk flags
    python3 pdfilm.py get <identifier>                   # licence check, download (resumable), shot list, contact sheets
    python3 pdfilm.py sheet <identifier> <from_s> <to_s> # 1 frame/s sheet of a stretch (to time a shot exactly)
    python3 pdfilm.py check <project>                    # validate edit.json (shots inside one film shot, pacing)
    python3 pdfilm.py render <project>                   # -> <project>/work/doc_final.mp4 (studio.py finish calls this)

Films are cached in $PDFILM_CACHE (default /home/user/motion/_films/<identifier>/): film.mp4, meta.json,
cuts.json (every shot start, scene detection), sheets/sheet_NN.jpg (one labelled thumbnail per shot).

<project>/edit.json (written by Claude for each video; studio.py setup writes a starter):
{
  "film": "MyManGodfrey1936",
  "lang": "fr",
  "band": "LE GAMIN QU'IL A HUMILIÉ",          # title band on top, <= 28 characters, caps
  "hot": ["gamin", "police", "chance"],        # words tinted yellow in the captions (dialogue in quotes is cream)
  "shots": [[0.0, 3673.8], [1.2, 3876.1, 0.35], ...]   # [voice time it starts, film time, optional x focus 0..1]
}
Each shot lasts until the next one starts (the last one until the end). A shot must not cross a cut of the film
(check says where), so the same character stays on screen.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('PDFILM_CACHE', '/home/user/motion/_films')
FONTS = os.path.join(os.path.dirname(HERE), '.claude', 'skills', 'heist-dark-history-studio', 'assets', 'fonts')
SCD = 4.0   # scene-change score (0-100) that counts as a cut
UA = {'User-Agent': 'daily-shorts-pdfilm/1.0'}
RISKY = re.compile(r'colori[sz]ed|1080p|720p|blu-?ray|bluray|amzn|web-?dl|remaster|\[p&m\]|restored|trailer', re.I)
CREDIT = {'fr': 'Extraits : %s (%s) · domaine public', 'de': 'Ausschnitte: %s (%s) · gemeinfrei',
          'en': 'Clips: %s (%s) · public domain', 'pt': 'Trechos: %s (%s) · domínio público'}
VF = ("split[a][b];"
      "[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:3,eq=brightness=-0.18[bg];"
      "[b]scale=-2:1100,crop=1080:1100:(iw-1080)*%(x).3f:0,eq=contrast=1.12:brightness=-0.02,noise=alls=10:allf=t[fg];"
      "[bg][fg]overlay=0:(H-h)/2-60,setsar=1,fps=30,format=yuv420p")


def _get(url, timeout=60):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()


def _run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def fdir(ident):
    return os.path.join(CACHE, ident)


# ---------------------------------------------------------------- find + fetch
def search(q, rows=15):
    url = 'https://archive.org/advancedsearch.php?' + urllib.parse.urlencode(
        {'q': '(%s) AND mediatype:movies' % q, 'fl[]': ['identifier', 'title', 'year', 'licenseurl', 'downloads'],
         'rows': rows, 'sort[]': 'downloads desc', 'output': 'json'}, doseq=True)
    for d in json.loads(_get(url))['response']['docs']:
        pd = 'PD ' if 'publicdomain' in str(d.get('licenseurl', '')) else '?? '
        risk = ' RISK' if RISKY.search(d['identifier'] + ' ' + str(d.get('title', ''))) else ''
        print(pd + d['identifier'][:48].ljust(48), str(d.get('year', ''))[:4].ljust(5),
              str(d.get('downloads', '')).rjust(7), str(d.get('title', ''))[:50] + risk)
    print('\nPD = marked Public Domain on archive.org. RISK = colorized / remastered / Blu-ray or web rip / trailer:'
          ' a new restoration can carry its own rights (and Content ID) - prefer the plain old print.')


def _pick(files):
    vids = [f for f in files if f['name'].lower().endswith('.mp4') and int(f.get('size', 0) or 0) > 30e6]
    good = [f for f in vids if '512kb' not in f['name'] and int(f.get('size', 0)) < 2.5e9]
    best = sorted(good or vids, key=lambda f: int(f.get('size', 0)))
    if not best:
        sys.exit('no mp4 file in this item')
    return best[-1] if good else best[0]


def get(ident, force=False):
    meta = json.loads(_get('https://archive.org/metadata/' + ident))
    m = meta.get('metadata', {})
    lic, title = str(m.get('licenseurl', '')), str(m.get('title', ident))
    year = str(m.get('year') or m.get('date') or '')[:4]
    if 'publicdomain' not in lic and not force:
        sys.exit('%s is not marked Public Domain on archive.org (licenseurl=%r) - pick another copy or film' % (ident, lic))
    if RISKY.search(ident + ' ' + title):
        print('WARNING: %r looks like a colorized/restored/ripped copy (own rights, Content ID) - prefer a plain print' % title)
    d = fdir(ident)
    os.makedirs(os.path.join(d, 'sheets'), exist_ok=True)
    f = _pick(meta['files'])
    out = os.path.join(d, 'film.mp4')
    url = 'https://archive.org/download/%s/%s' % (ident, urllib.parse.quote(f['name']))
    size = int(f.get('size', 0))
    for attempt in range(8):
        if os.path.exists(out) and os.path.getsize(out) >= size > 0:
            break
        print('download %s (%.0f MB) attempt %d' % (f['name'], size / 1e6, attempt + 1), flush=True)
        subprocess.run(['curl', '-s', '-L', '-C', '-', '--retry', '3', '-m', '900', '-o', out, url])
    if not os.path.exists(out) or os.path.getsize(out) < size:
        sys.exit('download incomplete (archive.org needs archive.org + *.archive.org in the environment network)')
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out],
                               capture_output=True, text=True).stdout.strip())
    json.dump({'id': ident, 'title': re.sub(r'\s*\(\d{4}\)\s*$', '', title), 'year': year, 'license': lic,
               'file': f['name'], 'duration': dur, 'url': 'https://archive.org/details/' + ident},
              open(os.path.join(d, 'meta.json'), 'w'), ensure_ascii=False, indent=1)
    cuts(ident)
    print('film:', out, '%.0f min' % (dur / 60))
    print('look at the sheets (one thumbnail per shot, labelled with its start second):')
    for p in sorted(glob.glob(os.path.join(d, 'sheets', 'sheet_*.jpg'))):
        print('  ', p)
    used = _used().get(ident)
    if used:
        print('ALREADY USED stretches of this film (do not reuse the same shots):', used)


def _clean(raw):
    """raw [[t, score]] -> cut times: one per cut (detections < 0.1 s apart merged), and no camera-motion bursts
    (3+ detections within 1.2 s are motion unless one scores >= 12). 2026-12-01: every isolated detection >= 4 that
    was looked at was a real cut (a soft one scored 4.6); a man running past the camera gave 8 detections in 2 s."""
    merged = []
    for t, sc in sorted(raw):
        if merged and t - merged[-1][0] < 0.1:
            merged[-1][1] = max(merged[-1][1], sc)
        else:
            merged.append([t, sc])
    out = [0.0]
    for t, sc in merged:
        near = [x for x in merged if abs(x[0] - t) <= 0.6]
        if len(near) >= 3 and sc < 12:
            continue
        out.append(round(t, 2))
    return out


def cuts(ident):
    d = fdir(ident)
    p = os.path.join(d, 'cuts.json')
    rp = os.path.join(d, 'cuts_raw.json')
    if not os.path.exists(rp):
        # scdet threshold 4: select(scene > 0.3) missed soft cuts (2026-12-01: Leo -> a woman, score 5.2)
        r = subprocess.run(['ffmpeg', '-i', os.path.join(d, 'film.mp4'), '-vf', 'scale=320:-2,scdet=threshold=%g' % SCD,
                            '-an', '-f', 'null', '-'], capture_output=True, text=True)
        raw = [[round(float(t), 3), float(sc)] for sc, t in
               re.findall(r'lavfi\.scd\.score: ([0-9.]+), lavfi\.scd\.time: ([0-9.]+)', r.stderr)]
        json.dump(raw, open(rp, 'w'))
    if not os.path.exists(p):
        ts = _clean(json.load(open(rp)))
        json.dump(ts, open(p, 'w'))
        film = os.path.join(d, 'film.mp4')
        os.makedirs(os.path.join(d, 'sheets'), exist_ok=True)
        for f in glob.glob(os.path.join(d, 'sheets', 'sheet_*.jpg')):
            os.remove(f)
        n, per = 0, 11 * 12
        for k in range(0, len(ts), per):
            tmp = os.path.join(d, 'sheets', 'tmp')
            os.makedirs(tmp, exist_ok=True)
            for f in glob.glob(os.path.join(tmp, '*.jpg')):
                os.remove(f)
            for i, t in enumerate(ts[k:k + per]):
                nxt = ts[k + i + 1] if k + i + 1 < len(ts) else t + 2
                at = t + min(0.8, max(0.1, (nxt - t) / 2))
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % at, '-i', film, '-frames:v', '1', '-vf',
                                "scale=200:-2,drawtext=text='%.1f':x=2:y=2:fontsize=16:fontcolor=yellow:box=1:boxcolor=black" % t,
                                os.path.join(tmp, '%03d.jpg' % i)])
            n += 1
            _run(['ffmpeg', '-v', 'error', '-y', '-pattern_type', 'glob', '-i', os.path.join(tmp, '*.jpg'),
                  '-vf', 'tile=11x12', '-frames:v', '1', os.path.join(d, 'sheets', 'sheet_%02d.jpg' % n)])
    return json.load(open(p))


def sheet(ident, a, b):
    d = fdir(ident)
    out = os.path.join(d, 'sheets', 'detail_%d_%d.jpg' % (a, b))
    n = int(b - a)
    cols = 10
    _run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(n), '-i', os.path.join(d, 'film.mp4'), '-vf',
          "fps=1,scale=200:-2,drawtext=text='%%{pts\\:flt\\:%d}':x=2:y=2:fontsize=16:fontcolor=yellow:box=1:boxcolor=black,"
          "tile=%dx%d" % (a, cols, -(-n // cols)), '-frames:v', '1', out])
    print(out)


# ---------------------------------------------------------------- project
def _words(p):
    w = json.load(open(os.path.join(p, 'work', 'words.json'), encoding='utf-8'))
    return [(x['w'], x['s'], x['e']) for x in w]


def _total(p):
    import wave
    with wave.open(os.path.join(p, 'audio', 'voice48.wav')) as w:
        voice = w.getnframes() / w.getframerate()
    return round(max(_words(p)[-1][2] + 0.6, voice), 2)


def _edit(p):
    e = json.load(open(os.path.join(p, 'edit.json'), encoding='utf-8'))
    if not e.get('shots'):
        sys.exit('edit.json has no shots')
    return e


def _spans(p, e):
    tot = _total(p)
    sh = e['shots']
    return [(s[0], (sh[i + 1][0] if i + 1 < len(sh) else tot), s[1], (s[2] if len(s) > 2 else 0.5)) for i, s in enumerate(sh)]


def check(p, strict=True):
    e = _edit(p)
    c = cuts(e['film'])
    bad, warn = [], []
    if e['shots'][0][0] > 0.01:
        bad.append('first shot must start at 0')
    for k, (a, b, t, _) in enumerate(_spans(p, e)):
        d = b - a
        if d <= 0:
            bad.append('shot %d: starts after the next one' % k)
        inside = [x for x in c if t + 0.04 < x < t + d - 0.1]   # a cut right after the start = a flash of the last shot
        if inside:
            bad.append('shot %d (%.2f-%.2f on the voice) film %.2f+%.2fs crosses a cut at %s -> start later/shorten or split'
                       % (k, a, b, t, d, inside))
        if d > 4.5:
            warn.append('shot %d lasts %.1fs (> 4.5 s: split it, a new picture every 1.5-3.5 s)' % (k, d))
        if d < 0.7:
            warn.append('shot %d lasts %.2fs (< 0.7 s)' % (k, d))
    if len(e.get('band', '')) > 28:
        warn.append('band longer than 28 characters')
    for x in warn:
        print('WARN', x)
    for x in bad:
        print('ERROR', x)
    if bad and strict:
        sys.exit('fix edit.json')
    print('edit.json: %d shots, %.1f s, film %s' % (len(e['shots']), _total(p), e['film']))


def _ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return '%d:%02d:%05.2f' % (h, m, s)


def _captions(p, e, out):
    words = _words(p)
    meta = json.load(open(os.path.join(fdir(e['film']), 'meta.json'), encoding='utf-8'))
    hot = {re.sub(r'\W', '', h.upper()) for h in e.get('hot', [])}
    tot = _total(p)
    ass = ['[Script Info]', 'PlayResX: 1080', 'PlayResY: 1920', '', '[V4+ Styles]',
           'Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, '
           'Shadow, Alignment, MarginL, MarginR, MarginV',
           'Style: Cap,Bebas Neue,150,&H00FFFFFF,&H00000000,&H80000000,0,1,7,3,5,40,40,0',
           'Style: Say,Bebas Neue,150,&H00B4E6FF,&H00000000,&H80000000,0,1,7,3,5,40,40,0',
           'Style: Hot,Bebas Neue,150,&H0035C8FF,&H00000000,&H80000000,0,1,7,3,5,40,40,0',
           'Style: Top,Bebas Neue,92,&H00FFFFFF,&H00000000,&H00000000,0,1,5,0,8,40,40,150',
           'Style: Cred,IBM Plex Mono,30,&H00C8C8C8,&H00000000,&H00000000,0,1,2,0,8,40,40,262',
           '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
    OPEN, CLOSE = ('«', '“', '"'), ('»', '”')
    skip = lambda w: re.sub(r'[\W_]', '', w) == ''  # noqa: E731  punctuation-only tokens
    inq = False
    for k, (w, a, b) in enumerate(words):
        if w.startswith(OPEN):
            inq = True
        if not skip(w):
            nxt = [x for x in words[k + 1:] if not skip(x[0])]
            nb = nxt[0][1] if nxt else b + 0.6
            W = re.sub(r'^[«“"\W]+|[»”"\W]+$', '', w.upper())
            sty = 'Say' if inq else ('Hot' if re.sub(r'\W', '', W) in hot else 'Cap')
            ass.append('Dialogue: 1,%s,%s,%s,,0,0,0,,{\\pos(540,1610)\\fscx80\\fscy80\\t(0,90,\\fscx100\\fscy100)}%s'
                       % (_ts(a), _ts(min(nb, a + 1.2)), sty, W))
        if w.endswith(CLOSE) or w in CLOSE:
            inq = False
    if e.get('band'):
        ass.append('Dialogue: 0,%s,%s,Top,,0,0,0,,%s' % (_ts(0), _ts(tot), e['band'].upper()))
    cred = CREDIT.get(e.get('lang', 'fr')[:2], CREDIT['en']) % (meta['title'], meta['year'])
    ass.append('Dialogue: 0,%s,%s,Cred,,0,0,0,,%s' % (_ts(0), _ts(tot), cred))
    open(out, 'w', encoding='utf-8').write('\n'.join(ass) + '\n')


def _frame_filter(x):
    return VF % {'x': max(0.0, min(1.0, x))}


def stills(p, secs, out):
    e = _edit(p)
    film = os.path.join(fdir(e['film']), 'film.mp4')
    for s in secs:
        s = float(s)
        a, b, t, x = [sp for sp in _spans(p, e) if sp[0] <= s][-1]
        _run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % (t + s - a), '-i', film, '-frames:v', '1',
              '-filter_complex', _frame_filter(x), os.path.join(out, 't%06.2f.jpg' % s)])


def _sound(p):
    ad = os.path.join(p, 'audio')
    if os.path.exists(os.path.join(p, 'work', 'score.json')):
        _run([sys.executable, 'score.py', '../work/score.json', 'voice48.wav'], cwd=ad)
        _run([sys.executable, 'mix.py', 'voice48.wav', 'music.wav', 'sfx.wav'], cwd=ad)
        return os.path.join(ad, 'mix.wav')
    print('WARNING: no work/score.json - voice only')
    out = os.path.join(ad, 'mix.wav')
    _run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(ad, 'voice48.wav'), '-af', 'loudnorm=I=-14:TP=-1.5', out])
    return out


def render(p):
    p = os.path.abspath(p)
    check(p)
    e = _edit(p)
    film = os.path.join(fdir(e['film']), 'film.mp4')
    seg = os.path.join(p, 'work', 'seg')
    os.makedirs(seg, exist_ok=True)
    lst = []
    for i, (a, b, t, x) in enumerate(_spans(p, e)):
        o = os.path.join(seg, '%03d.mp4' % i)
        _run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % t, '-t', '%.3f' % (b - a), '-i', film, '-an',
              '-filter_complex', _frame_filter(x), '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', o])
        lst.append("file '%s'\n" % o)
    open(os.path.join(seg, 'list.txt'), 'w').write(''.join(lst))
    silent = os.path.join(p, 'work', 'video_silent.mp4')
    _run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(seg, 'list.txt'), '-c', 'copy', silent])
    caps = os.path.join(p, 'work', 'captions.ass')
    _captions(p, e, caps)
    mix = _sound(p)
    tot = _total(p)
    out = os.path.join(p, 'work', 'doc_final.mp4')
    _run(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', mix, '-filter_complex',
          "[0:v]subtitles=%s:fontsdir=%s[v];[1]apad,atrim=0:%.3f[a]" % (caps, FONTS, tot),
          '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', '%.3f' % tot, out])
    _note_used(e)
    print('->', out)
    return out


# ---------------------------------------------------------------- what was used (Drive _state/pdfilm_used.json)
def _used():
    p = os.path.join(CACHE, 'pdfilm_used.json')
    if not os.path.exists(p):
        try:
            sys.path.insert(0, HERE)
            import gdrive
            if gdrive.configured():
                gdrive.get_state('pdfilm_used.json', p)
        except Exception as ex:  # noqa: BLE001
            print('note: could not read Drive _state/pdfilm_used.json (%s)' % ex)
    return json.load(open(p)) if os.path.exists(p) else {}


def _note_used(e):
    import datetime
    u = _used()
    ts = [s[1] for s in e['shots']]
    u.setdefault(e['film'], []).append({'day': datetime.date.today().isoformat(), 'band': e.get('band', ''),
                                        'from': round(min(ts)), 'to': round(max(ts))})
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, 'pdfilm_used.json')
    json.dump(u, open(p, 'w'), ensure_ascii=False, indent=1)
    try:
        import gdrive
        if gdrive.configured():
            gdrive.put_state(p, 'pdfilm_used.json')
    except Exception as ex:  # noqa: BLE001
        print('note: could not save Drive _state/pdfilm_used.json (%s)' % ex)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search')
    s.add_argument('q')
    g = sub.add_parser('get')
    g.add_argument('ident')
    g.add_argument('--force', action='store_true', help='skip the Public Domain mark check (only if you checked the rights)')
    h = sub.add_parser('sheet')
    h.add_argument('ident')
    h.add_argument('a', type=float)
    h.add_argument('b', type=float)
    for n in ('check', 'render'):
        sub.add_parser(n).add_argument('project')
    a = ap.parse_args()
    if a.cmd == 'search':
        search(a.q)
    elif a.cmd == 'get':
        get(a.ident, a.force)
    elif a.cmd == 'sheet':
        sheet(a.ident, int(a.a), int(a.b))
    elif a.cmd == 'check':
        check(os.path.abspath(a.project), strict=False)
    else:
        render(a.project)


if __name__ == '__main__':
    main()
